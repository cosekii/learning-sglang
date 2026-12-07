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
    caption: 'A recording that stops keeps its engine ready. The next recording starts the same engine instead of building a new one.',
    captionZh: '一次录音停下时，引擎准备好留着。下一次录音直接启动同一个引擎，不用重新造一个。',
  }, {
    caption: 'After a stop, a fast Bluetooth input can stay on with its sound off. The next recording then does not open with silence.',
    captionZh: '停下以后，快的蓝牙输入可以留着，但声音关掉。下一次录音开头就不会是一段安静。',
  }, {
    caption: 'If the input goes silent, a watchdog rebuilds it twice. A third silence ends the recording; a lost device moves to the next one.',
    captionZh: '输入没声音时，看门狗会重建两次。第三次还没声音就结束录音；设备被拔掉就换下一个。',
  }];

  const ariaLabels = [{
    en: 'The requested order lists a USB microphone and AirPods, then the default input. The helper tries each in turn: the USB microphone answers first, so it is the chosen input, and the fallback fields stay empty. A timeline starts at the request; capture.started and the first audio arrive 200 to 400 milliseconds later, and the overlay shows Starting the microphone past 0.4 seconds. If no input starts at all, the answer is device_unavailable.',
    zh: '请求的顺序里列出 USB 麦克风和 AirPods，最后是默认输入。helper 依次试：USB 麦克风先回应，所以选它，回退字段空着。时间线从请求开始；capture.started 和第一段声音在 200 到 400 毫秒后到达，超过 0.4 秒浮窗显示「正在启动麦克风」。一个输入都起不来时，回答是 device_unavailable。',
  }, {
    en: 'A recording stops; its engine is left stopped and prepared, and the input is closed so the microphone light is off. The next recording on the same input starts that engine in about 280 milliseconds. A new engine takes 370 to 450 milliseconds, and a configuration change drops the prepared one.',
    zh: '一次录音停下；引擎停住并保持准备状态，输入关闭，麦克风指示灯灭了。下一次在同一输入录音，启动这个引擎约 280 毫秒。新造一个引擎要 370 到 450 毫秒；配置一变，准备好的引擎就被丢掉。',
  }, {
    en: 'Two AirPods recordings. Without a hold, the first 100 milliseconds are voice and then about half a second of zeros. With a hold, one IOProc keeps the 44.1 kHz input running while every stream is switched off, so the device stays awake but no audio is read and the microphone is not in use. A dictation asks for a 20 second hold; the example draws 15 seconds. The hold ends on expiry, an input failure, sleep or helper exit.',
    zh: '两次 AirPods 录音。没有保持时，开头 100 毫秒是说话声，然后约半秒是零。有保持时，一个 IOProc 让 44.1 kHz 的输入继续跑着，但所有流都关掉，所以设备醒着却没人读声音，麦克风也不在使用中。听写要 20 秒保持；图上画 15 秒。保持会在到期、输入出错、睡眠或 helper 退出时结束。',
  }, {
    en: 'The input goes silent. After 1.2 seconds the watchdog rebuilds the engine; a second silent engine moves to the default input; a third silence ends the job, with device_unavailable when no audio ever came, else the recording so far with reason noCallback. Separately, a device that goes away moves to the next connected device in the list, else the default, and if none starts the recording ends with reason deviceLost. A recording that follows the default input follows a new default.',
    zh: '输入没声音了。1.2 秒后看门狗重建引擎；第二个引擎还没声音就换到默认输入；第三次还没声音就结束任务：从头就没有声音是 device_unavailable，否则交回已有的录音，原因是 noCallback。另一条路是设备消失：换列表里下一个连着的设备，再不行换默认；都起不来就以 deviceLost 结束。跟着默认输入录音的，会跟着新的默认走。',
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
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [560, 470, 520, 560] : [380, 330, 360, 400])[step]);

  const PHASE_COUNTS = [4, 4, 5, 5];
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
  const silent = $derived(step === 3 ? phase : 0);
  const lost = $derived(step === 3 && phase >= 4);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)} data-chosen={chosen} data-first-audio={firstAudio} data-engine={engine} data-hold={hold ? 'on' : 'off'} data-silent={silent} data-lost={lost ? 'yes' : 'no'}>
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
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('THE ENGINE STAYS READY', '引擎留着准备好')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('stop closes the input, not the engine', '停的是输入，不是引擎')}</text>
        <rect data-engine-card={engine} x={phone ? 14 : 34} y="78" width={phone ? 272 : 300} height="82" rx="9" fill="var(--bg)" stroke={engine === 'ready' ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 48} y="102" class="label">{t('AFTER A STOP', '停下以后')}</text>
        <text x={phone ? 26 : 48} y="128" class="detail">{engine === 'ready' ? t('engine stopped and prepared', '引擎停住并保持准备') : t('engine runs the recording', '引擎还在录音')}</text>
        <text x={phone ? 26 : 48} y="150" class="detail">{t('input closed · mic light off', '输入关闭 · 麦克风灯灭')}</text>
        <rect x={phone ? 14 : 366} y="78" width={phone ? 272 : 320} height="82" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 26 : 382} y="102" class="label">{t('NEXT RECORDING', '下一次录音')}</text>
        <text x={phone ? 26 : 382} y="128" class="detail">{t('same input, same binding → same engine', '同一输入、同样绑定 → 同一个引擎')}</text>
        <text x={phone ? 26 : 382} y="150" class="detail">{t('a configuration change drops it', '配置一变就丢掉')}</text>
        <text x={phone ? 14 : 34} y="200" class="label">{t('START THE SAME ENGINE vs A NEW ONE', '启动同一引擎 vs 新造一个')}</text>
        <text x={phone ? 26 : 48} y="230" class="detail">{t('stopped engine', '停住的引擎')}</text>
        <rect x={phone ? 26 : 150} y="216" width={phone ? (engine === 'ready' ? 120 : 0) : (engine === 'ready' ? 160 : 0)} height="20" fill="var(--accent)" />
        {#if engine === 'ready'}<text x={phone ? 158 : 322} y="231" class="mono">{VOXT_INPUT_REUSED_ENGINE_MS} ms</text>{/if}
        <text x={phone ? 26 : 48} y="268" class="detail">{t('new engine', '新造引擎')}</text>
        <rect x={phone ? 26 : 150} y="254" width={phone ? 190 : 252} height="20" fill="var(--gen)" opacity={phase >= 3 ? 1 : 0.25} />
        {#if phase >= 3}<text x={phone ? 26 : 408} y="269" class="mono">{VOXT_INPUT_NEW_ENGINE_MIN_MS}–{VOXT_INPUT_NEW_ENGINE_MAX_MS} ms</text>{/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('reused engine ≈ 280 ms; new 370–450 ms', '复用引擎约 280 毫秒；新造 370–450 毫秒') : t('Source: helper-protocol.md §capture.start (engine reuse is about 280 ms against 370–450 ms).', '出处：helper-protocol.md §capture.start（复用引擎约 280 毫秒，新造 370–450 毫秒）。')}</text>
        {#if phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §capture.start', '出处：helper-protocol.md §capture.start')}</text>{/if}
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
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('NO AUDIO, OR NO DEVICE', '没声音，或者设备没了')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t(`watchdog ${VOXT_INPUT_WATCHDOG_MS} ms · follow the default`, `看门狗 ${VOXT_INPUT_WATCHDOG_MS} 毫秒 · 跟着默认走`)}</text>
        <text x={phone ? 14 : 34} y="88" class="label">{t('INPUT GIVES NO AUDIO', '输入没有声音')}</text>
        <rect data-try="1" x={phone ? 14 : 34} y="102" width={phone ? 84 : 200} height="34" rx="7" fill="var(--bg)" stroke={silent >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 22 : 46} y="124" class="detail">{t('rebuild #1', '重建 1')}</text>
        <rect data-try="2" x={phone ? 106 : 242} y="102" width={phone ? 84 : 200} height="34" rx="7" fill="var(--bg)" stroke={silent >= 2 ? 'var(--gen)' : 'var(--line)'} />
        <text x={phone ? 114 : 254} y="124" class="detail">{t('rebuild #2 → default', '重建 2 → 默认')}</text>
        <rect data-try="3" x={phone ? 198 : 450} y="102" width={phone ? 88 : 200} height="34" rx="7" fill="var(--bg)" stroke={silent >= 3 ? 'var(--eos)' : 'var(--line)'} />
        <text x={phone ? 206 : 462} y="124" class="detail">{t('third → end', '第三次 → 结束')}</text>
        {#if phase >= 1}
          <text x={phone ? 14 : 34} y="160" class="detail">{t(`${VOXT_INPUT_WATCHDOG_MS} ms with no audio starts a rebuild`, `没有声音 ${VOXT_INPUT_WATCHDOG_MS} 毫秒就开始重建`)}</text>
        {/if}
        {#if phase >= 3}
          <text data-end-reason x={phone ? 14 : 34} y="182" class="detail">{t('end: device_unavailable if no audio ever came, else noCallback', '结束：一直没有声音是 device_unavailable，否则 noCallback')}</text>
        {/if}
        <text x={phone ? 14 : 34} y="222" class="label">{t('DEVICE GOES AWAY', '设备消失')}</text>
        <rect x={phone ? 14 : 34} y="236" width={phone ? 84 : 200} height="34" rx="7" fill="var(--bg)" stroke={lost ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 22 : 46} y="258" class="detail">{t('next in list', '列表里下一个')}</text>
        <rect x={phone ? 106 : 242} y="236" width={phone ? 84 : 200} height="34" rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 114 : 254} y="258" class="detail">{t('else default', '否则默认')}</text>
        <rect x={phone ? 198 : 450} y="236" width={phone ? 88 : 200} height="34" rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 206 : 462} y="258" class="detail">{phone ? t('else end', '否则结束') : t('else end: deviceLost', '否则结束：deviceLost')}</text>
        <text x={phone ? 14 : 34} y="300" class="label">{t('TWO RULES TO KEEP', '记住两条')}</text>
        <text x={phone ? 14 : 34} y="322" class="detail">{t('default input: follow a new default', '默认输入：跟着新的默认走')}</text>
        <text x={phone ? 14 : 34} y="344" class="detail">{t('chosen input: stay while it is connected', '选定输入：连着就一直用它')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('three silences end the job', '连续三次没声音就结束') : t('Source: helper-protocol.md §capture.start; the three-silence path ends the job.', '出处：helper-protocol.md §capture.start；连续三次没声音就结束任务。')}</text>
        {#if phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §capture.start', '出处：helper-protocol.md §capture.start')}</text>{/if}
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? H - 70 : 20} />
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
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .mono, .footnote { font-size: 11px; }
  }
</style>
