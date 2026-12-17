<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { HOTKEY_BLOCKED_MESSAGE_COUNT, HOTKEY_MESSAGE_COUNT, HOTKEY_PRESS_COUNT, HOTKEY_PROGRAM_COUNT, HOTKEY_ROUTE_STATE_COUNT, VOXT_EXTRA_PERMISSION_COUNT, VOXT_HOTKEY_RETRY_MS, VOXT_STATUS_PERMISSION_COUNT } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Right Option becomes one JSON message. The Go app reads it and starts dictation.',
    captionZh: '右 Option 变成 JSON 消息。Go app 读后启动听写。',
  }, {
    caption: 'The same key starts or stops depending on the session. The table lists what it does in each state.',
    captionZh: '同一个键在 session 的不同状态下开始或停止。这张表列出每种状态下它做什么。',
  }, {
    caption: 'With Strict shortcuts off, another dictation key stops the recording. With it on, that key does nothing; bindings of the starting feature stop it.',
    captionZh: 'Strict 快捷键关着时，另一个听写键能停止录音。开着时它什么都不做，发起录音那个功能的绑定能停。',
  }, {
    caption: 'Return and Paste last stop a recording only when Return finishing is on. Paste last pastes the saved result when idle.',
    captionZh: 'Return 和粘贴上一条只在开启 Return 结束时停止录音。粘贴上一条在空闲时粘贴已保存的结果。',
  }, {
    caption: 'Accessibility lets the helper see keys you press in other apps. Without it, this route stops.',
    captionZh: 'Accessibility 让 helper 看见你在其他 app 按的键。未开启时，这条路线断开。',
  }, {
    caption: 'A created tap is not proof it can see keys. The helper reads back the granted events before it counts the tap as installed.',
    captionZh: '建好监听，不代表它真能看见按键。helper 要读回系统实际放行的事件，才算装好。',
  }, {
    caption: 'Microphone permission controls sound, not keys. Without it, recording cannot start.',
    captionZh: '麦克风权限只管声音，不管按键。未开启时，录音不能开始。',
  }, {
    caption: 'Three more Mac permissions are asked only when a feature needs them. With every door open, how does sound become rows of numbers?',
    captionZh: 'Mac 另有三项权限，只在对应功能用到时才申请。门都开了，连续的声音怎样变成一行行数字？',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: you tap Right Option, the Swift helper recognizes it, one JSON message box appears and its three fields arrive one row at a time, then the Go app appears idle, and the message switches it to START.',
    zh: '画面按顺序形成：你按右 Option，Swift helper 认出它，一条 JSON 消息框出现，三个字段逐行到达，随后 Go app 以空闲出现，消息到达后把它变成开始。',
  }, {
    en: 'A table with four session states as rows and two keys as columns appears. Each row arrives in turn: idle starts a session with a dictation key and lets the cancel key pass; recording stops with any dictation key and cancels with the cancel key; busy waits on a dictation key and cancels with the cancel key; composing starts a new session with a dictation key and cancels with the cancel key.',
    zh: '一张表出现，四行是 session 的四种状态，两列是两个按键。四行依次到达：空闲时听写键开一个 session、取消键照常放行；录音中听写键停止、取消键放弃 session；忙时听写键先等、取消键放弃 session；答案还在到达时听写键开新 session、取消键放弃 session。',
  }, {
    en: 'Two panels compare the same Transcribe recording, already recording with the microphone on, and differ only in Strict shortcuts. The OFF panel plays another feature\'s dictation key, rewrite/0, arriving; the route answers stop because any dictation key stops it; the recording ends and the Transcribe result appears at the cursor. The ON panel plays the same rewrite/0 key arriving; the route answers none, so that key does nothing and there is no stop; then Transcribe\'s own key, transcribe/0, arrives, the route answers stop because it is a binding of the starting feature, the recording ends and the same Transcribe result appears at the cursor.',
    zh: '两幅图比较同一段 Transcribe 录音，两边的麦克风都开着录音，只改变 Strict 快捷键设置。左图演示另一个功能的听写键 rewrite/0 到达，路由回答停止，因为任何听写键都能停；录音结束，Transcribe 结果出现在光标处。右图演示同一个 rewrite/0 按键到达，路由回答什么都不做，这个键不停止录音；然后 Transcribe 自己的键 transcribe/0 到达，它是发起录音那个功能的绑定，路由回答停止；录音结束，同一个 Transcribe 结果出现在光标处。',
  }, {
    en: 'A four-row comparison table arrives one row at a time, reusing the same Transcribe recording and “See you at noon.” result card. Row 1: the Return finish key with trigger while recording and finish=true routes to stop, the recording ends and the result card appears at the cursor. Row 2: the same key with finish=false routes to none, so nothing happens and the recording continues with no result card. Row 3: the paste-last key with trigger while idle routes to paste, putting the previous result card at the cursor; idle does not check finish. Row 4: the paste-last key with trigger while recording and finish=true routes to stop, the recording ends and the result card appears at the cursor. Blue marks stop or paste leading to a result card; red marks no action.',
    zh: '一张四行对照表逐行出现，沿用同一段 Transcribe 录音和“中午见。”结果卡。第 1 行：录音中按 Return 的 finish 键，phase 是 trigger 且 finish=true，路由回答停止，录音结束，结果卡出现在光标处。第 2 行：同一个键但 finish=false，关闭了 Return 结束，路由回答无动作，录音继续，没有结果卡。第 3 行：空闲时按 paste-last（粘贴上一条）的键，phase 是 trigger，路由回答粘贴，把上一张结果卡放到光标处；空闲时不看 finish。第 4 行：录音中按 paste-last 的键，finish=true，路由回答停止，录音结束，结果卡出现在光标处。蓝色表示停止或粘贴并得到结果卡；红色表示无动作。',
  }, {
    en: 'Both panels appear with only their titles first. The OFF panel plays the tap reaching a neutral Mac setting, the OFF answer landing on it, the onward route turning red with a cross, no key seen, zero messages and an idle Go app; then the ON panel plays the same tap, the ON answer landing, the route turning blue into the helper, one message and the Go app starting.',
    zh: '两幅图先只出现标题。左图演示按键到达中立的 Mac 设置、OFF 答案落在它上面、前路变红打叉、看不见按键、零条消息、Go app 仍空闲；随后右图演示同一个按键、ON 答案落下、前路变蓝进入 helper、一条消息、Go app 开始。',
  }, {
    en: 'Two panels compare the same created tap while only Input Monitoring changes. Both show a tap object created, then the helper reads back the granted events: the left panel gets only modifiers and marks the tap not installed, throwing it away and retrying every two seconds; the right panel gets every event it asked for and marks the tap installed, so a key message arrives.',
    zh: '两幅图比较同一个建好的监听，只改变输入监控。两边都先显示监听对象已建好，再读回系统放行的事件：左图只放行修饰键，判定未装好、丢掉并每 2 秒重试；右图申请的事件全部放行，判定装好，因此按键消息能到达。',
  }, {
    en: 'Both panels appear with only their titles first. The OFF panel plays the capture.start request reaching a neutral microphone, the blocked answer landing on it with permission_denied and no recording; then the ON panel plays the same request, the allowed answer landing, sound entering through the helper, and recording starting.',
    zh: '两幅图先只出现标题。左图演示 capture.start 请求到达中立的麦克风、被挡的答案落在它上面、permission_denied、录音未开始；随后右图演示同一个请求、允许的答案落下、声音经 helper 进入、录音开始。',
  }, {
    en: 'Three permission cards arrive one at a time beside the helper method that asks for each: Speech Recognition with speech.recognize opens on-device reading of your recording; Screen Recording with screen.window opens one picture of the app window; System Audio with capture.system opens the sound the Mac plays. A closing line says the status call reads four permissions and System Audio is request only.',
    zh: '三张权限卡依次出现，每张旁边是向系统申请它的 helper 方法：语音识别配 speech.recognize，打开在本机读你的录音；屏幕录制配 screen.window，打开一张 app 窗口图；系统声音配 capture.system，打开 Mac 正在播放的声音。最后一行说明状态调用只读四项权限，系统声音只能申请。',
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
  const W = $derived(phone ? (step === 2 || step === 3 ? 340 : 300) : 720), H = $derived(phone ? (step === 2 ? 275 : step === 3 ? 348 : 544) : 360);
  const boxes = $derived(phone ? [
    { x: 20, y: 60, w: 260, h: 72 },
    { x: 20, y: 150, w: 260, h: 72 },
    { x: 20, y: 240, w: 260, h: 154 },
    { x: 20, y: 412, w: 260, h: 72 },
  ] : [
    { x: 20, y: 90, w: 120, h: 170 },
    { x: 160, y: 90, w: 130, h: 170 },
    { x: 300, y: 90, w: 250, h: 170 },
    { x: 570, y: 90, w: 130, h: 170 },
  ]);
  // Step 1: the phase at which each box appears. Arrows appear with the box
  // they enter, except the JSON→Go arrow, which is the arriving message
  // that switches the idle Go app to START at phase 7.
  const INTRO = [0, 1, 2, 6];
  const permissionPanels = $derived(phone ? [
    { x: 10, y: 78, allowed: false },
    { x: 10, y: 282, allowed: true },
  ] : [
    { x: 20, y: 78, allowed: false },
    { x: 370, y: 78, allowed: true },
  ]);
  // Step 2: the same key in each session state. One row per phase.
  const routeRows = $derived([
    {
      state: t('IDLE', '空闲'), detail: t('nothing running', '没有 session 在跑'),
      tap: t('START', '开始'), tapWhy: t('opens a session', '开一个'),
      cancel: t('none', '没有'), cancelWhy: t('keys pass through', '按键照常放行'),
    },
    {
      state: t('RECORDING', '录音中'), detail: t('microphone on', '麦克风开着'),
      tap: t('STOP', '停止'), tapWhy: t('recording ends', '录音结束'),
      cancel: t('CANCEL', '取消'), cancelWhy: t('session dropped', '整个放弃'),
    },
    {
      state: t('BUSY', '忙'), detail: t('recognising or delivering', '识别或交付中'),
      tap: t('waits', '等'), tapWhy: t('nothing yet', '先不动'),
      cancel: t('CANCEL', '取消'), cancelWhy: t('session dropped', '整个放弃'),
    },
    {
      state: t('COMPOSING', '答案还在到'), detail: t('answer still arriving', '回答还没写完'),
      tap: t('START', '开始'), tapWhy: t('opens a session', '开一个'),
      cancel: t('CANCEL', '取消'), cancelWhy: t('session dropped', '整个放弃'),
    },
  ]);
  // Step 4: two special keys checked before the common table. Same Transcribe
  // recording and result card as Step 3. One row per phase.
  const specialRows = $derived([
    {
      key: 'finish · trigger', keySub: t('Return key', 'Return 键'),
      state: t('RECORDING', '录音中'), stateSub: t('mic on', '麦克风开着'),
      finish: 'finish=true', finishSub: t('Return finishing on', '开着 Return 结束'),
      route: t('route: stop', '路由：停止'), routeSub: t('recording ends', '录音结束'), tone: 'message',
      outcome: t('AT CURSOR: “See you at noon.”', '光标处：“中午见。”'), outcomeSub: t('result card at cursor', '结果卡落到光标'), phoneLine: t('recording ends → AT CURSOR: “See you at noon.”', '录音结束 → 光标处：“中午见。”'), good: true,
    },
    {
      key: 'finish · trigger', keySub: t('Return key', 'Return 键'),
      state: t('RECORDING', '录音中'), stateSub: t('mic on', '麦克风开着'),
      finish: 'finish=false', finishSub: t('Return finishing off', '关着 Return 结束'),
      route: t('route: none', '路由：无动作'), routeSub: t('does nothing', '什么都不做'), tone: 'blocked',
      outcome: t('still recording', '仍在录音'), outcomeSub: t('no result card', '没有结果卡'), phoneLine: t('does nothing · still recording, no result card', '什么都不做 · 仍在录音，没有结果卡'), good: false,
    },
    {
      key: 'paste-last · trigger', keySub: t('Paste last key', '粘贴上一条的键'),
      state: t('IDLE', '空闲'), stateSub: t('nothing recording', '没在录音'),
      finish: 'finish —', finishSub: t('not checked here', '这里不看'),
      route: t('route: paste', '路由：粘贴'), routeSub: t('pastes last result', '粘贴上一条结果'), tone: 'message',
      outcome: t('AT CURSOR: “See you at noon.”', '光标处：“中午见。”'), outcomeSub: t('previous result card', '上一张结果卡'), phoneLine: t('finish not checked · pastes previous card at cursor', '不看 finish · 粘贴上一张结果卡到光标'), good: true,
    },
    {
      key: 'paste-last · trigger', keySub: t('Paste last key', '粘贴上一条的键'),
      state: t('RECORDING', '录音中'), stateSub: t('mic on', '麦克风开着'),
      finish: 'finish=true', finishSub: t('Return finishing on', '开着 Return 结束'),
      route: t('route: stop', '路由：停止'), routeSub: t('recording ends', '录音结束'), tone: 'message',
      outcome: t('AT CURSOR: “See you at noon.”', '光标处：“中午见。”'), outcomeSub: t('result card at cursor', '结果卡落到光标'), phoneLine: t('recording ends → AT CURSOR: “See you at noon.”', '录音结束 → 光标处：“中午见。”'), good: true,
    },
  ]);
  // Step 5: the same created tap, only Input Monitoring differs.
  const tapPanels = $derived([
    {
      allowed: false,
      label: t('INPUT MONITORING: OFF', '输入监控：未开启'),
      mask: t('granted: modifiers only', '只放行修饰键'),
      verdict: t('NOT INSTALLED', '未装好'),
      why: t(`throw the tap away; retry every ${VOXT_HOTKEY_RETRY_MS / 1000} s`, `丢掉监听，每 ${VOXT_HOTKEY_RETRY_MS / 1000} 秒重试`),
      messages: t(`${HOTKEY_BLOCKED_MESSAGE_COUNT} key messages`, `${HOTKEY_BLOCKED_MESSAGE_COUNT} 条按键消息`),
    },
    {
      allowed: true,
      label: t('INPUT MONITORING: ON', '输入监控：已开启'),
      mask: t('granted: everything asked', '申请的事件全部放行'),
      verdict: t('INSTALLED', '装好了'),
      why: t('every key it asked for arrives', '申请的按键都会到'),
      messages: t(`${HOTKEY_MESSAGE_COUNT} key message`, `${HOTKEY_MESSAGE_COUNT} 条按键消息`),
    },
  ]);
  // Step 8: the three permission gates beside keys and microphone.
  const gateRows = $derived([
    {
      name: t('SPEECH RECOGNITION', '语音识别'), method: 'speech.recognize',
      what: t('reads your recording on this Mac', '在本机读你的录音'),
      use: t('System dictation; Retry only through it', '系统听写；重试也走它时'),
    },
    {
      name: t('SCREEN RECORDING', '屏幕录制'), method: 'screen.window',
      what: t('one picture of the app window', '只拍一张 app 窗口图'),
      use: t('only when Send window is on', '只在打开「发送窗口」时'),
    },
    {
      name: t('SYSTEM AUDIO', '系统声音'), method: 'capture.system',
      what: t('the sound the Mac itself plays', 'Mac 自己播放的声音'),
      use: t('meetings and live captions', '会议和实时字幕'),
    },
  ]);
  // All steps build as a process. Step 1 walks the tap into the helper, the
  // message box and its field rows, then the Go app appears idle and the
  // message switches it to START; Step 2 reveals the routing table one
  // session state at a time; Step 3 compares the same recording with Strict
  // shortcuts off and on; Step 4 compares the two special keys checked
  // before the table; Step 5 plays each tap into a neutral Mac setting,
  // then the OFF/ON answer lands and the onward route breaks or enters the
  // helper; Step 6 compares a created tap whose granted events are read
  // back; Step 7 plays each request into a neutral microphone; Step 8 opens
  // the three other permission gates one card at a time.
  const ANIMATED = [true, true, true, true, true, true, true, true];
  const PHASE_COUNTS = [8, 5, 11, 4, 11, 4, 7, 4];
  // Phone LoopProgress spot per step, kept clear of titles, panels and footnotes.
  const LP_PHONE: [number, number][] = [[225, 489], [225, 489], [225, 271], [270, 12], [225, 271], [225, 484], [225, 489], [225, 486]];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ANIMATED[s] || reduced) { phase = PHASE_COUNTS[s] - 1; return; }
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="key-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="message-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
      </defs>
      {#if !reduced && !(phone && step === 2)}
        {#if phone}<LoopProgress ms={lapMs} {lap} x={LP_PHONE[step][0]} y={LP_PHONE[step][1]} />{:else}<LoopProgress ms={lapMs} {lap} />{/if}
      {/if}
      <text x={W / 2} y={phone ? (step === 2 ? 13 : step === 3 ? 17 : 24) : 32} text-anchor="middle" class="title">{step === 0 ? t(
        `${HOTKEY_PRESS_COUNT} KEY · ${HOTKEY_PROGRAM_COUNT} PROGRAMS · ${HOTKEY_MESSAGE_COUNT} MESSAGE`,
        `${HOTKEY_PRESS_COUNT} 次按键 · ${HOTKEY_PROGRAM_COUNT} 个程序 · ${HOTKEY_MESSAGE_COUNT} 条消息`,
      ) : step === 1 ? t(`ONE KEY · ${HOTKEY_ROUTE_STATE_COUNT} SESSION STATES`, `同一个键 · ${HOTKEY_ROUTE_STATE_COUNT} 种 session 状态`) : step === 2 ? t('SAME RECORDING · STRICT OFF / ON', '同一段录音 · Strict 快捷键关 / 开') : step === 3 ? (phone ? t('SPECIAL KEYS', '特殊按键') : t('SAME RECORDING · SPECIAL KEYS', '同一段录音 · 特殊按键')) : step === 4 ? t('SAME KEY · TWO SETTINGS', '同一个按键 · 两种设置') : step === 5 ? t('CREATED IS NOT INSTALLED', '建好监听，不等于装好') : step === 6 ? t('SAME REQUEST · MICROPHONE OFF / ON', '同一个请求 · 麦克风权限关 / 开') : t('THREE MORE PERMISSION DOORS', '另外三扇权限门')}</text>
      {#if step === 0}
        <text x={W / 2} y={phone ? 45 : 55} text-anchor="middle" class="subtitle">{t('The key becomes a message, not sound', '按键变成消息，不是声音')}</text>
      {:else if step === 1}
        <text x={W / 2} y={phone ? 43 : 55} text-anchor="middle" class="subtitle">{t('What the same dictation key does now', '同一个听写键，现在会做什么')}</text>
      {:else if step === 2}
        <text x={W / 2} y={phone ? (step === 2 ? 30 : 43) : 55} text-anchor="middle" class="subtitle">{phone ? t('Same Transcribe recording; only Strict differs', '同一段 Transcribe 录音，只改 Strict 设置') : t('Same Transcribe recording; only Strict shortcuts differ', '同一段 Transcribe 录音，只改 Strict 快捷键设置')}</text>
      {:else if step === 3}
        <text x={W / 2} y={phone ? 34 : 55} text-anchor="middle" class="subtitle">{t(phone ? 'finish = letting Return stop this recording' : 'finish = letting the Return key stop this recording', 'finish = 允许 Return 停下这段录音')}</text>
        <text x={W / 2} y={phone ? 50 : 72} text-anchor="middle" class="subtitle">{t(phone ? 'Same recording and result card as Step 3' : 'Same Transcribe recording and result card as Step 3', '沿用第 3 步的同一段 Transcribe 录音和结果卡')}</text>
      {:else if step === 4}
        <text x={W / 2} y={phone ? 43 : 55} text-anchor="middle" class="subtitle">{t('Accessibility = a Mac setting', 'Accessibility = Mac 的一项设置')}</text>
        <text x={W / 2} y={phone ? 61 : 72} text-anchor="middle" class="subtitle">{t('It lets helper see keys from other apps', '让 helper 看见其他 app 的按键')}</text>
      {:else if step === 5}
        <text x={W / 2} y={phone ? 43 : 55} text-anchor="middle" class="subtitle">{t('Accessibility is on in both panels', '两幅图的辅助功能都开着')}</text>
        <text x={W / 2} y={phone ? 61 : 72} text-anchor="middle" class="subtitle">{t('Input Monitoring differs', '输入监控不同')}</text>
      {:else if step === 6}
        <text x={W / 2} y={phone ? 43 : 55} text-anchor="middle" class="subtitle">{t('Microphone permission = Mac allows sound input', '麦克风权限 = Mac 允许声音进入')}</text>
        <text x={W / 2} y={phone ? 61 : 72} text-anchor="middle" class="subtitle">{t('Accessibility stays on in both panels', '两幅图都保持 Accessibility 开启')}</text>
      {:else}
        <text x={W / 2} y={phone ? 43 : 55} text-anchor="middle" class="subtitle">{t('How does sound become rows of numbers?', '连续的声音怎样变成一行行数字？')}</text>
      {/if}

      {#if step === 0}
      {#each boxes as box, i}
        {#if phase >= INTRO[i]}
          <g in:fade={{ duration: 250 }}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill={i === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={i === 2 ? 2 : 1} />
          </g>
        {/if}
        {#if i < boxes.length - 1 && phase >= (i === 2 ? 7 : INTRO[i + 1])}
          <line in:fade={{ duration: 250 }} x1={phone ? box.x + box.w / 2 : box.x + box.w} y1={phone ? box.y + box.h : box.y + box.h / 2} x2={phone ? box.x + box.w / 2 : boxes[i + 1].x - 4} y2={phone ? boxes[i + 1].y - 5 : box.y + box.h / 2} stroke={i === 0 ? 'var(--muted)' : 'var(--accent)'} stroke-width="2" marker-end={`url(#${i === 0 ? 'key-arrow' : 'message-arrow'})`} />
        {/if}
      {/each}

      {#if phase >= 0}
      <g in:fade={{ duration: 250 }}>
      <text x={boxes[0].x + boxes[0].w / 2} y={boxes[0].y + (phone ? 17 : 27)} text-anchor="middle" class="label">{t('YOU TAP', '你按一下')}</text>
      <text x={boxes[0].x + boxes[0].w / 2} y={boxes[0].y + (phone ? 43 : 76)} text-anchor="middle" class="key">{phone ? 'Right ⌥ Option' : 'Right ⌥'}</text>
      <text x={boxes[0].x + boxes[0].w / 2} y={boxes[0].y + (phone ? 63 : 105)} text-anchor="middle" class="detail">{t('default · once', '默认键 · 一次')}</text>
      {#if !phone}<text x={boxes[0].x + boxes[0].w / 2} y={boxes[0].y + 132} text-anchor="middle" class="detail">Option</text>{/if}
      </g>
      {/if}

      {#if phase >= 1}
      <g in:fade={{ duration: 250 }}>
      <text x={boxes[1].x + boxes[1].w / 2} y={boxes[1].y + (phone ? 17 : 27)} text-anchor="middle" class="label">SWIFT HELPER</text>
      <text x={boxes[1].x + boxes[1].w / 2} y={boxes[1].y + (phone ? 39 : 65)} text-anchor="middle" class="detail">{t(phone ? 'companion · left ⌥ misses' : 'helper = companion', phone ? '辅助程序 · 左 ⌥ 不匹配' : '辅助程序')}</text>
      <text x={boxes[1].x + boxes[1].w / 2} y={boxes[1].y + (phone ? 61 : 96)} text-anchor="middle" class="detail">{t('spots right ⌥', '认出右边的 ⌥')}</text>
      {#if !phone}<text x={boxes[1].x + boxes[1].w / 2} y={boxes[1].y + 124} text-anchor="middle" class="detail">{t('left ⌥ does not match', '左边的 ⌥ 不匹配')}</text>{/if}
      </g>
      {/if}

      {#if phase >= 2}
      <g in:fade={{ duration: 250 }}>
      <text x={boxes[2].x + boxes[2].w / 2} y={boxes[2].y + (phone ? 20 : 27)} text-anchor="middle" class="label">{t('ONE JSON MESSAGE', '一条 JSON 消息')}</text>
      <text x={boxes[2].x + boxes[2].w / 2} y={boxes[2].y + (phone ? 40 : 49)} text-anchor="middle" class="detail">{t('JSON = names + matching values', 'JSON = 名字 + 对应内容')}</text>
      </g>
      {/if}
      {#if phase >= 3}
      <g in:fade={{ duration: 250 }}>
      <text x={boxes[2].x + 12} y={boxes[2].y + (phone ? 65 : 79)} class="mono">method=hotkey.event</text>
      <text x={boxes[2].x + boxes[2].w - 12} y={boxes[2].y + (phone ? 65 : 79)} text-anchor="end" class="meaning">{t('key message', '按键消息')}</text>
      </g>
      {/if}
      {#if phase >= 4}
      <g in:fade={{ duration: 250 }}>
      <text x={boxes[2].x + 12} y={boxes[2].y + (phone ? 89 : 108)} class="mono">binding=transcribe/0</text>
      {#if phone}
      <text x={boxes[2].x + boxes[2].w / 2} y={boxes[2].y + 104} text-anchor="middle" class="detail">{t('default dictation key', '默认听写键')}</text>
      {:else}
      <text x={boxes[2].x + boxes[2].w - 12} y={boxes[2].y + 108} text-anchor="end" class="meaning">{t('default dictation key', '默认听写键')}</text>
      {/if}
      <text x={boxes[2].x + boxes[2].w / 2} y={boxes[2].y + (phone ? 140 : 158)} text-anchor="middle" class="detail">{t('/0 = first key; counting starts at 0', '/0 = 第 1 个听写键，从 0 开始数')}</text>
      </g>
      {/if}
      {#if phase >= 5}
      <g in:fade={{ duration: 250 }}>
      <text x={boxes[2].x + 12} y={boxes[2].y + (phone ? 120 : 137)} class="mono">phase=trigger</text>
      <text x={boxes[2].x + boxes[2].w - 12} y={boxes[2].y + (phone ? 120 : 137)} text-anchor="end" class="meaning">{t('press happened', '按一下已发生')}</text>
      </g>
      {/if}

      {#if phase >= 6}
      <g in:fade={{ duration: 250 }}>
      <text x={boxes[3].x + boxes[3].w / 2} y={boxes[3].y + (phone ? 16 : 27)} text-anchor="middle" class="label">GO APP</text>
      <text x={boxes[3].x + boxes[3].w / 2} y={boxes[3].y + (phone ? 33 : 62)} text-anchor="middle" class="detail">{t('main program', '主程序')}</text>
      {#if !phone}<text x={boxes[3].x + boxes[3].w / 2} y={boxes[3].y + 148} text-anchor="middle" class="detail">{t('nothing was recording', '此前没在听写')}</text>{/if}
      </g>
      {/if}
      {#if phase >= 7}
      <text in:fade={{ duration: 250 }} x={boxes[3].x + boxes[3].w / 2} y={boxes[3].y + (phone ? 50 : 94)} text-anchor="middle" class="action">{t('START', '开始')}</text>
      <text in:fade={{ duration: 250 }} x={boxes[3].x + boxes[3].w / 2} y={boxes[3].y + (phone ? 66 : 122)} text-anchor="middle" class="detail">{t('Transcribe = dictation', 'Transcribe = 听写')}</text>
      {:else if phase >= 6}
      <text in:fade={{ duration: 250 }} x={boxes[3].x + boxes[3].w / 2} y={boxes[3].y + (phone ? 50 : 94)} text-anchor="middle" class="action idle">{t('idle', '空闲')}</text>
      {/if}

      <text x={W / 2} y={H - (phone ? 34 : 38)} text-anchor="middle" class="footnote">{t('Permission already granted; key route only', '本步假设权限已通过，只画按键路线')}</text>
      <text x={W / 2} y={H - (phone ? 12 : 18)} text-anchor="middle" class="footnote">{t('After Start, Go asks helper for microphone audio.', '开始后，Go app 请 helper 采集麦克风。')}</text>
      {:else if step === 1}
        {#if phone}
          <text x="30" y="62" class="label">{t('DICTATION KEY', '听写键')}</text>
          <text x="164" y="62" class="label">{t('CANCEL KEY', '取消键')}</text>
          {#each routeRows as row, ri}
            {@const cy = 72 + ri * 94}
            {#if phase >= ri + 1}
              <g in:fade={{ duration: 250 }}>
                <rect x="10" y={cy} width="280" height="90" rx="10" fill="var(--bg)" stroke={phase === ri + 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === ri + 1 ? 2 : 1} />
                <text x="20" y={cy + 20} class="phase">{row.state}</text>
                <text x="270" y={cy + 20} text-anchor="end" class="phasedetail">{row.detail}</text>
                <rect x="20" y={cy + 32} width="126" height="50" rx="8" fill="var(--bg)" stroke="var(--line)" />
                <text x="30" y={cy + 52} class="cell">{row.tap}</text>
                <text x="30" y={cy + 69} class="cellwhy">{row.tapWhy}</text>
                <rect x="154" y={cy + 32} width="126" height="50" rx="8" fill="var(--bg)" stroke="var(--line)" />
                <text x="164" y={cy + 52} class="cell">{row.cancel}</text>
                <text x="164" y={cy + 69} class="cellwhy">{row.cancelWhy}</text>
              </g>
            {/if}
          {/each}
        {:else}
          {@const colState = 30}
          {@const colTap = 200}
          {@const colCancel = 470}
          <text x={colState} y="86" class="label">{t('SESSION', 'session 状态')}</text>
          <text x={colTap} y="86" class="label">{t('DICTATION KEY', '听写键')}</text>
          <text x={colCancel} y="86" class="label">{t('CANCEL KEY', '取消键')}</text>
          {#each routeRows as row, ri}
            {@const ry = 98 + ri * 48}
            {#if phase >= ri + 1}
              <g in:fade={{ duration: 250 }}>
                <text x={colState} y={ry + 17} class="phase">{row.state}</text>
                <text x={colState} y={ry + 33} class="phasedetail">{row.detail}</text>
                <rect x={colTap} y={ry} width="250" height="42" rx="9" fill="var(--bg)" stroke={phase === ri + 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === ri + 1 ? 2 : 1} />
                <text x={colTap + 12} y={ry + 18} class="cell">{row.tap}</text>
                <text x={colTap + 12} y={ry + 34} class="cellwhy">{row.tapWhy}</text>
                <rect x={colCancel} y={ry} width="230" height="42" rx="9" fill="var(--bg)" stroke={phase === ri + 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === ri + 1 ? 2 : 1} />
                <text x={colCancel + 12} y={ry + 18} class="cell">{row.cancel}</text>
                <text x={colCancel + 12} y={ry + 34} class="cellwhy">{row.cancelWhy}</text>
              </g>
            {/if}
          {/each}
        {/if}
        <text x={W / 2} y={H - (phone ? 34 : 38)} text-anchor="middle" class="footnote">{t('Long press: down starts, up stops.', '长按：按下开始，松开停止。')}</text>
        <text x={W / 2} y={H - (phone ? 12 : 18)} text-anchor="middle" class="footnote">{t('Return-finish and paste-last: see Step 4.', 'Return 结束和粘贴上一条见第 4 步。')}</text>
      {:else if step === 2}
        {#if phone}
          <rect x="8" y="34" width="324" height="20" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="48" text-anchor="middle" class="detail">{phase <= 2 ? t('Transcribe · RECORDING · mic on', 'Transcribe · 录音中 · 麦克风开着') : phase >= 9 ? t('Transcribe · recording ended', 'Transcribe · 录音已结束') : t('OFF ended · ON still recording', '关：已结束 · 开：仍在录音')}</text>

          {#each [0, 1] as side}
            {@const strictOn = side === 1}
            {@const panelY = side === 0 ? 52 : 130}
            {@const panelH = side === 0 ? 74 : 110}
            {@const base = side === 0 ? 1 : 5}
            {@const inserted = side === 0 ? phase >= 4 : phase >= 10}
            <g transform={`translate(8 ${panelY})`}>
              <rect width="324" height={panelH} rx="10" fill="var(--bg)" stroke="var(--line)" />
              <text x="10" y={side === 0 ? 13 : 13} class="label">{strictOn ? t('STRICT SHORTCUTS: ON', 'Strict 快捷键：开') : t('STRICT SHORTCUTS: OFF (default)', 'Strict 快捷键：关（默认）')}</text>

              {#if phase >= base}
              <g in:fade={{ duration: 250 }}>
              <rect x="8" y="17" width="308" height="32" rx="7" fill="var(--bg)" stroke={phase >= base + 1 ? (strictOn ? 'var(--eos)' : 'var(--accent)') : 'var(--line)'} />
              <text x="16" y="30" class="pkey">{t('Rewrite key · rewrite/0', 'Rewrite 键 · rewrite/0')}</text>
              {#if phase >= base + 1}
              <text x="306" y="30" text-anchor="end" class={strictOn ? 'blocked' : 'message'}>{strictOn ? t('route: none', '路由：无动作') : t('route: stop', '路由：停止')}</text>
              <text x="16" y="44" class="pdetail">{strictOn ? t('other feature · does nothing; no stop', '另一个功能 · 什么都不做，不停止') : t('other feature · any dictation key stops', '另一个功能 · 任何听写键都能停')}</text>
              {/if}
              </g>
              {/if}

              {#if strictOn && phase >= 7}
              <g in:fade={{ duration: 250 }}>
              <rect x="8" y="53" width="308" height="32" rx="7" fill="var(--bg)" stroke={phase >= 8 ? 'var(--accent)' : 'var(--line)'} />
              <text x="16" y="66" class="pkey">{t('Transcribe key · transcribe/0', 'Transcribe 键 · transcribe/0')}</text>
              {#if phase >= 8}
              <text x="306" y="66" text-anchor="end" class="message">{t('route: stop', '路由：停止')}</text>
              <text x="16" y="80" class="pdetail">{t('starting feature · only its bindings stop', '发起录音的功能 · 只有它的绑定能停')}</text>
              {/if}
              </g>
              {/if}

              {#if inserted}
              <g in:fade={{ duration: 250 }}>
              <rect x="8" y={side === 0 ? 53 : 89} width="308" height="18" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="162" y={side === 0 ? 66 : 102} text-anchor="middle" class="cell">{t('AT CURSOR: “See you at noon.”', '光标处：“中午见。”')}</text>
              </g>
              {/if}
            </g>
          {/each}
        {:else}
          {#each [0, 1] as side}
            {@const strictOn = side === 1}
            {@const panelX = side === 0 ? 20 : 370}
            {@const base = side === 0 ? 1 : 5}
            {@const stopped = side === 0 ? phase >= 3 : phase >= 9}
            {@const inserted = side === 0 ? phase >= 4 : phase >= 10}
            <g transform={`translate(${panelX} 70)`}>
              <rect width="330" height="208" rx="12" fill="var(--bg)" stroke="var(--line)" />
              <text x="14" y="20" class="label">{strictOn ? t('STRICT SHORTCUTS: ON', 'Strict 快捷键：开') : t('STRICT SHORTCUTS: OFF (default)', 'Strict 快捷键：关（默认）')}</text>

              <rect x="14" y="26" width="302" height="30" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="165" y="45" text-anchor="middle" class="cell">{stopped ? t('Transcribe · recording ended', 'Transcribe · 录音已结束') : t('Transcribe · RECORDING · mic on', 'Transcribe · 录音中 · 麦克风开着')}</text>

              {#if phase >= base}
              <g in:fade={{ duration: 250 }}>
              <rect x="14" y="60" width="302" height="54" rx="8" fill="var(--bg)" stroke={phase >= base + 1 ? (strictOn ? 'var(--eos)' : 'var(--accent)') : 'var(--line)'} />
              <text x="24" y="77" class="phasedetail">{t("PRESS · other feature's key (Rewrite = rewrite text)", '按 · 另一个功能的听写键（Rewrite = 改写文字）')}</text>
              <text x="24" y="95" class="cell">{t('Rewrite key · rewrite/0', 'Rewrite 键 · rewrite/0')}</text>
              {#if phase >= base + 1}
              <text x="306" y="95" text-anchor="end" class={strictOn ? 'blocked' : 'message'}>{strictOn ? t('route: none', '路由：无动作') : t('route: stop', '路由：停止')}</text>
              <text x="24" y="109" class="detail">{strictOn ? t('other feature · does nothing; no stop', '另一个功能 · 什么都不做，不停止') : t('other feature · any dictation key stops', '另一个功能 · 任何听写键都能停')}</text>
              {/if}
              </g>
              {/if}

              {#if strictOn && phase >= 7}
              <g in:fade={{ duration: 250 }}>
              <rect x="14" y="118" width="302" height="54" rx="8" fill="var(--bg)" stroke={phase >= 8 ? 'var(--accent)' : 'var(--line)'} />
              <text x="24" y="135" class="phasedetail">{t("PRESS · the starting feature's key (Transcribe)", '按 · 发起录音那个功能的键（Transcribe）')}</text>
              <text x="24" y="153" class="cell">{t('Transcribe key · transcribe/0', 'Transcribe 键 · transcribe/0')}</text>
              {#if phase >= 8}
              <text x="306" y="153" text-anchor="end" class="message">{t('route: stop', '路由：停止')}</text>
              <text x="24" y="167" class="detail">{t('starting feature · only its bindings stop', '发起录音的功能 · 只有它的绑定能停')}</text>
              {/if}
              </g>
              {/if}

              {#if inserted}
              <g in:fade={{ duration: 250 }}>
              <rect x="14" y="176" width="302" height="22" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="165" y="191" text-anchor="middle" class="cell">{t('AT CURSOR: “See you at noon.”', '光标处：“中午见。”')}</text>
              </g>
              {/if}
            </g>
          {/each}
        {/if}

        {#if phase >= 2}
        <g in:fade={{ duration: 250 }}>
          <rect x={phone ? 48 : 214} y={phone ? 244 : 288} width="9" height="9" rx="2" fill="var(--accent)" />
          <text x={phone ? 61 : 229} y={phone ? 253 : 297} class="detail">{t('stop → answer at cursor', '停止 → 结果落到光标')}</text>
        </g>
        {/if}
        {#if phase >= 6}
        <g in:fade={{ duration: 250 }}>
          <rect x={phone ? 198 : 390} y={phone ? 244 : 288} width="9" height="9" rx="2" fill="var(--eos)" />
          <text x={phone ? 211 : 405} y={phone ? 253 : 297} class="detail">{t('does nothing', '不做动作')}</text>
        </g>
        {/if}
        {#if phone}
          <text x={W / 2} y="270" text-anchor="middle" class="footnote">{t('Same recording in both; OFF is the default.', '两幅图同一录音；关（默认）。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={254} y={136} />{/if}
        {:else}
          <text x={W / 2} y={H - 38} text-anchor="middle" class="footnote">{t('Same constructed Transcribe recording in both panels.', '两幅图是同一段构造的 Transcribe 录音。')}</text>
          <text x={W / 2} y={H - 18} text-anchor="middle" class="footnote">{t('Strict shortcuts is a setting, off by default.', 'Strict 快捷键是一项设置，默认关。')}</text>
        {/if}
      {:else if step === 3}
        {#if phone}
          {#each specialRows as row, ri}
            {@const ry = 55 + ri * 57}
            {#if phase >= ri}
              <g in:fade={{ duration: 250 }}>
                <rect x="8" y={ry} width="324" height="54" rx="10" fill="var(--bg)" stroke={phase === ri ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === ri ? 2 : 1} />
                <text x="20" y={ry + 15} class="mono">{row.key}</text>
                <text x="320" y={ry + 15} text-anchor="end" class="label">{row.state}</text>
                <text x="20" y={ry + 32} class="mono">{row.finish}</text>
                <text x="320" y={ry + 32} text-anchor="end" class={row.tone}>{row.route}</text>
                <text x="20" y={ry + 49} class="detail">{row.phoneLine}</text>
              </g>
            {/if}
          {/each}
          <rect x="14" y="284" width="10" height="10" rx="2" fill="var(--accent)" />
          <text x="28" y="293" class="detail">{t('stop/paste → result', '停止/粘贴 → 结果')}</text>
          {#if phase >= 1}
            <rect x="184" y="284" width="10" height="10" rx="2" fill="var(--eos)" />
            <text x="198" y="293" class="detail">{t('none → still recording', '无动作 → 继续录音')}</text>
          {/if}
          <text x={W / 2} y={H - 34} text-anchor="middle" class="footnote">{t('Paste last stops only on its own Return chord.', '粘贴上一条只在它自己的键是 Return 时停止。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Checked before the common dictation table.', '路由先查这两个特殊键，再查普通听写表。')}</text>
        {:else}
          {@const colKey = 32}
          {@const colState = 178}
          {@const colFinish = 290}
          {@const colRoute = 402}
          {@const colResult = 508}
          <text x={colKey} y="88" class="label">{t('KEY', '按键')}</text>
          <text x={colState} y="88" class="label">{t('SESSION', 'session 状态')}</text>
          <text x={colFinish} y="88" class="label">{t('FINISH', 'finish')}</text>
          <text x={colRoute} y="88" class="label">{t('ROUTE', '路由')}</text>
          <text x={colResult} y="88" class="label">{t('RESULT', '结果')}</text>
          {#each specialRows as row, ri}
            {@const ry = 96 + ri * 48}
            {#if phase >= ri}
              <g in:fade={{ duration: 250 }}>
                <rect x="20" y={ry} width="680" height="42" rx="9" fill="var(--bg)" stroke={phase === ri ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === ri ? 2 : 1} />
                <text x={colKey} y={ry + 17} class="mono">{row.key}</text>
                <text x={colKey} y={ry + 33} class="phasedetail">{row.keySub}</text>
                <text x={colState} y={ry + 17} class="label">{row.state}</text>
                <text x={colState} y={ry + 33} class="phasedetail">{row.stateSub}</text>
                <text x={colFinish} y={ry + 17} class="mono">{row.finish}</text>
                <text x={colFinish} y={ry + 33} class="phasedetail">{row.finishSub}</text>
                <text x={colRoute} y={ry + 17} class={row.tone}>{row.route}</text>
                <text x={colRoute} y={ry + 33} class="phasedetail">{row.routeSub}</text>
                <text x={colResult} y={ry + 17} class={row.good ? 'message' : 'detail'}>{row.outcome}</text>
                <text x={colResult} y={ry + 33} class="phasedetail">{row.outcomeSub}</text>
              </g>
            {/if}
          {/each}
          <rect x="194" y="294" width="10" height="10" rx="2" fill="var(--accent)" />
          <text x="210" y="303" class="detail">{t('stop or paste → result at cursor', '停止或粘贴 → 结果到光标')}</text>
          {#if phase >= 1}
            <rect x="410" y="294" width="10" height="10" rx="2" fill="var(--eos)" />
            <text x="426" y="303" class="detail">{t('no action → recording continues', '无动作 → 录音继续')}</text>
          {/if}
          <text x={W / 2} y={H - 38} text-anchor="middle" class="footnote">{t('Paste last stops only on its own Return chord.', '粘贴上一条只在它自己的键是 Return 时停止。')}</text>
          <text x={W / 2} y={H - 18} text-anchor="middle" class="footnote">{t('Checked before the common dictation table.', '路由先查这两个特殊键，再查普通听写表。')}</text>
        {/if}
      {:else if step === 4}
        {#each permissionPanels as panel, pi}
          {@const base = pi === 0 ? 1 : 6}
          {@const keyX = phone ? 12 : 16}
          {@const keyW = phone ? 68 : 82}
          {@const gateX = phone ? 99 : 119}
          {@const gateW = phone ? 82 : 92}
          {@const helperX = phone ? 200 : 232}
          {@const helperW = phone ? 68 : 82}
          <g transform={`translate(${panel.x} ${panel.y})`}>
            <rect width={phone ? 280 : 330} height={phone ? 190 : 210} rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="16" y="24" class="label">{panel.allowed ? t('ACCESSIBILITY: ON', '已开启 Accessibility') : t('ACCESSIBILITY: OFF', '未开启 Accessibility')}</text>

            {#if phase >= base}
            <g in:fade={{ duration: 250 }}>
            <rect x={keyX} y="48" width={keyW} height="68" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x={keyX + keyW / 2} y="68" text-anchor="middle" class="label">{t('YOU TAP', '你按一下')}</text>
            <text x={keyX + keyW / 2} y="91" text-anchor="middle" class="compare-key">Right ⌥</text>
            <text x={keyX + keyW / 2} y="110" text-anchor="middle" class="detail">Option</text>
            </g>
            {/if}

            {#if phase >= base + 1}
            <g in:fade={{ duration: 250 }}>
            <line x1={keyX + keyW} y1="82" x2={gateX - 4} y2="82" stroke="var(--muted)" stroke-width="2" marker-end="url(#key-arrow)" />
            <rect x={gateX} y="48" width={gateW} height="68" rx="9" fill="var(--bg)" stroke={phase >= base + 2 ? (panel.allowed ? 'var(--accent)' : 'var(--eos)') : 'var(--line)'} />
            <text x={gateX + gateW / 2} y="70" text-anchor="middle" class="label">MAC</text>
            <text x={gateX + gateW / 2} y="91" text-anchor="middle" class="detail">{t('setting', '设置')}</text>
            </g>
            {/if}

            {#if phase >= base + 2}
            <g in:fade={{ duration: 250 }}>
            <text x={gateX + gateW / 2} y="110" text-anchor="middle" class={panel.allowed ? 'action' : 'blocked'}>{panel.allowed ? 'ON' : 'OFF'}</text>
            <line x1={gateX + gateW} y1="82" x2={helperX - 5} y2="82" stroke={phase >= base + 3 ? (panel.allowed ? 'var(--accent)' : 'var(--eos)') : 'var(--muted)'} stroke-width="2" marker-end={phase >= base + 3 && panel.allowed ? 'url(#message-arrow)' : undefined} />
            </g>
            {/if}

            {#if phase >= base + 3}
            <g in:fade={{ duration: 250 }}>
            {#if !panel.allowed}<text x={(gateX + gateW + helperX) / 2} y="77" text-anchor="middle" class="blocked-x">×</text>{/if}
            <rect x={helperX} y="48" width={helperW} height="68" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x={helperX + helperW / 2} y="70" text-anchor="middle" class="label">HELPER</text>
            <text x={helperX + helperW / 2} y="96" text-anchor="middle" class="detail">{panel.allowed ? t('key seen', '看见按键') : t('no key', '看不见')}</text>
            </g>
            {/if}

            {#if phase >= base + 4}
            <g in:fade={{ duration: 250 }}>
            <text x={(phone ? 280 : 330) / 2} y={phone ? 150 : 158} text-anchor="middle" class={panel.allowed ? 'message' : 'blocked'}>{panel.allowed
              ? t(`${HOTKEY_MESSAGE_COUNT} key message`, `${HOTKEY_MESSAGE_COUNT} 条按键消息`)
              : t(`${HOTKEY_BLOCKED_MESSAGE_COUNT} key messages`, `${HOTKEY_BLOCKED_MESSAGE_COUNT} 条按键消息`)}</text>
            <text x={(phone ? 280 : 330) / 2} y={phone ? 174 : 184} text-anchor="middle" class="action">{panel.allowed ? t('Go app: START', 'Go app：开始') : t('Go app: idle', 'Go app：仍空闲')}</text>
            </g>
            {/if}
          </g>
        {/each}
        <text x={W / 2} y={H - (phone ? 34 : 38)} text-anchor="middle" class="footnote">{t('Both panels use the same Right Option tap.', '两幅图里，你都按同一个右 Option。')}</text>
        <text x={W / 2} y={H - (phone ? 12 : 18)} text-anchor="middle" class="footnote">{t('The Go app starts idle.', 'Go app 起初都空闲。')}</text>
      {:else if step === 5}
        {#each tapPanels as panel, pi}
          {@const panelX = phone ? 10 : (pi === 0 ? 20 : 370)}
          {@const panelY = phone ? (pi === 0 ? 76 : 280) : 78}
          {@const panelW = phone ? 280 : 330}
          {@const panelH = phone ? 190 : 210}
          <g transform={`translate(${panelX} ${panelY})`}>
            <rect width={panelW} height={panelH} rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="16" y={phone ? 22 : 24} class="label">{panel.label}</text>

            {#if phase >= 1}
            <g in:fade={{ duration: 250 }}>
            <rect x="16" y={phone ? 30 : 32} width={panelW - 32} height={phone ? 36 : 40} rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x={panelW / 2} y={phone ? 46 : 50} text-anchor="middle" class="label">{t('MAC CREATES THE TAP', '系统建好监听')}</text>
            <text x={panelW / 2} y={phone ? 60 : 66} text-anchor="middle" class="detail">{t('a tap object exists', '监听对象出现了')}</text>
            </g>
            {/if}

            {#if phase >= 2}
            <g in:fade={{ duration: 250 }}>
            <rect x="16" y={phone ? 70 : 80} width={panelW - 32} height={phone ? 56 : 58} rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x={panelW / 2} y={phone ? 88 : 98} text-anchor="middle" class="label">{t('READ BACK THE GRANTED EVENTS', '读回系统放行的事件')}</text>
            <text x={panelW / 2} y={phone ? 104 : 114} text-anchor="middle" class="mono">{t('asked: keys + clicks + modifiers', '申请：按键 + 点击 + 修饰键')}</text>
            <text x={panelW / 2} y={phone ? 122 : 130} text-anchor="middle" class={panel.allowed ? 'message' : 'blocked'}>{panel.mask}</text>
            </g>
            {/if}

            {#if phase >= 3}
            <g in:fade={{ duration: 250 }}>
            <rect x="16" y={phone ? 130 : 146} width={panelW - 32} height={phone ? 54 : 60} rx="9" fill="var(--bg)" stroke={panel.allowed ? 'var(--accent)' : 'var(--eos)'} />
            <text x={panelW / 2} y={phone ? 146 : 166} text-anchor="middle" class={panel.allowed ? 'message' : 'blocked'}>{panel.verdict}</text>
            <text x={panelW / 2} y={phone ? 162 : 182} text-anchor="middle" class="detail">{panel.why}</text>
            <text x={panelW / 2} y={phone ? 177 : 198} text-anchor="middle" class="detail">{panel.messages}</text>
            </g>
            {/if}
          </g>
        {/each}
        <text x={W / 2} y={H - (phone ? 34 : 38)} text-anchor="middle" class="footnote">{t('Both panels have Accessibility on.', '两幅图的辅助功能都开着。')}</text>
        <text x={W / 2} y={H - (phone ? 12 : 18)} text-anchor="middle" class="footnote">{t('Reading the tap list needs no permission.', '读取监听列表不需要权限。')}</text>
      {:else if step === 6}
        {#each permissionPanels as panel, pi}
          {@const base = pi === 0 ? 1 : 4}
          {@const panelW = phone ? 280 : 330}
          <g transform={`translate(${panel.x} ${panel.y})`}>
            <rect width={panelW} height={phone ? 200 : 210} rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="16" y="24" class="label">{panel.allowed ? t('MICROPHONE: ON', '麦克风权限：已开启') : t('MICROPHONE: OFF', '麦克风权限：未开启')}</text>

            {#if phase >= base}
            <g in:fade={{ duration: 250 }}>
            <rect x="25" y="38" width={panelW - 50} height="58" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x={panelW / 2} y="56" text-anchor="middle" class="label">{t('GO APP → HELPER', 'Go app → helper')}</text>
            <text x={panelW / 2} y="75" text-anchor="middle" class="mono">capture.start</text>
            <text x={panelW / 2} y="91" text-anchor="middle" class="detail">{t('please start recording', '请开始录音')}</text>
            <line x1={panelW / 2} y1="96" x2={panelW / 2} y2="105" stroke="var(--accent)" stroke-width="2" marker-end="url(#message-arrow)" />
            </g>
            {/if}

            {#if phase >= base + 1}
            <g in:fade={{ duration: 250 }}>
            <rect x="25" y="108" width={panelW - 50} height="48" rx="9" fill={phase >= base + 2 && panel.allowed ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= base + 2 ? (panel.allowed ? 'var(--accent)' : 'var(--eos)') : 'var(--line)'} />
            <text x={panelW / 2} y="127" text-anchor="middle" class="label">{t('MAC MICROPHONE', 'Mac 麦克风')}</text>
            </g>
            {/if}

            {#if phase >= base + 2}
            <g in:fade={{ duration: 250 }}>
            <text x={panelW / 2} y="147" text-anchor="middle" class={panel.allowed ? 'message' : 'blocked'}>{panel.allowed ? t('sound may enter', '允许声音进入') : t('sound is blocked', '声音被挡住')}</text>

            {#if panel.allowed}
              <text x={panelW / 2} y={phone ? 178 : 184} text-anchor="middle" class="message">{t('sound → helper → Go app', '声音 → helper → Go app')}</text>
              <text x={panelW / 2} y={phone ? 195 : 204} text-anchor="middle" class="action">{t('recording starts', '录音开始')}</text>
            {:else}
              <text x={panelW / 2} y={phone ? 176 : 182} text-anchor="middle" class="mono">permission_denied</text>
              <text x={panelW / 2} y={phone ? 195 : 204} text-anchor="middle" class="blocked">{t('Permission refused; no recording', '权限被拒绝，录音没有开始')}</text>
            {/if}
            </g>
            {/if}
          </g>
        {/each}
        <text x={W / 2} y={H - (phone ? 34 : 38)} text-anchor="middle" class="footnote">{t('Both send the same request after the hotkey.', '按键后，两边发出同一个请求。')}</text>
        <text x={W / 2} y={H - (phone ? 12 : 18)} text-anchor="middle" class="footnote">{t('Permission unblocks sound; the mic must also work.', '权限只取消阻拦；麦克风还要能收音。')}</text>
      {:else}
        {#each gateRows as gate, gi}
          {@const gy = phone ? [76, 194, 312][gi] : [94, 160, 226][gi]}
          {@const gw = phone ? 280 : 660}
          {@const gh = phone ? 112 : 58}
          <g transform={`translate(${phone ? 10 : 20} ${gy})`}>
            {#if phase >= gi + 1}
              <g in:fade={{ duration: 250 }}>
                <rect width={gw} height={gh} rx="10" fill="var(--bg)" stroke={phase === gi + 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === gi + 1 ? 2 : 1} />
                <text x="12" y={phone ? 22 : 24} class="label">{gate.name}</text>
                <text x={phone ? 12 : 200} y={phone ? 42 : 36} class="mono">{gate.method}</text>
                <text x={phone ? 12 : 340} y={phone ? 64 : 24} class="detail">{gate.what}</text>
                <text x={phone ? 12 : 340} y={phone ? 84 : 42} class="detail">{gate.use}</text>
                {#if !phone}<text x="12" y="54" class="phasedetail">{t('a Mac setting', '一项 Mac 设置')}</text>{/if}
              </g>
            {/if}
          </g>
        {/each}
        {#if phase >= 3}
          {#if phone}
            <text in:fade={{ duration: 250 }} x={W / 2} y="446" text-anchor="middle" class="detail">{t(`status reads ${VOXT_STATUS_PERMISSION_COUNT} permissions;`, `状态调用读 ${VOXT_STATUS_PERMISSION_COUNT} 项权限；`)}</text>
            <text in:fade={{ duration: 250 }} x={W / 2} y="466" text-anchor="middle" class="detail">{t('System Audio has no read.', '系统声音只能申请。')}</text>
          {:else}
            <text in:fade={{ duration: 250 }} x={W / 2} y="300" text-anchor="middle" class="detail">{t(`status reads ${VOXT_STATUS_PERMISSION_COUNT} permissions; System Audio has no read.`, `状态调用读 ${VOXT_STATUS_PERMISSION_COUNT} 项权限；系统声音只能申请。`)}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - (phone ? 34 : 38)} text-anchor="middle" class="footnote">{t(`These add ${VOXT_EXTRA_PERMISSION_COUNT} doors to keys and microphone.`, `在按键和麦克风之外，再加 ${VOXT_EXTRA_PERMISSION_COUNT} 扇门。`)}</text>
        <text x={W / 2} y={H - (phone ? 12 : 18)} text-anchor="middle" class="footnote">{t('The helper never asks on its own; the app asks.', 'helper 不会自己申请，是 app 去申请。')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 12px; fill: var(--muted); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .key { font-family: var(--mono); font-size: 19px; font-weight: 700; fill: var(--fg); }
  .compare-key { font-family: var(--mono); font-size: 17px; font-weight: 700; fill: var(--fg); }
  .blocked { font-size: 12px; font-weight: 700; fill: var(--eos); }
  .blocked-x { font-size: 22px; font-weight: 700; fill: var(--eos); }
  .message { font-size: 12px; font-weight: 700; fill: var(--accent); }
  .mono { font-family: var(--mono); font-size: 10px; fill: var(--fg); }
  .meaning { font-size: 10px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 700; fill: var(--fg); }
  .action.idle { font-weight: 600; fill: var(--muted); }
  .phase { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .phasedetail { font-size: 10px; fill: var(--fg); }
  .cell { font-size: 14px; font-weight: 700; fill: var(--fg); }
  .cellwhy { font-size: 10px; fill: var(--fg); }
  .pkey { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .pdetail { font-size: 11px; fill: var(--fg); }
  @media (max-width: 600px) {
    .title { font-size: 14px; }
    .subtitle, .label, .detail, .mono, .meaning, .footnote, .phasedetail, .cellwhy { font-size: 12px; }
    .compare-key { font-size: 15px; }
    .action, .cell, .phase { font-size: 13px; }
  }
</style>
