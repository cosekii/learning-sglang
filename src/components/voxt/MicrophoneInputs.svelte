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
    VOXT_INPUT_AIRPODS_VOICE_MS,
    VOXT_INPUT_AIRPODS_RETRY_MIN_S,
    VOXT_INPUT_AIRPODS_RETRY_MAX_S,
    VOXT_INPUT_DEMO_HOLD_S,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'The helper tries your order and stops at the first that starts. If none starts, it tries the default; words wait for the first audio.',
    captionZh: 'helper 按你排的顺序试麦克风，第一个起得来的就停下。都起不来才试默认；第一段声音到达前，你说的话不会被听见。',
  }, {
    caption: 'While recording, the input is open and the microphone light is on. A stop closes the input but keeps its engine ready; the next recording reuses it.',
    captionZh: '录音时输入开着，麦克风灯亮着。停下只关输入，引擎留着准备，下次录音直接复用它。',
  }, {
    caption: `A stop can hold a Bluetooth input at ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz or more. A recording within that hold avoids about ${VOXT_INPUT_AIRPODS_ZERO_MS} ms of zeros.`,
    captionZh: `停下以后，${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz 以上的蓝牙输入可以开着，但关掉声音。保持期内的下一次录音，开头不会有约 ${VOXT_INPUT_AIRPODS_ZERO_MS} 毫秒的零。`,
  }, {
    caption: 'If input goes silent, a watchdog rebuilds it; the third silence ends the recording. A lost device tries the next input, then the default, else ends.',
    captionZh: '输入没声音时看门狗重建；第三次没声音就结束录音。设备消失就试下一个输入，再试默认，都不行就结束。',
  }];

  const ariaLabels = [{
    en: `The helper tries the microphones in your order (USB microphone, AirPods) and stops at the first one that starts; only if none starts does it try the system default input last. The first input that starts becomes the chosen input; here that is the USB microphone, and fellBack is no. The chosen card shows starting until the first audio arrives ${VOXT_INPUT_FIRST_AUDIO_MIN_MS} to ${VOXT_INPUT_FIRST_AUDIO_MAX_MS} milliseconds after the request; from then audio is heard as speech. If a start takes longer than ${VOXT_INPUT_START_NOTICE_MS / 1000} seconds, the overlay shows Starting the microphone…; the worst seen was ${VOXT_INPUT_WORST_FIRST_AUDIO_MS / 1000} seconds (${VOXT_INPUT_WORST_FIRST_AUDIO_MS} ms) while three models loaded. If no input starts at all, the answer is device_unavailable.`,
    zh: `helper 按你排的顺序试麦克风（USB 麦克风、AirPods），第一个起得来的就停下并选中；都起不来时才试系统默认输入。第一个起得来的成为选中的输入；这里是 USB 麦克风，回退为没有。选中的卡片先写正在启动，直到请求后 ${VOXT_INPUT_FIRST_AUDIO_MIN_MS} 到 ${VOXT_INPUT_FIRST_AUDIO_MAX_MS} 毫秒第一段声音到达；从这时起才听得见说话。启动超过 ${VOXT_INPUT_START_NOTICE_MS / 1000} 秒时，浮窗显示「正在启动麦克风…」；见过最慢是 ${VOXT_INPUT_WORST_FIRST_AUDIO_MS} 毫秒，当时三个模型在加载。一个输入都起不来时，回答是 device_unavailable。`,
  }, {
    en: 'While a recording runs, the engine is recording and the input is open with the microphone light on. When it stops, the engine is left stopped and prepared and the input is closed so the microphone light is off. The next recording on the same input starts that engine in about 280 milliseconds. A new engine takes 370 to 450 milliseconds, and a configuration change drops the prepared one.',
    zh: '录音时，引擎在录音，输入开着，麦克风灯亮着。停下以后，引擎停住并保持准备状态，输入关闭，麦克风指示灯灭了。下一次在同一输入录音，启动这个引擎约 280 毫秒。新造一个引擎要 370 到 450 毫秒；配置一变，准备好的引擎就被丢掉。',
  }, {
    en: `A stop can hold a Bluetooth input that runs at ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz or more: the input stays on with sound off, so the device keeps running, no audio is read and the microphone is not in use. Without a hold, a recording ${VOXT_INPUT_AIRPODS_RETRY_MIN_S} or ${VOXT_INPUT_AIRPODS_RETRY_MAX_S} seconds later starts with ${VOXT_INPUT_AIRPODS_VOICE_MS} milliseconds of voice, then about ${VOXT_INPUT_AIRPODS_ZERO_MS} milliseconds of zeros (silence, zero samples). With a hold, a recording within the hold claims the hold, turns the sound on and reads the input directly with the microphone in use and no engine starting; it starts with voice and speech, with no zeros. A dictation asks for a ${VOXT_INPUT_HOLD_DICTATION_S} second hold; the demo draws ${VOXT_INPUT_DEMO_HOLD_S} seconds. The hold ends when time runs out, on an input error, sleep or helper exit.`,
    zh: `停下时可以保持一个 ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz 或更高的蓝牙输入：输入开着但关掉声音，所以设备继续跑着，不读声音，麦克风也不在使用中。没有保持时，隔 ${VOXT_INPUT_AIRPODS_RETRY_MIN_S} 或 ${VOXT_INPUT_AIRPODS_RETRY_MAX_S} 秒再录，开头是 ${VOXT_INPUT_AIRPODS_VOICE_MS} 毫秒说话声，然后约 ${VOXT_INPUT_AIRPODS_ZERO_MS} 毫秒的零（没有声音，零样本）。有保持时，保持期内的录音接过保持，打开声音，直接读输入，麦克风在用，不用起引擎；它从说话声开始，没有这段零。听写要 ${VOXT_INPUT_HOLD_DICTATION_S} 秒保持；图上画 ${VOXT_INPUT_DEMO_HOLD_S} 秒。保持会在时间到、输入出错、睡眠或 helper 退出时结束。`,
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
  const W = $derived(phone ? 380 : 720);
  const H = $derived((phone ? [290, 262, 310, 292] : [380, 330, 330, 540])[step]);

  const PHASE_COUNTS = [3, 4, 4, 8];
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

  const chosen = $derived(phase >= 1 ? 'usb' : '');
  const firstAudio = $derived(phase >= 2 ? 'in' : 'wait');
  const engine = $derived(phase >= 1 ? 'ready' : 'new');
  const hold = $derived(step === 2 ? phase >= 2 : false);
  const claimed = $derived(step === 2 && phase >= 3);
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
    <svg class="viz-svg" class:dense={phone} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)} data-chosen={chosen} data-first-audio={firstAudio} data-engine={engine} data-mic-light={engine === 'ready' ? 'off' : 'on'} data-hold={hold ? 'on' : 'off'} data-claim={claimed ? 'yes' : 'no'} data-silent={silent} data-lost={lostStage >= 0 ? 'yes' : 'no'} data-lost-stage={lostStage}>
      {#if step === 0}
        <text x={phone ? W / 2 - 14 : W / 2} y={phone ? 16 : 30} text-anchor="middle" class="title">{t('WHICH MICROPHONE?', '用哪个麦克风？')}</text>
        <text x={W / 2} y={phone ? 34 : 52} text-anchor="middle" class="subtitle">{t('first input that starts = chosen · order, default last', '第一个起得来的就是选中的 · 按顺序试，默认最后')}</text>
        {#if phone}
          <rect data-card="try" x="12" y="44" width="356" height="62" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="22" y="60" class="label">{t('TRY IN THIS ORDER', '按这个顺序试')}</text>
          <text data-device="usb" x="22" y="78" class="detail" fill={chosen === 'usb' ? 'var(--accent)' : 'var(--fg)'}>1 USB microphone</text>
          {#if chosen === 'usb'}
            <text data-chosen-mark x="158" y="78" class="tag" fill="var(--accent)">✓</text>
          {/if}
          <text x="190" y="78" class="detail">2 AirPods</text>
          <text x="22" y="94" class="detail">{t('3 default input (last)', '3 默认输入（最后）')}</text>
          {#if phase >= 1}
            <rect data-card="chosen" data-chosen-card x="12" y="114" width="356" height="58" rx="8" fill="var(--bg)" stroke="var(--accent)" />
            <text x="22" y="130" class="label">{t('CHOSEN INPUT', '选中的输入')}</text>
            <text x="22" y="146" class="mono">USB microphone</text>
            <text x="140" y="146" class="detail">{t('fellBack: no · your first choice', '回退：没有 · 你排的第一个')}</text>
            <text x="22" y="162" class="detail">{phase >= 2 ? t('started: first audio', '开始：第一段声音') : t('starting…', '正在启动…')}</text>
          {/if}
          <text x="12" y="186" class="label">{t('REQUEST → FIRST AUDIO', '请求 → 第一段声音')}</text>
          <line x1="24" y1="206" x2="356" y2="206" stroke="var(--line)" stroke-width="2" />
          <circle cx="24" cy="206" r="4" fill="var(--fg)" />
          <text x="24" y="224" class="detail">t = 0</text>
          {#if phase >= 2}
            <circle data-first-audio-dot cx="190" cy="206" r="5" fill="var(--accent)" />
            <text x="190" y="190" text-anchor="middle" class="tag" fill="var(--accent)">{t('first audio', '第一段声音')}</text>
            <text x="190" y="224" text-anchor="middle" class="detail">{VOXT_INPUT_FIRST_AUDIO_MIN_MS}–{VOXT_INPUT_FIRST_AUDIO_MAX_MS} ms · {t('words heard', '听见说话')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`slow start past ${VOXT_INPUT_START_NOTICE_MS} ms: “Starting the microphone…”`, `超过 ${VOXT_INPUT_START_NOTICE_MS} 毫秒：浮窗「正在启动麦克风…」`)}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`worst ${VOXT_INPUT_WORST_FIRST_AUDIO_MS} ms (3 models) · helper-protocol.md §capture.start`, `最慢 ${VOXT_INPUT_WORST_FIRST_AUDIO_MS} 毫秒（3 个模型）· helper-protocol.md §capture.start`)}</text>
        {:else}
          <rect data-card="try" x="34" y="78" width="300" height="104" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="102" class="label">{t('TRY IN THIS ORDER', '按这个顺序试')}</text>
          <text data-device="usb" x="48" y="130" class="mono" fill={chosen === 'usb' ? 'var(--accent)' : 'var(--fg)'}>1 USB microphone</text>
          {#if chosen === 'usb'}
            <text data-chosen-mark x="310" y="130" class="tag" fill="var(--accent)">✓</text>
          {/if}
          <text x="48" y="152" class="mono">2 AirPods</text>
          <text x="48" y="174" class="mono">{t('3 default input (last)', '3 默认输入（最后）')}</text>
          {#if phase >= 1}
            <rect data-card="chosen" data-chosen-card x="366" y="78" width="320" height="104" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="382" y="102" class="label">{t('CHOSEN INPUT', '选中的输入')}</text>
            <text x="382" y="130" class="mono">USB microphone</text>
            <text x="382" y="152" class="detail">{t('fellBack: no · your first choice', '回退：没有 · 你排的第一个')}</text>
            <text x="382" y="174" class="detail">{phase >= 2 ? t('started: first audio', '开始：第一段声音') : t('starting…', '正在启动…')}</text>
          {/if}
          <text x="34" y="216" class="label">{t('REQUEST → FIRST AUDIO', '请求 → 第一段声音')}</text>
          <line x1="60" y1="244" x2="660" y2="244" stroke="var(--line)" stroke-width="2" />
          <circle cx="60" cy="244" r="4" fill="var(--fg)" />
          <text x="60" y="266" class="detail">t = 0</text>
          {#if phase >= 2}
            <circle data-first-audio-dot cx="300" cy="244" r="5" fill="var(--accent)" />
            <text x="300" y="228" text-anchor="middle" class="tag" fill="var(--accent)">{t('first audio', '第一段声音')}</text>
            <text x="300" y="266" text-anchor="middle" class="detail">{VOXT_INPUT_FIRST_AUDIO_MIN_MS}–{VOXT_INPUT_FIRST_AUDIO_MAX_MS} ms · {t('words heard', '听见说话')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`slow start past ${VOXT_INPUT_START_NOTICE_MS} ms: “Starting the microphone…”`, `超过 ${VOXT_INPUT_START_NOTICE_MS} 毫秒：浮窗「正在启动麦克风…」`)}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`worst ${VOXT_INPUT_WORST_FIRST_AUDIO_MS} ms (3 models) · source: helper-protocol.md §capture.start; settings.md audio.devices`, `最慢 ${VOXT_INPUT_WORST_FIRST_AUDIO_MS} 毫秒（3 个模型）· 出处：helper-protocol.md §capture.start；settings.md audio.devices`)}</text>
        {/if}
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
        <text x={phone ? W / 2 - 14 : W / 2} y={phone ? 16 : 28} text-anchor="middle" class="title">{phone ? t('KEEP AIRPODS AWAKE', '让 AIRPODS 保持醒着') : t('KEEP THE BLUETOOTH INPUT AWAKE', '让蓝牙输入保持醒着')}</text>
        <text x={W / 2} y={phone ? 34 : 48} text-anchor="middle" class="subtitle">{phase >= 3 ? t('recording started · reads input directly', '录音开始了 · 直接读输入') : t(`hold ${VOXT_INPUT_HOLD_DICTATION_S} s for a dictation · sound off`, `听写保持 ${VOXT_INPUT_HOLD_DICTATION_S} 秒 · 声音关掉`)}</text>
        {#if phone}
          <rect data-card="without" x="12" y="44" width="356" height="68" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="22" y="59" class="label">{t('WITHOUT HOLD · AIRPODS PRO', '没有保持 · AIRPODS PRO')}</text>
          <text x="22" y="74" class="detail">{t(`next recording ${VOXT_INPUT_AIRPODS_RETRY_MIN_S} or ${VOXT_INPUT_AIRPODS_RETRY_MAX_S} s later · zeros = silence (zero samples)`, `隔 ${VOXT_INPUT_AIRPODS_RETRY_MIN_S} 或 ${VOXT_INPUT_AIRPODS_RETRY_MAX_S} 秒再录 · 零 = 没有声音（零样本）`)}</text>
          <rect data-zeros={phase >= 1 ? 'yes' : 'no'} x="50" y="80" width={phase >= 1 ? 140 : 0} height="12" fill="var(--eos)" opacity={phase >= 1 ? 0.35 : 0} />
          {#if phase >= 1}
            <rect data-without-voice x="22" y="80" width="28" height="12" fill="var(--accent)" />
            <rect data-without-speech x="190" y="80" width="168" height="12" fill="var(--accent)" opacity="0.55" />
            <text x="22" y="105" class="detail">{t(`${VOXT_INPUT_AIRPODS_VOICE_MS} ms voice → about ${VOXT_INPUT_AIRPODS_ZERO_MS} ms zeros → speech`, `${VOXT_INPUT_AIRPODS_VOICE_MS} 毫秒说话 → 约 ${VOXT_INPUT_AIRPODS_ZERO_MS} 毫秒零 → 说话`)}</text>
          {/if}
          <rect data-card="withhold" x="12" y="116" width="356" height="116" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="22" y="132" class="label">{t(`WITH HOLD · BLUETOOTH ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz`, `有保持 · 蓝牙 ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz`)}</text>
          <text x="22" y="148" class="detail">{phase >= 3 ? t('recording claims hold → sound on, mic in use', '录音接过保持 → 声音打开，麦克风在用') : t('hold = input stays on, sound off', '保持 = 输入开着，声音关掉')}</text>
          <rect data-hold-bar={phase >= 3 ? 'claimed' : phase >= 2 ? 'on' : 'off'} x="22" y="152" width={phase >= 2 ? 336 : 0} height="10" fill="var(--accent)" opacity={phase >= 3 ? 0.55 : phase >= 2 ? 0.35 : 0} />
          {#if phase >= 2}
            <text x="22" y="178" class="detail">{t(`dictation asks ${VOXT_INPUT_HOLD_DICTATION_S} s · demo draws ${VOXT_INPUT_DEMO_HOLD_S} s`, `听写要 ${VOXT_INPUT_HOLD_DICTATION_S} 秒 · 图上画 ${VOXT_INPUT_DEMO_HOLD_S} 秒`)}</text>
            <text x="22" y="195" class="detail">{phase >= 3 ? t('reads input directly · no engine starts', '直接读输入 · 不用起引擎') : t('device running · no audio read · mic not in use', '设备继续跑 · 不读声音 · 麦克风没在用')}</text>
          {/if}
          {#if phase >= 3}
            <rect data-next-rec="yes" x="22" y="202" width="336" height="10" fill="var(--accent)" opacity="0.55" />
            <text x="22" y="226" class="detail">{t('voice from start → speech, no zeros', '开头就是说话 → 接着说话，没有零')}</text>
          {/if}
          <rect data-card="rule" x="12" y="236" width="356" height="40" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="22" y="252" class="detail">{t(`input rate ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz (${VOXT_INPUT_HOLD_MIN_HZ.toLocaleString('en-US')} samples/s)`, `输入采样率 ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz（每秒 ${VOXT_INPUT_HOLD_MIN_HZ.toLocaleString('en-US')} 个）`)}</text>
          <text x="22" y="268" class="detail">{t('hold ends: time runs out · input error · sleep · exit', '保持结束：时间到 · 输入出错 · 睡眠 · 退出')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §capture.start · #4909', '出处：helper-protocol.md §capture.start · #4909')}</text>
        {:else}
          <rect data-card="without" x="20" y="66" width="330" height="152" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="88" class="label">{t('WITHOUT HOLD · AIRPODS PRO', '没有保持 · AIRPODS PRO')}</text>
          <text x="36" y="106" class="detail">{t(`next recording ${VOXT_INPUT_AIRPODS_RETRY_MIN_S} or ${VOXT_INPUT_AIRPODS_RETRY_MAX_S} s later`, `隔 ${VOXT_INPUT_AIRPODS_RETRY_MIN_S} 或 ${VOXT_INPUT_AIRPODS_RETRY_MAX_S} 秒再录`)}</text>
          <text x="36" y="174" class="detail">{t('zeros = silence (zero samples)', '零 = 没有声音（零样本）')}</text>
          <rect data-zeros={phase >= 1 ? 'yes' : 'no'} x="72" y="114" width={phase >= 1 ? 180 : 0} height="18" fill="var(--eos)" opacity={phase >= 1 ? 0.35 : 0} />
          {#if phase >= 1}
            <rect data-without-voice x="36" y="114" width="36" height="18" fill="var(--accent)" />
            <rect data-without-speech x="252" y="114" width="82" height="18" fill="var(--accent)" opacity="0.55" />
            <text x="36" y="150" class="detail">{t(`${VOXT_INPUT_AIRPODS_VOICE_MS} ms voice → about ${VOXT_INPUT_AIRPODS_ZERO_MS} ms zeros → speech`, `${VOXT_INPUT_AIRPODS_VOICE_MS} 毫秒说话 → 约 ${VOXT_INPUT_AIRPODS_ZERO_MS} 毫秒零 → 说话`)}</text>
          {/if}
          <rect data-card="withhold" x="370" y="66" width="330" height="152" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="386" y="88" class="label">{t(`WITH HOLD · BLUETOOTH ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz`, `有保持 · 蓝牙 ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz`)}</text>
          <text x="386" y="106" class="detail">{phase >= 3 ? t('recording claims hold → sound on, mic in use', '录音接过保持 → 声音打开，麦克风在用') : t('hold = input stays on, sound off', '保持 = 输入开着，声音关掉')}</text>
          <rect data-hold-bar={phase >= 3 ? 'claimed' : phase >= 2 ? 'on' : 'off'} x="386" y="114" width={phase >= 2 ? 298 : 0} height="16" fill="var(--accent)" opacity={phase >= 3 ? 0.55 : phase >= 2 ? 0.35 : 0} />
          {#if phase >= 2}
            <text x="386" y="146" class="detail">{t(`dictation asks ${VOXT_INPUT_HOLD_DICTATION_S} s · demo draws ${VOXT_INPUT_DEMO_HOLD_S} s`, `听写要 ${VOXT_INPUT_HOLD_DICTATION_S} 秒 · 图上画 ${VOXT_INPUT_DEMO_HOLD_S} 秒`)}</text>
            <text x="386" y="164" class="detail">{phase >= 3 ? t('reads input directly · no engine starts', '直接读输入 · 不用起引擎') : t('device running · no audio read · mic not in use', '设备继续跑 · 不读声音 · 麦克风没在用')}</text>
          {/if}
          {#if phase >= 3}
            <rect data-next-rec="yes" x="386" y="172" width="298" height="14" fill="var(--accent)" opacity="0.55" />
            <text x="386" y="204" class="detail">{t('voice from start → speech, no zeros', '开头就是说话 → 接着说话，没有零')}</text>
          {/if}
          <rect data-card="rule" x="20" y="226" width="680" height="64" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="248" class="detail">{t(`input rate ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz (${VOXT_INPUT_HOLD_MIN_HZ.toLocaleString('en-US')} samples/s)`, `输入采样率 ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz（每秒 ${VOXT_INPUT_HOLD_MIN_HZ.toLocaleString('en-US')} 个）`)}</text>
          <text x="36" y="272" class="detail">{t('hold ends: time runs out · input error · sleep · helper exit', '保持结束：时间到 · 输入出错 · 睡眠 · helper 退出')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §capture.start · #4909', '出处：helper-protocol.md §capture.start · #4909')}</text>
        {/if}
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
      <LoopProgress ms={lapMs} {lap} x={phone ? (step === 1 || step === 3 ? 315 : 312) : 640} y={phone ? (step === 1 || step === 3 ? H - 34 : 12) : 20} />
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
  .tag { font-size: 11px; }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .mono, .footnote { font-size: 11px; }
    .value { font-size: 11px; }
    .chipTop { font-size: 11px; }
  }
  .viz-svg.dense .title { font-size: 15px; }
  .viz-svg.dense .subtitle, .viz-svg.dense .label, .viz-svg.dense .detail, .viz-svg.dense .mono, .viz-svg.dense .footnote { font-size: 12px; }
  .viz-svg.dense .value, .viz-svg.dense .chipTop, .viz-svg.dense .tag { font-size: 12px; }
</style>
