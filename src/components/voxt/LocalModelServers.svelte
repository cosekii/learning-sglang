<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_OMNI_START_TIMEOUT_S,
    VOXT_OMNI_IDLE_TIMEOUT_MIN,
    VOXT_OMNI_STALL_TIMEOUT_S,
    VOXT_OMNI_HEARTBEAT_MS,
    VOXT_OMNI_BEFORE_LOAD_S,
    VOXT_OMNI_SHUTDOWN_GRACE_S,
    VOXT_OMNI_TERMINATE_GRACE_S,
    VOXT_OMNI_DEMO_READY_S,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'Voxt starts the speech model as its own program, qwen3_asr_server. A cold load takes up to 180 s, and a crash ends only that program.',
    captionZh: 'Voxt 把语音模型当成另一个程序 qwen3_asr_server 启动。冷启动最多等 180 秒；崩掉的是这个程序，不是应用。',
  }, {
    caption: 'When no warm server exists, the app finds the program and starts it. It waits for the first JSON line; failed or 180 s without one kills it.',
    captionZh: '没有热好的服务器时，应用找到程序并启动它。应用等第一行 JSON；failed 或 180 秒没等到就杀掉它。',
  }, {
    caption: 'Each use of a server is a lease; the first marks it busy. A switch waits for the old one to stop; at 180s the next starts anyway.',
    captionZh: '每次使用服务器都算一次租用；第一次把它标成忙。换模型要等旧的停；满 180 秒就启动下一个。',
  }, {
    caption: 'After the last use, ten minutes with no use stops the server. While it serves, each heartbeat resets a 15s timer; a 15s gap kills it.',
    captionZh: '最后一次用完之后，十分钟没人用就停掉服务器。服务时，每次心跳把 15 秒的计时器归零；15 秒没心跳就杀掉它。',
  }];

  const ariaLabels = [{
    en: 'A Voxt app process holds a runtime that supervises separate server processes. The runtime starts a speech server named qwen3_asr_server and, beside it, a Silero voice-activity server. They listen on 127.0.0.1. A tag says a cold load can take up to 180 seconds, and a cross says a crash ends the server process, not the app.',
    zh: '一个 Voxt 应用进程里有一个 runtime，负责看管分开的服务器进程。runtime 启动一个叫 qwen3_asr_server 的语音服务器，旁边再启动一个 Silero 语音活动检测服务器。它们监听 127.0.0.1。一个标签写着冷启动最多要 180 秒，一个叉写着崩掉的是服务器进程，不是应用。',
  }, {
    en: 'One setup and two separate runs. Locate finds the binary through $VOXTNEW_OMNI_RUNTIME or the app bundle; spawn runs it with --supervised and --port 0; wait reads its first JSON line, with no draft. RUN A gets a ready line with host, port, model name and server pid, so it ends up; RUN B gets failed, or no line in 180 seconds, and its process is killed. Before the model loads, the runtime asks the memory budget to make room, for at most 5 seconds.',
    zh: '一次准备、两次分开的运行。locate 通过 $VOXTNEW_OMNI_RUNTIME 或应用包找到程序；spawn 用 --supervised 和 --port 0 运行它；wait 读第一行 JSON，本例没有 draft。RUN A 拿到带 host、port、模型名和服务器 pid 的 ready 行，启动完成；RUN B 拿到 failed，或 180 秒没有一行，它的进程被杀。加载模型之前，runtime 先请内存预算让出位置，最多等 5 秒。',
  }, {
    en: 'Model A has two uses, drawn as two leases, so the model is busy. Switching to model B retires A: A stops accepting uses and is marked draining. Use 1 ends and one lease is left; use 2 ends and A stops. B waits until A has stopped or the 180 second deadline passes, then starts and becomes ready. A small Silero server runs beside the speech model.',
    zh: '模型 A 有两次使用，画成两个租用，所以模型是忙的。换到模型 B 时，A 被停用：不再接新的使用，并标成正在排空。使用 1 结束，还剩一个租用；使用 2 也结束，A 才停。B 等 A 停，或者等 180 秒期限过去，再启动并变成就绪。旁边还有一个小 Silero 服务器陪着语音模型跑。',
  }, {
    en: 'Two separate runs end a server. RUN A is unused time: after the last lease, a bar fills to 10 minutes, then that server is stopped. RUN B is a silent reply on another server: three heartbeats arrive one per phase and each resets a 15 second bar to zero; the bar shows 6 seconds of silence, then an explicit jump to 15 seconds, and that server is killed.',
    zh: '两次分开的运行让服务器结束。RUN A 是没人用的时间：最后一个租用结束后，一条横条走到 10 分钟，那个服务器就停。RUN B 是另一个服务器上的沉默回答：三次心跳一相来一次，每次把 15 秒的横条归零；横条先显示沉默 6 秒，再明确跳到 15 秒，那个服务器被杀。',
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
  const H = $derived((phone ? [640, 660, 660, 660] : [520, 540, 540, 540])[step]);

  const leases = $derived(phase >= 3 ? 0 : phase >= 2 ? 1 : 2);
  const use1Active = $derived(phase < 2);
  const use2Active = $derived(phase < 3);
  const idleFill = $derived(phase >= 2 ? 1 : phase >= 1 ? 0.5 : 0);
  const stallElapsed = $derived(phase >= 4 ? VOXT_OMNI_STALL_TIMEOUT_S : phase >= 3 ? 6 : 0);
  const stallFill = $derived(stallElapsed / VOXT_OMNI_STALL_TIMEOUT_S);
  const ticksShown = $derived(Math.min(phase + 1, 3));
  const stallKilled = $derived(phase >= 4);

  const PHASE_COUNTS = [5, 6, 6, 6];
  const PHASE_MS = 1000;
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('THE MODEL IS ITS OWN PROGRAM', '模型是另一个程序')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t('the app supervises it over 127.0.0.1', '应用通过 127.0.0.1 看管它')}</text>
        {#if phone}
          <rect x="15" y="66" width="270" height="150" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="92" class="label">{t('VOXT APP · one process', 'VOXT 应用 · 一个进程')}</text>
          {#if phase >= 1}
            <rect x="28" y="104" width="244" height="98" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="44" y="130" class="label">{t('RUNTIME', 'RUNTIME')}</text>
            <text x="44" y="152" class="detail">{t('starts, watches, stops', '启动、看管、停止')}</text>
            <text x="44" y="176" class="detail muted">{t('one program per model', '每个模型一个程序')}</text>
          {/if}
          <rect x="15" y="238" width="270" height="84" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="30" y="264" class="label">{t('SPEECH SERVER', '语音服务器')}</text>
          <text x="30" y="286" class="mono">qwen3_asr_server</text>
          {#if phase >= 2}
            <text x="30" y="306" class="detail muted">{t('cold load up to 180 s', '冷启动最多 180 秒')}</text>
          {/if}
          <rect x="15" y="344" width="270" height="84" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="370" class="label">{t('SILERO VAD', 'SILERO 语音检测')}</text>
          <text x="30" y="392" class="detail">{t('finds the speech', '找出哪段是说话')}</text>
          {#if phase >= 4}
            <text x="30" y="454" class="cut">{t('a crash ends the server, not the app', '崩掉的是服务器，不是应用')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('one speech model at a time; Silero runs beside it', '同一时间一个语音模型；Silero 在旁边跑')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('Source: internal/omni/runtime.go:30-34,101-102.', '出处：internal/omni/runtime.go:30-34,101-102。')}</text>
        {:else}
          <rect x="20" y="88" width="300" height="360" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="116" class="label">{t('VOXT APP · one process', 'VOXT 应用 · 一个进程')}</text>
          {#if phase >= 1}
            <rect x="36" y="140" width="268" height="280" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="52" y="170" class="label">{t('RUNTIME', 'RUNTIME')}</text>
            <text x="52" y="196" class="detail">{t('starts, watches, stops', '启动、看管、停止')}</text>
            <text x="52" y="220" class="detail muted">{t('one program per model', '每个模型一个程序')}</text>
          {/if}
          <rect x="400" y="108" width="300" height="120" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="416" y="136" class="label">{t('SPEECH SERVER', '语音服务器')}</text>
          <text x="416" y="162" class="mono">qwen3_asr_server</text>
          {#if phase >= 2}
            <text x="416" y="190" class="detail muted">{t('on 127.0.0.1, its own port', '在 127.0.0.1 上，自己的端口')}</text>
          {/if}
          <rect x="400" y="260" width="300" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="416" y="288" class="label">{t('SILERO VAD', 'SILERO 语音检测')}</text>
          <text x="416" y="314" class="detail">{t('finds the speech', '找出哪段是说话')}</text>
          {#if phase >= 3}
            <text x="416" y="342" class="detail muted">{t('a second small server', '第二个小服务器')}</text>
          {/if}
          {#if phase >= 2}
            <line x1="304" y1="168" x2="400" y2="168" stroke="var(--accent)" stroke-width="2" />
            <text x="352" y="158" text-anchor="middle" class="detail">{t('HTTP', 'HTTP')}</text>
          {/if}
          {#if phase >= 4}
            <text x="416" y="410" class="cut">{t('cold load ≤ 180 s', '冷启动 ≤ 180 秒')}</text>
            <text x="416" y="440" class="detail">{t('a crash ends this server', '崩掉的是这个服务器')}</text>
            <text x="416" y="464" class="detail">{t('the app starts another next use', '应用下次用再启动一个')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('one speech model at a time; Silero runs beside it · Source: runtime.go:30-34,101-102', '同一时间一个语音模型；Silero 在旁边跑 · 出处：runtime.go:30-34,101-102')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('START A COLD SERVER', '冷启动一个服务器')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t('no warm server · one setup, two separate runs', '没有热好的服务器 · 一次准备，两次分开的运行')}</text>
        {#if phone}
          <rect data-run="setup" x="15" y="66" width="270" height="250" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="90" class="label">{t('SETUP · no warm server', '准备 · 没有热好的服务器')}</text>
          <text x="30" y="116" class="detail">{t('1 locate the server program', '1 找到服务器程序')}</text>
          <text x="40" y="138" class="mono">$VOXTNEW_OMNI_RUNTIME</text>
          <text x="30" y="164" class="detail">{t('2 spawn with --supervised --port 0', '2 用 --supervised --port 0 启动')}</text>
          <text x="30" y="190" class="detail muted">{t(`make room first, ≤ ${VOXT_OMNI_BEFORE_LOAD_S} s`, `先让出位置，≤ ${VOXT_OMNI_BEFORE_LOAD_S} 秒`)}</text>
          <text x="30" y="216" class="detail">{t('3 wait for the first JSON line', '3 等第一行 JSON')}</text>
          <text x="30" y="242" class="detail muted">{t('no draft in this example', '本例没有 draft')}</text>
          {#if phase >= 3}
            <rect data-run="A" data-terminal="ready" x="15" y="332" width="270" height="96" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="30" y="356" class="label">{t('RUN A · READY', '运行 A · READY')}</text>
            <text x="30" y="380" class="detail">{t(`first line: ready → up in ${VOXT_OMNI_DEMO_READY_S} s`, `第一行：ready → ${VOXT_OMNI_DEMO_READY_S} 秒就绪`)}</text>
            <text x="30" y="404" class="detail muted">{t('host · port · model · pid', 'host · port · 模型 · pid')}</text>
          {/if}
          {#if phase >= 4}
            <rect data-run="B" data-terminal="failed" x="15" y="444" width="270" height="96" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="30" y="468" class="label">{t('RUN B · FAILED', '运行 B · FAILED')}</text>
            <text x="30" y="492" class="detail">{t(`first line: failed, or none in ${VOXT_OMNI_START_TIMEOUT_S} s`, `第一行：failed，或 ${VOXT_OMNI_START_TIMEOUT_S} 秒没有`)}</text>
            <text x="30" y="516" class="detail muted">{t('kill it; next use tries again', '杀掉；下次用再试')}</text>
          {/if}
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('Source: runtime.go:76-98; process.go:57-176.', '出处：runtime.go:76-98；process.go:57-176。')}</text>
        {:else}
          {#each [0, 1, 2] as i}
            {@const x = 20 + i * 234}
            <rect data-run="setup" x={x} y="90" width="212" height="140" rx="10" fill="var(--bg)" stroke={phase >= i ? 'var(--accent)' : 'var(--line)'} />
          {/each}
          <text x="126" y="118" text-anchor="middle" class="label">{t('SETUP · 1 locate', '准备 · 1 找到')}</text>
          <text x="126" y="146" text-anchor="middle" class="detail">$VOXTNEW_OMNI_RUNTIME</text>
          <text x="126" y="170" text-anchor="middle" class="detail muted">{t('or the app bundle', '或者应用包里')}</text>
          <text x="360" y="118" text-anchor="middle" class="label">{t('SETUP · 2 spawn', '准备 · 2 启动')}</text>
          <text x="360" y="146" text-anchor="middle" class="mono">--supervised --port 0</text>
          <text x="360" y="170" text-anchor="middle" class="detail muted">{t(`make room first, ≤ ${VOXT_OMNI_BEFORE_LOAD_S} s`, `先让出位置，≤ ${VOXT_OMNI_BEFORE_LOAD_S} 秒`)}</text>
          <text x="594" y="118" text-anchor="middle" class="label">{t('SETUP · 3 wait', '准备 · 3 等第一行')}</text>
          <text x="594" y="146" text-anchor="middle" class="detail">{t('first JSON line', '第一行 JSON')}</text>
          <text x="594" y="170" text-anchor="middle" class="detail muted">{t('no draft in this example', '本例没有 draft')}</text>
          {#if phase >= 3}
            <rect data-run="A" data-terminal="ready" x="20" y="270" width="330" height="180" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="36" y="296" class="label">{t('RUN A · READY', '运行 A · READY')}</text>
            <text x="36" y="324" class="detail">{t(`first line: ready → up in ${VOXT_OMNI_DEMO_READY_S} s`, `第一行：ready → ${VOXT_OMNI_DEMO_READY_S} 秒就绪`)}</text>
            <text x="36" y="352" class="detail">host · port · model_name · server_pid</text>
            <text x="36" y="380" class="detail muted">{t('the runtime now has an endpoint', 'runtime 现在有了地址')}</text>
            <text x="36" y="408" class="detail">{t('a lease gives it to one use', '一个租用把它交给一次使用')}</text>
          {/if}
          {#if phase >= 4}
            <rect data-run="B" data-terminal="failed" x="370" y="270" width="330" height="180" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="386" y="296" class="label">{t('RUN B · FAILED', '运行 B · FAILED')}</text>
            <text x="386" y="324" class="detail">{t(`first line: failed, or none in ${VOXT_OMNI_START_TIMEOUT_S} s`, `第一行：failed，或 ${VOXT_OMNI_START_TIMEOUT_S} 秒没有`)}</text>
            <text x="386" y="352" class="detail">{t('both kill the process', '两种都杀掉进程')}</text>
            <text x="386" y="380" class="detail muted">{t('the next use starts another', '下次用再启动一个')}</text>
            <text x="386" y="408" class="detail muted">{t('the draft retry is not drawn', 'draft 重试不在图上')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: runtime.go:69-98,125-137; process.go:57-176', '出处：runtime.go:69-98,125-137；process.go:57-176')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE SPEECH MODEL, UP TO 180 S', '同一时间一个语音模型，最多等 180 秒')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t('a switch waits for the old server, or 180 s', '换模型等旧服务器，或等满 180 秒')}</text>
        {#if phone}
          <rect data-run="switch" x="15" y="66" width="270" height="220" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--muted)' : 'var(--accent)'} />
          <text x="30" y="92" class="label">{t('MODEL A', '模型 A')}</text>
          <text x="30" y="116" class="detail" data-leases={leases}>{t(`leases · ${leases}`, `租用 · ${leases}`)}</text>
          <rect data-lease="1" data-active={use1Active ? '1' : '0'} x="30" y="132" width="110" height="40" rx="8" fill={use1Active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={use1Active ? 'var(--accent)' : 'var(--line)'} />
          <text x="85" y="157" text-anchor="middle" class="detail">{t('use 1', '使用 1')}</text>
          <rect data-lease="2" data-active={use2Active ? '1' : '0'} x="152" y="132" width="110" height="40" rx="8" fill={use2Active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={use2Active ? 'var(--accent)' : 'var(--line)'} />
          <text x="207" y="157" text-anchor="middle" class="detail">{t('use 2', '使用 2')}</text>
          {#if phase >= 1}
            <text x="30" y="200" class="cut" data-event="switch">{t('switch to B · A retires', '换到 B · A 停用')}</text>
          {/if}
          {#if phase >= 3}
            <text x="30" y="226" class="detail" data-event="drain">{t('A drains: stop after the last use', 'A 排空：最后用完再停')}</text>
          {/if}
          {#if phase >= 4}
            <text x="30" y="252" class="detail">{t('A stopped', 'A 已停')}</text>
          {/if}
          <rect x="15" y="296" width="270" height="170" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="30" y="322" class="label">{t('MODEL B', '模型 B')}</text>
          {#if phase < 4}
            <text x="30" y="350" class="detail muted">{t('waits for A to stop, or 180 s', '等 A 停，或等满 180 秒')}</text>
          {:else}
            <text x="30" y="350" class="detail">{t('A stopped', 'A 已停')}</text>
            <text x="30" y="378" class="cut" data-event="b-ready">{t('B starts · ready', 'B 启动 · 就绪')}</text>
            <text x="30" y="406" class="detail muted">{t('rule: at 180 s B starts even if A runs', '规则：满 180 秒，A 还在跑也启动 B')}</text>
          {/if}
          <rect x="15" y="508" width="270" height="90" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="534" class="label">{t('SILERO VAD', 'SILERO 语音检测')}</text>
          <text x="30" y="560" class="detail">{t('runs beside the speech model', '陪语音模型一起跑')}</text>
          <text x="30" y="584" class="detail muted">{t('a second small server', '第二个小服务器')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('Source: runtime.go:196-230; server.go:267-292,361-377.', '出处：runtime.go:196-230；server.go:267-292,361-377。')}</text>
        {:else}
          <rect data-run="switch" x="20" y="90" width="330" height="220" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--muted)' : 'var(--accent)'} />
          <text x="36" y="118" class="label">{t('MODEL A', '模型 A')}</text>
          <text x="36" y="146" class="detail">{t('the speech model in use', '正在用的语音模型')}</text>
          <text x="36" y="178" class="detail" data-leases={leases}>{t(`leases: ${leases}`, `租用：${leases}`)}</text>
          <rect data-lease="1" data-active={use1Active ? '1' : '0'} x="36" y="194" width="140" height="42" rx="8" fill={use1Active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={use1Active ? 'var(--accent)' : 'var(--line)'} />
          <text x="106" y="220" text-anchor="middle" class="detail">{t('use 1', '使用 1')}</text>
          <rect data-lease="2" data-active={use2Active ? '1' : '0'} x="192" y="194" width="140" height="42" rx="8" fill={use2Active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={use2Active ? 'var(--accent)' : 'var(--line)'} />
          <text x="262" y="220" text-anchor="middle" class="detail">{t('use 2', '使用 2')}</text>
          {#if phase >= 1}
            <text x="36" y="264" class="cut" data-event="switch">{t('switch to B · A retires', '换到 B · A 停用')}</text>
          {/if}
          {#if phase >= 3}
            <text x="36" y="288" class="detail" data-event="drain">{t('A drains: no new use, stop after the last', 'A 排空：不接新使用，最后用完再停')}</text>
          {/if}
          <rect x="380" y="90" width="320" height="220" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="396" y="118" class="label">{t('MODEL B', '模型 B')}</text>
          {#if phase < 4}
            <text x="396" y="150" class="detail muted">{t('waits for A to stop, or 180 s', '等 A 停，或等满 180 秒')}</text>
            <text x="396" y="178" class="detail muted">{t('the drain deadline decides', '由排空期限决定')}</text>
          {:else}
            <text x="396" y="150" class="detail">{t('A stopped', 'A 已停')}</text>
            <text x="396" y="178" class="cut" data-event="b-ready">{t('B starts · ready', 'B 启动 · 就绪')}</text>
            <text x="396" y="208" class="detail muted">{t('rule: at 180 s B starts even if A runs', '规则：满 180 秒，A 还在跑也启动 B')}</text>
          {/if}
          <rect x="380" y="340" width="320" height="100" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="396" y="368" class="label">{t('SILERO VAD', 'SILERO 语音检测')}</text>
          <text x="396" y="394" class="detail">{t('runs beside the speech model', '陪语音模型一起跑')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: runtime.go:196-230; server.go:267-292,361-377', '出处：runtime.go:196-230；server.go:267-292,361-377')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('TWO WAYS A SERVER ENDS', '服务器自己结束的两种方式')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t('run A: unused · run B: a silent reply', '运行 A：没人用 · 运行 B：回答沉默')}</text>
        {#if phone}
          <rect data-run="idle" x="15" y="66" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="92" class="label">{t(`RUN A · UNUSED ${VOXT_OMNI_IDLE_TIMEOUT_MIN} MIN`, `运行 A · 没人用 ${VOXT_OMNI_IDLE_TIMEOUT_MIN} 分钟`)}</text>
          <rect x="30" y="108" width="240" height="16" rx="8" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect data-timer="idle" data-fill={idleFill} x="30" y="108" width={Math.round(240 * idleFill)} height="16" rx="8" fill="var(--accent)" />
          <text x="30" y="148" class="detail">{t('last use ends', '最后一次用完')}</text>
          <text x="270" y="148" text-anchor="end" class="detail amber">{VOXT_OMNI_IDLE_TIMEOUT_MIN} min</text>
          <text x="30" y="168" class="detail muted">{t('10 min compressed into this bar', '10 分钟压缩进这条横条')}</text>
          {#if phase >= 2}
            <text x="30" y="192" class="cut">{t('stop this server', '停掉这个服务器')}</text>
          {/if}
          <rect data-run="stall" x="15" y="236" width="270" height="260" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="262" class="label">{t(`RUN B · SILENT ${VOXT_OMNI_STALL_TIMEOUT_S} S`, `运行 B · 沉默 ${VOXT_OMNI_STALL_TIMEOUT_S} 秒`)}</text>
          {#each [0, 1, 2].slice(0, ticksShown) as i}
            <line data-tick={i} x1={36 + i * 16} y1="278" x2={36 + i * 16} y2="296" stroke="var(--accent)" stroke-width="2" />
          {/each}
          <text x="90" y="276" class="detail">{t('heartbeats: real 250 ms, slowed', '心跳：真实 250 毫秒，放慢')}</text>
          <rect x="30" y="314" width="240" height="16" rx="8" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect data-timer="stall" data-fill={stallFill} x="30" y="314" width={Math.round(240 * stallFill)} height="16" rx="8" fill={stallKilled ? 'var(--eos)' : 'var(--accent)'} />
          <text x="30" y="354" class="detail">{t('time since the last heartbeat', '距上次心跳的时间')}</text>
          {#if phase >= 3}
            <text x="30" y="382" class="cut">{t(`silence: ${stallElapsed} s`, `沉默：${stallElapsed} 秒`)}</text>
          {/if}
          {#if phase >= 4}
            <text x="30" y="410" class="cut" data-terminal="stall-kill">{t(`time jump 6 s → ${VOXT_OMNI_STALL_TIMEOUT_S} s → kill`, `时间跳变 6 秒 → ${VOXT_OMNI_STALL_TIMEOUT_S} 秒 → 杀`)}</text>
            <text x="30" y="438" class="detail">{t('the next use starts another', '下次用再启动一个')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t(`stop: shutdown → ${VOXT_OMNI_SHUTDOWN_GRACE_S} s → SIGTERM → ${VOXT_OMNI_TERMINATE_GRACE_S} s → kill`, `停止：shutdown → ${VOXT_OMNI_SHUTDOWN_GRACE_S} 秒 → SIGTERM → ${VOXT_OMNI_TERMINATE_GRACE_S} 秒 → 杀`)}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('Source: runtime.go:30-34; final.go:117-180.', '出处：runtime.go:30-34；final.go:117-180。')}</text>
        {:else}
          <rect data-run="idle" x="20" y="90" width="680" height="160" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="118" class="label">{t(`RUN A · UNUSED ${VOXT_OMNI_IDLE_TIMEOUT_MIN} MIN`, `运行 A · 没人用 ${VOXT_OMNI_IDLE_TIMEOUT_MIN} 分钟`)}</text>
          <rect x="36" y="136" width="600" height="18" rx="9" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect data-timer="idle" data-fill={idleFill} x="36" y="136" width={Math.round(600 * idleFill)} height="18" rx="9" fill="var(--accent)" />
          <text x="36" y="182" class="detail">{t('last use ends', '最后一次用完')}</text>
          <text x="636" y="182" text-anchor="end" class="detail amber">{VOXT_OMNI_IDLE_TIMEOUT_MIN} min</text>
          <text x="36" y="206" class="detail muted">{t('10 min compressed into this bar', '10 分钟压缩进这条横条')}</text>
          {#if phase >= 2}
            <text x="36" y="232" class="cut">{t('stop this server', '停掉这个服务器')}</text>
          {/if}
          <rect data-run="stall" x="20" y="280" width="680" height="200" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="308" class="label">{t(`RUN B · SILENT ${VOXT_OMNI_STALL_TIMEOUT_S} S`, `运行 B · 沉默 ${VOXT_OMNI_STALL_TIMEOUT_S} 秒`)}</text>
          {#each [0, 1, 2].slice(0, ticksShown) as i}
            <line data-tick={i} x1={48 + i * 18} y1="326" x2={48 + i * 18} y2="348" stroke="var(--accent)" stroke-width="2" />
          {/each}
          <text x="120" y="324" class="detail">{t('heartbeats: real 250 ms, replayed slower', '心跳：真实 250 毫秒，放慢演示')}</text>
          <rect x="36" y="366" width="600" height="18" rx="9" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect data-timer="stall" data-fill={stallFill} x="36" y="366" width={Math.round(600 * stallFill)} height="18" rx="9" fill={stallKilled ? 'var(--eos)' : 'var(--accent)'} />
          <text x="36" y="410" class="detail">{t('time since the last heartbeat', '距上次心跳的时间')}</text>
          {#if phase >= 3}
            <text x="36" y="436" class="cut">{t(`silence: ${stallElapsed} s`, `沉默：${stallElapsed} 秒`)}</text>
          {/if}
          {#if phase >= 4}
            <text x="36" y="462" class="cut" data-terminal="stall-kill">{t(`time jump 6 s → ${VOXT_OMNI_STALL_TIMEOUT_S} s → kill this server`, `时间跳变 6 秒 → ${VOXT_OMNI_STALL_TIMEOUT_S} 秒 → 杀掉这个服务器`)}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`stop: shutdown → ${VOXT_OMNI_SHUTDOWN_GRACE_S} s → SIGTERM → ${VOXT_OMNI_TERMINATE_GRACE_S} s → kill · Source: runtime.go:30-34; final.go:117-180`, `停止：shutdown → ${VOXT_OMNI_SHUTDOWN_GRACE_S} 秒 → SIGTERM → ${VOXT_OMNI_TERMINATE_GRACE_S} 秒 → 杀 · 出处：runtime.go:30-34；final.go:117-180`)}</text>
        {/if}
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? H - 44 : 20} />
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
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .amber { fill: var(--gen); }
  .muted { fill: var(--muted); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .mono, .footnote { font-size: 11px; }
  }
</style>
