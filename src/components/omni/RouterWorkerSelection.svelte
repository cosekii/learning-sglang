<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    ROUTER_WORKER_COUNT,
    ROUTER_COMPATIBLE_WORKER_COUNT,
    ROUTER_NO_COMPATIBLE_STATUS,
    ROUTER_UNAVAILABLE_STATUS,
    ROUTER_HEALTH_SUCCESS_THRESHOLD,
    ROUTER_HEALTH_FAILURE_THRESHOLD,
    ROUTER_ROUND_ROBIN_WORKERS,
    ROUTER_ROUND_ROBIN_SEQUENCE,
    ROUTER_LEAST_INITIAL_LOADS,
    ROUTER_LEAST_SELECTIONS,
    ROUTER_LEASE_ACTIVE_BEFORE,
    ROUTER_LEASE_ACTIVE_DURING,
    ROUTER_SERVICE_CLASSES,
    ROUTER_HTTP_SERVICE_CLASSES,
    ROUTER_SESSION_SERVICE_CLASSES,
    ROUTER_SESSION_EXAMPLE,
    ROUTER_SESSION_SELECTED,
    ROUTER_FINAL_LOADS,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Only B accepts this image. With no compatible worker, the same request gets 422 and releases its admission lease.',
    captionZh: '只有 B 接收这张图片。没有兼容 worker 时，同一请求返回 422，并释放 admission lease。',
  }, {
    caption: 'When workers accept the same requests, the router can skip body classification. Otherwise it reads routing facts before choosing.',
    captionZh: 'worker 接收的请求相同时，router 可以跳过请求体分类。请求不同时，先读路由事实再选择。',
  }, {
    caption: 'One profile row must satisfy the whole request. A cannot combine M from row 1 with image support from row 2.',
    captionZh: '同一个 profile 行必须满足整个请求。A 不能把第 1 行的 M 和第 2 行的图片能力拼起来。',
  }, {
    caption: 'Only healthy workers can be selected. If none is healthy, the same image request gets 503 and releases its admission lease.',
    captionZh: '只有 healthy worker 能被选中。没有 healthy worker 时，同一图片请求返回 503，并释放 admission lease。',
  }, {
    caption: 'Round robin rotates through compatible healthy workers. It does not compare their active request counts.',
    captionZh: 'round robin 在兼容且 healthy 的 worker 之间轮换。它不比较活跃请求数。',
  }, {
    caption: 'Two requests arrive together. The selector lock lets one read and update first.',
    captionZh: '两个请求同时到达。selector lock 让一个先读数并加一，另一个再进入。',
  }, {
    caption: 'Selection adds one to the worker’s active count before sending the request. Response end, error, or cancellation releases it.',
    captionZh: '选择后、发送请求前，worker 活跃数先加一。响应结束、出错或取消时才收回。',
  }, {
    caption: 'ServiceClass picks the admission bucket. Sessions need a free slot, while fixed targets skip the selection policy.',
    captionZh: 'ServiceClass 决定使用哪个 admission 桶。session 还要有空槽位；固定目标不经过选择策略。',
  }, {
    caption: 'C can fail after selection, and the router does not retry that response on B. If a cough produces no words, can the interrupted reply resume?',
    captionZh: 'C 被选中后仍可能故障，router 不会把这个响应转到 B 重试。咳嗽后一个字也没识别出来时，旧回答还能接着播放吗？',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const leastSteps = (() => {
    const loads = [...ROUTER_LEAST_INITIAL_LOADS];
    let recency = ROUTER_ROUND_ROBIN_WORKERS.map((_, worker) => worker);
    return ROUTER_LEAST_SELECTIONS.map((expectedSelected) => {
      const before = [...loads], recencyBefore = [...recency];
      const minimum = Math.min(...before);
      const tied = recency.filter((worker) => before[worker] === minimum);
      const selected = tied[0];
      if (selected !== expectedSelected) throw new Error(`least-requests example expected ${expectedSelected}, got ${selected}`);
      loads[selected] += 1;
      recency = [...recency.filter((worker) => worker !== selected), selected];
      return { before, selected, after: [...loads], minimum, tied, recencyBefore, recencyAfter: [...recency] };
    });
  })();
  // A separate tie reuses row 3's loads with row 1's rotated order, so C wins rather than B.
  const rotatedTie = (() => {
    const before = [...leastSteps[2].before], recency = [...leastSteps[0].recencyAfter];
    const minimum = Math.min(...before);
    const tied = recency.filter((worker) => before[worker] === minimum);
    return { before, recency, minimum, tied, selected: tied[0] };
  })();
  const orderText = (order: number[]) => `[${order.map((worker) => ROUTER_ROUND_ROBIN_WORKERS[worker]).join(',')}]`;
  const LEAST_SEQUENCE_PHASE = leastSteps.length * 2 + 1;
  const LEAST_FINAL_PHASE = LEAST_SEQUENCE_PHASE + 1;
  const leastLockLine = (p: number) => {
    const first = leastSteps[0], second = leastSteps[1], third = leastSteps[2], fourth = leastSteps[3];
    if (p === 0) return t('R1 + R2 arrive together · selector lock free', 'R1 + R2 同时到达 · selector lock 空闲');
    if (p === 1) return t(`R1 holds selector lock · R2 waits · read [${first.before.join(',')}]`, `R1 持有 selector lock · R2 等待 · 读取 [${first.before.join(',')}]`);
    if (p === 2) return t('R1 writes B +1 + recency, then releases', 'R1 写入 B +1 和顺序，然后释放锁');
    if (p === 3) return t(`R2 holds selector lock · fresh active [${second.before.join(',')}]`, `R2 持有 selector lock · 读取新计数 [${second.before.join(',')}]`);
    if (p === 4) return t('R2 writes C +1 + recency, then releases', 'R2 写入 C +1 和顺序，然后释放锁');
    if (p === 5) return t(`R3 holds selector lock · read [${third.before.join(',')}]`, `R3 持有 selector lock · 读取 [${third.before.join(',')}]`);
    if (p === 6) return t('R3 writes B +1 + recency, then releases', 'R3 写入 B +1 和顺序，然后释放锁');
    if (p === 7) return t(`R4 holds selector lock · fresh active [${fourth.before.join(',')}]`, `R4 持有 selector lock · 读取新计数 [${fourth.before.join(',')}]`);
    if (p === 8) return t('R4 writes C +1 + recency, then releases', 'R4 写入 C +1 和顺序，然后释放锁');
    return t('R1 wrote B +1 + order, then released', 'R1 写入 B +1 和顺序后释放了锁');
  };
  const leastLockDetail = (p: number) => {
    if (p <= 2) return t('R2 cannot use R1’s old counts for its +1', 'R2 不能用 R1 的旧计数加一');
    if (p === 3) return t('R2 sees B = 1, not old B = 0', 'R2 看到 B = 1，不是旧的 B = 0');
    if (p === 4) return t('both +1 updates are now recorded', '两次加一现在都已写入');
    if (p === 5) return t('R3 reads the counts written by R2', 'R3 读取 R2 写入后的计数');
    if (p === 6) return t('R4 can enter after these writes', '这些写入完成后 R4 才能进入');
    if (p === 7) return t('R4 sees B = 2 after R3’s write', 'R4 看到 R3 写入后的 B = 2');
    if (p === 8) return t('all four +1 updates are now recorded', '四次加一现在都已写入');
    return t('R2 then read [2,1,0], wrote C +1 + order, released', '随后 R2 读取 [2,1,0]，写入 C +1 和顺序后释放');
  };
  const leastLockHeld = (p: number) => p >= 1 && p <= 8;
  const W = $derived(phone ? ([4, 5, 6].includes(step) ? 410 : 300) : 720);
  const H = $derived(phone ? [730, 750, 830, 1040, 420, 420, 420, 850, 880][step] : [600, 560, 600, 640, 570, 680, 560, 600, 670][step]);

  // Each step reveals one routing event at a time, then holds the finished scene before looping.
  const PHASE_COUNTS = [5, 5, 4, 7, 7, LEAST_FINAL_PHASE + 1, 5, 5, 6];
  const NO_LOOP_BADGE_STEPS = new Set([2, 3, 4, 5, 7, 9]);
  const PHASE_MS = 1100, REST_MS = 2500;
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const ms = count * PHASE_MS + REST_MS;
    let raf = 0, t0 = 0;
    const tick = (now: number) => {
      if (!t0 || now - t0 >= ms) { t0 = now; nextLap(ms); }
      phase = Math.min(count - 1, Math.floor((now - t0) / PHASE_MS));
      raf = requestAnimationFrame(tick);
    };
    phase = 0;
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });
</script>

