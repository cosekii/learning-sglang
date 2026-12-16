<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type StageText = { title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; foot2?: string; foot2Zh?: string };
  type Step = StageText & { caption: string; captionZh: string };
  const idleTerms = N.PARTIAL_WORKER_FINISH_TICKS.slice(0, -1).map((tick) => N.PARTIAL_LONGEST_TICK - tick).join(' + ');
  const idlePercent = Math.round(N.PARTIAL_IDLE_SHARE * 100);
  const keptCounts = [N.PARTIAL_PREFIX_TOKENS, N.PARTIAL_PREFIX_TOKENS, 0];
  const steps: Step[] = [{
    title: 'Fixed lists, unequal finish times', titleZh: '固定任务清单，完成时刻不同',
    subtitle: 'DP worker = a generator with its own fixed request list · the axis shows decode time', subtitleZh: 'DP worker = 各自持有固定请求清单的生成器 · 横轴表示生成时间',
    caption: `Worker A finishes at time slot ${N.PARTIAL_WORKER_FINISH_TICKS[0]}. Training waits ${N.PARTIAL_LONGEST_TICK - N.PARTIAL_WORKER_FINISH_TICKS[0]} more slots for worker D.`,
    captionZh: `worker A 第 ${N.PARTIAL_WORKER_FINISH_TICKS[0]} 个时间格完成。训练还要等 worker D ${N.PARTIAL_LONGEST_TICK - N.PARTIAL_WORKER_FINISH_TICKS[0]} 格。`,
    foot: 'Constructed workers · 1 time slot = 1 drawn decode unit, not 1 second.', footZh: '构造的 worker · 1 个时间格 = 1 个图示生成单位，不是 1 秒。',
    foot2: 'Not a trace or a utilization measurement.', foot2Zh: '不是运行轨迹，也不是利用率测量。',
  }, {
    title: 'Train before every request finishes', titleZh: '不等全部请求完成，先开始训练',
    subtitle: 'partial rollout = train on a finished subset while other requests are still writing', subtitleZh: 'partial rollout = 其他请求还在生成时，先用已完成的一部分训练',
    caption: `The first ${N.PARTIAL_TRAIN_REQUESTS} finished requests enter training. The other ${N.PARTIAL_PENDING_REQUESTS} requests stay unfinished.`,
    captionZh: `先完成的 ${N.PARTIAL_TRAIN_REQUESTS} 个请求进入训练。其余 ${N.PARTIAL_PENDING_REQUESTS} 个请求还未完成。`,
    foot: `The ${N.PARTIAL_START_REQUESTS} → ${N.PARTIAL_TRAIN_REQUESTS} + ${N.PARTIAL_PENDING_REQUESTS} split is the article’s constructed example.`, footZh: `${N.PARTIAL_START_REQUESTS} → ${N.PARTIAL_TRAIN_REQUESTS} + ${N.PARTIAL_PENDING_REQUESTS} 是原文的构造例。`,
  }, {
    title: 'Three handlers for the same pending request', titleZh: '同一个未完成请求的三种处理',
    subtitle: 'policy version = which weights wrote a token · v0 = old, v1 = new', subtitleZh: 'policy 版本 = 哪份权重写出 token · v0 = 旧，v1 = 新',
    caption: `Request r${N.PARTIAL_TRACKED_REQUEST} has ${N.PARTIAL_PREFIX_TOKENS} v0 tokens and ${N.PARTIAL_REMAINING_TOKENS} empty cells. Three handlers produce different versions.`,
    captionZh: `r${N.PARTIAL_TRACKED_REQUEST} 已有 ${N.PARTIAL_PREFIX_TOKENS} 个 v0 token，还有 ${N.PARTIAL_REMAINING_TOKENS} 个空格。三种处理得到不同版本。`,
    foot: `One constructed ${N.PARTIAL_ANSWER_TOKENS}-token answer; the three cards are alternatives, not three rounds.`, footZh: `一个构造的 ${N.PARTIAL_ANSWER_TOKENS}-token 回答；三张卡是三种选择，不是连续三轮。`,
  }, {
    title: 'Pending options · 1 of 3: finish with v0', titleZh: '未完成请求 · 1/3：用 v0 完成',
    subtitle: `r${N.PARTIAL_TRACKED_REQUEST}’s generator keeps v0 while training runs`, subtitleZh: `r${N.PARTIAL_TRACKED_REQUEST} 的生成器在训练时继续用 v0`,
    caption: `r${N.PARTIAL_TRACKED_REQUEST} writes two suffix tokens with v0 during training. After v1 is ready, the old writer adds ${N.PARTIAL_REMAINING_TOKENS - 2} more: all ${N.PARTIAL_ANSWER_TOKENS} are v0.`,
    captionZh: `训练时，r${N.PARTIAL_TRACKED_REQUEST} 用 v0 写 2 个后缀 token。v1 就绪后再写 ${N.PARTIAL_REMAINING_TOKENS - 2} 个，最终 ${N.PARTIAL_ANSWER_TOKENS} 个全是 v0。`,
    foot: 'Article option: training and generation do not interfere, and the writer stays v0.', footZh: '原文选项：训练和生成互不干扰，写出者保持 v0。',
    foot2: 'No framework guarantee is claimed.', foot2Zh: '不保证任何框架支持。',
  }, {
    title: 'Pending options · 2 of 3: resume with v1', titleZh: '未完成请求 · 2/3：用 v1 续算',
    subtitle: 'generation state = saved partial work and where to continue', subtitleZh: '生成状态 = 保存的已有工作和续算位置',
    caption: `Resuming keeps ${N.PARTIAL_PREFIX_TOKENS} v0 tokens and their generation state. Policy v1 writes the remaining ${N.PARTIAL_REMAINING_TOKENS}.`,
    captionZh: `续算保留 ${N.PARTIAL_PREFIX_TOKENS} 个 v0 token 和生成状态。剩下 ${N.PARTIAL_REMAINING_TOKENS} 个由 v1 生成。`,
    foot: 'Article option; cross-version state reuse needs implementation support.', footZh: '原文选项；跨版本复用生成状态需要实现支持。',
  }, {
    title: 'Pending options · 3 of 3: restart with v1', titleZh: '未完成请求 · 3/3：用 v1 重启',
    subtitle: 'compare kept tokens, repeated writes and who wrote each token', subtitleZh: '比较保留 token、重复写入和每个 token 由谁写出',
    caption: `Restarting writes ${N.PARTIAL_ANSWER_TOKENS} v1 tokens. The three handlers keep ${keptCounts.join(', ')} old tokens.`,
    captionZh: `重启写出 ${N.PARTIAL_ANSWER_TOKENS} 个 v1 token。三种处理分别保留 ${keptCounts.join('、')} 个旧 token。`,
    foot: 'Token provenance only; no speedup or model-quality result follows.', footZh: '只比较 token 来源；不能据此推出加速或模型效果。',
  }];
  const mobile: StageText[] = [{
    title: 'Fixed lists, different finish times', titleZh: '固定清单，完成时刻不同', subtitle: 'DP worker = fixed-list generator', subtitleZh: 'DP worker = 固定清单的生成器',
    foot: 'Constructed · 1 slot = 1 decode unit, not 1 second.', footZh: '构造例 · 1 格 = 1 个生成单位，不是 1 秒。', foot2: 'Not a measurement.', foot2Zh: '不是实测。',
  }, {
    title: 'Train a finished subset early', titleZh: '先用已完成部分训练', subtitle: 'partial rollout = train finished requests early', subtitleZh: 'partial rollout = 先用已完成请求训练',
    foot: `Article’s constructed ${N.PARTIAL_START_REQUESTS} → ${N.PARTIAL_TRAIN_REQUESTS} + ${N.PARTIAL_PENDING_REQUESTS} example.`, footZh: `原文构造例：${N.PARTIAL_START_REQUESTS} → ${N.PARTIAL_TRAIN_REQUESTS} + ${N.PARTIAL_PENDING_REQUESTS}。`,
  }, {
    title: `Three handlers for r${N.PARTIAL_TRACKED_REQUEST}`, titleZh: `r${N.PARTIAL_TRACKED_REQUEST} 的三种处理`, subtitle: 'policy = token writer · v0 old · v1 new', subtitleZh: 'policy = token 的写出者 · v0 旧 · v1 新',
    foot: `Constructed ${N.PARTIAL_ANSWER_TOKENS} tokens · alternatives, not rounds.`, footZh: `构造的 ${N.PARTIAL_ANSWER_TOKENS} 个 token；三种选择，不是三轮。`,
  }, {
    title: '1 of 3 · finish with v0', titleZh: '1/3 · 用 v0 完成', subtitle: 'keep the v0 writer during training', subtitleZh: '训练时继续用 v0 写出',
    foot: 'No interference + keep v0 writer · article option.', footZh: '互不干扰并保持 v0 写出者 · 原文选项。', foot2: 'Not a framework guarantee.', foot2Zh: '不是框架保证。',
  }, {
    title: '2 of 3 · resume with v1', titleZh: '2/3 · 用 v1 续算', subtitle: 'generation state = saved work + resume point', subtitleZh: '生成状态 = 已有工作 + 续算位置',
    foot: 'State reuse needs implementation support.', footZh: '复用生成状态需要实现支持。',
  }, {
    title: '3 of 3 · restart with v1', titleZh: '3/3 · 用 v1 重启', subtitle: 'compare kept, repeated and v1 tokens', subtitleZh: '比较保留、重写和 v1 token',
    foot: 'Token provenance only · no speed or quality claim.', footZh: '只看 token 来源；不证明加速或效果。',
  }];
  type Policy = 'v0' | 'v1';
  type Tone = Policy | 'empty' | 'discard';
  type Cell = { label: string; tone: Tone };
  type Option = { id: string; title: string; titleZh: string; line1: string; line1Zh: string; line2: string; line2Zh: string; kept: number; later: number; policy: Policy; v1: number };
  const cells = (policy: Policy, count: number): Cell[] => Array.from({ length: count }, () => ({ label: policy, tone: policy }));
  const emptyCells = (count: number): Cell[] => Array.from({ length: count }, () => ({ label: '', tone: 'empty' }));
  const commonInput = [...cells('v0', N.PARTIAL_PREFIX_TOKENS), ...emptyCells(N.PARTIAL_REMAINING_TOKENS)];
  const options: Option[] = [
    { id: 'old', title: '1 · FINISH WITH v0', titleZh: '1 · 用 v0 完成', line1: 'continue with v0', line1Zh: '继续用 v0', line2: 'keep the same writer', line2Zh: '保持同一个写出者', kept: N.PARTIAL_PREFIX_TOKENS, later: N.PARTIAL_REMAINING_TOKENS, policy: 'v0', v1: 0 },
    { id: 'resume', title: '2 · RESUME WITH v1', titleZh: '2 · 用 v1 续算', line1: 'keep the old beginning', line1Zh: '保留旧开头', line2: 'then switch to v1', line2Zh: '随后改用 v1', kept: N.PARTIAL_PREFIX_TOKENS, later: N.PARTIAL_REMAINING_TOKENS, policy: 'v1', v1: N.PARTIAL_REMAINING_TOKENS },
    { id: 'restart', title: '3 · RESTART WITH v1', titleZh: '3 · 用 v1 重启', line1: 'discard the old beginning', line1Zh: '丢弃旧开头', line2: 'write it again with v1', line2Zh: '用 v1 重新写', kept: 0, later: N.PARTIAL_ANSWER_TOKENS, policy: 'v1', v1: N.PARTIAL_ANSWER_TOKENS },
  ];
  const finalTokens = (option: Option) => option.id === 'restart' ? cells('v1', N.PARTIAL_ANSWER_TOKENS) : [...cells('v0', N.PARTIAL_PREFIX_TOKENS), ...cells(option.policy, N.PARTIAL_REMAINING_TOKENS)];
  const fillingTokens = (policy: Policy, visible: number) => [...cells('v0', N.PARTIAL_PREFIX_TOKENS), ...cells(policy, visible), ...emptyCells(N.PARTIAL_REMAINING_TOKENS - visible)];
  const restartingTokens = (visible: number) => [...cells('v1', visible), ...emptyCells(N.PARTIAL_ANSWER_TOKENS - visible)];
  const discardedInput = commonInput.map((cell, i) => i < N.PARTIAL_PREFIX_TOKENS ? { label: 'v0', tone: 'discard' as Tone } : cell);
  const fill = (tone: Tone) => tone === 'v0' ? 'var(--accent-soft)' : tone === 'v1' ? 'var(--gen-soft)' : 'var(--bg)';
  const stroke = (tone: Tone) => tone === 'v0' ? 'var(--accent)' : tone === 'v1' ? 'var(--gen)' : tone === 'discard' ? 'var(--eos)' : 'var(--line)';
  const optionPos = (i: number) => phone ? { x: 25, y: 170 + i * 180, w: 250, h: 160 } : { x: 25 + i * 230, y: 155, w: 220, h: 245 };
  const topPos = (i: number) => phone ? { x: 20, y: 82 + i * 100, w: 260, h: 86 } : { x: 40 + i * 330, y: 82, w: 310, h: 104 };
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  let reduceMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reduceMotion = motion.matches);
    update(); updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => { query.removeEventListener('change', update); motion.removeEventListener('change', updateMotion); };
  });
  const PHASE_COUNTS = [5, 4, 4, 8, 9, 12];
  const PHASE_MS = 1000, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const m = $derived(mobile[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [580, 650, 750, 296, 650, 920][step] : [470, 650, 470, 480, 500, 630][step]);
</script>

{#snippet tokenStrip(x: number, y: number, w: number, items: Cell[])}
  {@const gap = 4}
  {@const cw = Math.min(44, (w - gap * (items.length - 1)) / items.length)}
  {@const sx = x + (w - (cw * items.length + gap * (items.length - 1))) / 2}
  {#each items as item, i (i)}
    <g data-token-cell={i} data-tone={item.tone}>
      <rect x={sx + i * (cw + gap)} {y} width={cw} height="28" rx="5" fill={fill(item.tone)} stroke={stroke(item.tone)} stroke-width={item.tone === 'discard' ? 2 : 1} stroke-dasharray={item.tone === 'empty' || item.tone === 'discard' ? '4 3' : '0'} />
      {#if item.label}<text x={sx + i * (cw + gap) + cw / 2} y={y + 19} text-anchor="middle" class="celltext">{item.label}</text>{/if}
    </g>
  {/each}
{/snippet}

{#snippet optionCard(option: Option, i: number)}
  {@const p = optionPos(i)}
  <g data-option={option.id}>
    <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
    <text x={p.x + p.w / 2} y={p.y + 25} text-anchor="middle" class="small strong">{t(option.title, option.titleZh)}</text>
    <text x={p.x + p.w / 2} y={p.y + 49} text-anchor="middle" class="tiny">{t(option.line1, option.line1Zh)}</text>
    <text x={p.x + p.w / 2} y={p.y + 68} text-anchor="middle" class="tiny">{t(option.line2, option.line2Zh)}</text>
    {@render tokenStrip(p.x + 10, p.y + 82, p.w - 20, finalTokens(option))}
    <text x={p.x + p.w / 2} y={p.y + 137} text-anchor="middle" class="tiny strong">{t(`keep ${option.kept} · write ${option.later} after split`, `保留 ${option.kept} · 切分后写 ${option.later}`)}</text>
  </g>
{/snippet}

{#snippet accountRows(startY: number, rowH: number, only: Option | null = null, full = true)}
  {#each (only ? [only] : options) as option, i}
    {@const y = startY + i * rowH}
    <g data-account={option.id}>
      <rect x={phone ? 20 : 45} {y} width={phone ? 260 : 630} height={rowH - 10} rx="8" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 32 : 60} y={y + 23} class="tiny strong">{t(option.title, option.titleZh)}</text>
      {#if phone}
        <text x="32" y={y + 47} class="tiny">{full ? t(`keep ${option.kept} · write ${option.later} · repeat ${option.id === 'restart' ? N.PARTIAL_PREFIX_TOKENS : 0}`, `保留 ${option.kept} · 写 ${option.later} · 重写 ${option.id === 'restart' ? N.PARTIAL_PREFIX_TOKENS : 0}`) : t(`keep ${option.kept} · write ${option.later}`, `保留 ${option.kept} · 写 ${option.later}`)}</text>
        <text x="32" y={y + 70} class="tiny">{t(`final v1 = ${option.v1}/${N.PARTIAL_ANSWER_TOKENS}`, `最终 v1 = ${option.v1}/${N.PARTIAL_ANSWER_TOKENS}`)}</text>
      {:else}
        <text x="270" y={y + 23} class="tiny">{t(`keep ${option.kept}`, `保留 ${option.kept}`)}</text>
        <text x="365" y={y + 23} class="tiny">{t(`write ${option.later}`, `后写 ${option.later}`)}</text>
        {#if full}<text x="465" y={y + 23} class="tiny">{t(`repeat ${option.id === 'restart' ? N.PARTIAL_PREFIX_TOKENS : 0}`, `重写 ${option.id === 'restart' ? N.PARTIAL_PREFIX_TOKENS : 0}`)}</text>{/if}
        <text x="570" y={y + 23} class="tiny strong">v1 {option.v1}/{N.PARTIAL_ANSWER_TOKENS}</text>
      {/if}
    </g>
  {/each}
{/snippet}

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && step !== 2}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={6} />{/if}
      <defs><marker id="partial-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" /></marker></defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(m.title, m.titleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(m.subtitle, m.subtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if step === 0}
      {@const tickW = phone ? 16 : 45}
      {@const x0 = phone ? 110 : 190}
      {@const currentTick = N.PARTIAL_PHASE_TICKS[phase]}
      <text x={phone ? 18 : 40} y="82" class="tiny">{phone ? t(`${N.PARTIAL_REQUESTS_PER_WORKER} / worker · no request moves`, `每 worker ${N.PARTIAL_REQUESTS_PER_WORKER} · 请求不交换`) : t(`${N.PARTIAL_START_REQUESTS} ÷ ${N.PARTIAL_WORKER_COUNT} = ${N.PARTIAL_REQUESTS_PER_WORKER} requests per worker · requests never move`, `${N.PARTIAL_START_REQUESTS} ÷ ${N.PARTIAL_WORKER_COUNT} = 每 worker ${N.PARTIAL_REQUESTS_PER_WORKER} 个请求 · 请求不交换`)}</text>
      {#each N.PARTIAL_WORKER_FINISH_TICKS as finish, i}
        {@const y = (phone ? 120 : 105) + i * (phone ? 82 : 62)}
        {@const done = phase >= i + 1}
        <g data-worker={String.fromCharCode(65 + i)}>
          <text x={phone ? 18 : 40} y={y + 15} class="tiny strong">{String.fromCharCode(65 + i)} · {N.PARTIAL_REQUESTS_PER_WORKER}</text>
          <rect {x0} {y} width={N.PARTIAL_LONGEST_TICK * tickW} height="24" rx="5" fill="var(--bg)" stroke="var(--line)" />
          <rect {x0} {y} width={Math.min(currentTick, finish) * tickW} height="24" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={x0 + finish * tickW - 6} y={y + 17} text-anchor="end" class="tiny">{done ? t(`done at ${finish}`, `第 ${finish} 格完成`) : t(`finishes at ${finish}`, `第 ${finish} 格完成`)}</text>
          {#if i === 3}<text x={phone ? 18 : 40} y={y + 35} class="tiny">{t(`r${N.PARTIAL_TRACKED_REQUEST} is on D · requests ${N.PARTIAL_TRACKED_REQUEST}–${N.PARTIAL_START_REQUESTS}`, `r${N.PARTIAL_TRACKED_REQUEST} 在 D 上 · 请求 ${N.PARTIAL_TRACKED_REQUEST}–${N.PARTIAL_START_REQUESTS}`)}</text>{/if}
          {#if done && i < 3}<line x1={x0 + finish * tickW} y1={y + 34} x2={x0 + N.PARTIAL_LONGEST_TICK * tickW} y2={y + 34} stroke="var(--line)" stroke-dasharray="4 3" />{/if}
        </g>
      {/each}
      {#if phase >= 1}
        <rect x={phone ? 25 : 180} y={phone ? 425 : 332} width="12" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 43 : 198} y={phone ? 435 : 342} class="tiny">{t('assigned work', '分配的工作')}</text>
        <rect x={phone ? 115 : 360} y={phone ? 425 : 332} width="12" height="8" rx="2" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="3 2" />
        <text x={phone ? 133 : 378} y={phone ? 435 : 342} class="tiny">{t('no assigned work', '没有分配的工作')}</text>
      {/if}
      {#if phase >= 4}
        <rect x={phone ? 225 : 540} y={phone ? 425 : 332} width="12" height="8" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 243 : 558} y={phone ? 435 : 342} class="tiny">{t('training', '训练')}</text>
        <rect x={phone ? 20 : 45} y={phone ? 452 : 356} width={phone ? 260 : 630} height="42" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={W / 2} y={phone ? 478 : 382} text-anchor="middle" class="small strong">{t(`all ${N.PARTIAL_START_REQUESTS} complete → training opens`, `${N.PARTIAL_START_REQUESTS} 个全部完成 → 训练开始`)}</text>
        <text x={W / 2} y={phone ? 510 : 414} text-anchor="middle" class="result">{t(`idle = ${idleTerms} = ${N.PARTIAL_IDLE_WORKER_TICKS} of ${N.PARTIAL_TOTAL_WORKER_TICKS} = ${idlePercent}%`, `空等 = ${idleTerms} = ${N.PARTIAL_TOTAL_WORKER_TICKS} 中的 ${N.PARTIAL_IDLE_WORKER_TICKS} = ${idlePercent}%`)}</text>
      {:else}
        <text x={W / 2} y={H - 64} text-anchor="middle" class="small">{t(`time ${currentTick} → ${N.PARTIAL_LONGEST_TICK} · training closed`, `第 ${currentTick} → ${N.PARTIAL_LONGEST_TICK} 格 · 训练未开始`)}</text>
      {/if}
      {:else if step === 1}
        {@const cw = phone ? 7 : 19}
        {@const ch = phone ? 10 : 17}
        {@const gx = phone ? 19 : 56}
        {@const gy = phone ? 82 : 88}
        <text x={W / 2} y="76" text-anchor="middle" class="tiny">{phone ? t(`need ${N.PARTIAL_TRAIN_REQUESTS} samples · start ${N.PARTIAL_START_REQUESTS} requests · early training`, `需要 ${N.PARTIAL_TRAIN_REQUESTS} 样本 · 启动 ${N.PARTIAL_START_REQUESTS} 请求 · 提前训练`) : t(`need ${N.PARTIAL_TRAIN_REQUESTS} samples per round · start ${N.PARTIAL_START_REQUESTS} requests · this split replaces Step 1’s wait-for-all gate`, `每轮需要 ${N.PARTIAL_TRAIN_REQUESTS} 样本 · 启动 ${N.PARTIAL_START_REQUESTS} 请求 · 这个切分取代第 1 步的全完成等待`)}</text>
        {#each Array(N.PARTIAL_GRID_ROWS) as _, row}
          {#each Array(N.PARTIAL_GRID_COLUMNS) as _, col}
            {@const complete = phase >= 1 && row < N.PARTIAL_COMPLETE_ROWS}
            <rect data-request-cell={`${row}-${col}`} x={gx + col * cw} y={gy + row * ch} width={cw - 2} height={ch - 2} rx="1.5" fill={complete ? 'var(--accent-soft)' : phase >= 1 ? 'var(--bg)' : 'var(--panel)'} stroke={complete ? 'var(--accent)' : 'var(--line)'} />
          {/each}
        {/each}
        <text x={W / 2} y={gy + N.PARTIAL_GRID_ROWS * ch + 22} text-anchor="middle" class="small">{phone ? t(`${N.PARTIAL_COMPLETE_ROWS}×${N.PARTIAL_GRID_COLUMNS}=${N.PARTIAL_TRAIN_REQUESTS} · ${N.PARTIAL_PENDING_ROWS}×${N.PARTIAL_GRID_COLUMNS}=${N.PARTIAL_PENDING_REQUESTS}`, `${N.PARTIAL_COMPLETE_ROWS}×${N.PARTIAL_GRID_COLUMNS}=${N.PARTIAL_TRAIN_REQUESTS} · ${N.PARTIAL_PENDING_ROWS}×${N.PARTIAL_GRID_COLUMNS}=${N.PARTIAL_PENDING_REQUESTS}`) : t(`${N.PARTIAL_COMPLETE_ROWS} × ${N.PARTIAL_GRID_COLUMNS} = ${N.PARTIAL_TRAIN_REQUESTS} complete · ${N.PARTIAL_PENDING_ROWS} × ${N.PARTIAL_GRID_COLUMNS} = ${N.PARTIAL_PENDING_REQUESTS} pending`, `${N.PARTIAL_COMPLETE_ROWS} × ${N.PARTIAL_GRID_COLUMNS} = ${N.PARTIAL_TRAIN_REQUESTS} 完成 · ${N.PARTIAL_PENDING_ROWS} × ${N.PARTIAL_GRID_COLUMNS} = ${N.PARTIAL_PENDING_REQUESTS} 等待`)}</text>
        {#if phase >= 2}
          <rect x={phone ? 45 : 210} y={phone ? 350 : 405} width={phone ? 210 : 300} height="60" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 376 : 431} text-anchor="middle" class="small strong">{N.PARTIAL_TRAIN_REQUESTS} → TRAIN</text>
          <text x={W / 2} y={phone ? 398 : 453} text-anchor="middle" class="tiny">{phone ? t('1 request = 1 sample', '1 请求 = 1 样本') : t('finished records only · 1 request = 1 sample', '只用完成记录 · 1 请求 = 1 样本')}</text>
          <line x1={W / 2} y1={gy + N.PARTIAL_GRID_ROWS * ch + 34} x2={W / 2} y2={phone ? 342 : 397} stroke="var(--gen)" stroke-width="3" marker-end="url(#partial-arrow)" />
        {/if}
        {#if phase >= 3}
          <rect x={phone ? 45 : 210} y={phone ? 450 : 478} width={phone ? 210 : 300} height="42" rx="9" fill="var(--panel)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 476 : 504} text-anchor="middle" class="small strong">{t('new weights ready', '新权重就绪')}</text>
          <text x={W / 2} y={phone ? 530 : 550} text-anchor="middle" class="result">{N.PARTIAL_START_REQUESTS} − {N.PARTIAL_TRAIN_REQUESTS} = {N.PARTIAL_PENDING_REQUESTS}</text>
          <text x={W / 2} y={phone ? 565 : 580} text-anchor="middle" class="small">{t(`${N.PARTIAL_PENDING_REQUESTS} pending = ${N.PARTIAL_PENDING_REQUESTS / N.PARTIAL_TRAIN_REQUESTS} × ${N.PARTIAL_TRAIN_REQUESTS}`, `${N.PARTIAL_PENDING_REQUESTS} 等待 = ${N.PARTIAL_PENDING_REQUESTS / N.PARTIAL_TRAIN_REQUESTS} × ${N.PARTIAL_TRAIN_REQUESTS}`)}</text>
        {/if}
        {#if phase >= 1}
          <rect x={phone ? 25 : 175} y={phone ? 590 : 592} width="12" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 43 : 193} y={phone ? 600 : 602} class="tiny">{t('complete', '完成')}</text>
          <rect x={phone ? 115 : 345} y={phone ? 590 : 592} width="12" height="8" rx="2" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 133 : 363} y={phone ? 600 : 602} class="tiny">{t('pending', '等待')}</text>
        {/if}
        {#if phase >= 2}
          <rect x={phone ? 205 : 515} y={phone ? 590 : 592} width="12" height="8" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 223 : 533} y={phone ? 600 : 602} class="tiny">{t('training', '训练')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y="86" text-anchor="middle" class="small strong">r{N.PARTIAL_TRACKED_REQUEST} · {N.PARTIAL_PREFIX_TOKENS} v0 + {N.PARTIAL_REMAINING_TOKENS} empty = {N.PARTIAL_ANSWER_TOKENS}</text>
        {@render tokenStrip(phone ? 30 : 150, 100, phone ? 240 : 420, commonInput)}
        <rect x={phone ? 40 : 250} y="136" width="12" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 58 : 268} y="146" class="tiny">v0 = old</text>
        {#if phase >= 2}
          <rect x={phone ? 160 : 430} y="136" width="12" height="8" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 178 : 448} y="146" class="tiny">v1 = new</text>
        {/if}
        {#each options as option, i}
          {#if phase > i}{@render optionCard(option, i)}{/if}
        {/each}
        {#if phase >= 3}<text x={W / 2} y={phone ? 710 : 438} text-anchor="middle" class="small">{phone ? t(`same r${N.PARTIAL_TRACKED_REQUEST} · same ${N.PARTIAL_PREFIX_TOKENS} + ${N.PARTIAL_REMAINING_TOKENS} input`, `同一个 r${N.PARTIAL_TRACKED_REQUEST}、同一份 ${N.PARTIAL_PREFIX_TOKENS} + ${N.PARTIAL_REMAINING_TOKENS}`) : t(`same r${N.PARTIAL_TRACKED_REQUEST} and the same ${N.PARTIAL_PREFIX_TOKENS} + ${N.PARTIAL_REMAINING_TOKENS} input on every card`, `每张卡都是同一个 r${N.PARTIAL_TRACKED_REQUEST}、同一份 ${N.PARTIAL_PREFIX_TOKENS} + ${N.PARTIAL_REMAINING_TOKENS} 输入`)}</text>{/if}
      {:else if step === 3}
        {@const a = phone ? { x: 20, y: 64, w: 125, h: 60 } : topPos(0)}
        {@const b = phone ? { x: 155, y: 64, w: 125, h: 60 } : topPos(1)}
        {@const visible = [0, 1, 2, 2, 3, 4, 5, 5][phase]}
        <rect x={a.x} y={a.y} width={a.w} height={a.h} rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={a.x + a.w / 2} y={a.y + (phone ? 22 : 28)} text-anchor="middle" class={phone ? 'tiny strong' : 'small strong'}>{N.PARTIAL_TRAIN_REQUESTS} · TRAIN</text>
        <text x={a.x + a.w / 2} y={a.y + (phone ? 44 : 56)} text-anchor="middle" class="tiny">{t(phase >= 3 ? 'new weights v1 ready' : phone ? `train first ${N.PARTIAL_TRAIN_REQUESTS}` : `training with the first ${N.PARTIAL_TRAIN_REQUESTS}`, phase >= 3 ? '新权重 v1 就绪' : `先用 ${N.PARTIAL_TRAIN_REQUESTS} 个训练`)}</text>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="11" fill="var(--bg)" stroke="var(--accent)" />
        <text x={b.x + b.w / 2} y={b.y + (phone ? 22 : 28)} text-anchor="middle" class={phone ? 'tiny strong' : 'small strong'}>r{N.PARTIAL_TRACKED_REQUEST} · {phone ? 'v0' : 'CONTINUE v0'}</text>
        <text x={b.x + b.w / 2} y={b.y + (phone ? 44 : 56)} text-anchor="middle" class="tiny">{t(phase >= 1 ? phone ? `writes v0 from token ${N.PARTIAL_PREFIX_TOKENS + 1}` : `v0 writes token ${N.PARTIAL_PREFIX_TOKENS + 1} onward` : phone ? 'keep v0 writer' : 'keeps v0 while training runs', phase >= 1 ? phone ? `从第 ${N.PARTIAL_PREFIX_TOKENS + 1} 个写 v0` : `从第 ${N.PARTIAL_PREFIX_TOKENS + 1} 个起仍由 v0 写出` : '训练时继续用 v0')}</text>
        <text x={W / 2} y={phone ? 138 : 220} text-anchor="middle" class={phone ? 'tiny' : 'small'}>r{N.PARTIAL_TRACKED_REQUEST} · {N.PARTIAL_PREFIX_TOKENS} kept + {N.PARTIAL_REMAINING_TOKENS} later v0 = {N.PARTIAL_ANSWER_TOKENS}</text>
        {@render tokenStrip(phone ? 30 : 60, phone ? 156 : 240, phone ? 240 : 600, fillingTokens('v0', visible))}
        {#if phase >= 3}
          <g data-stale-gap="1">
            {#if phone}
              <text x={W / 2} y="196" text-anchor="middle" class="tiny strong">{t('stale = old writer after v1 arrives', 'stale = v1 已就绪，写出者仍是 v0')}</text>
              <text x={W / 2} y="212" text-anchor="middle" class="tiny">{t('version gap = 1 − 0 = 1', '版本差 = 1 − 0 = 1')}</text>
            {:else}
              <text x={W / 2} y="292" text-anchor="middle" class="tiny strong">{t('stale = old writer after v1 arrives · version gap = 1 − 0 = 1', 'stale = v1 已就绪，写出者仍是 v0 · 版本差 = 1 − 0 = 1')}</text>
            {/if}
          </g>
        {/if}
        {#if phase >= 7}
          {#if phone}
            <text x={W / 2} y="230" text-anchor="middle" class="tiny strong">{t(`keep ${N.PARTIAL_PREFIX_TOKENS} · write ${N.PARTIAL_REMAINING_TOKENS} v0 · final v1 0/${N.PARTIAL_ANSWER_TOKENS}`, `保留 ${N.PARTIAL_PREFIX_TOKENS} · 写 ${N.PARTIAL_REMAINING_TOKENS} 个 v0 · 最终 v1 0/${N.PARTIAL_ANSWER_TOKENS}`)}</text>
          {:else}
            {@render accountRows(320, 48, options[0], false)}
          {/if}
          <text x={W / 2} y={phone ? 252 : 430} text-anchor="middle" class={phone ? 'tiny' : 'small'}>{phone ? t(`all ${N.PARTIAL_ANSWER_TOKENS} are v0 · nothing discarded`, `${N.PARTIAL_ANSWER_TOKENS} 个全是 v0 · 没有丢弃`) : t(`all ${N.PARTIAL_ANSWER_TOKENS} are v0 · no old token was discarded`, `${N.PARTIAL_ANSWER_TOKENS} 个全是 v0 · 没有丢弃旧 token`)}</text>
        {/if}
      {:else if step === 4}
        {@const a = topPos(0)}
        {@const b = topPos(1)}
        <rect x={a.x} y={a.y} width={a.w} height={a.h} rx="11" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 1 ? '0' : '5 4'} />
        <text x={a.x + a.w / 2} y={a.y + 28} text-anchor="middle" class="small strong">GENERATION STATE</text>
        <text x={a.x + a.w / 2} y={a.y + 55} text-anchor="middle" class="tiny">{t(phase >= 1 ? `${N.PARTIAL_PREFIX_TOKENS} v0 tokens · resume at ${N.PARTIAL_PREFIX_TOKENS + 1}` : 'save partial work here', phase >= 1 ? `${N.PARTIAL_PREFIX_TOKENS} 个 v0 token · 从第 ${N.PARTIAL_PREFIX_TOKENS + 1} 个续算` : '把已有工作保存在这里')}</text>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={b.x + b.w / 2} y={b.y + 28} text-anchor="middle" class="small strong">RESUME WITH v1</text>
        <text x={b.x + b.w / 2} y={b.y + 55} text-anchor="middle" class="tiny">{t(phase >= 2 ? `v1 writes token ${N.PARTIAL_PREFIX_TOKENS + 1} onward` : 'wait for the new weights', phase >= 2 ? `从第 ${N.PARTIAL_PREFIX_TOKENS + 1} 个起由 v1 写出` : '等待新权重')}</text>
        <text x={W / 2} y={phone ? 300 : 220} text-anchor="middle" class="small">r{N.PARTIAL_TRACKED_REQUEST} · {N.PARTIAL_PREFIX_TOKENS} v0 + {N.PARTIAL_REMAINING_TOKENS} v1 = {N.PARTIAL_ANSWER_TOKENS}</text>
        {@render tokenStrip(phone ? 30 : 60, phone ? 320 : 240, phone ? 240 : 600, fillingTokens('v1', Math.max(0, Math.min(N.PARTIAL_REMAINING_TOKENS, phase - 2))))}
        {#if phase >= 8}
          {@render accountRows(phone ? 390 : 320, phone ? 92 : 48, options[1], false)}
          <text x={W / 2} y={phone ? 620 : 460} text-anchor="middle" class="small">{phone ? t('two policy versions in one answer', '一个回答跨过两个 policy 版本') : t('one answer now contains two policy versions', '同一个回答现在跨过两个 policy 版本')}</text>
        {/if}
      {:else if step === 5}
        {@const a = topPos(0)}
        {@const b = topPos(1)}
        <rect x={a.x} y={a.y} width={a.w} height={a.h} rx="11" fill="var(--bg)" stroke={phase === 1 ? 'var(--eos)' : 'var(--line)'} stroke-dasharray="5 4" />
        <text x={a.x + a.w / 2} y={a.y + 28} text-anchor="middle" class="small strong">ATTEMPT 0 · {N.PARTIAL_PREFIX_TOKENS} v0</text>
        <text x={a.x + a.w / 2} y={a.y + 55} text-anchor="middle" class="tiny">{t(phase >= 1 ? 'discard old tokens and state' : 'same unfinished input', phase >= 1 ? '丢弃旧 token 和生成状态' : '同一个未完成输入')}</text>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={b.x + b.w / 2} y={b.y + 28} text-anchor="middle" class="small strong">ATTEMPT 1 · v1</text>
        <text x={b.x + b.w / 2} y={b.y + 55} text-anchor="middle" class="tiny">{t(phase >= 2 ? 'restart at token 1' : 'wait for the new weights', phase >= 2 ? '从第 1 个重新写' : '等待新权重')}</text>
        <text x={W / 2} y={phone ? 300 : 220} text-anchor="middle" class="small">r{N.PARTIAL_TRACKED_REQUEST} · same request, fresh attempt</text>
        {#if phase === 0}{@render tokenStrip(phone ? 30 : 60, phone ? 320 : 240, phone ? 240 : 600, commonInput)}
        {:else if phase === 1}{@render tokenStrip(phone ? 30 : 60, phone ? 320 : 240, phone ? 240 : 600, discardedInput)}
        {:else}{@render tokenStrip(phone ? 30 : 60, phone ? 320 : 240, phone ? 240 : 600, restartingTokens(Math.max(0, Math.min(N.PARTIAL_ANSWER_TOKENS, phase - 2))))}{/if}
        {#if phase >= 11}
          <text x={W / 2} y={phone ? 390 : 292} text-anchor="middle" class="small strong">{phone ? t('kept · writes · repeat · final v1', '保留 · 写入 · 重写 · 最终 v1') : t('kept · writes after split · rewritten old tokens · final v1', '保留 · 切分后写入 · 重写旧 token · 最终 v1')}</text>
          {@render accountRows(phone ? 420 : 315, phone ? 92 : 50)}
          <text x={W / 2} y={phone ? 720 : 495} text-anchor="middle" class="small">{t(`restart writes ${N.PARTIAL_PREFIX_TOKENS} old positions again: ${N.PARTIAL_ANSWER_TOKENS} = ${N.PARTIAL_PREFIX_TOKENS} + ${N.PARTIAL_REMAINING_TOKENS}`, `重启重写 ${N.PARTIAL_PREFIX_TOKENS} 个旧位置：${N.PARTIAL_ANSWER_TOKENS} = ${N.PARTIAL_PREFIX_TOKENS} + ${N.PARTIAL_REMAINING_TOKENS}`)}</text>
          <text x={W / 2} y={phone ? 750 : 530} text-anchor="middle" class="small">{phone ? t(`the earlier ${N.PARTIAL_TRAIN_REQUESTS} stay unchanged`, `先前 ${N.PARTIAL_TRAIN_REQUESTS} 个的来源不变`) : t(`fresh v1 for r${N.PARTIAL_TRACKED_REQUEST} does not rewrite the earlier ${N.PARTIAL_TRAIN_REQUESTS}`, `r${N.PARTIAL_TRACKED_REQUEST} 全是 v1，不改写先前 ${N.PARTIAL_TRAIN_REQUESTS} 个的来源`)}</text>
          {#if phone}
            <text x={W / 2} y="790" text-anchor="middle" class="tiny strong">{t('strict on-policy: training tokens', 'strict on-policy：训练 token')}</text>
            <text x={W / 2} y="812" text-anchor="middle" class="tiny">{t('must use the latest weights at training', '必须都来自训练时最新权重')}</text>
            <text x={W / 2} y="850" text-anchor="middle" class="tiny">{t(`if v1 is latest when r${N.PARTIAL_TRACKED_REQUEST} trains:`, `若 r${N.PARTIAL_TRACKED_REQUEST} 训练时 v1 仍最新：`)}</text>
            <text x={W / 2} y="878" text-anchor="middle" class="tiny">{t(`${options[0].v1}/${N.PARTIAL_ANSWER_TOKENS} and ${options[1].v1}/${N.PARTIAL_ANSWER_TOKENS} fail · ${options[2].v1}/${N.PARTIAL_ANSWER_TOKENS} passes`, `${options[0].v1}/${N.PARTIAL_ANSWER_TOKENS}、${options[1].v1}/${N.PARTIAL_ANSWER_TOKENS} 不符合 · ${options[2].v1}/${N.PARTIAL_ANSWER_TOKENS} 符合`)}</text>
          {:else}
            <text x={W / 2} y="565" text-anchor="middle" class="small strong">{t('strict on-policy = all tokens from the latest weights when the record trains', 'strict on-policy = 记录训练时，所有 token 都来自当时最新权重')}</text>
            <text x={W / 2} y="595" text-anchor="middle" class="small">{t(`if v1 is latest when r${N.PARTIAL_TRACKED_REQUEST} trains: ${options[0].v1}/${N.PARTIAL_ANSWER_TOKENS} and ${options[1].v1}/${N.PARTIAL_ANSWER_TOKENS} fail · ${options[2].v1}/${N.PARTIAL_ANSWER_TOKENS} passes`, `若 r${N.PARTIAL_TRACKED_REQUEST} 训练时 v1 仍最新：${options[0].v1}/${N.PARTIAL_ANSWER_TOKENS}、${options[1].v1}/${N.PARTIAL_ANSWER_TOKENS} 不符合 · ${options[2].v1}/${N.PARTIAL_ANSWER_TOKENS} 符合`)}</text>
          {/if}
        {/if}
      {/if}
      {#if cur.foot2}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t(m.foot2, m.foot2Zh) : t(cur.foot2, cur.foot2Zh)}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(m.foot, m.footZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh} deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 13px; fill: var(--fg); }
  .result { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .celltext { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); pointer-events: none; }
  .strong { font-weight: 650; }
  @media (min-width: 601px) { .footnote { font-size: 13px; } }
  @media (max-width: 600px) { .tiny { font-size: 11px; } .celltext { font-size: 10px; } }
</style>
