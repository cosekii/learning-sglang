<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_HELPER_PROTOCOL_VERSION,
    VOXT_HELPER_MAX_LINE_MIB,
    VOXT_HELPER_HELLO_TIMEOUT_S,
    VOXT_HELPER_MAX_RESTARTS,
    VOXT_HELPER_RESTART_WINDOW_MIN,
    VOXT_HELPER_RESTART_DELAYS_S,
    VOXT_HELPER_SHUTDOWN_WAIT_S,
    VOXT_HELPER_EXIT_WAIT_S,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'The app starts one helper and they talk in short lines. Each answer carries its request\'s id.',
    captionZh: '应用启动一个 helper，两边用一行一句话交谈。每个回答带着对应请求的编号。',
  }, {
    caption: `Before any request, the app says hello and sends protocol ${VOXT_HELPER_PROTOCOL_VERSION}. No answer within ${VOXT_HELPER_HELLO_TIMEOUT_S} s means the helper failed.`,
    captionZh: `任何请求之前，应用先说 hello，并报出自己的协议号 ${VOXT_HELPER_PROTOCOL_VERSION}。${VOXT_HELPER_HELLO_TIMEOUT_S} 秒内没有回答，就判它失败。`,
  }, {
    caption: 'A crash fails the calls already waiting. The app retries after 1, 2, then 4 s, three times at most.',
    captionZh: 'helper 崩了，正在等的请求马上失败。应用隔 1、2、4 秒再试，最多三次。',
  }, {
    caption: 'Stop marks the exit as on purpose. It sends shutdown, closes the input, then waits 3 s before killing.',
    captionZh: '停止时把这次退出标成「故意的」。先发 shutdown、关掉输入，等 3 秒还没走就杀掉。',
  }, {
    caption: 'After an update the helper on disk is newer. The app sees another protocol, stops it, and asks for a restart.',
    captionZh: '更新后，磁盘上的 helper 是新的。应用看到协议不同，停掉它，并让你重启完成更新。',
  }];

  const ariaLabels = [{
    en: `One app process and one helper process sit at the ends of two pipes. The app writes one JSON line per request to the helper's input; the helper writes one JSON line back on its output. A request names an id, the answer repeats that id, and a job's notification has no id, so it is not mistaken for an answer. One line is at most ${VOXT_HELPER_MAX_LINE_MIB} MiB.`,
    zh: `一个应用进程和一个 helper 进程隔着一进一出两条管道。应用每发一个请求，就往 helper 的输入写一行 JSON；helper 每回一个，就在输出写回一行。请求带一个编号，回答重复这个编号；job 的通知没有编号，所以不会被当成回答。一行最多 ${VOXT_HELPER_MAX_LINE_MIB} MiB。`,
  }, {
    en: `Right after the process starts, the app sends helper.hello with protocol ${VOXT_HELPER_PROTOCOL_VERSION}. A good helper answers with its own protocol, build version, pid and method list, and the app marks it ready. If the answer does not arrive within ${VOXT_HELPER_HELLO_TIMEOUT_S} seconds, the app kills the helper and marks it failed.`,
    zh: `进程刚启动，应用就发 helper.hello，带上协议号 ${VOXT_HELPER_PROTOCOL_VERSION}。正常的 helper 回答自己的协议号、构建版本、pid 和能处理的方法，应用才把它标成 ready。如果 ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒内没有回答，应用就杀掉它并标成失败。`,
  }, {
    en: `An unexpected exit marks the helper failed and fails every call still waiting. The app then waits 1 s, 2 s, then 4 s before restarting, because the delay is the smaller of one second shifted by the number of restarts and 30 s. It allows at most ${VOXT_HELPER_MAX_RESTARTS} automatic restarts inside ${VOXT_HELPER_RESTART_WINDOW_MIN} minutes; a fourth crash stays failed until a manual restart.`,
    zh: `非预期退出会把 helper 标成失败，并让所有还在等的请求立刻失败。应用随后等 1 秒、2 秒、4 秒再重启，因为等待时间取「1 秒左移重启次数」和 30 秒中较小的那个。${VOXT_HELPER_RESTART_WINDOW_MIN} 分钟内最多自动重启 ${VOXT_HELPER_MAX_RESTARTS} 次；第四次崩溃就停在失败，等手动重启。`,
  }, {
    en: `A deliberate Stop marks the process intentional and sends helper.shutdown with a ${VOXT_HELPER_SHUTDOWN_WAIT_S} second limit. It then closes the helper's input and waits up to ${VOXT_HELPER_EXIT_WAIT_S} seconds for the process to exit before killing it. An intentional exit is not a crash, so it schedules no restart.`,
    zh: `故意停止会先把进程标成 intentional，再发 helper.shutdown，最多等 ${VOXT_HELPER_SHUTDOWN_WAIT_S} 秒。然后关掉 helper 的输入，最多等 ${VOXT_HELPER_EXIT_WAIT_S} 秒让它退出，还没走就杀掉。故意退出不算崩溃，所以不安排重启。`,
  }, {
    en: `An update replaces the app bundle, helper binary included, while the app keeps running. Before each start the app checks whether its own bundle is stale. If it is, or if the helper answers another protocol, the app stops the helper and marks it failed with a restart message; it does not restart, because the new helper belongs to the new app. Without a stale bundle the same mismatch asks you to rebuild the helper instead.`,
    zh: `更新会换掉应用包，也换掉里面的 helper，而应用还在跑。每次启动前，应用先检查自己的包是不是已经被换掉。若已换掉，或者 helper 报出别的协议号，应用就停掉它并标成需要重启；它不会自动重启，因为新 helper 属于新应用。若包没被换掉，同样不匹配就提示重新构建 helper。`,
  }];

  let step = $state(0);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [720, 700, 760, 700, 700] : [540, 560, 540, 520, 520])[step]);

  const PHASE_COUNTS = [4, 4, 5, 4, 4];
  const PHASE_MS = 1000;
  const REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = PHASE_COUNTS[s];
    if (reduced) { phase = count - 1; return; }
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

  const delays = VOXT_HELPER_RESTART_DELAYS_S;
  const clock = $derived(phase >= 3 ? VOXT_HELPER_HELLO_TIMEOUT_S : phase === 2 ? VOXT_HELPER_HELLO_TIMEOUT_S / 2 : 0);
  const stopRows = [
    { en: ['Stop() is pressed', 'mark this exit intentional'], zh: ['按下停止', '把这次退出标成故意'] },
    { en: ['send helper.shutdown', `answer within ${VOXT_HELPER_SHUTDOWN_WAIT_S} s`], zh: ['发送 helper.shutdown', `${VOXT_HELPER_SHUTDOWN_WAIT_S} 秒内回答`] },
    { en: ['close the input', 'no more audio or requests'], zh: ['关掉输入', '不再收声音和请求'] },
    { en: [`wait ${VOXT_HELPER_EXIT_WAIT_S} s`, 'exit, or kill it'], zh: [`等 ${VOXT_HELPER_EXIT_WAIT_S} 秒`, '退出，否则杀掉'] },
  ];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE HELPER, SHORT LINES', '一个 helper，一行一句话')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t('request → answer · one line each', '请求 → 回答 · 各一行')}</text>

        {#if phone}
          <rect x="20" y="78" width="260" height="62" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="104" class="label">{t('APP', '应用')}</text>
          <text x="36" y="126" class="detail">{t('asks the helper', '向 helper 发请求')}</text>
          <rect x="20" y="232" width="260" height="62" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="258" class="label">{t('HELPER', 'helper 小进程')}</text>
          <text x="36" y="280" class="detail">{t('owns mic and keys', '管麦克风和键盘')}</text>

          <defs>
            <marker id="helper-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0L10 5L0 10z" fill="var(--line)" />
            </marker>
          </defs>
          <line x1="150" y1="140" x2="150" y2="228" stroke="var(--line)" marker-end="url(#helper-arrow)" />
          <line x1="132" y1="228" x2="132" y2="140" stroke="var(--line)" marker-end="url(#helper-arrow)" />
          {#if phase >= 1}
            <rect x="60" y={phase === 1 ? 152 : 188} width="120" height="22" rx="5" fill={phase === 1 ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
            <text x="120" y={phase === 1 ? 167 : 203} text-anchor="middle" class="mono">{'{"id":"c1"}'}</text>
          {/if}
          {#if phase >= 2}
            <rect x="150" y={phase === 2 ? 188 : 152} width="120" height="22" rx="5" fill={phase === 2 ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
            <text x="210" y={phase === 2 ? 203 : 167} text-anchor="middle" class="mono">{'{"id":"c1"}'}</text>
          {/if}
          {#if phase >= 3}
            <rect x="60" y="204" width="150" height="22" rx="5" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
            <text x="135" y="219" text-anchor="middle" class="mono">{'{"method":"…"}'}</text>
            <text x="150" y="250" text-anchor="middle" class="detail">{t('no id = a note, not an answer', '没有编号 = 通知，不是回答')}</text>
          {/if}

          <rect x="20" y="320" width="260" height="250" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="344" class="label">{t('ONE LINE EACH', '每行一句话')}</text>
          <text x="36" y="374" class="mono">{'{"id":"c1","method":…}'}</text>
          <text x="36" y="392" class="detail muted">{t('request', '请求')}</text>
          <text x="36" y="426" class="mono">{'{"id":"c1","result":…}'}</text>
          <text x="36" y="444" class="detail muted">{t('answer, same id', '回答，同一个编号')}</text>
          <text x="36" y="478" class="mono">{'{"method":…}'}</text>
          <text x="36" y="496" class="detail muted">{t('note, no id', '通知，没有编号')}</text>
          <text x="36" y="536" class="detail">{t(`one line ≤ ${VOXT_HELPER_MAX_LINE_MIB} MiB`, `一行最多 ${VOXT_HELPER_MAX_LINE_MIB} MiB`)}</text>
          <text x="36" y="558" class="detail muted">{t('id = a short name for this request', 'id = 这个请求的短名字')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: proto.go:24-32; supervise_io.go:47-59.', '出处：proto.go:24-32；supervise_io.go:47-59。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="40" y="90" width="150" height="110" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="58" y="116" class="label">{t('APP', '应用')}</text>
          <text x="58" y="140" class="detail">{t('sends requests', '发请求')}</text>
          <text x="58" y="160" class="detail">{t('gets answers', '收回答')}</text>
          <rect x="530" y="90" width="150" height="110" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="548" y="116" class="label">{t('HELPER', 'helper 小进程')}</text>
          <text x="548" y="140" class="detail">{t('owns the mic', '管麦克风')}</text>
          <text x="548" y="160" class="detail">{t('and the keys', '和键盘')}</text>

          {#if phase >= 1}
            <rect x={phase === 1 ? 230 : 360} y="112" width="150" height="24" rx="5" fill={phase === 1 ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
            <text x={(phase === 1 ? 230 : 360) + 75} y="129" text-anchor="middle" class="mono">{'{"id":"c1"}'}</text>
          {/if}
          {#if phase >= 2}
            <rect x={phase === 2 ? 360 : 230} y="148" width="150" height="24" rx="5" fill={phase === 2 ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
            <text x={(phase === 2 ? 360 : 230) + 75} y="165" text-anchor="middle" class="mono">{'{"id":"c1"}'}</text>
          {/if}
          {#if phase >= 3}
            <rect x="230" y="182" width="170" height="24" rx="5" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
            <text x="315" y="199" text-anchor="middle" class="mono">{'{"method":"capture.pcm"}'}</text>
            <text x="410" y="199" class="detail">{t('no id = a note, not an answer', '没有编号 = 通知，不是回答')}</text>
          {/if}

          <rect x="40" y="250" width="640" height="200" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="60" y="278" class="label">{t('ONE LINE EACH', '每行一句话')}</text>
          <text x="60" y="312" class="mono">{'{"id":"c1","method":"capture.start"}'}</text>
          <text x="660" y="312" text-anchor="end" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{t('request', '请求')}</text>
          <text x="60" y="350" class="mono" fill={phase >= 2 ? 'var(--accent)' : 'var(--fg)'}>{'{"id":"c1","result":"ok"}'}</text>
          <text x="660" y="350" text-anchor="end" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{t('answer, same id', '回答，同一个编号')}</text>
          <text x="60" y="388" class="mono" fill={phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{'{"method":"capture.pcm"}'}</text>
          <text x="660" y="388" text-anchor="end" class="detail" fill={phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{t('note, no id', '通知，没有编号')}</text>
          <text x="60" y="426" class="detail">{t(`Every line is a whole message, at most ${VOXT_HELPER_MAX_LINE_MIB} MiB.`, `每一行是一条完整消息，最多 ${VOXT_HELPER_MAX_LINE_MIB} MiB。`)}</text>
          <text x="60" y="448" class="detail muted">{t('id = a short name both sides use for this request', 'id = 两边给这个请求起的短名字')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: proto.go:24-32 (protocol 1, MaxLine 4 MiB); supervise_io.go:47-75.', '出处：proto.go:24-32（协议 1、MaxLine 4 MiB）；supervise_io.go:47-75。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('SAY HELLO FIRST', '先说 hello')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t(`helper.hello · ${VOXT_HELPER_HELLO_TIMEOUT_S} s to answer`, `helper.hello · ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒内回答`)}</text>

        {#if phone}
          <rect x="20" y="76" width="260" height="60" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="100" class="label">{t('SPAWN', '启动进程')}</text>
          <text x="36" y="122" class="detail">{t('app starts one helper', '应用启动一个 helper')}</text>
          {#if phase >= 1}
            <rect x="20" y="152" width="260" height="24" rx="5" fill={phase === 1 ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
            <text x="150" y="169" text-anchor="middle" class="mono">{'helper.hello {protocol:1}'}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="190" width="260" height="24" rx="5" fill={phase === 2 ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
            <text x="150" y="207" text-anchor="middle" class="mono">{'{protocol:1, pid:512}'}</text>
          {/if}
          <text x="20" y="250" class="detail">{t(`clock: ${clock} s / ${VOXT_HELPER_HELLO_TIMEOUT_S} s`, `时钟：${clock} 秒 / ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒`)}</text>
          <rect x="20" y="262" width="260" height="14" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <rect x="20" y="262" width={(clock / VOXT_HELPER_HELLO_TIMEOUT_S) * 260} height="14" rx="7" fill={clock >= VOXT_HELPER_HELLO_TIMEOUT_S ? 'var(--eos)' : 'var(--accent)'} />

          <rect x="20" y="306" width="260" height="120" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} />
          <text x="36" y="330" class="label">{t('ANSWERED IN TIME', '按时回答')}</text>
          <text x="36" y="356" class="detail">{t('protocol 1 · pid 512', '协议 1 · pid 512')}</text>
          <text x="36" y="380" class="detail">{t('methods: capture.*, hotkey.*, …', '方法：capture.*、hotkey.* …')}</text>
          <text x="36" y="404" class="detail muted">{t('state → ready', '状态 → ready')}</text>

          <rect x="20" y="446" width="260" height="120" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="36" y="470" class="label">{t('NO ANSWER BY 10 s', '10 秒没回答')}</text>
          <text x="36" y="496" class="detail">{t('kill the helper', '杀掉 helper')}</text>
          <text x="36" y="520" class="detail">{t('state → failed', '状态 → failed')}</text>
          <text x="36" y="544" class="detail muted">{t('a separate input', '另一个输入')}</text>
          <text x="20" y="588" class="detail muted">{t('protocol = the version both sides share', 'protocol = 两边必须一致的版本号')}</text>
          <text x="20" y="610" class="detail muted">{t('pid = the process number', 'pid = 进程号')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise.go:23-24; supervise_proc.go:158-193.', '出处：supervise.go:23-24；supervise_proc.go:158-193。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="40" y="94" width="140" height="80" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="58" y="120" class="label">{t('APP', '应用')}</text>
          <text x="58" y="146" class="detail">{t('sends hello first', '先发 hello')}</text>
          <rect x="540" y="94" width="140" height="80" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="558" y="120" class="label">{t('HELPER', 'helper')}</text>
          <text x="558" y="146" class="detail">{t('answers its name', '报出自己的身份')}</text>
          {#if phase >= 1}
            <rect x="212" y="104" width="300" height="24" rx="5" fill={phase === 1 ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
            <text x="362" y="121" text-anchor="middle" class="mono">{'helper.hello {protocol: 1}'}</text>
          {/if}
          {#if phase >= 2}
            <rect x="212" y="140" width="300" height="24" rx="5" fill={phase === 2 ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
            <text x="362" y="157" text-anchor="middle" class="mono">{'{protocol: 1, pid: 512, methods: […]}'}</text>
          {/if}

          <text x="120" y="232" class="label">{t('THE CLOCK', '时钟')}</text>
          <text x="600" y="232" text-anchor="end" class="detail">{t(`${clock} s / ${VOXT_HELPER_HELLO_TIMEOUT_S} s`, `${clock} 秒 / ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒`)}</text>
          <rect x="120" y="244" width="480" height="16" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <rect x="120" y="244" width={(clock / VOXT_HELPER_HELLO_TIMEOUT_S) * 480} height="16" rx="8" fill={clock >= VOXT_HELPER_HELLO_TIMEOUT_S ? 'var(--eos)' : 'var(--accent)'} />

          <rect x="60" y="300" width="280" height="120" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} />
          <text x="78" y="324" class="label">{t('ANSWERED IN TIME', '按时回答')}</text>
          <text x="78" y="350" class="detail">{t('protocol 1 · pid 512', '协议 1 · pid 512')}</text>
          <text x="78" y="374" class="detail">{t('methods: capture.*, hotkey.*, …', '方法：capture.*、hotkey.* …')}</text>
          <text x="78" y="398" class="detail">{t('state → ready', '状态 → ready')}</text>

          <rect x="380" y="300" width="280" height="120" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="398" y="324" class="label">{t('NO ANSWER BY 10 s', '10 秒没回答')}</text>
          <text x="398" y="350" class="detail">{t('kill the helper', '杀掉 helper')}</text>
          <text x="398" y="374" class="detail">{t('state → failed', '状态 → failed')}</text>
          <text x="398" y="398" class="detail muted">{t('a separate input, not the same run', '另一个输入，不是同一次')}</text>

          <text x="60" y="452" class="detail">{t('Until hello is answered, every other request fails with not_initialized (not started yet).', 'hello 没回答之前，其他请求都返回 not_initialized（还没开始）。')}</text>
          <text x="60" y="476" class="detail muted">{t('protocol = the version both sides must share · pid = the process number', 'protocol = 两边必须一致的版本号 · pid = 进程号')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise.go:23-24; supervise_proc.go:158-211; methods.go:77-95.', '出处：supervise.go:23-24；supervise_proc.go:158-211；methods.go:77-95。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('A CRASH, THEN A LONGER WAIT', '崩一次，等久一点')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t(`1 s → 2 s → 4 s · ${VOXT_HELPER_MAX_RESTARTS} per ${VOXT_HELPER_RESTART_WINDOW_MIN} min`, `1 秒 → 2 秒 → 4 秒 · ${VOXT_HELPER_RESTART_WINDOW_MIN} 分钟 ${VOXT_HELPER_MAX_RESTARTS} 次`)}</text>

        {#if phone}
          <text x="20" y="78" class="detail">{t(`restarts used: ${Math.min(phase, VOXT_HELPER_MAX_RESTARTS)} / ${VOXT_HELPER_MAX_RESTARTS}`, `已用重启：${Math.min(phase, VOXT_HELPER_MAX_RESTARTS)} / ${VOXT_HELPER_MAX_RESTARTS}`)}</text>
          {#each [0, 1, 2, 3] as row}
            <rect x="20" y={94 + row * 96} width="260" height="78" rx="10" fill="var(--bg)" stroke={phase === row + 1 ? (row < VOXT_HELPER_MAX_RESTARTS ? 'var(--accent)' : 'var(--eos)') : 'var(--line)'} />
            <text x="36" y={118 + row * 96} class="label">{t(`CRASH ${row + 1}`, `第 ${row + 1} 次崩`)}</text>
            {#if row < VOXT_HELPER_MAX_RESTARTS}
              <text x="36" y={142 + row * 96} class="detail">{t(`wait ${delays[row]} s, then restart`, `等 ${delays[row]} 秒再启动`)}</text>
              <rect x="36" y={150 + row * 96} width={delays[row] * 24} height="10" rx="5" fill="var(--accent)" />
            {:else}
              <text x="36" y={142 + row * 96} class="detail">{t('no restart · stays failed', '不重启 · 停在失败')}</text>
              <rect x="36" y={150 + row * 96} width="8" height="10" rx="5" fill="var(--eos)" />
            {/if}
          {/each}
          <text x="20" y="510" class="detail">{t('the budget is 3 in 10 min', '预算：10 分钟里 3 次')}</text>
          <text x="20" y="540" class="detail muted">{t('a waiting call fails at once: helper exited', '正在等的请求马上失败：helper exited')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise.go:23-30; supervise_proc.go.', '出处：supervise.go:23-30；supervise_proc.go。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <text x="640" y="92" text-anchor="end" class="detail">{t(`restarts used: ${Math.min(Math.max(phase - 1, 0), VOXT_HELPER_MAX_RESTARTS)} / ${VOXT_HELPER_MAX_RESTARTS} in ${VOXT_HELPER_RESTART_WINDOW_MIN} min`, `已用重启：${Math.min(Math.max(phase - 1, 0), VOXT_HELPER_MAX_RESTARTS)} / ${VOXT_HELPER_MAX_RESTARTS}（${VOXT_HELPER_RESTART_WINDOW_MIN} 分钟内）`)}</text>
          {#each [0, 1, 2, 3] as row}
            {@const active = phase === row + 1}
            {@const ok = row < VOXT_HELPER_MAX_RESTARTS}
            <text x="60" y={128 + row * 74} class="label" fill={active ? (ok ? 'var(--accent)' : 'var(--eos)') : 'var(--fg)'}>{t(`CRASH ${row + 1}`, `第 ${row + 1} 次崩`)}</text>
            {#if ok}
              <rect x="200" y={112 + row * 74} width={delays[row] * 50} height="14" rx="7" fill={active ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
              <text x={210 + delays[row] * 50} y={124 + row * 74} class="detail">{t(`wait ${delays[row]} s → restart`, `等 ${delays[row]} 秒 → 重启`)}</text>
            {:else}
              <rect x="200" y={112 + row * 74} width="8" height="14" rx="7" fill={active ? 'var(--eos)' : 'var(--bg)'} stroke="var(--eos)" />
              <text x="220" y={124 + row * 74} class="detail">{t('no restart · stays failed until a manual restart', '不重启 · 停在失败，等手动重启')}</text>
            {/if}
          {/each}
          <text x="60" y="438" class="detail muted">{t('Bar length uses one scale: 50 px = 1 s. Each wait doubles, capped at 30 s.', '柱长用同一把尺：50 像素 = 1 秒。每次等待翻倍，最多 30 秒。')}</text>
          <text x="60" y="464" class="pt">·</text>
          <text x="78" y="464" class="detail">{t('A call waiting on the old process fails at once: helper exited.', '还在等旧进程的请求马上失败：helper exited。')}</text>
          <text x="60" y="490" class="pt">·</text>
          <text x="78" y="490" class="detail">{t('A deliberate stop or a protocol mismatch schedules no restart.', '故意停止或协议不匹配都不安排重启。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise.go:23-30; supervise_proc.go:232-277.', '出处：supervise.go:23-30；supervise_proc.go:232-277。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('STOP ON PURPOSE', '故意停止')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t(`shutdown · ${VOXT_HELPER_SHUTDOWN_WAIT_S} s · then ${VOXT_HELPER_EXIT_WAIT_S} s`, `shutdown · ${VOXT_HELPER_SHUTDOWN_WAIT_S} 秒 · 再等 ${VOXT_HELPER_EXIT_WAIT_S} 秒`)}</text>

        {#if phone}
          <rect x="20" y="76" width="260" height="58" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="100" class="label">{t('HELPER', 'helper')}</text>
          <text x="36" y="122" class="detail">{phase === 0 ? t('state: running', '状态：运行中') : phase < 3 ? t('state: stopping', '状态：正在停') : t('state: stopped', '状态：已停止')}</text>

          {#each stopRows as row, i}
            <text x="24" y={166 + i * 78} class="pt" fill={phase >= i ? 'var(--accent)' : 'var(--muted)'}>·</text>
            <text x="36" y={166 + i * 78} class="detail" fill={phase >= i ? 'var(--fg)' : 'var(--muted)'}>{t(row.en[0], row.zh[0])}</text>
            <text x="36" y={188 + i * 78} class="detail muted">{t(row.en[1], row.zh[1])}</text>
          {/each}

          <rect x="20" y="486" width="260" height="92" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} />
          <text x="36" y="510" class="label">{t('ON PURPOSE', '故意的')}</text>
          <text x="36" y="534" class="detail">{t('no crash, no restart', '不算崩溃，不重启')}</text>
          <text x="36" y="558" class="detail muted">{t('intentional = the app asked', 'intentional = 应用让它停的')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`Source: supervise.go:183-215 (1 s request, 3 s wait).`, `出处：supervise.go:183-215（请求 1 秒，等待 3 秒）。`)}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="470" y="94" width="210" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="488" y="120" class="label">{t('HELPER', 'helper')}</text>
          <text x="488" y="148" class="detail">{phase === 0 ? t('state: running', '状态：运行中') : phase < 3 ? t('state: stopping', '状态：正在停') : t('state: stopped', '状态：已停止')}</text>
          <text x="488" y="176" class="detail">{t('intentional: true', 'intentional：true')}</text>
          <text x="488" y="204" class="detail">{t('restartAt: — (no restart)', 'restartAt：—（不重启）')}</text>
          <text x="488" y="228" class="detail muted">{t('intentional = the app asked it to stop', 'intentional = 应用让它停的')}</text>

          {#each stopRows as row, i}
            <text x="44" y={150 + i * 62} class="pt" fill={phase >= i ? 'var(--accent)' : 'var(--muted)'}>·</text>
            <text x="60" y={150 + i * 62} class="detail" fill={phase >= i ? 'var(--fg)' : 'var(--muted)'}>{t(row.en[0], row.zh[0])}</text>
            <text x="250" y={150 + i * 62} class="detail muted">{t(row.en[1], row.zh[1])}</text>
          {/each}

          <rect x="40" y="414" width="640" height="70" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} />
          <text x="60" y="440" class="label">{t('ON PURPOSE · NO RESTART', '故意的 · 不重启')}</text>
          <text x="60" y="464" class="detail">{t('This exit is planned, so Step 3\'s 1/2/4 s waits are not used.', '这次退出是计划好的，不用第 3 步的 1／2／4 秒等待。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise.go:183-215; supervise_proc.go:232-254.', '出处：supervise.go:183-215；supervise_proc.go:232-254。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('AFTER AN UPDATE', '更新之后')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t('protocol 1 vs protocol 2', '协议 1 对协议 2')}</text>

        {#if phone}
          <rect x="20" y="76" width="260" height="96" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--gen)' : 'var(--line)'} />
          <text x="36" y="100" class="label">{t('BEFORE', '更新前')}</text>
          <text x="36" y="124" class="detail">{t('app: protocol 1', '应用：协议 1')}</text>
          <text x="36" y="146" class="detail">{t('helper on disk: protocol 1', '磁盘上的 helper：协议 1')}</text>
          <text x="36" y="168" class="detail">{t('state: ready', '状态：ready')}</text>

          <rect x="20" y="196" width="260" height="116" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="36" y="220" class="label">{t('UPDATE REPLACES THE APP', '更新换掉整个应用')}</text>
          <text x="36" y="244" class="detail">{t('the app keeps running', '应用还在跑')}</text>
          <text x="36" y="266" class="detail">{t('the helper on disk is new', '磁盘上的 helper 变新')}</text>
          <text x="36" y="288" class="detail">{t('its protocol is 2', '它的协议是 2')}</text>

          <rect x="20" y="336" width="260" height="96" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="36" y="360" class="label">{t('THE APP SEES PROTOCOL 2', '应用看到协议 2')}</text>
          <text x="36" y="384" class="detail">{t('stops the helper', '停掉 helper')}</text>
          <text x="36" y="406" class="detail">{t('state: failed · no restart', '状态：失败 · 不重启')}</text>

          {#if phase >= 3}
            <text x="20" y="464" class="detail">{t('“Voxt was updated: restart it.”', '「Voxt 已更新：请重启它。」')}</text>
            <text x="20" y="488" class="detail muted">{t('the new helper belongs to the new app', '新 helper 属于新应用')}</text>
            <text x="20" y="524" class="detail">{t('not an update? rebuild the helper', '不是更新？重新构建 helper')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise_proc.go:44-55, 191-228.', '出处：supervise_proc.go:44-55、191-228。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="40" y="92" width="300" height="140" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--gen)' : 'var(--line)'} />
          <text x="60" y="118" class="label">{t('BEFORE', '更新前')}</text>
          <text x="60" y="146" class="detail">{t('app: protocol 1', '应用：协议 1')}</text>
          <text x="60" y="172" class="detail">{t('helper on disk: protocol 1', '磁盘上的 helper：协议 1')}</text>
          <text x="60" y="198" class="detail">{t('state: ready', '状态：ready')}</text>

          <rect x="380" y="92" width="300" height="140" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="400" y="118" class="label">{phase >= 1 ? t('AFTER THE UPDATE', '更新后') : t('AFTER THE UPDATE', '更新后')}</text>
          <text x="400" y="146" class="detail">{t('app: protocol 1 (still running)', '应用：协议 1（还在跑）')}</text>
          <text x="400" y="172" class="detail">{t('helper on disk: protocol 2', '磁盘上的 helper：协议 2')}</text>
          <text x="400" y="198" class="detail">{phase >= 2 ? t('state: failed · no restart', '状态：失败 · 不重启') : t('state: not started yet', '状态：还没启动')}</text>

          <rect x="40" y="272" width="640" height="84" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="60" y="298" class="label">{t('PROTOCOL MISMATCH', '协议不匹配')}</text>
          <text x="60" y="322" class="detail">{t('The app wanted 1. It got 2. It stops the helper and does not restart it.', '应用要 1，它报 2。应用停掉它，也不重启。')}</text>
          <text x="60" y="344" class="detail">{t('“Voxt was updated: restart it to finish the update.”', '「Voxt 已更新：重启它来完成更新。」')}</text>

          <rect x="40" y="380" width="640" height="72" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text x="60" y="406" class="label">{t('IF IT WAS NOT AN UPDATE', '如果不是更新')}</text>
          <text x="60" y="430" class="detail">{t('Same mismatch, different outcome: rebuild the helper binary.', '同样不匹配，结果不同：重新构建 helper。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise_proc.go:44-55, 191-228; supervise.go:23-40.', '出处：supervise_proc.go:44-55、191-228；supervise.go:23-40。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {/if}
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
  .mono { font-size: 11px; fill: var(--fg); font-family: var(--mono, monospace); }
  .footnote { font-size: 11.5px; }
  .muted { fill: var(--muted); }
  .pt { font-size: 11px; fill: var(--muted); }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .footnote, .mono, .pt { font-size: 11px; }
  }
</style>