<figure class="viz" class:least-step={[4, 5, 6].includes(step)} data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <defs>
        <marker id="router-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="router-arrow-gen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
      </defs>
      {#if step === 0}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'One URL, two workers' : 'One URL, two different workers', phone ? '一个网址，两个 worker' : '一个网址，两个能力不同的 worker')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'worker = one Omni server' : 'worker = one Omni server the router can call', phone ? 'worker = 一个 Omni server' : 'worker = router 可以调用的一个 Omni server')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'router = the shared URL that chooses' : 'router = the shared URL that chooses a worker', phone ? 'router = 共用网址，负责选择' : 'router = 共用网址背后的选择者')}</text>
        <text x={W / 2} y="112" text-anchor="middle" class="result">{ROUTER_WORKER_COUNT} {t('workers', '个 worker')} · 1 {t(phone ? 'image' : 'image request', '个图片请求')} · {phase === 0 ? ROUTER_WORKER_COUNT : phase >= 4 ? 0 : ROUTER_COMPATIBLE_WORKER_COUNT} {t(phase < 2 ? 'to check' : 'compatible', phase < 2 ? '个待检查' : '个兼容')}</text>
        <rect x={phone ? 50 : 260} y="140" width={phone ? 200 : 200} height="75" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={W / 2} y="169" text-anchor="middle" class="small strong">POST · model M</text>
        <text x={W / 2} y="195" text-anchor="middle" class="small">1 {t('image as input', '张图片作为输入')}</text>
        {#if !phone}
          <line x1="310" y1="216" x2="190" y2="280" stroke="var(--faint)" stroke-width="2" stroke-dasharray="5 4" opacity={phase >= 1 ? 0.35 : 1} style="transition: opacity 350ms" />
          <line x1="410" y1="216" x2="530" y2="280" stroke="var(--accent)" stroke-width="2" marker-end="url(#router-arrow)" opacity={phase === 3 ? 1 : 0} style="transition: opacity 350ms" />
          {#each [
            { x: 50, name: 'worker A', ability: 'text input only', abilityZh: '只接收文字输入', ok: false },
            { x: 410, name: 'worker B', ability: phase >= 4 ? 'text input only' : 'image input → text', abilityZh: phase >= 4 ? '只接收文字输入' : '图片输入 → 文字', ok: phase < 4 },
          ] as worker}
            <rect x={worker.x} y="285" width="260" height="145" rx="12" fill={worker.ok && phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={!worker.ok && phase >= 1 ? 'var(--fg)' : worker.ok && phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={(!worker.ok && phase >= 1) || (worker.ok && phase >= 2) ? 3 : 1} style="transition: fill 350ms, stroke 350ms, stroke-width 350ms" />
            <text x={worker.x + 20} y="317" class="result">{worker.name}</text>
            <text x={worker.x + 20} y="351" class="small">{t(worker.ability, worker.abilityZh)}</text>
            <text x={worker.x + 20} y="397" class="small strong" style={worker.ok ? '' : 'fill:var(--muted)'}>{worker.ok ? t(phase >= 2 ? 'image input ✓ → accepted' : 'image input: not checked', phase >= 2 ? '图片输入 ✓ → 可以接收' : '图片输入：尚未检查') : t(phase >= 1 ? 'image input ✗ → removed' : 'image input: not checked', phase >= 1 ? '图片输入 ✗ → 排除' : '图片输入：尚未检查')}</text>
          {/each}
        {:else}
          <path d="M 250 195 H 290 V 405 H 280" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#router-arrow)" opacity={phase === 3 ? 1 : 0} style="transition: opacity 350ms" />
          <rect x="20" y="250" width="260" height="115" rx="11" fill="var(--bg)" stroke={phase >= 1 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase >= 1 ? 3 : 1} style="transition: stroke 350ms, stroke-width 350ms" />
          <text x="36" y="280" class="result">worker A</text>
          <text x="36" y="309" class="small">{t('text input only', '只接收文字输入')}</text>
          <text x="36" y="341" class="small strong" style="fill:var(--muted)">{t(phase >= 1 ? 'image input ✗ → removed' : 'image input: not checked', phase >= 1 ? '图片输入 ✗ → 排除' : '图片输入：尚未检查')}</text>
          <rect x="20" y="385" width="260" height="115" rx="11" fill={phase >= 2 && phase < 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--fg)' : phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 2 ? 3 : 1} style="transition: fill 350ms, stroke 350ms, stroke-width 350ms" />
          <text x="36" y="415" class="result">worker B</text>
          <text x="36" y="444" class="small">{t(phase >= 4 ? 'text input only' : 'image input → text', phase >= 4 ? '只接收文字输入' : '图片输入 → 文字')}</text>
          <text x="36" y="476" class="small strong" style={phase >= 4 ? 'fill:var(--muted)' : ''}>{t(phase >= 4 ? 'image input ✗ → removed' : phase >= 2 ? 'image input ✓ → accepted' : 'image input: not checked', phase >= 4 ? '图片输入 ✗ → 排除' : phase >= 2 ? '图片输入 ✓ → 可以接收' : '图片输入：尚未检查')}</text>
        {/if}
        <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 350ms">
          <rect x={phone ? 18 : 30} y={phone ? 520 : 445} width={phone ? 264 : 660} height={phone ? 175 : 130} rx="11" fill="var(--bg)" stroke="var(--fg)" />
          <text x={phone ? 34 : 48} y={phone ? 542 : 467} class="small strong">{t(phone ? 'SEPARATE CAPABILITIES · same POST' : 'DIFFERENT WORKER CAPABILITIES · same POST', '另一组能力 · 同一 POST')}</text>
          <text x={phone ? 34 : 48} y={phone ? 567 : 492} class="small strong">{phone ? t(`0 compatible → ${ROUTER_NO_COMPATIBLE_STATUS}`, `0 个兼容 → ${ROUTER_NO_COMPATIBLE_STATUS}`) : t(`0 compatible → ${ROUTER_NO_COMPATIBLE_STATUS} invalid_request_error`, `0 个兼容 → ${ROUTER_NO_COMPATIBLE_STATUS} invalid_request_error`)}</text>
          <text x={phone ? 34 : 48} y={phone ? 592 : 517} class="code">{phone ? 'invalid_request_error' : 'code: no_compatible_worker'}</text>
          {#if phone}<text x="34" y="617" class="code">no_compatible_worker</text>{/if}
          <text x={phone ? 34 : 48} y={phone ? 642 : 542} class="small">{t('AdmissionLease (router slot) 1 → 0', 'admission lease（router 槽位）1 → 0')}</text>
          <text x={phone ? 34 : 48} y={phone ? 667 : 567} class="small">{t('active = selected, unfinished work · 0 → 0', 'active = 已选但未完成的工作 · 0 → 0')}</text>
        </g>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed typed-image profiles.' : 'Constructed profiles from the router’s typed-image routing test.', phone ? '构造 typed-image 能力' : '构造能力行来自 router 的 typed-image 路由测试。')}</text>
      {:else if step === 1}
        <text x={phone ? 18 : 30} y="30" class="title">{t('How the router learns the request', 'router 怎样知道请求要做什么')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'classify = read routing facts from the body' : 'classify = read the body for model, input, output, format and stream mode', phone ? '分类 = 从请求体读路由事实' : 'classify = 读请求体里的模型、输入、输出、格式和流式模式')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t('Both paths finish routing facts before selection.', '两条路都先确定路由事实，再选择 worker。')}</text>
        {#each [false, true] as classified}
          {@const x = phone ? 18 : classified ? 375 : 30}
          {@const y = phone ? classified ? 390 : 105 : 110}
          {@const pw = phone ? 264 : 315}
          {@const factsAt = classified ? 3 : 1}
          {@const selectAt = classified ? 4 : 2}
          <rect x={x} y={y} width={pw} height="250" rx="12" fill={classified ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={classified ? 'var(--gen)' : 'var(--accent)'} stroke-width={phase === factsAt || phase === selectAt ? 3 : 1} style="transition: stroke-width 250ms" />
          <text x={x + 16} y={y + 30} class="small strong">{classified ? 'CLASSIFIED' : 'DIRECT'}</text>
          <text x={x + 16} y={y + 59} class="small">{classified ? t('workers accept different requests', 'worker 接收不同请求') : t('same model + same request abilities', '相同模型 + 相同请求能力')}</text>
          <rect x={x + 16} y={y + 82} width={pw - 32} height="57" rx="8" fill="var(--bg)" stroke="var(--line)" opacity={phase >= factsAt ? 1 : 0.2} style="transition: opacity 350ms" />
          <text x={x + pw / 2} y={y + 116} text-anchor="middle" class="small" opacity={phase >= factsAt ? 1 : 0.2} style="transition: opacity 350ms">{classified ? t('read body once → routing facts', '请求体读一次 → 路由事实') : t('known shared contract', '已知的共同契约')}</text>
          <line x1={x + pw / 2} y1={y + 140} x2={x + pw / 2} y2={y + 164} stroke={classified ? 'var(--gen)' : 'var(--accent)'} stroke-width="2" marker-end={classified ? 'url(#router-arrow-gen)' : 'url(#router-arrow)'} opacity={phase >= selectAt ? 1 : 0.15} style="transition: opacity 350ms" />
          <rect x={x + 16} y={y + 171} width={pw - 32} height="57" rx="8" fill="var(--bg)" stroke="var(--line)" opacity={phase >= selectAt ? 1 : 0.2} style="transition: opacity 350ms" />
          <text x={x + pw / 2} y={y + 205} text-anchor="middle" class="small strong" opacity={phase >= selectAt ? 1 : 0.2} style="transition: opacity 350ms">{t('select a worker', '选择 worker')}</text>
        {/each}
        <text x={W / 2} y={phone ? 665 : 405} text-anchor="middle" class="small strong" opacity={phase >= 2 ? 1 : 0.15} style="transition: opacity 350ms">{t('Direct: select, then stream the body.', 'direct：先选择，再流式发送请求体。')}</text>
        <text x={W / 2} y={phone ? 692 : 440} text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0.15} style="transition: opacity 350ms">{t(phone ? 'Classified: select → forward original bytes.' : 'Classified: forward the original bytes after selection.', 'classified：选择后转发原始字节。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Direct needs matching request abilities' : 'Direct requires one default model and equivalent request abilities across the worker group.', phone ? 'direct 要求请求能力一致' : 'direct 要求整组 worker 有同一默认模型和等价请求能力。')}</text>
      {:else if step === 2}
        <text x={phone ? 18 : 30} y="30" class="title">{t('Match one whole profile row', '用一整行 profile 匹配请求')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'profile row = one complete capability set' : 'profile row = one supported combination of capabilities', 'profile 行 = worker 支持的一种完整能力组合')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue = full match · grey = a miss' : 'blue = matches every fact · grey = misses at least one', '蓝 = 每项都匹配 · 灰 = 至少缺一项')}</text>
        <rect x={phone ? 18 : 30} y="100" width={phone ? 264 : 660} height="75" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={W / 2} y="129" text-anchor="middle" class="small strong">REQUEST</text>
        <text x={W / 2} y="156" text-anchor="middle" class="code">model M · image → WAV · stream</text>
        {#if !phone}
          <rect x="30" y="205" width="315" height="285" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="235" class="result">worker A</text>
          <rect x="48" y="257" width="279" height="65" rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--fg)' : 'var(--faint)'} stroke-width={phase === 1 ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
          <text x="62" y="283" class="small">row 1 · model M</text>
          <text x="62" y="307" class="small">text → text · no stream</text>
          <rect x="48" y="338" width="279" height="65" rx="8" fill="var(--bg)" stroke={phase === 2 ? 'var(--fg)' : 'var(--faint)'} stroke-width={phase === 2 ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
          <text x="62" y="364" class="small">row 2 · model N</text>
          <text x="62" y="388" class="small">image → WAV · stream</text>
          <text x="48" y="449" class="result" opacity={phase >= 2 ? 1 : 0.2} style="transition: opacity 350ms">0 + 0 = 0 {t('matching rows', '行匹配')}</text>
          <rect x="375" y="205" width="315" height="285" rx="12" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} style="transition: fill 350ms, stroke 350ms" />
          <text x="393" y="235" class="result">worker B</text>
          <rect x="393" y="257" width="279" height="92" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--faint)'} style="transition: stroke 350ms" />
          <text x="407" y="283" class="small">row 1 · model M</text>
          <text x="407" y="309" class="small">image → WAV · stream</text>
          <text x="407" y="334" class="small strong" opacity={phase >= 3 ? 1 : 0.15} style="transition: opacity 350ms">{t('every fact matches', '每项都匹配')}</text>
          <text x="393" y="449" class="result" opacity={phase >= 3 ? 1 : 0.15} style="transition: opacity 350ms">1 {t('matching row', '行匹配')}</text>
        {:else}
          <rect x="18" y="200" width="264" height="260" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="230" class="result">worker A</text>
          <rect x="34" y="250" width="232" height="70" rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--fg)' : 'var(--faint)'} stroke-width={phase === 1 ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
          <text x="46" y="277" class="small">row 1 · model M</text>
          <text x="46" y="302" class="small">text → text · no stream</text>
          <rect x="34" y="335" width="232" height="70" rx="8" fill="var(--bg)" stroke={phase === 2 ? 'var(--fg)' : 'var(--faint)'} stroke-width={phase === 2 ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
          <text x="46" y="362" class="small">row 2 · model N</text>
          <text x="46" y="387" class="small">image → WAV · stream</text>
          <text x="34" y="438" class="result" opacity={phase >= 2 ? 1 : 0.2} style="transition: opacity 350ms">0 + 0 = 0 {t('rows', '行')}</text>
          <rect x="18" y="485" width="264" height="200" rx="12" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} style="transition: fill 350ms, stroke 350ms" />
          <text x="34" y="515" class="result">worker B</text>
          <rect x="34" y="535" width="232" height="85" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--faint)'} style="transition: stroke 350ms" />
          <text x="46" y="562" class="small">row 1 · model M</text>
          <text x="46" y="587" class="small">image → WAV · stream</text>
          <text x="46" y="611" class="small strong" opacity={phase >= 3 ? 1 : 0.15} style="transition: opacity 350ms">{t('all facts match', '每项都匹配')}</text>
          <text x="34" y="657" class="result" opacity={phase >= 3 ? 1 : 0.15} style="transition: opacity 350ms">1 {t('matching row', '行匹配')}</text>
        {/if}
        <text x={W / 2} y={phone ? 730 : 535} text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0.15} style="transition: opacity 350ms">{t('No cross-row combinations.', '不能跨行拼出请求需要的能力。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed rows · model N is a different model', '构造行 · model N 是另一个模型')}</text>
      {:else if step === 3}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Health filters compatible workers' : 'Health filters the compatible workers', 'health 再过滤兼容的 worker')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'probe = ask the worker health URL' : 'health probe = the router asks the worker’s health URL', phone ? 'probe = 询问 worker 健康网址' : 'health probe = router 请求 worker 的健康网址')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{phone ? t('2xx = HTTP status 200–299 = success', '2xx = HTTP 状态 200–299 = 成功') : t('2xx = HTTP status 200–299 = success · other status = failure', '2xx = HTTP 状态 200–299 = 成功 · 其他状态 = 失败')}</text>
        <text x={phone ? 18 : 30} y="99" class="label">{phone ? t('other status or timeout = failure', '其他状态或 timeout = 失败') : t('timeout = no reply by the probe deadline = failure', 'timeout = 超过探测期限仍无回应 = 失败')}</text>
        {#if phone}<text x="18" y="119" class="label">{t('timeout = no reply by the deadline', 'timeout = 超过探测期限仍无回应')}</text>{/if}
        {#each [false, true] as failing}
          {@const x = phone ? 18 : failing ? 375 : 30}
          {@const y = phone ? failing ? 465 : 145 : 130}
          {@const pw = phone ? 264 : 315}
          {@const results = failing ? ['503', 'timeout', '503'] : ['200', '200']}
          {@const reached = failing ? phase >= 5 : phase >= 2}
          <rect x={x} y={y} width={pw} height="285" rx="12" fill={reached ? failing ? 'var(--gen-soft)' : 'var(--accent-soft)' : 'var(--bg)'} stroke={reached ? failing ? 'var(--gen)' : 'var(--accent)' : 'var(--line)'} style="transition: fill 350ms, stroke 350ms" />
          <text x={x + 16} y={y + 30} class="small strong">{failing ? t('BECOMES UNHEALTHY', '转为 UNHEALTHY') : t('BECOMES HEALTHY', '转为 HEALTHY')}</text>
          <text x={x + 16} y={y + 58} class="small">{t('start: UNKNOWN · not selectable', '起点：UNKNOWN · 不可选择')}</text>
          {#each results as result, i}
            {@const at = failing ? i + 3 : i + 1}
            <g opacity={phase >= at ? 1 : 0.12} style="transition: opacity 350ms">
              <circle cx={x + 40} cy={y + 96 + i * 48} r="14" fill={failing ? 'var(--gen)' : 'var(--accent)'} />
              <text x={x + 66} y={y + 101 + i * 48} class="code">{result}</text>
              <text x={x + pw - 16} y={y + 101 + i * 48} text-anchor="end" class="small">{i + 1} {failing ? t(i === 0 ? 'failure' : 'failures', '次失败') : t(i === 0 ? 'success' : 'successes', '次成功')}</text>
            </g>
          {/each}
          <rect x={x + 16} y={y + 225} width={pw - 32} height="40" rx="7" fill="var(--bg)" stroke={failing ? 'var(--gen)' : 'var(--accent)'} opacity={reached ? 1 : 0.12} style="transition: opacity 350ms" />
          <text x={x + pw / 2} y={y + 251} text-anchor="middle" class="small strong" opacity={reached ? 1 : 0.12} style="transition: opacity 350ms">{failing ? t(`${ROUTER_HEALTH_FAILURE_THRESHOLD} failures → UNHEALTHY`, `连续 ${ROUTER_HEALTH_FAILURE_THRESHOLD} 次失败 → UNHEALTHY`) : t(`${ROUTER_HEALTH_SUCCESS_THRESHOLD} successes → HEALTHY`, `连续 ${ROUTER_HEALTH_SUCCESS_THRESHOLD} 次成功 → HEALTHY`)}</text>
        {/each}
        <text x={W / 2} y={phone ? 785 : 435} text-anchor="middle" class="small strong">{t(phone ? 'UNKNOWN and UNHEALTHY cannot be selected.' : 'UNKNOWN and UNHEALTHY stay outside selection.', 'UNKNOWN 和 UNHEALTHY 都不能进入选择。')}</text>
        <text x={W / 2} y={phone ? 812 : 460} text-anchor="middle" class="small">{t('A single later result does not flip the state.', '之后单独一次结果不会立刻翻转状态。')}</text>
        <g opacity={phase >= 6 ? 1 : 0} style="transition: opacity 350ms">
          <rect x={phone ? 18 : 30} y={phone ? 830 : 480} width={phone ? 264 : 660} height={phone ? 175 : 130} rx="11" fill="var(--bg)" stroke="var(--fg)" />
          <text x={phone ? 34 : 48} y={phone ? 852 : 502} class="small strong">{t(phone ? 'SEPARATE RUN · same POST' : 'SEPARATE RUN · same POST · compatible profiles, 0 healthy', phone ? '另一轮 · 同一 POST' : '另一轮 · 同一 POST · profile 兼容，但 0 个 healthy')}</text>
          <text x={phone ? 34 : 48} y={phone ? 877 : 527} class="small strong">{phone ? t(`compatible, 0 healthy → ${ROUTER_UNAVAILABLE_STATUS}`, `兼容，但 0 个 healthy → ${ROUTER_UNAVAILABLE_STATUS}`) : t(`0 healthy → ${ROUTER_UNAVAILABLE_STATUS} server_error`, `0 个 healthy → ${ROUTER_UNAVAILABLE_STATUS} server_error`)}</text>
          <text x={phone ? 34 : 48} y={phone ? 902 : 552} class="code">{phone ? 'server_error' : 'code: router_unavailable'}</text>
          {#if phone}<text x="34" y="927" class="code">router_unavailable</text>{/if}
          <text x={phone ? 34 : 48} y={phone ? 952 : 577} class="small">{t('AdmissionLease (router slot) 1 → 0', 'admission lease（router 槽位）1 → 0')}</text>
          <text x={phone ? 34 : 48} y={phone ? 977 : 602} class="small">{t('active = selected, unfinished work · 0 → 0', 'active = 已选但未完成的工作 · 0 → 0')}</text>
        </g>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Shipped defaults · both thresholds are configurable', '随仓库发布的默认值 · 两个门槛都可配置')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 30} y={phone ? 26 : 30} class="title">{t(phone ? 'Chosen worker goes to the back' : 'Round robin moves the chosen worker to the back', phone ? '选中的 worker 移到队尾' : 'round robin 把选中的 worker 移到队尾')}</text>
        <text x={phone ? 18 : 30} y={phone ? 48 : 55} class="label">{t(phone ? 'all A, B, C are compatible and healthy' : 'A, B and C are all compatible and healthy', phone ? 'A、B、C 都兼容且 healthy' : 'A、B、C 都兼容且 healthy')}</text>
        <text x={phone ? 18 : 30} y={phone ? 68 : 79} class="label">{t(phone ? 'Take first eligible; keep the others in order.' : 'Take the first eligible worker; leave the others in order.', '取队首的候选 worker，其他 worker 保持先后顺序。')}</text>
        {#each [
          { before: '[A, B, C]', after: '[B, C, A]', pick: 'A' },
          { before: '[B, C, A]', after: '[C, A, B]', pick: 'B' },
          { before: '[C, A, B]', after: '[A, B, C]', pick: 'C' },
        ] as row, i}
          {@const y = phone ? 86 + i * 38 : 120 + i * 66}
          {@const active = phase > 0 && phase <= 6 && (phase - 1) % 3 === i}
          <g opacity={phase === 0 || active ? 1 : 0.25} style="transition: opacity 350ms">
            <text x={phone ? 30 : 50} y={y + 25} class="code">{row.before}</text>
            <text x={phone ? 180 : 290} y={y + 25} class="result">→ {row.pick}</text>
            <text x={phone ? 280 : 430} y={y + 25} class="code">{row.after}</text>
          </g>
        {/each}
        <text x={phone ? 18 : 50} y={phone ? 210 : 340} class="small strong">{t('SIX REQUESTS · NONE HAS FINISHED', '六个请求 · 没有一个已结束')}</text>
        {#each ROUTER_ROUND_ROBIN_SEQUENCE as workerIndex, i}
          {@const x = phone ? 30 + (i % 3) * 120 : 50 + i * 105}
          {@const y = phone ? 225 + Math.floor(i / 3) * 65 : 375}
          <g opacity={phase === i + 1 ? 1 : phase > i + 1 ? 0.45 : 0.12} style="transition: opacity 350ms">
            <rect x={x} y={y} width={phone ? 100 : 90} height={phone ? 52 : 78} rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === i + 1 ? 3 : 1} />
            <text x={x + (phone ? 50 : 45)} y={y + (phone ? 20 : 28)} text-anchor="middle" class="small">{t('request', '请求')} {i + 1}</text>
            <text x={x + (phone ? 50 : 45)} y={y + (phone ? 41 : 59)} text-anchor="middle" class="result">{ROUTER_ROUND_ROBIN_WORKERS[workerIndex]}</text>
          </g>
        {/each}
        <text x={W / 2} y={phone ? 364 : 495} text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0.12} style="transition: opacity 350ms">A → B → C → A → B → C</text>
        <text x={W / 2} y={phone ? 388 : 530} text-anchor="middle" class="small">{t('Unfinished requests do not change these turns.', '未结束的请求也不会改变轮换顺序。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'One order · skipped workers keep relative order' : 'One shared order across request types; skipped workers keep their relative order.', phone ? '一个顺序 · 跳过的 worker 保持相对顺序' : '不同请求类型共用一个顺序；跳过的 worker 保持相对顺序。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 30} y={phone ? 26 : 30} class="title">{t(phone ? 'Least requests · active counts' : 'Least requests compares active work', 'least requests 比较活跃工作数')}</text>
        <text x={phone ? 18 : 30} y={phone ? 48 : 55} class="label">{t(phone ? 'active = selected and not finished' : 'active requests = selected work whose response has not finished', phone ? '活跃 = 已选择但还没结束' : 'active requests = 已选择但响应还没结束的工作')}</text>
        {#if phase >= 1}
          <text x={phone ? 18 : 30} y={phone ? 68 : 79} class="label">{t(phone ? 'selector lock = one at a time · blue = held + writes' : 'selector lock = one chooser at a time · blue = held lock + its writes', 'selector lock = 一次一个选择者 · 蓝 = 持锁与写入')}</text>
        {:else}
          <text x={phone ? 18 : 30} y={phone ? 68 : 79} class="label">{t(phone ? 'selector lock = one at a time' : 'selector lock = one chooser at a time', 'selector lock = 一次一个选择者')}</text>
        {/if}
        <text x={phone ? 18 : 50} y={phone ? 90 : 102} class="small" opacity={phase === 0 ? 1 : 0.45} style="transition: opacity 350ms">{phone ? t(`new: active [${leastSteps[0].before.join(',')}] · order ${orderText(leastSteps[0].recencyBefore)}`, `新例：活跃数 [${leastSteps[0].before.join(',')}] · 顺序 ${orderText(leastSteps[0].recencyBefore)}`) : t(`new example: recency = turn order ${orderText(leastSteps[0].recencyBefore)} · active [${leastSteps[0].before.join(',')}]`, `新例子：recency = 轮换顺序 ${orderText(leastSteps[0].recencyBefore)} · 活跃数 [${leastSteps[0].before.join(',')}]`)}</text>
        <g data-selector-lock data-lock-phase={phase}>
          <rect data-lock-accent={leastLockHeld(phase) ? 'held' : null} x={phone ? 18 : 50} y={phone ? 100 : 116} width={phone ? 364 : 620} height={phone ? 44 : 52} rx="9" fill={leastLockHeld(phase) ? 'var(--accent-soft)' : 'var(--bg)'} stroke={leastLockHeld(phase) ? 'var(--accent)' : 'var(--line)'} stroke-width={leastLockHeld(phase) ? 2 : 1} style="transition: fill 250ms, stroke 250ms" />
          <text x={phone ? 28 : 66} y={phone ? 118 : 138} class="small strong">{leastLockLine(phase)}</text>
          <text x={phone ? 28 : 66} y={phone ? 136 : 158} class="small">{leastLockDetail(phase)}</text>
        </g>
        {#if !phone}
          <text x="70" y="184" class="small strong">REQUEST</text>
          <text x="200" y="184" class="small strong">A</text>
          <text x="300" y="184" class="small strong">B</text>
          <text x="400" y="184" class="small strong">C</text>
          <text x="515" y="184" class="small strong">{t('MINIMUM → CHOICE', '最少 → 选择')}</text>
        {:else}
          <text x="28" y="158" class="small strong">#</text>
          <text x="88" y="158" class="small strong">A</text>
          <text x="148" y="158" class="small strong">B</text>
          <text x="208" y="158" class="small strong">C</text>
          <text x="310" y="158" class="small strong">{t('CHOICE', '选择')}</text>
        {/if}
        {#each leastSteps as row, i}
          {@const y = phone ? 169 + i * 38 : 195 + i * 72}
          {@const selectAt = i * 2 + 1}
          {@const updateAt = selectAt + 1}
          {@const shown = phase >= selectAt}
          {@const updated = phase >= updateAt}
          {@const current = phase === selectAt || phase === updateAt}
          {@const tied = row.tied.map((worker) => ROUTER_ROUND_ROBIN_WORKERS[worker]).join(',')}
          <g data-least-request={`R${i + 1}`} opacity={shown ? current ? 1 : 0.55 : 0.12} style="transition: opacity 350ms">
            <rect x={phone ? 18 : 50} y={y} width={phone ? 364 : 620} height={phone ? 35 : 64} rx="8" fill="var(--bg)" stroke={current ? phase === updateAt ? 'var(--accent)' : 'var(--fg)' : 'var(--line)'} stroke-width={current ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
            <text x={phone ? 28 : 70} y={y + (phone ? 13 : 21)} class="small">R{i + 1}</text>
            {#if shown}
              {#each row.before as load, worker}
                <text data-lock-write={updated && worker === row.selected ? 'count' : null} x={phone ? 88 + worker * 60 : 200 + worker * 100} y={y + (phone ? 13 : 21)} class="result" style={updated && worker === row.selected ? 'fill:var(--accent)' : ''}>{updated && worker === row.selected ? `${load}→${row.after[worker]}` : load}</text>
              {/each}
              <text x={phone ? 310 : 515} y={y + (phone ? 13 : 21)} class="result">{ROUTER_ROUND_ROBIN_WORKERS[row.selected]}</text>
              <text x={phone ? 28 : 200} y={y + (phone ? 30 : 41)} class="small">min = {row.minimum} · {tied} {row.tied.length > 1 ? t('tie', '并列') : t('only', '唯一最少')}</text>
              <text x={phone ? 170 : 200} y={y + (phone ? 30 : 59)} class="small">{updated ? t(`${phone ? '' : 'recency '}${orderText(row.recencyBefore)} → ${orderText(row.recencyAfter)}`, `${phone ? '' : '顺序 '}${orderText(row.recencyBefore)} → ${orderText(row.recencyAfter)}`) : t(`${phone ? '' : 'recency scan '}${orderText(row.recencyBefore)} → ${ROUTER_ROUND_ROBIN_WORKERS[row.selected]}`, `${phone ? '' : '按顺序扫描 '}${orderText(row.recencyBefore)} → ${ROUTER_ROUND_ROBIN_WORKERS[row.selected]}`)}</text>
            {/if}
          </g>
        {/each}
        {#if phone}
          <text x={W / 2} y="334" text-anchor="middle" class="small strong" opacity={phase >= LEAST_SEQUENCE_PHASE ? 1 : 0.12} style="transition: opacity 350ms">{t('least: B → C → B → C · round robin → A', 'least：B → C → B → C · round robin → A')}</text>
        {:else}
          <text x={W / 2} y="500" text-anchor="middle" class="result" opacity={phase >= LEAST_SEQUENCE_PHASE ? 1 : 0.12} style="transition: opacity 350ms">B → C → B → C</text>
          <text x={W / 2} y="528" text-anchor="middle" class="small strong" opacity={phase >= LEAST_SEQUENCE_PHASE ? 1 : 0.12} style="transition: opacity 350ms">{t('Same [A,B,C], loads [2,0,0]: round robin → A · least requests → B', '同为 [A,B,C]，负载 [2,0,0]：round robin → A · least requests → B')}</text>
        {/if}
        <g opacity={phase >= LEAST_FINAL_PHASE ? 1 : 0} style="transition: opacity 350ms">
          {#if !phone}<rect x="50" y="545" width="620" height="60" rx="9" fill="var(--bg)" stroke="var(--fg)" stroke-width="2" />{/if}
          <text x={phone ? 18 : 70} y={phone ? 356 : 568} class="small strong">{t(phone ? `ROTATED TIE · active [${rotatedTie.before.join(',')}]` : `SEPARATE ROTATED TIE · active [${rotatedTie.before.join(',')}]`, phone ? `轮换并列 · 活跃数 [${rotatedTie.before.join(',')}]` : `独立轮换并列例 · 活跃数 [${rotatedTie.before.join(',')}]`)}</text>
          <text x={phone ? 18 : 70} y={phone ? 374 : 590} class="small">{`B=C=${rotatedTie.minimum} · ${t(`${phone ? '' : 'recency scan '}${orderText(rotatedTie.recency)} → ${ROUTER_ROUND_ROBIN_WORKERS[rotatedTie.selected]}`, `${phone ? '' : '按顺序扫描 '}${orderText(rotatedTie.recency)} → ${ROUTER_ROUND_ROBIN_WORKERS[rotatedTie.selected]}`)}`}</text>
        </g>
        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Selector lock: A/B/C selection only · not global scheduling', 'selector lock：只管 A/B/C 的选择 · 不是全局调度锁')}</text>
        {:else}
          <text x={W / 2} y="628" text-anchor="middle" class="small">{t('Scope: A, B and C selection · not global scheduling', '范围：A、B、C 的选择 · 不是全局调度锁')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Active = router-held work · not GPU usage or worker queues' : 'Constructed ordinary requests; active counts are router-held work, not GPU usage or worker queues.', phone ? '活跃数 = router 持有的工作 · 不是 GPU 或 worker 队列' : '构造的普通请求；活跃数是 router 持有的工作，不是 GPU 利用率或 worker 队列。')}</text>
      {:else if step === 6}
        <text x={phone ? 18 : 30} y={phone ? 26 : 30} class="title">{t(phone ? 'Fresh request · active +1' : 'Fresh request · RequestLease holds active +1', phone ? '新请求 · 活跃数 +1' : '新请求 · RequestLease 持有活跃数 +1')}</text>
        <text x={phone ? 18 : 30} y={phone ? 48 : 55} class="label">{phone ? t('RequestLease = a token holding active +1', 'RequestLease = 持有活跃数 +1 的凭证') : t('RequestLease = a token holding active +1 until response end, error, or cancellation', 'RequestLease = 持有活跃数 +1 的凭证，响应结束、出错或取消时收回')}</text>
        <text x={phone ? 18 : 30} y={phone ? 68 : 79} class="label">{t('blue = active +1 held · orange = lease release', '蓝 = 活跃数 +1 保持占用 · 橙 = 凭证收回')}</text>
        {#each [
          { title: 'SELECT', body: 'before dispatch', value: `${ROUTER_LEASE_ACTIVE_BEFORE} → ${ROUTER_LEASE_ACTIVE_DURING}`, titleZh: '选择', bodyZh: 'dispatch 前', terminal: false },
          { title: 'UPLOAD', body: 'request sent', value: `${ROUTER_LEASE_ACTIVE_DURING}`, titleZh: '上传', bodyZh: '发送请求', terminal: false },
          { title: 'HEADERS', body: 'response begins', value: `${ROUTER_LEASE_ACTIVE_DURING}`, titleZh: '响应头', bodyZh: '响应开始', terminal: false },
          { title: 'RELEASE', body: 'EOF · error · cancel', value: `${ROUTER_LEASE_ACTIVE_DURING} → ${ROUTER_LEASE_ACTIVE_BEFORE}`, titleZh: '收回', bodyZh: 'EOF · 出错 · 取消', terminal: true },
        ] as event, i}
          {@const x = phone ? 18 : 30 + i * 170}
          {@const y = phone ? 90 + i * 58 : 125}
          {@const pw = phone ? 374 : 150}
          <g opacity={phase === i + 1 ? 1 : phase > i + 1 ? 0.5 : 0.12} style="transition: opacity 350ms">
            <rect x={x} y={y} width={pw} height={phone ? 48 : 105} rx="10" fill={event.terminal ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={event.terminal ? 'var(--gen)' : 'var(--accent)'} stroke-width={phase === i + 1 ? 3 : 1} />
            <text x={x + 14} y={y + (phone ? 17 : 28)} class="small strong">{t(event.title, event.titleZh)}</text>
            <text x={x + (phone ? 112 : 14)} y={y + (phone ? 17 : 55)} class="small">{t(event.body, event.bodyZh)}</text>
            <text x={x + 14} y={y + (phone ? 38 : 86)} class="result">active = {event.value}</text>
          </g>
          {#if i < 3}
            <line x1={phone ? x + pw / 2 : x + pw} y1={phone ? y + 49 : y + 52} x2={phone ? x + pw / 2 : x + pw + 20} y2={phone ? y + 57 : y + 52} stroke="var(--accent)" stroke-width="2" marker-end="url(#router-arrow)" opacity={phase >= i + 2 ? 1 : 0.12} style="transition: opacity 350ms" />
          {/if}
        {/each}
        <text x={W / 2} y={phone ? 340 : 310} text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 350ms">{t('Response headers do not release the count.', '收到响应头不会释放计数。')}</text>
        <text x={W / 2} y={phone ? 365 : 345} text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t('Each exit releases the lease once.', '每条退出路径都只收回一次凭证。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('dispatch = send to the worker · EOF = response end', 'dispatch = 发送请求给 worker · EOF = 响应结束')}</text>
      {:else if step === 7}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'ServiceClass picks the rule' : 'ServiceClass picks the admission bucket', 'ServiceClass 决定 admission 桶')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'ServiceClass = service + admission bucket' : 'ServiceClass = the request’s service type and its admission bucket', phone ? 'ServiceClass = 服务类型 + admission 桶' : 'ServiceClass = 请求的服务类型，对应一个 admission 桶')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(`${ROUTER_SERVICE_CLASSES.length} service types · 3 routing shapes`, `${ROUTER_SERVICE_CLASSES.length} 种服务类型 · 3 种路由形状`)}</text>
        <g opacity={phase >= 1 ? 1 : 0.15} style="transition: opacity 350ms">
          <rect x={phone ? 18 : 30} y="100" width={phone ? 264 : 660} height={phone ? 190 : 110} rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === 1 ? 3 : 1} />
          <text x={phone ? 32 : 48} y="128" class="small strong">1 · ORDINARY HTTP</text>
          {#if phone}
            <text x="32" y="157" class="code">generation_http · speech_http</text>
            <text x="32" y="183" class="code">speech_batch · transcription_http</text>
            <text x="32" y="219" class="small">{t('profile + health', 'profile + health')}</text>
            <text x="32" y="247" class="small strong">→ round robin / least requests</text>
          {:else}
            <text x="48" y="157" class="code">{ROUTER_HTTP_SERVICE_CLASSES.join(' · ')}</text>
            <text x="48" y="187" class="small strong">{t('profile + health → round robin / least requests', 'profile + health → round robin / least requests')}</text>
          {/if}
        </g>
        <g opacity={phase >= 2 ? 1 : 0.15} style="transition: opacity 350ms">
          <rect x={phone ? 18 : 30} y={phone ? 310 : 225} width={phone ? 264 : 660} height={phone ? 310 : 205} rx="12" fill="var(--bg)" stroke={phase === 2 || phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 || phase === 3 ? 3 : 1} />
          <text x={phone ? 32 : 48} y={phone ? 338 : 253} class="small strong">2 · WEBSOCKET SESSION</text>
          {#if phone}
            <text x="32" y="367" class="code">speech_websocket</text>
            <text x="32" y="393" class="code">realtime_websocket</text>
          {:else}
            <text x="48" y="280" class="code">{ROUTER_SESSION_SERVICE_CLASSES.join(' · ')}</text>
          {/if}
          {#each ROUTER_SESSION_EXAMPLE as worker, i}
            {@const x = phone ? 32 : i === 0 ? 48 : 372}
            {@const y = phone ? i === 0 ? 415 : 505 : 300}
            {@const selected = worker.worker === ROUTER_SESSION_SELECTED.worker}
            {@const updated = selected && phase >= 3}
            <rect x={x} y={y} width={phone ? 236 : 300} height={phone ? selected ? 85 : 75 : 90} rx="8" fill={selected && phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={selected && phase >= 2 ? 'var(--accent)' : 'var(--faint)'} stroke-width={selected && phase === 2 ? 3 : 1} />
            <text x={x + 14} y={y + 27} class="small strong">{worker.worker} · active {updated ? `${worker.active}→${worker.active + 1}` : worker.active}</text>
            <text x={x + 14} y={y + 53} class="small">session {worker.inFlight}/{worker.limit}{updated ? `→${worker.limit}/${worker.limit}` : ''} · {selected ? t(phase >= 2 ? 'FREE → select' : 'free', phase >= 2 ? '有空 → 选择' : '有空') : t('FULL → skip', '已满 → 跳过')}</text>
            {#if selected}
              <text x={x + 14} y={y + 78} class="small" opacity={phase >= 3 ? 1 : 0.15}>{t('RequestLease holds the slot', 'RequestLease 持有这个槽位')}</text>
            {/if}
          {/each}
          {#if !phone}
            <text x="48" y="416" class="small strong" opacity={phase >= 3 ? 1 : 0.15}>{t('free session slot → eligible → lease holds the slot', 'session 有空槽位才可入选 · 凭证持有槽位')}</text>
          {/if}
        </g>
        <g opacity={phase >= 4 ? 1 : 0.15} style="transition: opacity 350ms">
          <rect x={phone ? 18 : 30} y={phone ? 640 : 445} width={phone ? 264 : 660} height={phone ? 150 : 105} rx="12" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width={phase === 4 ? 3 : 1} />
          <text x={phone ? 32 : 48} y={phone ? 668 : 473} class="small strong">3 · FIXED TARGET · {t('skip selection policy', '不经过选择策略')}</text>
          {#if phone}
            <text x="32" y="699" class="small">uploaded voice</text>
            <text x="32" y="725" class="small strong">→ {t('configured voice owner', '配置的 voice owner')}</text>
            <text x="32" y="755" class="small">named follow-up → pinned worker</text>
          {:else}
            <text x="48" y="505" class="small">uploaded voice → {t('configured voice owner', '配置的 voice owner')}</text>
            <text x="48" y="535" class="small">named follow-up → pinned worker · {t('the caller names the worker', '调用方直接指定 worker')}</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Active load ≠ session slots.' : 'Constructed session counts; active load and session slots are different limits.', phone ? '活跃负载 ≠ session 槽位' : '构造的 session 数量；活跃负载和 session 槽位是不同的限制。')}</text>
      {:else if step === 8}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Selection is not a guarantee' : 'A selected worker can still fail', phone ? '选中不代表不会故障' : '选中的 worker 仍可能故障')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t('New example · constructed loads', '新例子 · 构造的负载')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t('blue = eligible workers · orange = failed response', '蓝 = 候选 worker · 橙 = 失败的响应')}</text>
        <g transform="translate(0 20)">
        {#if !phone}
          <rect x="30" y="90" width="315" height="365" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="120" class="small strong">{t('SELECTING THIS REQUEST · LEAST REQUESTS', '选择本请求 · LEAST REQUESTS')}</text>
          <rect x="48" y="145" width="279" height="65" rx="8" fill="var(--bg)" stroke="var(--faint)" />
          <text x="62" y="172" class="small">worker A · {t('wrong profile', 'profile 不匹配')}</text>
          <text x="62" y="196" class="small">{t('not a candidate', '不是候选')}</text>
          <rect x="48" y="226" width="279" height="65" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="62" y="253" class="small">worker B · HEALTHY</text>
          <text x="62" y="277" class="small">active = {ROUTER_FINAL_LOADS[0]}</text>
          <rect x="48" y="307" width="279" height="92" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === 1 ? 3 : 1} style="transition: stroke-width 250ms" />
          <text x="62" y="334" class="small">worker C · HEALTHY</text>
          <text x="62" y="358" class="small">active = {ROUTER_FINAL_LOADS[1]} · {t('minimum', '最少')}</text>
          <text x="62" y="384" class="small strong" opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 350ms">{t('select C → active 2', '选择 C → 活跃数 2')}</text>
          <text x="62" y="430" class="small strong" style="fill:var(--gen);transition: opacity 350ms" opacity={phase >= 5 ? 1 : 0.12}>{t('RESET: lease released · active 2 → 1', 'RESET：凭证收回 · 活跃数 2 → 1')}</text>
          <rect x="375" y="90" width="315" height="365" rx="12" fill={phase >= 3 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} style="transition: fill 350ms, stroke 350ms" />
          <text x="393" y="120" class="small strong">{t('AFTER SELECTION · WORKER C', '选择之后 · WORKER C')}</text>
          <g opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 350ms">
            <rect x="393" y="145" width="279" height="56" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="407" y="180" class="code">200 OK</text>
            <rect x="393" y="217" width="279" height="56" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="407" y="252" class="code">data: one</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 350ms">
            <rect x="393" y="289" width="279" height="65" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="407" y="329" class="code">RESET · {t('connection breaks', '连接断开')}</text>
          </g>
          <text x="393" y="390" class="small strong" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t('no retry on healthy B', '不会转到 healthy B 重试')}</text>
          <text x="393" y="423" class="small" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t('health changes need probe thresholds', 'health 变化仍需达到探测门槛')}</text>
        {:else}
          <rect x="18" y="85" width="264" height="350" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="115" class="small strong">{t('SELECTING · LEAST REQUESTS', '选择中 · LEAST REQUESTS')}</text>
          <text x="32" y="153" class="small">A · {t('wrong profile', 'profile 不匹配')}</text>
          <rect x="32" y="175" width="236" height="65" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="46" y="202" class="small">B · HEALTHY</text>
          <text x="46" y="226" class="small">active = {ROUTER_FINAL_LOADS[0]}</text>
          <rect x="32" y="256" width="236" height="90" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === 1 ? 3 : 1} style="transition: stroke-width 250ms" />
          <text x="46" y="283" class="small">C · HEALTHY · active = {ROUTER_FINAL_LOADS[1]}</text>
          <text x="46" y="309" class="small" opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 350ms">{t('minimum → select C', '最少 → 选择 C')}</text>
          <text x="46" y="334" class="small strong" opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 350ms">{t('active becomes 2', '活跃数变成 2')}</text>
          <text x="32" y="397" class="small strong">{t('C was healthy when selected.', '选择时 C 是 healthy。')}</text>
          <text x="32" y="423" class="small strong" style="fill:var(--gen);transition: opacity 350ms" opacity={phase >= 5 ? 1 : 0.12}>{t('RESET: lease released · active 2 → 1', 'RESET：凭证收回 · 活跃数 2 → 1')}</text>
          <rect x="18" y="460" width="264" height="230" rx="12" fill={phase >= 3 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} style="transition: fill 350ms, stroke 350ms" />
          <text x="32" y="490" class="small strong">{t('AFTER SELECTION · C', '选择之后 · C')}</text>
          <text x="32" y="530" class="code" opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 350ms">200 OK → data: one</text>
          <text x="32" y="573" class="code" opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 350ms">RESET · {t('connection breaks', '连接断开')}</text>
          <text x="32" y="619" class="small strong" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t('no retry on healthy B', '不会转到 healthy B 重试')}</text>
          <text x="32" y="653" class="small" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t('probe thresholds decide later health', '后续 health 仍看探测门槛')}</text>
        {/if}
        </g>
        <text x={W / 2} y={phone ? 700 : 495} text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t('This response stops; B does not continue it.', '这个响应停止，B 不会接着发送。')}</text>
        <text x={W / 2} y={phone ? 742 : 545} text-anchor="middle" class="result" style="fill:var(--gen)">{t('RESET releases C’s lease.', 'RESET 释放 C 的凭证。')}</text>
        <text x={W / 2} y={phone ? 774 : 570} text-anchor="middle" class="result" style="fill:var(--gen)">{t('health probes decide later eligibility.', '后续能否入选仍看健康探测。')}</text>
        <text x={W / 2} y={phone ? 810 : 600} text-anchor="middle" class="result">{t('NEXT · If a cough produces no words,', 'NEXT · 咳嗽后一个字也没识别出来时，')}</text>
        <text x={W / 2} y={phone ? 834 : 622} text-anchor="middle" class="result">{t('can the interrupted reply resume?', '旧回答还能接着播放吗？')}</text>
        <text x={W / 2} y={phone ? 856 : 640} text-anchor="middle" class="small strong">{t('Ch. 16 Step 1 · reply A: 3 audio chunks', 'Ch. 16 Step 1 · 回答 A：3 段声音')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed reset · no retry on B' : 'Constructed reset · no alternate-dispatch loop in this path', phone ? '构造的 reset · 不在 B 重试' : '构造的 reset · 这条路径没有备选 dispatch 循环')}</text>
      {/if}
      <g class="router-loop">
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? ([4, 5, 6].includes(step) ? 324 : 214) : 640} y={4} label={t('loops', '循环')} />
      </g>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .footnote { font-size: 13px; }
  .router-loop :global(.tag) { font-size: 13px; }
  .strong { font-weight: 650; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 12px; }
    .code { font-size: 12px; }
    .footnote { font-size: 10.5px; }
    .router-loop :global(.tag) { font-size: 10px; }
    .least-step .label, .least-step .small, .least-step .result, .least-step .code { font-size: 13px; }
    .least-step .footnote { font-size: 13px; }
    .least-step .router-loop :global(.tag) { font-size: 13px; }
  }
</style>
