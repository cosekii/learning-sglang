<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_MUTE_START_CUE_MAX_MS,
    VOXT_MUTE_CUE_MARGIN_MS,
    VOXT_MUTE_STOP_CUE_MAX_MS,
    VOXT_MUTE_NOTE_MS,
    VOXT_MUTE_CALL_TIMEOUT_MS,
    VOXT_MUTE_SETTLE_MS,
    VOXT_MUTE_DEMO_AUDIBLE_MS,
    VOXT_MUTE_DEMO_WAIT_MS,
    VOXT_MUTE_DEMO_DEVICE_A,
    VOXT_MUTE_DEMO_DEVICE_B,
    VOXT_MUTE_DEMO_PID,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: "Speakers play a video; the microphone hears it and the recognizer writes it down. One switch mutes the Mac's default output while you record.",
    captionZh: '扬声器放视频，麦克风也会听到，识别就把这些声音写成字。一个开关在录音时把 Mac 默认输出静音。',
  }, {
    caption: 'The mute waits for the start sound, then mutes. On stop it unmutes first, then plays the stop sound.',
    captionZh: '静音会等开始音先播出来。停止时先恢复声音，再播结束音。',
  }, {
    caption: 'Go decides; the helper mutes and writes the claim to a journal first. If either dies, the next helper reads the journal and unmutes.',
    captionZh: 'Go 做决定，helper 动手，静音前先写一张认领条。谁死了，下一个 helper 读到它就恢复声音。',
  }, {
    caption: 'A new default output is taken and the old one given back. If you unmute, it stays yours; a sleeping Mac gets its sound back.',
    captionZh: '换了默认输出，就交回旧的、接管新的。你自己取消静音，这次录音不再碰它；Mac 睡前 helper 先恢复。',
  }, {
    caption: 'Some outputs have no mute to set, and an old helper has no mute method. The recording goes on and the pill says so for 3 s.',
    captionZh: '有些输出没有能设的静音，旧的 helper 也没这个办法。录音照常继续，浮窗说一句，3 秒后消失。',
  }];

  const ariaLabels = [{
    en: "Without the switch, the speakers' video reaches the microphone and the recognizer writes the video's words too. With the switch, Voxt mutes the Mac's default output while a recording runs, so the recognizer writes only the voice. Only the mute property of the default device changes; no sound is read, and no permission is needed.",
    zh: '不开开关时，扬声器里的视频会进到麦克风，识别把视频里的话也写下来。开了开关，Voxt 在录音时把 Mac 默认输出静音，识别只写人声。只改默认设备的静音属性，不读取任何声音，也不需要权限。',
  }, {
    en: 'The start sound plays first so you can hear it. The mute waits for its audible part plus 150 milliseconds, at most one second, then mutes. When the recording stops, the output comes back first and the stop sound plays, waiting at most 300 milliseconds for the sound to return. Microphone capture does not wait for the cue.',
    zh: '开始音先播出来，让你听得见。静音会等它的可听部分加上 150 毫秒再动手，最多等 1 秒。录音停止时先恢复声音，再播结束音，最多等 300 毫秒让声音回来。麦克风采集不等提示音。',
  }, {
    en: 'Go decides when to mute; the helper does it. Before muting, the helper writes the claim to a journal file named after its process id. If the app goes away, the helper is still alive and unmutes its own claim. If the helper dies too, the file stays, and the next helper makes its first job the recovery: it unmutes a dead helper\'s claim if the device is still muted, and leaves a running helper alone.',
    zh: 'Go 决定什么时候静音，helper 动手。静音之前，helper 先把认领条写进一个以进程号命名的 journal 文件。应用没了，helper 还活着，它自己撤销这张认领条。helper 也死了，文件就留着，下一个 helper 第一件事就是恢复：设备还静音才取消，仍在运行的 helper 不碰。',
  }, {
    en: 'While a session records, the claim follows the default output. A new default means giving the old device back and taking the new one, found by its UID. If the user unmutes, the device is theirs for the rest of the recording: it is not muted again, not touched at the end, and no other device is taken. Before the Mac sleeps, the helper gives every claim back and tells the app, and the recording keeps the output as it is.',
    zh: '一次录音期间，认领条跟着默认输出走。换了默认设备，就交回旧的、接管新的，设备按 UID 找。用户自己取消静音，这台设备在这次录音里就归他：不再静音，结束时也不碰，也不再换别的设备。Mac 睡前，helper 把每张认领条都交回并告诉应用，这次录音之后声音保持原样。',
  }, {
    en: 'An output that has no mute the helper can set, or an old helper without the output methods, leaves the recording as it is. The recording never stops and the pill shows, on the live-text line, that this output device could not be muted for 3 seconds. The device is logged by its number, not its name. A try page shows no pill.',
    zh: '输出设备没有 helper 能设的静音，或者 helper 太旧没有这些方法，录音就照原样继续。录音不会因此停下，浮窗在实时文字那一行说「这个输出设备不能静音」3 秒。日志只记设备的编号，不记名字。试一试的页面不显示浮窗。',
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
  const H = $derived((phone ? [540, 520, 560, 620, 560] : [360, 420, 430, 430, 380])[step]);

  const PHASE_COUNTS = [3, 4, 4, 4, 3];
  const PHASE_MS = 1500;
  const REST_MS = 2600;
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

  const cursorX = $derived([150, 205, 380, 560][phase] ?? 150);
  const phoneCursorY = $derived([103, 145, 187, 229][phase] ?? 103);
  const claim = $derived(['A', 'B', 'yielded', 'none'][phase] ?? 'A');
  const journal = $derived(['none', 'written', 'app-gone', 'helper-gone'][phase] ?? 'none');
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}
      data-step0-waves={step === 0 ? (phase >= 1 ? 'on' : 'off') : 'n/a'}
      data-step0-muted={step === 0 && phase >= 2 ? 'on' : 'n/a'}
      data-step1-mute={step === 1 ? (phase >= 1 ? 'on' : 'off') : 'n/a'}
      data-step1-unmute={step === 1 && phase >= 3 ? 'yes' : 'n/a'}
      data-step2-journal={step === 2 ? journal : 'n/a'}
      data-step3-claim={step === 3 ? claim : 'n/a'}
      data-step4-note={step === 4 ? (phase === 1 ? 'on' : phase >= 2 ? 'gone' : 'off') : 'n/a'}>
      <defs>
        <marker id="smArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
        <marker id="smArrowLine" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--line)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHAT THE MICROPHONE HEARS', '麦克风听见了什么')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('without / with the output muted', '不静音 / 静音')}</text>

        <!-- left: switch off -->
        <rect x={phone ? 12 : 24} y="76" width={phone ? 276 : 328} height={phone ? 196 : 252} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 24 : 38} y={phone ? 96 : 98} class="boxtitle">{t('SWITCH OFF', '开关关着')}</text>
        <rect x={phone ? 24 : 38} y={phone ? 104 : 110} width={phone ? 120 : 140} height={phone ? 44 : 50} rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 34 : 48} y={phone ? 122 : 128} class="boxtitle">{t('SPEAKER', '扬声器')}</text>
        <text x={phone ? 34 : 48} y={phone ? 140 : 148} class="mono">{t('a video plays', '放着视频')}</text>
        {#if phase >= 1}
          <path d={`M ${phone ? 170 : 208},${phone ? 118 : 128} A 8,8 0 0 1 ${phone ? 170 : 208},${phone ? 134 : 144}`} fill="none" stroke="var(--gen)" stroke-width="1.5" />
          <path d={`M ${phone ? 170 : 208},${phone ? 112 : 122} A 14,14 0 0 1 ${phone ? 170 : 208},${phone ? 140 : 150}`} fill="none" stroke="var(--gen)" stroke-width="1.5" />
          <path d={`M ${phone ? 170 : 208},${phone ? 106 : 116} A 20,20 0 0 1 ${phone ? 170 : 208},${phone ? 146 : 156}`} fill="none" stroke="var(--gen)" stroke-width="1.5" />
        {/if}
        <line x1={phone ? 84 : 108} y1={phone ? 148 : 160} x2={phone ? 84 : 108} y2={phone ? 156 : 176} stroke="var(--line)" stroke-width="1.5" marker-end="url(#smArrowLine)" />
        <rect x={phone ? 24 : 38} y={phone ? 156 : 176} width={phone ? 120 : 140} height={phone ? 44 : 50} rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 34 : 48} y={phone ? 174 : 194} class="boxtitle">{t('MICROPHONE', '麦克风')}</text>
        <text x={phone ? 34 : 48} y={phone ? 192 : 214} class="mono">{t('hears the room', '收进房间的声音')}</text>
        <rect x={phone ? 24 : 38} y={phone ? 208 : 242} width={phone ? 252 : 300} height={phone ? 54 : 64} rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 34 : 50} y={phone ? 225 : 260} class="boxtitle">{t('RECOGNIZER WRITES', '识别写成文字')}</text>
        {#if phase >= 1}
          <text x={phone ? 34 : 50} y={phone ? 244 : 280} class="mono" fill="var(--gen)">{t('the room and the video', '房间和视频都写')}</text>
          <text x={phone ? 34 : 50} y={phone ? 259 : 298} class="mono" fill="var(--gen)">{t("the video's words too", '视频里的话也在')}</text>
        {:else}
          <text x={phone ? 34 : 50} y={phone ? 250 : 285} class="mono" fill="var(--muted)">…</text>
        {/if}

        <!-- right: switch on -->
        <rect x={phone ? 12 : 368} y={phone ? 288 : 76} width={phone ? 276 : 328} height={phone ? 196 : 252} rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 24 : 382} y={phone ? 308 : 98} class="boxtitle">{t('SWITCH ON', '开关打开')}</text>
        <rect x={phone ? 24 : 382} y={phone ? 316 : 110} width={phone ? 120 : 140} height={phone ? 44 : 50} rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 34 : 392} y={phone ? 334 : 128} class="boxtitle">{t('SPEAKER', '扬声器')}</text>
        <text x={phone ? 34 : 392} y={phone ? 352 : 148} class="mono">{t('a video plays', '放着视频')}</text>
        {#if phase >= 2}
          <text x={phone ? 170 : 208} y={phone ? 132 : 142} text-anchor="middle" class="mono" fill="var(--muted)">{t('muted', '静音')}</text>
          <path d={`M ${phone ? 162 : 200},${phone ? 112 : 122} L ${phone ? 178 : 216},${phone ? 128 : 138}`} stroke="var(--muted)" stroke-width="1.5" />
          <path d={`M ${phone ? 178 : 216},${phone ? 112 : 122} L ${phone ? 162 : 200},${phone ? 128 : 138}`} stroke="var(--muted)" stroke-width="1.5" />
        {/if}
        <line x1={phone ? 84 : 452} y1={phone ? 360 : 160} x2={phone ? 84 : 452} y2={phone ? 368 : 176} stroke="var(--line)" stroke-width="1.5" marker-end="url(#smArrowLine)" />
        <rect x={phone ? 24 : 382} y={phone ? 368 : 176} width={phone ? 120 : 140} height={phone ? 44 : 50} rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 34 : 392} y={phone ? 386 : 194} class="boxtitle">{t('MICROPHONE', '麦克风')}</text>
        <text x={phone ? 34 : 392} y={phone ? 404 : 214} class="mono">{t('your voice only', '只有你的声音')}</text>
        <rect x={phone ? 24 : 382} y={phone ? 420 : 242} width={phone ? 252 : 300} height={phone ? 54 : 64} rx="7" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 34 : 394} y={phone ? 437 : 260} class="boxtitle">{t('RECOGNIZER WRITES', '识别写成文字')}</text>
        {#if phase >= 2}
          <text x={phone ? 34 : 394} y={phone ? 456 : 285} class="mono" fill="var(--accent)">{t('only your voice', '只有你的声音')}</text>
        {:else}
          <text x={phone ? 34 : 394} y={phone ? 462 : 285} class="mono" fill="var(--muted)">…</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t("only the default output's mute changes", '只改默认输出的静音')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('no sound is read, no permission needed', '不读声音，也不需要权限')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t("only the default output's mute changes · no sound is read · no permission needed", '只改默认输出的静音 · 不读声音 · 不需要权限')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('SOUND FIRST, THEN MUTE', '先播声音，再静音')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t(`wait ≤ ${VOXT_MUTE_START_CUE_MAX_MS} ms · stop cue ≤ ${VOXT_MUTE_STOP_CUE_MAX_MS} ms`, `最多等 ${VOXT_MUTE_START_CUE_MAX_MS} 毫秒 · 结束音最多等 ${VOXT_MUTE_STOP_CUE_MAX_MS} 毫秒`)}</text>

        {#if !phone}
          <rect x="24" y="82" width="10" height="10" rx="2" fill="var(--gen)" />
          <text x="40" y="91" class="detail">{t('sound playing', '声音在放')}</text>
          <rect x="140" y="82" width="10" height="10" rx="2" fill="var(--accent)" />
          <text x="156" y="91" class="detail">{t('output muted', '输出静音')}</text>

          <text x="24" y="126" class="rowlabel">{t('start sound', '开始音')}</text>
          <rect x="150" y="112" width="40" height="20" rx="3" fill="var(--gen)" />
          <text x="150" y="106" class="detail">{t(`${VOXT_MUTE_DEMO_AUDIBLE_MS} ms audible`, `可听 ${VOXT_MUTE_DEMO_AUDIBLE_MS} 毫秒`)}</text>
          {#if phase >= 1}
            <rect x="190" y="112" width="15" height="20" rx="3" fill="var(--gen)" opacity="0.35" />
            <text x="196" y="150" class="detail">{t(`+${VOXT_MUTE_CUE_MARGIN_MS} ms`, `+${VOXT_MUTE_CUE_MARGIN_MS} 毫秒`)}</text>
            <rect x="205" y="180" width="350" height="24" rx="4" fill="var(--accent)" />
            <text x="380" y="196" text-anchor="middle" class="tag onbox">{t('MUTED', '静音')}</text>
            <text x="211" y="172" class="detail" fill="var(--accent)">{t('mute on', '开始静音')}</text>
          {/if}
          <text x="24" y="196" class="rowlabel">{t('output', '输出')}</text>
          {#if phase >= 2}
            <text x="380" y="172" text-anchor="middle" class="tag">{t('recording', '录音中')}</text>
          {/if}
          {#if phase >= 3}
            <line x1="560" y1="158" x2="560" y2="180" stroke="var(--accent)" stroke-width="1.5" />
            <text x="556" y="152" text-anchor="end" class="detail" fill="var(--accent)">{t('unmute', '恢复声音')}</text>
            <rect x="560" y="238" width="30" height="20" rx="3" fill="var(--gen)" />
            <text x="24" y="252" class="rowlabel">{t('stop sound', '结束音')}</text>
            <text x="560" y="276" class="detail">{t(`≤ ${VOXT_MUTE_STOP_CUE_MAX_MS} ms`, `≤ ${VOXT_MUTE_STOP_CUE_MAX_MS} 毫秒`)}</text>
            <text x="24" y="312" class="detail">{t('the sound comes back before the stop sound plays', '声音先回来，才播结束音')}</text>
          {/if}
          <line x1={cursorX} y1="100" x2={cursorX} y2="270" stroke="var(--accent)" stroke-width="1" stroke-dasharray="4 3" />
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`at most ${VOXT_MUTE_START_CUE_MAX_MS / 1000} s for the start sound · the microphone does not wait`, `开始音最多等 ${VOXT_MUTE_START_CUE_MAX_MS / 1000} 秒 · 麦克风不等`)}</text>
        {:else}
          <text x="16" y="86" class="rowlabel">{t('start sound', '开始音')}</text>
          <rect x="16" y="94" width="120" height="18" rx="3" fill="var(--gen)" />
          <text x="142" y="108" class="detail">{t(`${VOXT_MUTE_DEMO_AUDIBLE_MS} ms`, `${VOXT_MUTE_DEMO_AUDIBLE_MS} 毫秒`)}</text>
          {#if phase >= 1}
            <text x="16" y="128" class="rowlabel">{t('wait', '等待')}</text>
            <rect x="16" y="136" width="15" height="18" rx="3" fill="var(--gen)" opacity="0.35" />
            <text x="42" y="150" class="detail">{t(`+${VOXT_MUTE_CUE_MARGIN_MS} ms`, `+${VOXT_MUTE_CUE_MARGIN_MS} 毫秒`)}</text>
            <rect x="31" y="178" width="237" height="18" rx="4" fill="var(--accent)" />
            <text x="16" y="170" class="rowlabel">{t('output', '输出')}</text>
            <text x="150" y="192" text-anchor="middle" class="tag onbox">{t('MUTED', '静音')}</text>
          {/if}
          {#if phase >= 2}
            <text x="256" y="170" text-anchor="end" class="detail">{t('recording', '录音中')}</text>
          {/if}
          {#if phase >= 3}
            <text x="16" y="212" class="rowlabel">{t('stop sound', '结束音')}</text>
            <rect x="16" y="220" width="30" height="18" rx="3" fill="var(--gen)" />
            <text x="56" y="234" class="detail">{t(`unmute first, ≤ ${VOXT_MUTE_STOP_CUE_MAX_MS} ms`, `先恢复，≤ ${VOXT_MUTE_STOP_CUE_MAX_MS} 毫秒`)}</text>
          {/if}
          <line x1="12" y1={phoneCursorY} x2="288" y2={phoneCursorY} stroke="var(--accent)" stroke-width="1" stroke-dasharray="4 3" />
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`the mute waits at most ${VOXT_MUTE_START_CUE_MAX_MS / 1000} s`, `静音最多等 ${VOXT_MUTE_START_CUE_MAX_MS / 1000} 秒`)}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the microphone does not wait', '麦克风不等开始音')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHO MUTES, AND HOW IT UNDOES', '谁来静音，怎么撤销')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('a claim, written before the mute', '静音前先写一张认领条')}</text>

        {#if !phone}
          <rect x="24" y="96" width="170" height="66" rx="8" fill="var(--bg)" stroke={phase === 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="40" y="118" class="boxtitle">{t('APP · GO', '应用 · Go')}</text>
          <text x="40" y="140" class="mono">{t('decides when', '决定什么时候')}</text>
          {#if phase === 2}
            <text x="40" y="156" class="detail" fill="var(--eos)">{t('app gone', '应用没了')}</text>
          {/if}
          <rect x="275" y="96" width="170" height="66" rx="8" fill="var(--bg)" stroke={phase === 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="291" y="118" class="boxtitle">{t('HELPER', 'helper')}</text>
          <text x="291" y="140" class="mono">{t('does it', '动手')}</text>
          {#if phase === 3}
            <text x="291" y="156" class="detail" fill="var(--eos)">{t('helper gone', 'helper 没了')}</text>
          {/if}
          <rect x="526" y="96" width="170" height="66" rx="8" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="542" y="118" class="boxtitle">{t('OUTPUT', '输出')}</text>
          <text x="542" y="140" class="mono">{phase >= 3 ? t('unmuted', '已恢复') : t('default device', '默认设备')}</text>
          {#if phase >= 1 && phase < 3}
            <circle cx="676" cy="112" r="5" fill="var(--accent)" />
          {/if}

          <line x1="194" y1="129" x2="275" y2="129" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          <text x="200" y="122" class="detail">{t('Engage', '请静音')}</text>
          <line x1="445" y1="129" x2="526" y2="129" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          <text x="466" y="122" class="detail">{t('mute', '静音')}</text>

          {#if phase >= 1}
            <rect x="275" y="214" width="230" height="62" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--accent)'} />
            <text x="291" y="236" class="boxtitle">{t('JOURNAL', 'journal')}</text>
            <text x="291" y="258" class="mono">output-mute/{VOXT_MUTE_DEMO_PID}.json</text>
            <line x1="360" y1="162" x2="360" y2="214" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
            <text x="366" y="194" class="detail">{t('write first', '先写下来')}</text>
            <text x="480" y="252" class="detail">{t('claim', '认领条')}</text>
          {/if}

          <text x="28" y="300" class="pt">·</text>
          <text x="38" y="300" class="detail" fill={phase === 2 ? 'var(--accent)' : 'var(--muted)'}>{t('1  app gone: the helper unmutes itself', '1  应用没了：helper 自己恢复')}</text>
          <text x="28" y="330" class="pt">·</text>
          <text x="38" y="330" class="detail" fill={phase === 3 ? 'var(--accent)' : 'var(--muted)'}>{t('2  helper gone: the next helper reads the file', '2  helper 没了：下一个读这个文件')}</text>

          {#if phase >= 3}
            <rect x="526" y="214" width="170" height="62" rx="8" fill="var(--bg)" stroke="var(--accent)" />
            <text x="542" y="236" class="boxtitle">{t('NEXT HELPER', '下一个 helper')}</text>
            <text x="542" y="258" class="mono">{t('unmutes, deletes', '恢复，删文件')}</text>
            <line x1="505" y1="245" x2="526" y2="245" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
            <text x="500" y="232" text-anchor="end" class="detail">{t('recover', '恢复')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`each helper call can take ${VOXT_MUTE_CALL_TIMEOUT_MS / 1000} s; a late notice is ignored`, `一次 helper 调用最多 ${VOXT_MUTE_CALL_TIMEOUT_MS / 1000} 秒；迟到的通知不算`)}</text>
        {:else}
          <rect x="12" y="80" width="150" height="56" rx="8" fill="var(--bg)" stroke={phase === 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="24" y="102" class="boxtitle">{t('APP · GO', '应用 · Go')}</text>
          <text x="24" y="122" class="mono">{t('decides when', '决定什么时候')}</text>
          <rect x="12" y="152" width="150" height="56" rx="8" fill="var(--bg)" stroke={phase === 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="24" y="174" class="boxtitle">{t('HELPER', 'helper')}</text>
          <text x="24" y="194" class="mono">{phase === 3 ? t('gone', '没了') : t('does it', '动手')}</text>
          <rect x="12" y="224" width="150" height="56" rx="8" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="246" class="boxtitle">{t('OUTPUT', '输出')}</text>
          <text x="24" y="266" class="mono">{phase >= 3 ? t('unmuted', '已恢复') : t('default', '默认设备')}</text>
          <line x1="87" y1="136" x2="87" y2="152" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          <line x1="87" y1="208" x2="87" y2="224" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          <text x="96" y="146" class="tag">{t('Engage / mute', '请静音 / 静音')}</text>

          {#if phase >= 1}
            <rect x="178" y="152" width="110" height="56" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--accent)'} />
            <text x="188" y="170" class="boxtitle">{t('JOURNAL', 'journal')}</text>
            <text x="188" y="187" class="mono">output-mute/</text>
            <text x="188" y="203" class="mono">{VOXT_MUTE_DEMO_PID}.json</text>
            <line x1="162" y1="180" x2="178" y2="180" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          {/if}
          {#if phase >= 3}
            <rect x="178" y="224" width="110" height="56" rx="8" fill="var(--bg)" stroke="var(--accent)" />
            <text x="188" y="246" class="boxtitle">{t('NEXT HELPER', '下一个')}</text>
            <text x="188" y="266" class="mono">{t('unmutes', '恢复声音')}</text>
            <line x1="233" y1="208" x2="233" y2="224" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          {/if}

          <text x="16" y="306" class="pt">·</text>
          <text x="26" y="306" class="detail" fill={phase === 2 ? 'var(--accent)' : 'var(--muted)'}>{t('app gone: the helper unmutes itself', '应用没了：helper 自己恢复')}</text>
          <text x="16" y="332" class="pt">·</text>
          <text x="26" y="332" class="detail" fill={phase === 3 ? 'var(--accent)' : 'var(--muted)'}>{t('helper gone: the next reads the file', 'helper 没了：下一个读文件')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`each call ≤ ${VOXT_MUTE_CALL_TIMEOUT_MS / 1000} s`, `一次调用 ≤ ${VOXT_MUTE_CALL_TIMEOUT_MS / 1000} 秒`)}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a late notice is ignored', '迟到的通知不算')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('THE CLAIM FOLLOWS THE OUTPUT', '认领条跟着输出走')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('device changes, your unmute, sleep', '换设备、你取消静音、睡眠')}</text>

        {#if !phone}
          <rect x="32" y="110" width="220" height="64" rx="8" fill="var(--bg)" stroke={claim === 'A' ? 'var(--accent)' : 'var(--line)'} />
          <text x="48" y="134" class="boxtitle">{t('OUTPUT A', '输出 A')}</text>
          <text x="48" y="156" class="mono">{VOXT_MUTE_DEMO_DEVICE_A}</text>
          <rect x="468" y="110" width="220" height="64" rx="8" fill="var(--bg)" stroke={claim === 'B' || claim === 'yielded' ? 'var(--accent)' : 'var(--line)'} />
          <text x="484" y="134" class="boxtitle">{t('OUTPUT B', '输出 B')}</text>
          <text x="484" y="156" class="mono">{VOXT_MUTE_DEMO_DEVICE_B}</text>
          <line x1="252" y1="142" x2="468" y2="142" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end="url(#smArrow)" />
          <text x="360" y="134" text-anchor="middle" class="detail">{t('default changes', '默认换了')}</text>

          {#if claim === 'A' || claim === 'B'}
            <rect x={claim === 'A' ? 94 : 530} y="182" width="96" height="24" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={claim === 'A' ? 142 : 578} y="198" text-anchor="middle" class="detail" fill="var(--accent)">{t('claim', '认领条')}</text>
          {:else if claim === 'yielded'}
            <rect x="530" y="182" width="96" height="24" rx="12" fill="var(--bg)" stroke="var(--eos)" />
            <text x="578" y="198" text-anchor="middle" class="detail" fill="var(--eos)">{t('yours', '归你')}</text>
          {:else}
            <text x="360" y="198" text-anchor="middle" class="detail" fill="var(--muted)">{t('Mac asleep · every claim back', 'Mac 睡了 · 认领条全交回')}</text>
          {/if}

          <text x="28" y="266" class="pt">·</text>
          <text x="38" y="266" class="detail" fill={phase === 0 ? 'var(--accent)' : 'var(--muted)'}>{t('a device you already muted is never claimed', '你已经静音的设备，不会被接管')}</text>
          <text x="28" y="296" class="pt">·</text>
          <text x="38" y="296" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--muted)'}>{t('a new default: the old is given back, the new taken', '换默认：交回旧的，接管新的')}</text>
          <text x="28" y="326" class="pt">·</text>
          <text x="38" y="326" class="detail" fill={phase === 2 ? 'var(--accent)' : 'var(--muted)'}>{t('you unmuted: it stays yours, no other device taken', '你取消静音：归你，不再换设备')}</text>
          <text x="28" y="356" class="pt">·</text>
          <text x="38" y="356" class="detail" fill={phase === 3 ? 'var(--accent)' : 'var(--muted)'}>{t('the Mac sleeps: the helper gives every claim back', 'Mac 睡前：helper 把认领条都交回')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('devices are found by UID, not by a number that can be reused', '设备按 UID 找，不按会重复的编号')}</text>
        {:else}
          <rect x="12" y="90" width="276" height="64" rx="8" fill="var(--bg)" stroke={claim === 'A' ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="112" class="boxtitle">{t('OUTPUT A', '输出 A')}</text>
          <text x="24" y="134" class="mono">{VOXT_MUTE_DEMO_DEVICE_A}</text>
          <rect x="12" y="170" width="276" height="64" rx="8" fill="var(--bg)" stroke={claim === 'B' || claim === 'yielded' ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="192" class="boxtitle">{t('OUTPUT B', '输出 B')}</text>
          <text x="24" y="214" class="mono">{VOXT_MUTE_DEMO_DEVICE_B}</text>
          <line x1="150" y1="154" x2="150" y2="170" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end="url(#smArrow)" />
          <text x="160" y="166" class="tag">{t('default changes', '默认换了')}</text>

          {#if claim === 'A'}
            <rect x="170" y="104" width="84" height="22" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="212" y="119" text-anchor="middle" class="tag strong">{t('claim', '认领条')}</text>
          {:else if claim === 'B'}
            <rect x="170" y="184" width="84" height="22" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="212" y="199" text-anchor="middle" class="tag strong">{t('claim', '认领条')}</text>
          {:else if claim === 'yielded'}
            <rect x="170" y="184" width="84" height="22" rx="11" fill="var(--bg)" stroke="var(--eos)" />
            <text x="212" y="199" text-anchor="middle" class="tag strong" fill="var(--eos)">{t('yours', '归你')}</text>
          {:else}
            <text x="150" y="260" text-anchor="middle" class="detail">{t('Mac asleep · all claims back', 'Mac 睡了 · 全交回')}</text>
          {/if}
          <text x="16" y="334" class="pt">·</text>
          <text x="26" y="334" class="detail" fill={phase === 0 ? 'var(--accent)' : 'var(--muted)'}>{t('a muted device is never claimed', '已静音的设备不接管')}</text>
          <text x="16" y="364" class="pt">·</text>
          <text x="26" y="364" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--muted)'}>{t('new default: old back, new taken', '换默认：旧的还，新的接')}</text>
          <text x="16" y="394" class="pt">·</text>
          <text x="26" y="394" class="detail" fill={phase === 2 ? 'var(--accent)' : 'var(--muted)'}>{t('you unmuted: no other device', '你取消静音：不再换设备')}</text>
          <text x="16" y="424" class="pt">·</text>
          <text x="26" y="424" class="detail" fill={phase === 3 ? 'var(--accent)' : 'var(--muted)'}>{t('sleep: every claim goes back', '睡前：认领条全交回')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('devices are found by UID', '设备按 UID 找')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('not by a number that can be reused', '不按会重复的编号')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHEN IT CANNOT MUTE', '不能静音的时候')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('the recording goes on; the pill says so', '录音继续，浮窗说一句')}</text>

        <rect x={phone ? 12 : 24} y={phone ? 76 : 96} width={phone ? 276 : 270} height={phone ? 88 : 96} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 24 : 40} y={phone ? 98 : 118} class="boxtitle">{t('OUTPUT DEVICE', '输出设备')}</text>
        <text x={phone ? 24 : 40} y={phone ? 122 : 142} class="mono">{t('no mute it can set,', '没有能设的静音，')}</text>
        <text x={phone ? 24 : 40} y={phone ? 142 : 162} class="mono">{t('or an older helper', '或者 helper 太旧')}</text>

        <rect x={phone ? 12 : 340} y={phone ? 196 : 90} width={phone ? 276 : 356} height={phone ? 96 : 80} rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 24 : 356} y={phone ? 218 : 112} class="boxtitle">{t('PILL · LIVE TEXT LINE', '浮窗 · 实时文字那行')}</text>
        {#if phase >= 1}
          {#if phone}
            <text x="24" y="242" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--muted)'}>{t('This output device', '这个输出设备')}</text>
            <text x="24" y="262" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--muted)'}>{t('cannot be muted.', '不能静音，')}</text>
            <text x="24" y="282" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--muted)'}>{t('Recording continues.', '录音照常继续。')}</text>
          {:else}
            <text x="356" y="140" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--muted)'}>{t('This output device cannot be muted.', '这个输出设备不能静音，')}</text>
            <text x="356" y="160" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--muted)'}>{t('Recording continues.', '录音照常继续。')}</text>
          {/if}
          <text x={phone ? 268 : 676} y={phone ? 218 : 112} text-anchor="end" class="tag">{phase === 1 ? `${VOXT_MUTE_NOTE_MS / 1000} s` : t('cleared', '已消失')}</text>
        {:else}
          <text x={phone ? 24 : 356} y={phone ? 246 : 148} class="mono" fill="var(--muted)">…</text>
        {/if}

        <rect x={phone ? 12 : 24} y={phone ? 316 : 220} width={phone ? 276 : 270} height={phone ? 56 : 64} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 24 : 40} y={phone ? 338 : 242} class="boxtitle">{t('MICROPHONE', '麦克风')}</text>
        <text x={phone ? 24 : 40} y={phone ? 360 : 264} class="mono" fill="var(--accent)">{t('still recording', '还在录音')}</text>

        {#if !phone}
          <text x="24" y="312" class="detail">{t('a mute that fails never stops the recording', '静音失败不会让录音停下')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t("a try page shows no pill · the log keeps the device's number, not its name", '试一试页面不显示浮窗 · 日志记设备编号，不记名字')}</text>
        {:else}
          <text x="16" y="404" class="pt">·</text>
          <text x="26" y="404" class="detail">{t('a mute that fails never stops the recording', '静音失败不会让录音停下')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('a try page shows no pill', '试一试页面不显示浮窗')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t("the log keeps the device's number, not its name", '日志记设备编号，不记名字')}</text>
        {/if}
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? W - 80 : 640} y={phone ? 56 : 20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .viz { position: relative; }
  .title { font-size: 15px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 12px; font-weight: 600; fill: var(--accent); }
  .detail { font-size: 11px; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .tag { font-size: 10.5px; }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .detail, .mono, .footnote { font-size: 11px; }
  }
</style>
