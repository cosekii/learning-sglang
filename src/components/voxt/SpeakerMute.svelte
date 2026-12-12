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
    VOXT_MUTE_DEMO_AUDIBLE_MS,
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
    caption: 'The mute waits for the start sound, then mutes. On stop the output and a 300 ms timer race to play the stop sound.',
    captionZh: '静音会等开始音先播出来。停止时输出和 300 毫秒计时抢着播结束音，谁先到谁播。',
  }, {
    caption: "Go decides; the helper writes the claim to a journal before it mutes. A live helper undoes its own claim; the next helper recovers a dead one's.",
    captionZh: 'Go 做决定，helper 动手，静音前先写一张认领条。helper 还活着就自己撤销；死了才由下一个 helper 恢复。',
  }, {
    caption: 'A new default output is taken and the old one given back. If you unmute, it stays yours; a sleeping Mac gets its sound back.',
    captionZh: '换了默认输出，就交回旧的、接管新的。你自己取消静音，这次录音不再碰它；Mac 睡前 helper 先恢复。',
  }, {
    caption: 'An old helper, or a call that times out, leaves the recording as it is. A missing or refused mute, or an unwritable journal, shows the note for 3 s.',
    captionZh: 'helper 太旧，或者一次调用超时，录音都照原样继续，不显示提示。静音缺失、被拒绝，或 journal 写不进去，显示 3 秒提示。',
  }, {
    caption: 'Stopping, cancelling, failing, or turning the switch off all give the output back at once. Only a normal stop then plays the stop sound.',
    captionZh: '停止、取消、出错，或者在设置里关掉开关，都立即恢复输出。只有正常停止才再播结束音。',
  }];

  const ariaLabels = [{
    en: "Without the switch, the speakers' video reaches the microphone and the recognizer writes the video's words too. With the switch, Voxt mutes the Mac's default output while a recording runs, so the recognizer writes only the voice. The stage defines the default output as the device the Mac plays sound through now. Only the mute property of the default device changes; no sound is read, and no permission is needed.",
    zh: '不开开关时，扬声器里的视频会进到麦克风，识别把视频里的话也写下来。开了开关，Voxt 在录音时把 Mac 默认输出静音，识别只写人声。舞台把默认输出说明成 Mac 现在用来出声的设备。只改默认设备的静音属性，不读取任何声音，也不需要权限。',
  }, {
    en: 'The start sound plays first so you can hear it. The mute waits for its audible part plus 150 milliseconds, at most one second, then mutes. The microphone is already recording while the cue plays; a 48-dictation test that mixed in the cue left the recognized words unchanged, and the cue is a short tone, not speech. When the recording stops, the output comes back and the stop sound plays when it returns, or when the 300 ms timer fires, whichever comes first.',
    zh: '开始音先播出来，让你听得见。静音会等它的可听部分加上 150 毫秒再动手，最多等 1 秒。提示音播放期间麦克风已经在录音；把提示音混进去的 48 段口述测试里，识别结果没有变，提示音是短促的音、不是说话。录音停止时恢复输出，结束音等输出回来就播，最多等 300 毫秒，谁先到就按谁。',
  }, {
    en: 'Go decides when to mute; the helper does it. Before muting, the helper writes the claim to a journal file named after its process id. If the app goes away, the helper is still alive and unmutes its own claim, then deletes the file. If the helper dies, the file stays and the output stays muted; the next helper makes recovery its first job, unmutes the dead claim and deletes the file. A helper that is still running is left alone.',
    zh: 'Go 决定什么时候静音，helper 动手。静音之前，helper 先把认领条写进一个以进程号命名的 journal 文件。应用没了，helper 还活着，它自己撤销认领条并删掉文件。helper 死了，文件留着、输出也还静音；下一个 helper 第一件事就是恢复：取消这张死掉的认领条并删掉文件。仍在运行的 helper 不碰。',
  }, {
    en: 'While a session records, the claim follows the default output. A new default means giving the old device back and taking the new one, found by its UID, the device\'s stable identity; a number can be reused and changes on reconnect. If the user unmutes, the device is theirs for the rest of the recording: it is not muted again, not touched at the end, and no other device is taken. Before the Mac sleeps, the helper gives every claim back and tells the app, and the recording keeps the output as it is.',
    zh: '一次录音期间，认领条跟着默认输出走。换了默认设备，就交回旧的、接管新的，设备按 UID 找，也就是设备在系统里的固定身份；编号会重复，重连也会变。用户自己取消静音，这台设备在这次录音里就归他：不再静音，结束时也不碰，也不再换别的设备。Mac 睡前，helper 把每张认领条都交回并告诉应用，这次录音之后声音保持原样。',
  }, {
    en: 'Three failures behave differently. An old helper without the output methods leaves the output alone and writes a log line; no pill. An output with no mute the helper can set, a refused mute, or a journal that cannot be written leaves the recording running and shows the pill note for 3 seconds. A call with no answer keeps a claim marked uncertain and lets the release go at the end; the helper undoes only a mute it made, and no pill is shown.',
    zh: '三种失败不一样。helper 太旧、没有这些方法：不动输出，只写一行日志，不显示浮窗。输出没有能设的静音、设置被拒绝，或者 journal 写不进去：录音照常继续，浮窗显示 3 秒提示。调用没有回答：把认领条标成不确定，结束时照常发释放；helper 只撤销自己真的做过的静音，不显示浮窗。',
  }, {
    en: 'Stopping, cancelling, a failure, or a new session ends the recording, and the output comes back at once. Turning off Mute system audio while recording also releases it immediately. Only a normal stop plays the stop sound: it plays when the output returns or after 300 ms, whichever comes first. Cancelling, failing and turning the switch off play no stop sound.',
    zh: '停止、取消、出错，或者开了下一个会话，都会结束这次录音，输出立即回来。录音中在设置里关掉「录音时静音系统声音」也马上释放。只有正常停止才播结束音：输出回来就播，最多等 300 毫秒，谁先到就按谁。取消、出错和关掉开关都不播结束音。',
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
  const H = $derived((phone ? [290, 296, 296, 296, 296, 258] : [390, 420, 440, 430, 360, 390])[step]);

  const PHASE_COUNTS = [3, 4, 8, 4, 5, 5];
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

  const MS_DESKTOP = 0.1;   // user units per millisecond
  const MS_PHONE = 0.3;
  const cursorX = $derived([150, 205, 380, 560][phase] ?? 150);
  const claim = $derived(['A', 'B', 'yielded', 'none'][phase] ?? 'A');
  const defaultDev = $derived(claim === 'A' ? 'A' : 'B');
  // Step 3: idle -> write -> mute -> app loss -> new session write -> mute -> helper loss -> next helper.
  const s3File = ['absent', 'written', 'written', 'deleted', 'written', 'written', 'kept', 'deleted'];
  const s3Actor = ['none', 'helper', 'helper', 'helper', 'helper', 'helper', 'none', 'next'];
  const s3Out = ['unmuted', 'unmuted', 'muted', 'unmuted', 'unmuted', 'muted', 'muted', 'unmuted'];
  const jState = $derived(step === 2 ? s3File[phase] ?? 'absent' : 'absent');
  const jActor = $derived(step === 2 ? s3Actor[phase] ?? 'none' : 'none');
  const outMuted = $derived(step === 2 && (s3Out[phase] ?? 'unmuted') === 'muted');
  // Step 5: none -> old helper -> pill -> pill cleared -> no answer.
  const fm = $derived(['none', 'old', 'pill', 'cleared', 'timeout'][phase] ?? 'none');
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}
      data-step0-waves={step === 0 ? (phase >= 1 ? 'on' : 'off') : 'n/a'}
      data-step0-muted={step === 0 ? (phase >= 2 ? 'on' : 'off') : 'n/a'}
      data-step1-mute={step === 1 ? (phase >= 1 ? 'on' : 'off') : 'n/a'}
      data-step1-unmute={step === 1 && phase >= 3 ? 'yes' : 'n/a'}
      data-step2-output={step === 2 ? (outMuted ? 'muted' : 'unmuted') : 'n/a'}
      data-step2-file={step === 2 ? jState : 'n/a'}
      data-step2-actor={step === 2 ? jActor : 'n/a'}
      data-step3-claim={step === 3 ? claim : 'n/a'}
      data-step3-default={step === 3 ? defaultDev : 'n/a'}
      data-step4-case={step === 4 ? fm : 'n/a'}
      data-step4-pill={step === 4 ? (phase === 2 ? 'on' : phase >= 3 ? 'gone' : 'off') : 'n/a'}
      data-step5-end={step === 5 ? ['none', 'stop', 'cancel', 'fail', 'switch'][phase] : 'n/a'}>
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

        {#if !phone}
          <rect x="24" y="76" width="328" height="252" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="38" y="98" class="boxtitle">{t('SWITCH OFF', '开关关着')}</text>
          <rect x="38" y="110" width="140" height="50" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="128" class="boxtitle">{t('SPEAKER', '扬声器')}</text>
          <text x="48" y="148" class="mono">{t('a video plays', '放着视频')}</text>
          {#if phase >= 1}
            <path d="M 208,128 A 8,8 0 0 1 208,144" fill="none" stroke="var(--gen)" stroke-width="1.5" />
            <path d="M 208,122 A 14,14 0 0 1 208,150" fill="none" stroke="var(--gen)" stroke-width="1.5" />
            <path d="M 208,116 A 20,20 0 0 1 208,156" fill="none" stroke="var(--gen)" stroke-width="1.5" />
          {/if}
          <line x1="108" y1="160" x2="108" y2="176" stroke="var(--line)" stroke-width="1.5" marker-end="url(#smArrowLine)" />
          <rect x="38" y="176" width="140" height="50" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="194" class="boxtitle">{t('MICROPHONE', '麦克风')}</text>
          <text x="48" y="214" class="mono">{t('hears the room', '收进房间的声音')}</text>
          <rect x="38" y="242" width="300" height="64" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="50" y="260" class="boxtitle">{t('RECOGNIZER WRITES', '识别写成文字')}</text>
          {#if phase >= 1}
            <text x="50" y="280" class="mono" fill="var(--gen)">{t('the room and the video', '房间和视频都写')}</text>
            <text x="50" y="298" class="mono" fill="var(--gen)">{t("the video's words too", '视频里的话也在')}</text>
          {:else}
            <text x="50" y="285" class="mono" fill="var(--muted)">…</text>
          {/if}

          <rect x="368" y="76" width="328" height="252" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="382" y="98" class="boxtitle">{t('SWITCH ON', '开关打开')}</text>
          <rect x="382" y="110" width="140" height="50" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="392" y="128" class="boxtitle">{t('SPEAKER', '扬声器')}</text>
          <text x="392" y="148" class="mono">{t('a video plays', '放着视频')}</text>
          {#if phase >= 2}
            <path d="M 544,122 L 560,138" stroke="var(--muted)" stroke-width="1.5" data-mute-cross="1" />
            <path d="M 560,122 L 544,138" stroke="var(--muted)" stroke-width="1.5" data-mute-cross="1" />
            <text x="552" y="152" text-anchor="middle" class="mono" fill="var(--muted)" data-mute-marker="1">{t('muted', '静音')}</text>
          {/if}
          <line x1="452" y1="160" x2="452" y2="176" stroke="var(--line)" stroke-width="1.5" marker-end="url(#smArrowLine)" />
          <rect x="382" y="176" width="140" height="50" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="392" y="194" class="boxtitle">{t('MICROPHONE', '麦克风')}</text>
          <text x="392" y="214" class="mono">{t('your voice only', '只有你的声音')}</text>
          <rect x="382" y="242" width="300" height="64" rx="7" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="394" y="260" class="boxtitle">{t('RECOGNIZER WRITES', '识别写成文字')}</text>
          {#if phase >= 2}
            <text x="394" y="285" class="mono" fill="var(--accent)">{t('only your voice', '只有你的声音')}</text>
          {:else}
            <text x="394" y="285" class="mono" fill="var(--muted)">…</text>
          {/if}
          <text x={W / 2} y="344" text-anchor="middle" class="detail">{t('default output = the device the Mac plays sound through now', '默认输出 = Mac 现在用来出声的设备')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t("only the default output's mute changes · no sound is read · no permission needed", '只改默认输出的静音 · 不读声音 · 不需要权限')}</text>
        {:else}
          <rect x="16" y="64" width="268" height="34" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="78" class="boxtitle">{t('SPEAKER · A VIDEO PLAYS', '扬声器 · 放着视频')}</text>
          <text x="28" y="94" class="mono">{t('the video has sound', '视频有声音')}</text>
          {#if phase >= 1 && phase < 2}
            <path d="M 150,98 L 150,108" stroke="var(--gen)" stroke-width="1.5" marker-end="url(#smArrowLine)" />
            <path d="M 160,100 A 8,8 0 0 1 160,108" fill="none" stroke="var(--gen)" stroke-width="1.5" />
          {:else if phase >= 2}
            <text x="195" y="103" text-anchor="middle" class="mono" fill="var(--muted)" data-mute-marker="1">{t('muted', '静音')}</text>
          {:else}
            <line x1="150" y1="98" x2="150" y2="108" stroke="var(--line)" stroke-width="1.5" marker-end="url(#smArrowLine)" />
          {/if}
          <rect x="16" y="110" width="268" height="34" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="124" class="boxtitle">{t('MICROPHONE', '麦克风')}</text>
          <text x="28" y="140" class="mono">{phase >= 2 ? t('your voice only', '只有你的声音') : t('hears the room', '收进房间的声音')}</text>
          <rect x="16" y="150" width="268" height="22" rx="6" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="165" class="mono">{t('mute system audio: ', '录音时静音系统声音：')}{phase >= 2 ? t('ON', '开') : t('OFF', '关')}</text>
          <rect x="16" y="178" width="268" height="48" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="194" class="boxtitle">{t('RECOGNIZER WRITES', '识别写成文字')}</text>
          {#if phase >= 2}
            <text x="28" y="214" class="mono" fill="var(--accent)">{t('only your voice', '只有你的声音')}</text>
          {:else if phase >= 1}
            <text x="28" y="214" class="mono" fill="var(--gen)">{t('video words too', '视频里的话也在')}</text>
          {:else}
            <text x="28" y="214" class="mono" fill="var(--muted)">…</text>
          {/if}
          <text x={W / 2} y="246" text-anchor="middle" class="detail">{t('default output = where the Mac plays sound', '默认输出 = Mac 现在出声的设备')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('only the mute changes; no sound is read', '只改静音属性，不读声音')}</text>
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
          <rect x="150" y="112" width={VOXT_MUTE_DEMO_AUDIBLE_MS * MS_DESKTOP} height="20" rx="3" fill="var(--gen)" data-cue-ms={VOXT_MUTE_DEMO_AUDIBLE_MS} />
          <text x="150" y="106" class="detail">{t(`${VOXT_MUTE_DEMO_AUDIBLE_MS} ms audible`, `可听 ${VOXT_MUTE_DEMO_AUDIBLE_MS} 毫秒`)}</text>
          {#if phase >= 1}
            <rect x="190" y="112" width={VOXT_MUTE_CUE_MARGIN_MS * MS_DESKTOP} height="20" rx="3" fill="var(--gen)" opacity="0.35" data-cue-ms={VOXT_MUTE_CUE_MARGIN_MS} />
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
            <line x1="558" y1="158" x2="558" y2="238" stroke="var(--fg)" stroke-width="1" stroke-dasharray="3 2" />
            <text x="554" y="152" text-anchor="end" class="detail">{t('output back', '输出恢复')}</text>
            <rect x="590" y="206" width="106" height="20" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="643" y="220" text-anchor="middle" class="detail">{t('300 ms timer', '300 毫秒计时')}</text>
            <line x1="620" y1="226" x2="592" y2="240" stroke="var(--line)" stroke-width="1" marker-end="url(#smArrowLine)" />
            <rect x="560" y="238" width={VOXT_MUTE_STOP_CUE_MAX_MS * MS_DESKTOP} height="20" rx="3" fill="var(--gen)" data-cue-ms={VOXT_MUTE_STOP_CUE_MAX_MS} />
            <text x="24" y="252" class="rowlabel">{t('stop sound', '结束音')}</text>
            <text x="596" y="254" class="detail">{t('first one plays it', '谁先到就播它')}</text>
            <text x="24" y="312" class="detail">{t('the cue plays on return or when the 300 ms timer fires', '输出回来或计时到点就播')}</text>
          {/if}
          <text x="24" y="356" class="detail">{t('the mic also records the cue; in a 48-dictation test the words did not change', '麦克风也录到提示音；48 段口述测试里识别结果没变')}</text>
          <line x1={cursorX} y1="100" x2={cursorX} y2="270" stroke="var(--muted)" stroke-width="1" stroke-dasharray="4 3" />
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`at most ${VOXT_MUTE_START_CUE_MAX_MS / 1000} s for the start sound · the microphone does not wait`, `开始音最多等 ${VOXT_MUTE_START_CUE_MAX_MS / 1000} 秒 · 麦克风不等`)}</text>
        {:else}
          <text x="16" y="74" class="rowlabel">{t('start sound', '开始音')}</text>
          <rect x="16" y="82" width={VOXT_MUTE_DEMO_AUDIBLE_MS * MS_PHONE} height="16" rx="3" fill="var(--gen)" data-cue-ms={VOXT_MUTE_DEMO_AUDIBLE_MS} />
          <text x="144" y="95" class="detail">{t(`${VOXT_MUTE_DEMO_AUDIBLE_MS} ms`, `${VOXT_MUTE_DEMO_AUDIBLE_MS} 毫秒`)}</text>
          {#if phase >= 1}
            <text x="16" y="114" class="rowlabel">{t('wait', '等待')}</text>
            <rect x="16" y="122" width={VOXT_MUTE_CUE_MARGIN_MS * MS_PHONE} height="16" rx="3" fill="var(--gen)" opacity="0.35" data-cue-ms={VOXT_MUTE_CUE_MARGIN_MS} />
            <text x="66" y="135" class="detail">{t(`+${VOXT_MUTE_CUE_MARGIN_MS} ms`, `+${VOXT_MUTE_CUE_MARGIN_MS} 毫秒`)}</text>
            <rect x="61" y="152" width="207" height="18" rx="4" fill="var(--accent)" />
            <text x="16" y="146" class="rowlabel">{t('output', '输出')}</text>
            <text x="164" y="166" text-anchor="middle" class="tag onbox">{t('MUTED', '静音')}</text>
          {/if}
          {#if phase >= 2}
            <text x="264" y="146" text-anchor="end" class="tag">{t('recording', '录音中')}</text>
          {/if}
          {#if phase >= 3}
            <text x="16" y="190" class="rowlabel">{t('stop sound', '结束音')}</text>
            <rect x="16" y="198" width={VOXT_MUTE_STOP_CUE_MAX_MS * MS_PHONE} height="16" rx="3" fill="var(--gen)" data-cue-ms={VOXT_MUTE_STOP_CUE_MAX_MS} />
            <text x="112" y="211" class="detail">{t(`on return or ≤ ${VOXT_MUTE_STOP_CUE_MAX_MS} ms`, `回来就播，≤ ${VOXT_MUTE_STOP_CUE_MAX_MS} 毫秒`)}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`the mute waits at most ${VOXT_MUTE_START_CUE_MAX_MS / 1000} s; the microphone does not wait`, `静音最多等 ${VOXT_MUTE_START_CUE_MAX_MS / 1000} 秒；麦克风不等`)}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the mic also records the cue; the words stayed the same', '提示音也被录到；识别结果没变')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHO MUTES, AND HOW IT UNDOES', '谁来静音，怎么撤销')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('a claim, written before the mute', '静音前先写一张认领条')}</text>

        {#if !phone}
          <rect x="24" y="96" width="170" height="66" rx="8" fill="var(--bg)" stroke={phase === 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="40" y="118" class="boxtitle">{t('APP · GO', '应用 · Go')}</text>
          <text x="40" y="140" class="mono">{t('decides when', '决定什么时候')}</text>
          {#if phase === 3}
            <text x="40" y="156" class="detail" fill="var(--eos)">{t('app gone', '应用没了')}</text>
          {/if}
          <rect x="275" y="96" width="170" height="66" rx="8" fill="var(--bg)" stroke={phase === 6 ? 'var(--eos)' : 'var(--line)'} />
          <text x="291" y="118" class="boxtitle">{t('HELPER', 'helper')}</text>
          <text x="291" y="140" class="mono">{t('does it', '动手')}</text>
          {#if phase === 6}
            <text x="291" y="156" class="detail" fill="var(--eos)">{t('helper gone', 'helper 没了')}</text>
          {/if}
          <rect x="526" y="96" width="170" height="66" rx="8" fill="var(--bg)" stroke={outMuted ? 'var(--accent)' : 'var(--line)'} />
          <text x="542" y="118" class="boxtitle">{t('OUTPUT', '输出')}</text>
          <text x="542" y="140" class="mono">{outMuted ? t('muted', '静音') : t('unmuted', '已恢复')}</text>
          {#if outMuted && phase >= 1}
            <circle cx="676" cy="112" r="5" fill="var(--accent)" />
          {/if}

          <line x1="194" y1="129" x2="275" y2="129" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          <text x="200" y="122" class="detail">{t('Engage', '请静音')}</text>
          <line x1="445" y1="129" x2="526" y2="129" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          <text x="466" y="122" class="detail">{t('mute', '静音')}</text>

          {#if phase >= 1}
            <rect x="275" y="214" width="230" height="62" rx="8" fill="var(--bg)" stroke={jState === 'kept' ? 'var(--eos)' : 'var(--accent)'} />
            <text x="291" y="236" class="boxtitle">{t('JOURNAL', 'journal')}</text>
            <text x="291" y="258" class="mono">output-mute/{VOXT_MUTE_DEMO_PID}.json</text>
            <line x1="360" y1="162" x2="360" y2="214" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
            <text x="366" y="194" class="detail">{t('write first', '先写下来')}</text>
            {#if jState === 'deleted'}
              <line x1="285" y1="252" x2="470" y2="252" stroke="var(--eos)" stroke-width="1.5" />
              <text x="480" y="252" class="detail" fill="var(--eos)">{t('deleted', '删掉')}</text>
            {:else if jState === 'kept'}
              <text x="480" y="252" class="detail" fill="var(--eos)">{t('kept', '留着')}</text>
            {:else}
              <text x="480" y="252" class="detail">{t('claim', '认领条')}</text>
            {/if}
          {/if}
          {#if phase >= 7}
            <rect x="526" y="214" width="170" height="62" rx="8" fill="var(--bg)" stroke="var(--accent)" />
            <text x="542" y="236" class="boxtitle">{t('NEXT HELPER', '下一个 helper')}</text>
            <text x="542" y="258" class="mono">{t('recovers', '恢复声音')}</text>
            <line x1="505" y1="245" x2="526" y2="245" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          {/if}

          {#if phase === 6}
            <text x="526" y="196" class="detail" fill="var(--eos)">{t('output stays muted', '输出还静音')}</text>
          {/if}
          {#if phase === 4 || phase === 5}
            <text x="24" y="194" class="detail" fill="var(--accent)">{t('new session: write, then mute', '新会话：先写，再静音')}</text>
          {/if}

          <text x="28" y="300" class="pt">·</text>
          <text x="38" y="300" class="detail" fill={phase === 3 ? 'var(--accent)' : 'var(--muted)'}>{t('1  app gone: the live helper undoes, deletes the file', '1  应用没了：活着的 helper 撤销、删文件')}</text>
          <text x="28" y="330" class="pt">·</text>
          <text x="38" y="330" class="detail" fill={phase >= 6 ? 'var(--accent)' : 'var(--muted)'}>{t('2  helper gone: file kept, next helper recovers', '2  helper 没了：文件留着，下一个恢复')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`each helper call can take ${VOXT_MUTE_CALL_TIMEOUT_MS / 1000} s; a late notice is ignored`, `一次 helper 调用最多 ${VOXT_MUTE_CALL_TIMEOUT_MS / 1000} 秒；迟到的通知不算`)}</text>
        {:else}
          <rect x="12" y="64" width="150" height="44" rx="8" fill="var(--bg)" stroke={phase === 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="24" y="82" class="boxtitle">{t('APP · GO', '应用 · Go')}</text>
          <text x="24" y="100" class="mono">{phase === 3 ? t('gone', '没了') : t('decides', '做决定')}</text>
          <rect x="12" y="118" width="150" height="44" rx="8" fill="var(--bg)" stroke={phase === 6 ? 'var(--eos)' : 'var(--line)'} />
          <text x="24" y="136" class="boxtitle">{t('HELPER', 'helper')}</text>
          <text x="24" y="154" class="mono">{phase === 6 ? t('gone', '没了') : t('does it', '动手')}</text>
          <rect x="12" y="172" width="150" height="44" rx="8" fill="var(--bg)" stroke={outMuted ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="190" class="boxtitle">{t('OUTPUT', '输出')}</text>
          <text x="24" y="208" class="mono">{outMuted ? t('muted', '静音') : t('unmuted', '已恢复')}</text>
          <line x1="87" y1="108" x2="87" y2="118" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          <line x1="87" y1="162" x2="87" y2="172" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          <text x="96" y="115" class="tag">{t('Engage / mute', '请静音 / 静音')}</text>

          {#if phase >= 1}
            <rect x="174" y="118" width="114" height="44" rx="8" fill="var(--bg)" stroke={jState === 'kept' ? 'var(--eos)' : 'var(--accent)'} />
            <text x="184" y="136" class="boxtitle">{t('JOURNAL', 'journal')}</text>
            <text x="184" y="152" class="mono">{VOXT_MUTE_DEMO_PID}.json</text>
            <line x1="162" y1="140" x2="174" y2="140" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
            {#if jState === 'deleted'}
              <line x1="180" y1="148" x2="282" y2="148" stroke="var(--eos)" stroke-width="1.5" />
            {:else if jState === 'kept'}
              <text x="184" y="166" class="tag" fill="var(--eos)">{t('kept', '留着')}</text>
            {/if}
          {/if}
          {#if phase >= 7}
            <rect x="174" y="172" width="114" height="44" rx="8" fill="var(--bg)" stroke="var(--accent)" />
            <text x="184" y="190" class="boxtitle">{t('NEXT HELPER', '下一个')}</text>
            <text x="184" y="206" class="mono">{t('recovers', '恢复声音')}</text>
            <line x1="231" y1="162" x2="231" y2="172" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
          {/if}
          {#if phase === 4 || phase === 5}
            <text x="184" y="192" class="tag" fill="var(--accent)">{t('new session', '新会话')}</text>
          {/if}

          <text x="16" y="240" class="pt">·</text>
          <text x="26" y="240" class="detail" fill={phase === 3 ? 'var(--accent)' : 'var(--muted)'}>{t('app gone: live helper undoes', '应用没了：活着的 helper 撤销')}</text>
          <text x="16" y="264" class="pt">·</text>
          <text x="26" y="264" class="detail" fill={phase >= 6 ? 'var(--accent)' : 'var(--muted)'}>{t('helper gone: next helper recovers', 'helper 没了：下一个恢复')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`each call ≤ ${VOXT_MUTE_CALL_TIMEOUT_MS / 1000} s · a late notice is ignored`, `一次调用 ≤ ${VOXT_MUTE_CALL_TIMEOUT_MS / 1000} 秒 · 迟到通知不算`)}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('THE CLAIM FOLLOWS THE OUTPUT', '认领条跟着输出走')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('device changes, your unmute, sleep', '换设备、你取消静音、睡眠')}</text>

        {#if !phone}
          <rect x="32" y="110" width="220" height="64" rx="8" fill="var(--bg)" stroke={claim === 'A' ? 'var(--accent)' : 'var(--line)'} />
          <text x="48" y="134" class="boxtitle">{t('OUTPUT A', '输出 A')}</text>
          <text x="48" y="156" class="mono">{VOXT_MUTE_DEMO_DEVICE_A}</text>
          {#if defaultDev === 'A'}
            <text x="240" y="128" text-anchor="end" class="tag" fill="var(--accent)" data-default-tag="A">{t('default', '默认')}</text>
          {/if}
          <rect x="468" y="110" width="220" height="64" rx="8" fill="var(--bg)" stroke={claim === 'B' || claim === 'yielded' ? 'var(--accent)' : 'var(--line)'} />
          <text x="484" y="134" class="boxtitle">{t('OUTPUT B', '输出 B')}</text>
          <text x="484" y="156" class="mono">{VOXT_MUTE_DEMO_DEVICE_B}</text>
          {#if defaultDev === 'B'}
            <text x="676" y="128" text-anchor="end" class="tag" fill="var(--accent)" data-default-tag="B">{t('default', '默认')}</text>
          {/if}
          {#if phase >= 1}
            <line x1="252" y1="142" x2="468" y2="142" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
            <text x="360" y="134" text-anchor="middle" class="detail">{t('default changes', '默认换了')}</text>
          {/if}

          {#if claim === 'A' || claim === 'B'}
            <rect x={claim === 'A' ? 94 : 530} y="182" width="96" height="24" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={claim === 'A' ? 142 : 578} y="198" text-anchor="middle" class="detail" fill="var(--accent)">{t('claim', '认领条')}</text>
          {:else if claim === 'yielded'}
            <rect x="530" y="182" width="96" height="24" rx="12" fill="var(--bg)" stroke="var(--eos)" />
            <text x="578" y="198" text-anchor="middle" class="detail" fill="var(--eos)">{t('yours', '归你')}</text>
          {:else}
            <rect x="94" y="182" width="96" height="24" rx="12" fill="var(--bg)" stroke="var(--muted)" />
            <text x="142" y="198" text-anchor="middle" class="detail" fill="var(--muted)">{t('back', '已交回')}</text>
            <rect x="530" y="182" width="96" height="24" rx="12" fill="var(--bg)" stroke="var(--muted)" />
            <text x="578" y="198" text-anchor="middle" class="detail" fill="var(--muted)">{t('back', '已交回')}</text>
            <text x="360" y="228" text-anchor="middle" class="detail">{t('Mac asleep: every claim given back', 'Mac 睡了：认领条都交回')}</text>
          {/if}

          <text x="28" y="266" class="pt">·</text>
          <text x="38" y="266" class="detail" fill={phase === 0 ? 'var(--accent)' : 'var(--muted)'}>{t('a device you already muted is never claimed', '你已经静音的设备，不会被接管')}</text>
          <text x="28" y="296" class="pt">·</text>
          <text x="38" y="296" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--muted)'}>{t('a new default: the old is given back, the new taken', '换默认：交回旧的，接管新的')}</text>
          <text x="28" y="326" class="pt">·</text>
          <text x="38" y="326" class="detail" fill={phase === 2 ? 'var(--accent)' : 'var(--muted)'}>{t('you unmuted: it stays yours, no other device taken', '你取消静音：归你，不再换设备')}</text>
          <text x="28" y="356" class="pt">·</text>
          <text x="38" y="356" class="detail" fill={phase === 3 ? 'var(--accent)' : 'var(--muted)'}>{t('the Mac sleeps: the helper gives every claim back', 'Mac 睡前：helper 把认领条都交回')}</text>
          <text x="28" y="386" class="pt">·</text>
          <text x="38" y="386" class="detail">{t("UID = a device's stable identity; a number can be reused and changes on reconnect", 'UID = 设备在系统里的固定身份；编号会重复，重连也会变')}</text>
        {:else}
          <rect x="12" y="64" width="276" height="54" rx="8" fill="var(--bg)" stroke={claim === 'A' ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="82" class="boxtitle">{t('OUTPUT A', '输出 A')}</text>
          <text x="24" y="102" class="mono">{VOXT_MUTE_DEMO_DEVICE_A}</text>
          {#if defaultDev === 'A'}
            <text x="280" y="112" text-anchor="end" class="tag" fill="var(--accent)" data-default-tag="A">{t('default', '默认')}</text>
          {/if}
          <rect x="12" y="128" width="276" height="54" rx="8" fill="var(--bg)" stroke={claim === 'B' || claim === 'yielded' ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="146" class="boxtitle">{t('OUTPUT B', '输出 B')}</text>
          <text x="24" y="166" class="mono">{VOXT_MUTE_DEMO_DEVICE_B}</text>
          {#if defaultDev === 'B'}
            <text x="280" y="176" text-anchor="end" class="tag" fill="var(--accent)" data-default-tag="B">{t('default', '默认')}</text>
          {/if}
          {#if phase >= 1}
            <line x1="150" y1="118" x2="150" y2="128" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#smArrow)" />
            <text x="160" y="124" class="tag">{t('default changes', '默认换了')}</text>
          {/if}

          {#if claim === 'A'}
            <rect x="176" y="80" width="100" height="22" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="226" y="95" text-anchor="middle" class="tag strong">{t('claim', '认领条')}</text>
          {:else if claim === 'B'}
            <rect x="176" y="144" width="100" height="22" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="226" y="159" text-anchor="middle" class="tag strong">{t('claim', '认领条')}</text>
          {:else if claim === 'yielded'}
            <rect x="176" y="144" width="100" height="22" rx="11" fill="var(--bg)" stroke="var(--eos)" />
            <text x="226" y="159" text-anchor="middle" class="tag strong" fill="var(--eos)">{t('yours', '归你')}</text>
          {:else}
            <rect x="176" y="80" width="100" height="22" rx="11" fill="var(--bg)" stroke="var(--muted)" />
            <text x="226" y="95" text-anchor="middle" class="tag strong" fill="var(--muted)">{t('back', '已交回')}</text>
            <rect x="176" y="144" width="100" height="22" rx="11" fill="var(--bg)" stroke="var(--muted)" />
            <text x="226" y="159" text-anchor="middle" class="tag strong" fill="var(--muted)">{t('back', '已交回')}</text>
          {/if}
          <text x="150" y="204" text-anchor="middle" class="detail" fill={phase === 3 ? 'var(--fg)' : 'var(--accent)'}>
            {phase === 0 ? t('claim on A', '认领 A') : phase === 1 ? t('old back, B taken', '交回 A，接管 B') : phase === 2 ? t('B stays yours', 'B 归你') : t('Mac asleep · sound back', 'Mac 睡了 · 声音都回来了')}
          </text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('a muted device is never claimed', '已静音的设备不接管')}</text>
          <text x="16" y="228" class="pt">·</text>
          <text x="26" y="228" class="detail">{t("UID = a device's stable identity;", 'UID = 设备在系统里的固定身份；')}</text>
          <text x="26" y="246" class="detail">{t('a number can be reused or change on reconnect', '编号会重复，重连也会变')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHEN IT CANNOT MUTE', '不能静音的时候')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('three failures, three different answers', '三种失败，三种不同处理')}</text>

        {#if !phone}
          <rect x="24" y="92" width="672" height="58" rx="8" fill="var(--bg)" stroke={fm === 'old' ? 'var(--accent)' : 'var(--line)'} />
          <text x="40" y="114" class="boxtitle">{t('1 · OLD HELPER · NO OUTPUT METHODS', '1 · helper 太旧 · 没有这些方法')}</text>
          <text x="40" y="136" class="mono">{t('the output is left alone; one log line; no pill', '不动输出；只写一行日志；不显示浮窗')}</text>

          <rect x="24" y="160" width="672" height="86" rx="8" fill="var(--bg)" stroke={fm === 'pill' || fm === 'cleared' ? 'var(--accent)' : 'var(--line)'} />
          <text x="40" y="182" class="boxtitle">{t('2 · NO SETTABLE MUTE, REFUSED, OR NO JOURNAL', '2 · 没有能设的静音、被拒绝，或 journal 写不了')}</text>
          {#if phase === 2}
            <rect x="40" y="196" width="590" height="20" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="50" y="211" class="detail" fill="var(--accent)" data-pill-note="1">{t('Pill: this output device cannot be muted. Recording continues.', '浮窗：这个输出设备不能静音，录音照常继续。')}</text>
            <text x="656" y="211" text-anchor="end" class="tag">{`${VOXT_MUTE_NOTE_MS / 1000} s`}</text>
          {:else if phase >= 3}
            <rect x="40" y="198" width="120" height="16" rx="8" fill="var(--bg)" stroke="var(--muted)" />
            <text x="100" y="210" text-anchor="middle" class="detail" fill="var(--muted)" data-pill-back="1">{t('pill back', '浮窗复原')}</text>
            <text x="656" y="210" text-anchor="end" class="tag">{t('cleared', '已消失')}</text>
          {/if}
          <text x="40" y="228" class="mono">{t('the recording goes on', '录音照常继续')}</text>

          <rect x="24" y="256" width="672" height="58" rx="8" fill="var(--bg)" stroke={fm === 'timeout' ? 'var(--accent)' : 'var(--line)'} />
          <text x="40" y="278" class="boxtitle">{t('3 · NO ANSWER · TIMEOUT', '3 · 没有回答 · 超时')}</text>
          <text x="40" y="300" class="mono">{t('claim marked uncertain; release still goes; no pill', '认领条标成不确定；结束时照常释放；不显示浮窗')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a helper call times out after 2 s; the release undoes only a mute it made', '一次调用 2 秒超时；释放只撤销 helper 真做过的静音')}</text>
        {:else}
          <rect x="12" y="64" width="276" height="52" rx="8" fill="var(--bg)" stroke={fm === 'old' ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="84" class="boxtitle">{t('1 · OLD HELPER', '1 · helper 太旧')}</text>
          <text x="24" y="104" class="mono">{t('log only; no pill', '只写日志；不显示浮窗')}</text>

          <rect x="12" y="124" width="276" height="82" rx="8" fill="var(--bg)" stroke={fm === 'pill' || fm === 'cleared' ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="144" class="boxtitle">{t('2 · MISSING / REFUSED / NO JOURNAL', '2 · 静音缺失／被拒／journal 写不了')}</text>
          {#if phase === 2}
            <text x="24" y="164" class="detail" fill="var(--accent)" data-pill-note="1">{t('This output device', '这个输出设备')}</text>
            <text x="24" y="182" class="detail" fill="var(--accent)" data-pill-note="1">{t('cannot be muted. Recording continues.', '不能静音，录音照常继续。')}</text>
          {:else if phase >= 3}
            <rect x="24" y="164" width="90" height="16" rx="8" fill="var(--bg)" stroke="var(--muted)" />
            <text x="69" y="176" text-anchor="middle" class="detail" fill="var(--muted)" data-pill-back="1">{t('pill back', '浮窗复原')}</text>
            <text x="24" y="198" class="detail" fill="var(--muted)">{t('recording continues', '录音照常继续')}</text>
          {/if}
          <text x="276" y={phase === 2 ? 144 : 160} text-anchor="end" class="tag">{phase === 2 ? `${VOXT_MUTE_NOTE_MS / 1000} s` : phase >= 3 ? t('cleared', '已消失') : ''}</text>

          <rect x="12" y="214" width="276" height="52" rx="8" fill="var(--bg)" stroke={fm === 'timeout' ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="234" class="boxtitle">{t('3 · NO ANSWER', '3 · 没有回答')}</text>
          <text x="24" y="254" class="mono">{t('claim uncertain; release goes; no pill', '认领条不确定；照常释放；不显示浮窗')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the recording keeps going in all three', '三种情况录音都继续')}</text>
        {/if}
      {/if}

      {#if step === 5}
        <text x={W / 2} y={phone ? 20 : 30} text-anchor="middle" class="title">{t('HOW THE RECORDING ENDS', '录音怎样结束')}</text>
        <text x={W / 2} y={phone ? 36 : 52} text-anchor="middle" class="subtitle">{t('four endings; all give the output back', '四种结束；都立即恢复输出')}</text>

        {#if !phone}
          {#each ['Stop', 'Cancel', 'Failure', 'Switch off'] as label, i}
            <rect x="24" y={104 + i * 58} width="672" height="48" rx="8" fill="var(--bg)" stroke={phase === i + 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="40" y={104 + i * 58 + 29} class="boxtitle">{label === 'Switch off' ? t('SWITCH OFF · IN SETTINGS', '关掉开关 · 在设置里') : t(label.toUpperCase(), ['停止', '取消', '出错', '关掉开关'][i])}</text>
            <rect x="300" y={104 + i * 58 + 12} width="130" height="24" rx="12" fill={phase >= i + 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= i + 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="365" y={104 + i * 58 + 28} text-anchor="middle" class="detail" data-end-row={i} data-end-state={phase >= i + 1 ? 'back' : 'muted'}>{phase >= i + 1 ? t('output back', '输出恢复') : t('muted', '静音')}</text>
            <text x="470" y={104 + i * 58 + 28} class="mono">{i === 0 ? t('stop sound plays', '播结束音') : t('no stop sound', '不播结束音')}</text>
          {/each}
          <text x="24" y="360" class="detail">{t('the microphone does not wait for the output', '麦克风不等输出恢复')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a new session also releases the old one at once', '开了下一个会话，也立即释放旧的')}</text>
        {:else}
          {#each ['STOP', 'CANCEL', 'FAIL', 'SWITCH OFF'] as label, i}
            <rect x="12" y={64 + i * 42} width="276" height="40" rx="8" fill="var(--bg)" stroke={phase === i + 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="24" y={64 + i * 42 + 16} class="boxtitle">{label === 'SWITCH OFF' ? t('SWITCH OFF', '关掉开关') : t(label, ['停止', '取消', '出错', '关掉开关'][i])}</text>
            <rect x="130" y={64 + i * 42 + 12} width="86" height="18" rx="9" fill={phase >= i + 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= i + 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="173" y={64 + i * 42 + 25} text-anchor="middle" class="tag" data-end-row={i} data-end-state={phase >= i + 1 ? 'back' : 'muted'}>{phase >= i + 1 ? t('back', '恢复') : t('muted', '静音')}</text>
            <text x="226" y={64 + i * 42 + 25} class="tag">{i === 0 ? t('stop sound', '结束音') : t('no stop', '不播')}</text>
          {/each}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('all four release the output at once', '四种都立即恢复输出')}</text>
        {/if}
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? 52 : 20} />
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
