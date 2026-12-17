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
    VOXT_HELPER_STOP_EXIT_EXAMPLE_S,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'The app starts one helper, a small program that owns the mic and keyboard. Each answer carries its request\'s id.',
    captionZh: '应用启动一个 helper，一个管麦克风和键盘的小程序。每个回答带着对应请求的编号。',
  }, {
    caption: `Before any request, the app says hello and sends protocol ${VOXT_HELPER_PROTOCOL_VERSION}. No answer within ${VOXT_HELPER_HELLO_TIMEOUT_S} s means the helper failed.`,
    captionZh: `任何请求之前，应用先说 hello，并报出自己的协议号 ${VOXT_HELPER_PROTOCOL_VERSION}。${VOXT_HELPER_HELLO_TIMEOUT_S} 秒内没有回答，就判它失败。`,
  }, {
    caption: 'A crash fails the calls already waiting. The app restarts after 1, 2, then 4 s, three times at most.',
    captionZh: 'helper 崩了，正在等的请求马上失败。应用隔 1、2、4 秒重启，最多三次。',
  }, {
    caption: `Stop marks the exit as on purpose. Shutdown, close input, wait up to ${VOXT_HELPER_EXIT_WAIT_S} s; kill only a helper still there.`,
    captionZh: `停止时把这次退出标成「故意的」。发 shutdown、关输入、最多等 ${VOXT_HELPER_EXIT_WAIT_S} 秒；还在才杀掉。`,
  }, {
    caption: 'An update replaces the whole app; it starts no helper until you restart. How does one build reach many Macs?',
    captionZh: '更新会换掉整个 app；不重启就不起 helper。一个构建怎样到达很多台 Mac？',
  }];

  const ariaLabels = [{
    en: `One app process and one helper process sit at the ends of two pipes. The app writes one JSON line per request to the helper's input; the helper writes one JSON line back on its output. A request names an id, the answer repeats that id, and a job's note has no id, so it is not mistaken for an answer. One line is at most ${VOXT_HELPER_MAX_LINE_MIB} MiB.`,
    zh: `一个应用进程和一个 helper 进程隔着一进一出两条管道。应用每发一个请求，就往 helper 的输入写一行 JSON；helper 每回一个，就在输出写回一行。请求带一个编号，回答重复这个编号；job 的通知没有编号，所以不会被当成回答。一行最多 ${VOXT_HELPER_MAX_LINE_MIB} MiB。`,
  }, {
    en: `Two separate runs send the same helper.hello with protocol ${VOXT_HELPER_PROTOCOL_VERSION}. In run A the helper answers in 0.4 seconds and its clock stops there; the app marks it ready. In run B no answer arrives, so the clock reaches ${VOXT_HELPER_HELLO_TIMEOUT_S} seconds and the app kills the helper and marks it failed.`,
    zh: `两次分开的运行发同一个 helper.hello，带协议号 ${VOXT_HELPER_PROTOCOL_VERSION}。A 运行里 helper 在 0.4 秒时回答，时钟停在那里，应用把它标成 ready。B 运行没有回答，时钟走到 ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒，应用杀掉 helper 并标成失败。`,
  }, {
    en: `An unexpected exit marks the helper failed and fails every call still waiting. The app then waits 1 s, 2 s, then 4 s before restarting, because the wait is the smaller of one second shifted by the number of restarts and 30 s. It allows at most ${VOXT_HELPER_MAX_RESTARTS} automatic restarts inside ${VOXT_HELPER_RESTART_WINDOW_MIN} minutes; a fourth crash stays failed until a manual restart.`,
    zh: `非预期退出把 helper 标成失败，并让所有还在等的请求立刻失败。应用随后等 1 秒、2 秒、4 秒再重启，因为等待时间取「1 秒左移重启次数」和 30 秒中较小的那个。${VOXT_HELPER_RESTART_WINDOW_MIN} 分钟内最多自动重启 ${VOXT_HELPER_MAX_RESTARTS} 次；第四次崩溃就停在失败，等手动重启。`,
  }, {
    en: `Two separate runs show the same stop. In both, Stop marks the helper intentional and sets its state to stopped before it sends helper.shutdown with a ${VOXT_HELPER_SHUTDOWN_WAIT_S} second limit, then closes the input; the helper process may still be running while the state already says stopped. In run A the helper exits on its own at ${VOXT_HELPER_STOP_EXIT_EXAMPLE_S} seconds, before the ${VOXT_HELPER_EXIT_WAIT_S} second wait ends, so the app never calls kill. In run B the helper is still there after ${VOXT_HELPER_EXIT_WAIT_S} seconds, so the app calls kill and waits for it to exit. Both exits are intentional, so no crash branch runs and no restart is scheduled; a call still waiting fails with helper exited when the process exits. The ${VOXT_HELPER_STOP_EXIT_EXAMPLE_S} second exit time and ${VOXT_HELPER_STOP_EXIT_EXAMPLE_S / 2} second midpoint are constructed; 1 second and 3 seconds are real.`,
    zh: `两次分开的运行演同一次停止。两边都是 Stop 先把 helper 标成 intentional、把状态设成 stopped，然后才发最多等 ${VOXT_HELPER_SHUTDOWN_WAIT_S} 秒的 helper.shutdown，再关掉输入；状态已经写着 stopped 时，helper 进程可能还在跑。A 运行里 helper 在 ${VOXT_HELPER_STOP_EXIT_EXAMPLE_S} 秒自己退出，没到 ${VOXT_HELPER_EXIT_WAIT_S} 秒的等待上限，所以应用不会调用 kill。B 运行里过了 ${VOXT_HELPER_EXIT_WAIT_S} 秒 helper 还在，应用就调用 kill，再等它退出。两次退出都是故意的，所以不走崩溃分支，也不安排重启；进程退出时，还在等的请求会以 helper exited 失败。${VOXT_HELPER_STOP_EXIT_EXAMPLE_S} 秒的退出时刻和 ${VOXT_HELPER_STOP_EXIT_EXAMPLE_S / 2} 秒的中点是构造的；1 秒和 3 秒是真实的。`,
  }, {
    en: `An update replaces the app bundle, helper binary included, while the app keeps running. Before the next start the app checks whether its own bundle is stale. If it is, the app starts no helper and marks the state failed with a restart message; it does not restart, because the new helper belongs to the new app. Separately, if the bundle is not stale but the helper answers another protocol, the app stops it and asks you to rebuild it.`,
    zh: `更新会换掉应用包，也换掉里面的 helper，而应用还在跑。下一次启动之前，应用先检查自己的包是不是已经被换掉。若已换掉，它不启动 helper，把状态标成失败并提示重启；它不会自动重启，因为新 helper 属于新应用。另一种情况：包没被换掉，但 helper 报出别的协议号，应用停掉它并提示重新构建。`,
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
  const W = $derived(phone ? (step === 3 ? 340 : 300) : 720);
  const H = $derived((phone ? [720, 720, 760, 330, 720] : [540, 560, 540, 540, 560])[step]);

  const PHASE_COUNTS = [4, 4, 5, 8, 4];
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
  const used = $derived(Math.min(phase, VOXT_HELPER_MAX_RESTARTS));
  const clockA = $derived(phase >= 2 ? 0.4 : 0);
  const clockB = $derived(phase >= 3 ? VOXT_HELPER_HELLO_TIMEOUT_S : phase === 2 ? VOXT_HELPER_HELLO_TIMEOUT_S / 2 : 0);
  const stopExitS = VOXT_HELPER_STOP_EXIT_EXAMPLE_S;
  const stopClockA = $derived(phase >= 5 ? stopExitS : phase === 4 ? stopExitS / 2 : 0);
  const stopClockB = $derived(phase >= 6 ? VOXT_HELPER_EXIT_WAIT_S : phase >= 5 ? stopExitS : phase === 4 ? stopExitS / 2 : 0);
  const stopExitedA = $derived(phase >= 5);
  const stopExitedB = $derived(phase >= 7);
  const stopRows = [
    { en: 'Stop() pressed → mark intentional · state stopped', zh: '按下停止 → 标记 intentional · 状态 stopped' },
    { en: `send helper.shutdown → answer within ${VOXT_HELPER_SHUTDOWN_WAIT_S} s`, zh: `发送 helper.shutdown → ${VOXT_HELPER_SHUTDOWN_WAIT_S} 秒内回答` },
    { en: 'close the input → no more audio or requests', zh: '关掉输入 → 不再收声音和请求' },
    { en: `wait up to ${VOXT_HELPER_EXIT_WAIT_S} s → exit on its own, or kill`, zh: `最多等 ${VOXT_HELPER_EXIT_WAIT_S} 秒 → 自己退出，或杀掉` },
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

          <rect x="20" y="310" width="260" height="260" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="334" class="label">{t('ONE LINE EACH', '每行一句话')}</text>
          <text x="36" y="364" class="mono">{'{"id":"c1","method":"capture.start"}'}</text>
          <text x="36" y="382" class="detail muted">{t('request', '请求')}</text>
          <text x="36" y="416" class="mono">{'{"id":"c1","result":"ok"}'}</text>
          <text x="36" y="434" class="detail muted">{t('answer, same id', '回答，同一个编号')}</text>
          <text x="36" y="468" class="mono">{'{"method":"capture.pcm"}'}</text>
          <text x="36" y="486" class="detail muted">{t('note, no id', '通知，没有编号')}</text>
          <text x="36" y="522" class="detail">{t(`protocol ${VOXT_HELPER_PROTOCOL_VERSION} · one line, fixed ${VOXT_HELPER_MAX_LINE_MIB} MiB cap`, `协议 ${VOXT_HELPER_PROTOCOL_VERSION} · 一行一条，上限固定 ${VOXT_HELPER_MAX_LINE_MIB} MiB`)}</text>
          <text x="36" y="548" class="detail muted">{t('longer lines are skipped', '更长的行会被跳过')}</text>
          <text x="36" y="566" class="detail muted">{t('id = the request\'s short name', 'id = 请求的短名字')}</text>
          <text x="36" y="588" class="detail muted">{t('over the helper\'s input and output', '走在 helper 的输入和输出上')}</text>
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

          <rect x="40" y="250" width="640" height="230" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="60" y="278" class="label">{t('ONE LINE EACH', '每行一句话')}</text>
          <text x="60" y="312" class="mono">{'{"id":"c1","method":"capture.start"}'}</text>
          <text x="660" y="312" text-anchor="end" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{t('request', '请求')}</text>
          <text x="60" y="350" class="mono" fill={phase >= 2 ? 'var(--accent)' : 'var(--fg)'}>{'{"id":"c1","result":"ok"}'}</text>
          <text x="660" y="350" text-anchor="end" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{t('answer, same id', '回答，同一个编号')}</text>
          <text x="60" y="388" class="mono" fill={phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{'{"method":"capture.pcm"}'}</text>
          <text x="660" y="388" text-anchor="end" class="detail" fill={phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{t('note, no id', '通知，没有编号')}</text>
          <text x="60" y="426" class="detail">{t('A line is one whole message, so the reader knows where it ends.', '一行就是一条完整消息，读的人知道到哪里结束。')}</text>
          <text x="60" y="448" class="detail muted">{t(`4 MiB is the fixed cap; a longer line is skipped.`, `${VOXT_HELPER_MAX_LINE_MIB} MiB 是固定上限；更长的行会被跳过。`)}</text>
          <text x="60" y="470" class="detail muted">{t('id = a short name both sides use for this request', 'id = 两边给这个请求起的短名字')}</text>
          <text x="60" y="494" class="detail muted">{t("lines travel on the helper's input and output", '这些行走在 helper 的输入和输出上')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`Source: proto.go:24-32 (protocol ${VOXT_HELPER_PROTOCOL_VERSION}, MaxLine ${VOXT_HELPER_MAX_LINE_MIB} MiB); supervise_io.go:47-75.`, `出处：proto.go:24-32（协议 ${VOXT_HELPER_PROTOCOL_VERSION}、MaxLine ${VOXT_HELPER_MAX_LINE_MIB} MiB）；supervise_io.go:47-75。`)}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('SAY HELLO FIRST', '先说 hello')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t(`two runs · same hello · ${VOXT_HELPER_HELLO_TIMEOUT_S} s`, `两次运行 · 同一个 hello · ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒`)}</text>

        {#if phone}
          <rect x="20" y="78" width="260" height="230" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} />
          <text x="36" y="104" class="label">{t('RUN A · ANSWERED', 'A 运行 · 有回答')}</text>
          {#if phase >= 1}
            <text x="36" y="132" class="mono">{'helper.hello {protocol:1}'}</text>
          {/if}
          <text x="36" y="166" class="detail">{t(`clock: ${clockA} s / ${VOXT_HELPER_HELLO_TIMEOUT_S} s`, `时钟：${clockA} 秒 / ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒`)}</text>
          <rect x="36" y="176" width="228" height="14" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <rect x="36" y="176" width={(clockA / VOXT_HELPER_HELLO_TIMEOUT_S) * 228} height="14" rx="7" fill="var(--gen)" />
          {#if phase >= 2}
            <text x="36" y="216" class="mono">{'{protocol:1, pid:512}'}</text>
            <text x="36" y="236" class="detail muted">{t('also: version, methods, device', '还有：版本、方法、设备')}</text>
          {/if}
          {#if phase >= 3}
            <text x="36" y="246" class="detail">{t('state → ready', '状态 → ready')}</text>
            <text x="36" y="276" class="detail muted">{t('clock stops at the answer', '回答到了，时钟就停')}</text>
          {/if}

          <rect x="20" y="330" width="260" height="230" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="36" y="356" class="label">{t('RUN B · NO ANSWER', 'B 运行 · 没回答')}</text>
          {#if phase >= 1}
            <text x="36" y="384" class="mono">{'helper.hello {protocol:1}'}</text>
          {/if}
          <text x="36" y="418" class="detail">{t(`clock: ${clockB} s / ${VOXT_HELPER_HELLO_TIMEOUT_S} s`, `时钟：${clockB} 秒 / ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒`)}</text>
          <rect x="36" y="428" width="228" height="14" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <rect x="36" y="428" width={(clockB / VOXT_HELPER_HELLO_TIMEOUT_S) * 228} height="14" rx="7" fill={clockB >= VOXT_HELPER_HELLO_TIMEOUT_S ? 'var(--eos)' : 'var(--accent)'} />
          {#if phase >= 3}
            <text x="36" y="468" class="detail">{t('kill the helper', '杀掉 helper')}</text>
            <text x="36" y="498" class="detail">{t('state → failed', '状态 → failed')}</text>
            <text x="36" y="528" class="detail muted">{t('no answer arrived', '一直没回答')}</text>
          {/if}

          <text x="20" y="600" class="detail muted">{t('protocol = one version both sides understand', 'protocol = 两边用同一个版本号')}</text>
          <text x="20" y="622" class="detail muted">{t('pid = the process number', 'pid = 进程号')}</text>
          <text x="20" y="644" class="detail muted">{t('a different protocol number is refused', '协议号不同就拒绝')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise.go:23-24; supervise_proc.go:158-193.', '出处：supervise.go:23-24；supervise_proc.go:158-193。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="40" y="110" width="310" height="300" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} />
          <text x="60" y="138" class="label">{t('RUN A · ANSWERED', 'A 运行 · 有回答')}</text>
          {#if phase >= 1}
            <text x="60" y="166" class="mono">{'send helper.hello {protocol: 1}'}</text>
          {/if}
          <text x="60" y="200" class="detail">{t(`clock: ${clockA} s / ${VOXT_HELPER_HELLO_TIMEOUT_S} s`, `时钟：${clockA} 秒 / ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒`)}</text>
          <rect x="60" y="210" width="270" height="14" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <rect x="60" y="210" width={(clockA / VOXT_HELPER_HELLO_TIMEOUT_S) * 270} height="14" rx="7" fill="var(--gen)" />
          {#if phase >= 2}
            <text x="60" y="256" class="mono">{'{protocol: 1, pid: 512}'}</text>
            <text x="60" y="278" class="detail muted">{t('also: version, methods, device', '还有：版本、方法、设备')}</text>
          {/if}
          {#if phase >= 3}
            <text x="60" y="292" class="detail">{t('state → ready', '状态 → ready')}</text>
            <text x="60" y="322" class="detail muted">{t('clock stops at the answer', '回答到了，时钟就停')}</text>
          {/if}

          <rect x="370" y="110" width="310" height="300" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="390" y="138" class="label">{t('RUN B · NO ANSWER', 'B 运行 · 没回答')}</text>
          {#if phase >= 1}
            <text x="390" y="166" class="mono">{'send helper.hello {protocol: 1}'}</text>
          {/if}
          <text x="390" y="200" class="detail">{t(`clock: ${clockB} s / ${VOXT_HELPER_HELLO_TIMEOUT_S} s`, `时钟：${clockB} 秒 / ${VOXT_HELPER_HELLO_TIMEOUT_S} 秒`)}</text>
          <rect x="390" y="210" width="270" height="14" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <rect x="390" y="210" width={(clockB / VOXT_HELPER_HELLO_TIMEOUT_S) * 270} height="14" rx="7" fill={clockB >= VOXT_HELPER_HELLO_TIMEOUT_S ? 'var(--eos)' : 'var(--accent)'} />
          {#if phase >= 3}
            <text x="390" y="256" class="detail">{t('kill the helper', '杀掉 helper')}</text>
            <text x="390" y="292" class="detail">{t('state → failed', '状态 → failed')}</text>
            <text x="390" y="322" class="detail muted">{t('no answer arrived', '一直没回答')}</text>
          {/if}

          <text x="18" y="446" class="pt">·</text>
          <text x="28" y="446" class="detail">{t('protocol = one version both sides understand, so each line means the same', 'protocol = 两边用同一个版本号，每行意思才一致')}</text>
          <text x="18" y="472" class="pt">·</text>
          <text x="28" y="472" class="detail">{t('a different protocol number is refused · pid = the process number', '协议号不同就拒绝 · pid = 进程号')}</text>
          <text x="18" y="498" class="pt">·</text>
          <text x="28" y="498" class="detail">{t('Until hello is answered, every other request fails with not_initialized (not started yet).', 'hello 没回答之前，其他请求都返回 not_initialized（还没开始）。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise.go:23-24; supervise_proc.go:158-211; methods.go:77-95.', '出处：supervise.go:23-24；supervise_proc.go:158-211；methods.go:77-95。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('A CRASH, THEN A LONGER WAIT', '崩一次，等久一点')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t(`1 s → 2 s → 4 s · ${VOXT_HELPER_MAX_RESTARTS} per ${VOXT_HELPER_RESTART_WINDOW_MIN} min`, `1 秒 → 2 秒 → 4 秒 · ${VOXT_HELPER_RESTART_WINDOW_MIN} 分钟 ${VOXT_HELPER_MAX_RESTARTS} 次`)}</text>

        {#if phone}
          <text x="20" y="78" class="detail">{t(`restarts used: ${used} / ${VOXT_HELPER_MAX_RESTARTS}`, `已用重启：${used} / ${VOXT_HELPER_MAX_RESTARTS}`)}</text>
          {#each [0, 1, 2, 3] as row}
            <rect x="20" y={94 + row * 96} width="260" height="78" rx="10" fill="var(--bg)" stroke={phase === row + 1 ? (row < VOXT_HELPER_MAX_RESTARTS ? 'var(--accent)' : 'var(--eos)') : 'var(--line)'} />
            <text x="36" y={118 + row * 96} class="label">{t(`CRASH ${row + 1}`, `第 ${row + 1} 次崩`)}</text>
            {#if row < VOXT_HELPER_MAX_RESTARTS}
              <text x="36" y={142 + row * 96} class="detail">{t(`wait ${delays[row]} s, then restart`, `等 ${delays[row]} 秒再启动`)}</text>
              <rect x="36" y={150 + row * 96} width={delays[row] * 50} height="10" rx="5" fill="var(--accent)" />
            {:else}
              <text x="36" y={142 + row * 96} class="detail">{t('no restart · stays failed', '不重启 · 停在失败')}</text>
              <rect x="36" y={150 + row * 96} width="8" height="10" rx="5" fill="var(--eos)" />
            {/if}
          {/each}
          <text x="20" y="510" class="detail">{t('the budget is 3 in 10 min', '预算：10 分钟里 3 次')}</text>
          <text x="20" y="540" class="detail muted">{t('a call (a waiting request) fails at once: helper exited', '正在等的请求（一次 call）马上失败：helper exited')}</text>
          <text x="20" y="570" class="detail muted">{t('waits double so a crash loop does not spin', '等待翻倍，崩个不停也不会无限重启')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise.go:23-30; supervise_proc.go:232-272.', '出处：supervise.go:23-30；supervise_proc.go。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <text x="640" y="92" text-anchor="end" class="detail">{t(`restarts used: ${used} / ${VOXT_HELPER_MAX_RESTARTS} in ${VOXT_HELPER_RESTART_WINDOW_MIN} min`, `已用重启：${used} / ${VOXT_HELPER_MAX_RESTARTS}（${VOXT_HELPER_RESTART_WINDOW_MIN} 分钟内）`)}</text>
          {#each [0, 1, 2, 3] as row}
            {@const active = phase === row + 1}
            {@const ok = row < VOXT_HELPER_MAX_RESTARTS}
            <text x="60" y={128 + row * 74} class="label" fill={active ? (ok ? 'var(--accent)' : 'var(--eos)') : 'var(--fg)'}>{t(`CRASH ${row + 1}`, `第 ${row + 1} 次崩`)}</text>
            {#if ok}
              <rect x="200" y={112 + row * 74} width={delays[row] * 50} height="14" rx="7" fill={active ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" />
              <text x={210 + delays[row] * 50} y={124 + row * 74} class="detail">{t(`wait ${delays[row]} s → restart`, `等 ${delays[row]} 秒 → 重启`)}</text>
            {:else}
              <rect x="200" y={112 + row * 74} width="8" height="14" rx="7" fill={active ? 'var(--eos)' : 'var(--bg)'} stroke="var(--eos)" />
              <text x="220" y={124 + row * 74} class="detail">{t('no restart · stays failed until you restart it by hand', '不重启 · 停在失败，等你手动重启')}</text>
            {/if}
          {/each}
          <text x="60" y="438" class="detail muted">{t('Bar length uses one scale: 50 px = 1 s. Each wait doubles, capped at 30 s, so a crash loop does not spin.', '柱长用同一把尺：50 像素 = 1 秒。每次等待翻倍，最多 30 秒，这样崩个不停也不会无限重启。')}</text>
          <text x="60" y="464" class="pt">·</text>
          <text x="78" y="464" class="detail">{t('A call (a request waiting for an answer) fails at once: helper exited.', '正在等的请求（一次 call）马上失败：helper exited。')}</text>
          <text x="60" y="490" class="pt">·</text>
          <text x="78" y="490" class="detail">{t('A deliberate stop or a protocol mismatch schedules no restart.', '故意停止或协议不匹配都不安排重启。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise.go:23-30; supervise_proc.go:232-277.', '出处：supervise.go:23-30；supervise_proc.go:232-277。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 26 : 30} text-anchor="middle" class="title">{t('STOP ON PURPOSE', '故意停止')}</text>
        <text x={W / 2} y={phone ? 43 : 56} text-anchor="middle" class="subtitle">{t(`shutdown ${VOXT_HELPER_SHUTDOWN_WAIT_S} s → close input → wait up to ${VOXT_HELPER_EXIT_WAIT_S} s`, `shutdown ${VOXT_HELPER_SHUTDOWN_WAIT_S} 秒 → 关输入 → 最多等 ${VOXT_HELPER_EXIT_WAIT_S} 秒`)}</text>

        {#if phone}
          <rect x="16" y="50" width="308" height="56" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="66" class="label">{t('HELPER', 'HELPER')}</text>
          {#if phase >= 1}
            <text x="312" y="66" text-anchor="end" class="label">{t('ON PURPOSE · NO RESTART', '故意的 · 不重启')}</text>
          {/if}
          <text x="28" y="83" class="detail">{phase === 0 ? t('state: running', '状态：运行中') : t('state: stopped · set before shutdown', '状态：已停止 · 在 shutdown 前设好')}</text>
          <text x="28" y="99" class="detail">{phase === 0 ? t('intentional: false · next restart: none', 'intentional：false · 下次重启：无') : t('intentional: true · next restart: none', 'intentional：true · 下次重启：无')}</text>

          <rect x="16" y="110" width="308" height="84" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="126" class="label">{t('STOP SEQUENCE', '停止顺序')}</text>
          {#each stopRows as row, i}
            {#if phase >= i + 1}
              {@const active = Math.min(phase - 1, 3) === i}
              <text x="24" y={141 + i * 15} class="pt" fill={active ? 'var(--accent)' : 'var(--muted)'}>·</text>
              <text x="34" y={141 + i * 15} class="detail" fill={active ? 'var(--accent)' : 'var(--fg)'}>{t(row.en, row.zh)}</text>
            {/if}
          {/each}

          <rect x="16" y="198" width="148" height="84" rx="10" fill="var(--bg)" stroke={stopExitedA ? 'var(--gen)' : phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="213" class="label">{t(`A · EXITS IN ${stopExitS} s`, `A · ${stopExitS} 秒自己退出`)}</text>
          <rect x="28" y="219" width="90" height="8" rx="4" fill="var(--bg)" stroke="var(--line)" />
          <rect x="28" y="219" width={(stopClockA / VOXT_HELPER_EXIT_WAIT_S) * 90} height="8" rx="4" fill={stopExitedA ? 'var(--gen)' : 'var(--accent)'} />
          {#if phase >= 4}
            <line x1={28 + (stopClockA / VOXT_HELPER_EXIT_WAIT_S) * 90} y1="215" x2={28 + (stopClockA / VOXT_HELPER_EXIT_WAIT_S) * 90} y2="231" stroke={stopExitedA ? 'var(--gen)' : 'var(--accent)'} stroke-width="2" />
          {/if}
          <text x="122" y="227" class="detail muted">{VOXT_HELPER_EXIT_WAIT_S} s</text>
          <text x="28" y="243" class="detail muted">{t(`clock: ${stopClockA.toFixed(1)} s`, `时钟：${stopClockA.toFixed(1)} 秒`)}</text>
          <text x="28" y="259" class="detail" fill={stopExitedA ? 'var(--gen)' : 'var(--fg)'}>{stopExitedA ? t('exited on its own', '自己退出了') : phase >= 4 ? t('waiting for exit', '等它退出') : t('process: running', '进程：运行中')}</text>
          {#if stopExitedA}
            <text x="28" y="274" class="detail" fill="var(--gen)">{t('no kill()', '没调 kill()')}</text>
          {/if}

          <rect x="176" y="198" width="148" height="84" rx="10" fill="var(--bg)" stroke={stopExitedB ? 'var(--gen)' : phase >= 6 ? 'var(--eos)' : phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="188" y="213" class="label">{t(`B · STILL AT ${VOXT_HELPER_EXIT_WAIT_S} s`, `B · ${VOXT_HELPER_EXIT_WAIT_S} 秒时还在`)}</text>
          <rect x="188" y="219" width="90" height="8" rx="4" fill="var(--bg)" stroke="var(--line)" />
          <rect x="188" y="219" width={(stopClockB / VOXT_HELPER_EXIT_WAIT_S) * 90} height="8" rx="4" fill={stopExitedB ? 'var(--gen)' : phase >= 6 ? 'var(--eos)' : 'var(--accent)'} />
          {#if phase >= 4}
            <line x1={188 + (stopClockB / VOXT_HELPER_EXIT_WAIT_S) * 90} y1="215" x2={188 + (stopClockB / VOXT_HELPER_EXIT_WAIT_S) * 90} y2="231" stroke={stopExitedB ? 'var(--gen)' : phase >= 6 ? 'var(--eos)' : 'var(--accent)'} stroke-width="2" />
          {/if}
          <text x="282" y="227" class="detail muted">{VOXT_HELPER_EXIT_WAIT_S} s</text>
          <text x="188" y="243" class="detail muted">{t(`clock: ${stopClockB.toFixed(1)} s`, `时钟：${stopClockB.toFixed(1)} 秒`)}</text>
          <text x="188" y="259" class="detail" fill={stopExitedB ? 'var(--gen)' : phase >= 6 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 7 ? t('kill() → wait for exit', 'kill() → 等它退出') : phase === 6 ? t(`still there at ${VOXT_HELPER_EXIT_WAIT_S} s`, `${VOXT_HELPER_EXIT_WAIT_S} 秒时还在`) : phase === 5 ? t('still running', '还在跑') : phase >= 4 ? t('waiting for exit', '等它退出') : t('process: running', '进程：运行中')}</text>
          {#if phase === 6}
            <text x="188" y="274" class="detail" fill="var(--eos)">{t('→ kill()', '→ kill()')}</text>
          {:else if phase >= 7}
            <text x="188" y="274" class="detail" fill="var(--gen)">{t('→ exited · no restart', '→ 已退出 · 不重启')}</text>
          {/if}

          {#if stopExitedA}
            <text x={W / 2} y="299" text-anchor="middle" class="detail">{t('A call still waiting fails: helper exited.', '还在等的请求会失败：helper exited。')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`Source: supervise.go:183-215; ${stopExitS} s exit is constructed.`, `出处：supervise.go:183-215；${stopExitS} 秒退出是构造的。`)}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={272} y={8} />{/if}
        {:else}
          <rect x="40" y="84" width="220" height="150" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="60" y="110" class="label">{t('HELPER', 'HELPER')}</text>
          <text x="60" y="140" class="detail">{phase === 0 ? t('state: running', '状态：运行中') : t('state: stopped', '状态：已停止')}</text>
          <text x="60" y="166" class="detail">{phase === 0 ? t('intentional: false', 'intentional：false') : t('intentional: true', 'intentional：true')}</text>
          <text x="60" y="192" class="detail">{t('next restart: none', '下次重启：无')}</text>
          <text x="60" y="218" class="detail muted">{phase === 0 ? t('not stopped yet', '还没停止') : t('set before helper.shutdown', '在 helper.shutdown 之前就设好')}</text>

          <rect x="280" y="84" width="400" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="300" y="110" class="label">{t('STOP SEQUENCE', '停止顺序')}</text>
          {#each stopRows as row, i}
            {#if phase >= i + 1}
              {@const active = Math.min(phase - 1, 3) === i}
              <text x="290" y={138 + i * 24} class="pt" fill={active ? 'var(--accent)' : 'var(--muted)'}>·</text>
              <text x="302" y={138 + i * 24} class="detail" fill={active ? 'var(--accent)' : 'var(--fg)'}>{t(row.en, row.zh)}</text>
            {/if}
          {/each}

          <rect x="40" y="250" width="310" height="156" rx="10" fill="var(--bg)" stroke={stopExitedA ? 'var(--gen)' : phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="60" y="276" class="label">{t(`RUN A · EXITS IN ${stopExitS} s`, `A 运行 · ${stopExitS} 秒自己退出`)}</text>
          <rect x="60" y="286" width="240" height="10" rx="5" fill="var(--bg)" stroke="var(--line)" />
          <rect x="60" y="286" width={(stopClockA / VOXT_HELPER_EXIT_WAIT_S) * 240} height="10" rx="5" fill={stopExitedA ? 'var(--gen)' : 'var(--accent)'} />
          {#if phase >= 4}
            <line x1={60 + (stopClockA / VOXT_HELPER_EXIT_WAIT_S) * 240} y1="282" x2={60 + (stopClockA / VOXT_HELPER_EXIT_WAIT_S) * 240} y2="300" stroke={stopExitedA ? 'var(--gen)' : 'var(--accent)'} stroke-width="2" />
          {/if}
          {#each [0, 1, 2, 3] as sec}
            <text x={60 + sec * 80} y="314" text-anchor={sec === 0 ? 'start' : 'middle'} class="detail muted">{sec === 0 ? '0' : `${sec} s`}</text>
          {/each}
          <text x="60" y="342" class="detail muted">{t(`clock: ${stopClockA.toFixed(1)} s / ${VOXT_HELPER_EXIT_WAIT_S} s`, `时钟：${stopClockA.toFixed(1)} 秒 / ${VOXT_HELPER_EXIT_WAIT_S} 秒`)}</text>
          <text x="60" y="368" class="detail" fill={stopExitedA ? 'var(--gen)' : 'var(--fg)'}>{stopExitedA ? t('exited on its own', '自己退出了') : phase >= 4 ? t('waiting for exit', '等它退出') : t('process: running', '进程：运行中')}</text>
          {#if stopExitedA}
            <text x="60" y="392" class="detail" fill="var(--gen)">{t('no kill()', '没调 kill()')}</text>
          {/if}

          <rect x="370" y="250" width="310" height="156" rx="10" fill="var(--bg)" stroke={stopExitedB ? 'var(--gen)' : phase >= 6 ? 'var(--eos)' : phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="390" y="276" class="label">{t(`RUN B · STILL THERE AT ${VOXT_HELPER_EXIT_WAIT_S} s`, `B 运行 · ${VOXT_HELPER_EXIT_WAIT_S} 秒时还在`)}</text>
          <rect x="390" y="286" width="240" height="10" rx="5" fill="var(--bg)" stroke="var(--line)" />
          <rect x="390" y="286" width={(stopClockB / VOXT_HELPER_EXIT_WAIT_S) * 240} height="10" rx="5" fill={stopExitedB ? 'var(--gen)' : phase >= 6 ? 'var(--eos)' : 'var(--accent)'} />
          {#if phase >= 4}
            <line x1={390 + (stopClockB / VOXT_HELPER_EXIT_WAIT_S) * 240} y1="282" x2={390 + (stopClockB / VOXT_HELPER_EXIT_WAIT_S) * 240} y2="300" stroke={stopExitedB ? 'var(--gen)' : phase >= 6 ? 'var(--eos)' : 'var(--accent)'} stroke-width="2" />
          {/if}
          {#each [0, 1, 2, 3] as sec}
            <text x={390 + sec * 80} y="314" text-anchor={sec === 0 ? 'start' : 'middle'} class="detail muted">{sec === 0 ? '0' : `${sec} s`}</text>
          {/each}
          <text x="390" y="342" class="detail muted">{t(`clock: ${stopClockB.toFixed(1)} s / ${VOXT_HELPER_EXIT_WAIT_S} s`, `时钟：${stopClockB.toFixed(1)} 秒 / ${VOXT_HELPER_EXIT_WAIT_S} 秒`)}</text>
          <text x="390" y="368" class="detail" fill={stopExitedB ? 'var(--gen)' : phase >= 6 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 7 ? t('kill() → wait for exit', 'kill() → 等它退出') : phase === 6 ? t(`still there at ${VOXT_HELPER_EXIT_WAIT_S} s`, `${VOXT_HELPER_EXIT_WAIT_S} 秒时还在`) : phase === 5 ? t('still running', '还在跑') : phase >= 4 ? t('waiting for exit', '等它退出') : t('process: running', '进程：运行中')}</text>
          {#if phase === 6}
            <text x="390" y="392" class="detail" fill="var(--eos)">{t('→ kill()', '→ kill()')}</text>
          {:else if phase >= 7}
            <text x="390" y="392" class="detail" fill="var(--gen)">{t('→ exited · no restart', '→ 已退出 · 不重启')}</text>
          {/if}

          {#if phase >= 1}
            <rect x="40" y="420" width="640" height="76" rx="10" fill="var(--bg)" stroke="var(--gen)" />
            <text x="60" y="444" class="label">{t('ON PURPOSE · NO RESTART', '故意的 · 不重启')}</text>
            <text x="44" y="468" class="pt">·</text>
            <text x="56" y="468" class="detail">{t("This exit is planned, so Step 3's 1/2/4 s waits are not used.", '这次退出是计划好的，不用第 3 步的 1／2／4 秒等待。')}</text>
          {/if}
          {#if stopExitedA}
            <text x="44" y="490" class="pt">·</text>
            <text x="56" y="490" class="detail">{t('A call still waiting fails: helper exited.', '还在等的请求会失败：helper exited。')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`Source: supervise.go:183-215; supervise_proc.go:240-249. The ${stopExitS} s exit is constructed.`, `出处：supervise.go:183-215；supervise_proc.go:240-249。${stopExitS} 秒退出是构造的。`)}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('AFTER AN UPDATE', '更新之后')}</text>
        <text x={W / 2} y={phone ? 45 : 56} text-anchor="middle" class="subtitle">{t('no start; how does one build reach many Macs?', '不启动；一个构建怎样到达很多台 Mac？')}</text>

        {#if phone}
          <rect x="20" y="76" width="260" height="96" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--gen)' : 'var(--line)'} />
          <text x="36" y="100" class="label">{t('BEFORE', '更新前')}</text>
          <text x="36" y="124" class="detail">{t('app: protocol 1', '应用：协议 1')}</text>
          <text x="36" y="146" class="detail">{t('helper on disk: protocol 1', '磁盘上的 helper：协议 1')}</text>
          <text x="36" y="168" class="detail">{t('state: ready', '状态：ready')}</text>

          <rect x="20" y="196" width="260" height="116" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="36" y="220" class="label">{t('UPDATE REPLACES THE APP', '更新换掉整个应用')}</text>
          <text x="36" y="244" class="detail">{t('the app keeps running', '应用还在跑')}</text>
          <text x="36" y="266" class="detail">{t('helper on disk: protocol 2', '磁盘上的 helper：协议 2')}</text>
          <text x="36" y="288" class="detail">{t('state: not started', '状态：还没启动')}</text>

          <rect x="20" y="336" width="260" height="86" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="36" y="360" class="label">{t('CHECK BEFORE START', '启动前先检查')}</text>
          {#if phase >= 2}
            <text x="36" y="384" class="detail">{t('stale() (the app on disk is newer) → true', 'stale()（磁盘上的应用已是新版）→ 真')}</text>
            <text x="36" y="406" class="detail">{t('no hello · no helper start', '没发 hello · 不启动 helper')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="20" y="446" width="260" height="96" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="36" y="470" class="label">{t('STATE: FAILED', '状态：失败')}</text>
            <text x="36" y="494" class="detail">{t('FailUpdated · no restart', 'FailUpdated · 不重启')}</text>
            <text x="36" y="516" class="detail">{t('“Voxt was updated: restart it.”', '「Voxt 已更新：请重启它。」')}</text>
          {/if}

          <text x="20" y="576" class="detail muted">{t('Not stale, but protocol 2 → FailProtocol · rebuild', '没有换包但协议 2 → FailProtocol · 重新构建')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: supervise_proc.go:44-55, 191-228.', '出处：supervise_proc.go:44-55、191-228。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="40" y="92" width="300" height="140" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--gen)' : 'var(--line)'} />
          <text x="60" y="118" class="label">{t('BEFORE', '更新前')}</text>
          <text x="60" y="146" class="detail">{t('app: protocol 1', '应用：协议 1')}</text>
          <text x="60" y="172" class="detail">{t('helper on disk: protocol 1', '磁盘上的 helper：协议 1')}</text>
          <text x="60" y="198" class="detail">{t('state: ready', '状态：ready')}</text>

          <rect x="380" y="92" width="300" height="140" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="400" y="118" class="label">{t('AFTER THE UPDATE', '更新后')}</text>
          <text x="400" y="146" class="detail">{t('app: protocol 1 (still running, old code)', '应用：协议 1（还在跑，还是旧代码）')}</text>
          <text x="400" y="172" class="detail">{t('helper on disk: protocol 2', '磁盘上的 helper：协议 2')}</text>
          <text x="400" y="198" class="detail">{t('state: not started', '状态：还没启动')}</text>

          <rect x="40" y="262" width="640" height="72" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="60" y="288" class="label">{t('CHECK BEFORE THE NEXT START', '下次启动前先检查')}</text>
          {#if phase >= 2}
            <text x="60" y="312" class="detail">{t('stale() (the app on disk is newer) → true · the app starts no helper and sends no hello', 'stale()（磁盘上的应用已是新版）→ 真 · 应用不启动 helper，也不发 hello')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="40" y="350" width="640" height="88" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="60" y="376" class="label">{t('STATE: FAILED · FailUpdated · NO RESTART', '状态：失败 · FailUpdated · 不重启')}</text>
            <text x="60" y="400" class="detail">{t('“Voxt was updated: restart it to finish the update.”', '「Voxt 已更新：重启它来完成更新。」')}</text>
            <text x="60" y="422" class="detail muted">{t('the new helper belongs to the new app', '新 helper 属于新应用')}</text>
          {/if}

          <rect x="40" y="452" width="640" height="76" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text x="60" y="484" class="detail">{t('Not stale, but the helper answers another protocol → FailProtocol · rebuild the helper.', '没有换包、但 helper 报协议 2 → FailProtocol · 重新构建 helper。')}</text>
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
