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
  const steps = [{
    caption: `Prefix maximum groups requests that share a beginning. Here it leaves one worker with ${N.ROUTE_PREFIX_MAX_DECODE[0]} decode units and the other with ${N.ROUTE_PREFIX_MAX_DECODE[1]}.`,
    captionZh: `prefix maximum 把相同开头分给同一 worker。两边 decode 量是 ${N.ROUTE_PREFIX_MAX_DECODE[0]} 和 ${N.ROUTE_PREFIX_MAX_DECODE[1]}。`,
    title: 'The same beginning can cluster long answers',
    titleZh: '相同开头可能把长回答聚到一起',
    mobileTitle: 'prefix maximum: long decodes',
    mobileTitleZh: '相同开头可能聚起长回答',
    subtitle: 'prefix maximum = requests with the same beginning go to one worker',
    subtitleZh: 'prefix maximum = 开头相同的请求去同一个 worker',
    mobileSubtitle: 'same beginning → same worker',
    mobileSubtitleZh: '相同开头 → 同一 worker',
    foot: 'Constructed · requests run sequentially within each worker.',
    foot2: "Finish = slower worker's decode total · prefill separate scale · no wall-clock time.",
    footZh: '构造例 · 每个 worker 内逐个处理请求。',
    foot2Zh: '完成点 = 较慢 worker 的 decode 总量 · prefill 另用刻度 · 不表示实际耗时。',
    mobileFoot: 'Constructed · one request at a time per worker.',
    mobileFootZh: '构造例 · 每个 worker 内逐个处理请求。',
    mobileFoot2: "Finish = slower worker's decode total.",
    mobileFoot2Zh: '完成点 = 较慢 worker 的 decode 总量。',
    mobileFoot3: 'Prefill has its own scale · no wall-clock time.',
    mobileFoot3Zh: 'prefill 另用刻度 · 不表示实际耗时。',
  }, {
    caption: 'Three choices act on different costs. Follow each one on the same request path.',
    captionZh: '三种选择改变不同成本。沿同一条请求路径逐个看。',
    title: 'Map three follow-ups before opening them',
    titleZh: '先列出三种后续选择',
    mobileTitle: 'Three follow-ups, three costs',
    mobileTitleZh: '三种选择，三笔成本',
    subtitle: 'request routing · weight-update timing · graph capacity',
    subtitleZh: '请求路由 · 权重更新时机 · 计算图容量',
    mobileSubtitle: 'routing · updates · graph capacity',
    mobileSubtitleZh: '路由 · 更新 · 图容量',
    foot: 'The three cards are alternatives for different bottlenecks, not a required sequence.',
    footZh: '三张卡对应不同瓶颈，不要求按顺序全部采用。',
    mobileFoot: 'Alternatives, not a required sequence.',
    mobileFootZh: '三种选择，不必全部采用。',
  }, {
    caption: `Balanced decode is ${N.ROUTE_BALANCED_DECODE.join(' / ')}; prefill rises ${N.ROUTE_PREFIX_MAX_PREFILL} → ${N.ROUTE_BALANCED_PREFILL}.`,
    captionZh: `均衡 decode 后是 ${N.ROUTE_BALANCED_DECODE.join(' / ')}，prefill 从 ${N.ROUTE_PREFIX_MAX_PREFILL} 增到 ${N.ROUTE_BALANCED_PREFILL}。`,
    title: 'Follow-ups · 1 of 3: balance the decode',
    titleZh: '后续选择 · 1/3：均衡 decode',
    mobileTitle: '1 of 3 · balanced routing',
    mobileTitleZh: '1/3 · 均衡路由',
    subtitle: 'balanced routing = spread long and short answers across workers',
    subtitleZh: 'balanced routing = 把长和短回答分给不同 worker',
    mobileSubtitle: 'spread long + short answers',
    mobileSubtitleZh: '长短回答分开分配',
    foot: 'Constructed · requests run sequentially within each worker.',
    foot2: "Finish = slower worker's decode total · prefill separate scale · no wall-clock time.",
    footZh: '构造例 · 每个 worker 内逐个处理请求。',
    foot2Zh: '完成点 = 较慢 worker 的 decode 总量 · prefill 另用刻度 · 不表示实际耗时。',
    mobileFoot: 'Constructed · one request at a time per worker.',
    mobileFootZh: '构造例 · 每个 worker 内逐个处理请求。',
    mobileFoot2: "Finish = slower worker's decode total.",
    mobileFoot2Zh: '完成点 = 较慢 worker 的 decode 总量。',
    mobileFoot3: 'Prefill has its own scale · no wall-clock time.',
    mobileFoot3Zh: 'prefill 另用刻度 · 不表示实际耗时。',
  }, {
    caption: `Four ${N.GRAD_MICROBATCH_SIZE}-record batches build G before W changes. The full ${N.GRAD_TOTAL_REQUESTS.toLocaleString('en-US')}-request rollout still comes first.`,
    captionZh: `四批 ${N.GRAD_MICROBATCH_SIZE} 条记录先累积 G，W 才更新。完整 ${N.GRAD_TOTAL_REQUESTS} 请求 rollout 仍排在最前。`,
    title: 'Follow-ups · 2 of 3: accumulate gradients',
    titleZh: '后续选择 · 2/3：累积梯度',
    mobileTitle: '2 of 3 · gradient accumulation',
    mobileTitleZh: '2/3 · 累积梯度',
    subtitle: 'gradient accumulation = add loss signals from smaller batches, then update once',
    subtitleZh: 'gradient accumulation = 小批次先累加梯度，最后更新一次',
    mobileSubtitle: '4 × 256 records → one update',
    mobileSubtitleZh: '4 × 256 条 → 更新一次',
    foot: 'Article example; timing and memory sizes are schematic.',
    footZh: '原文算例；时间和显存大小仅作示意。',
    mobileFoot: 'Article example; schematic sizes.',
    mobileFootZh: '原文算例；大小仅示意。',
  }, {
    caption: `After restart, the client resubmits ${N.CONTEXT_PROMPT_POSITIONS} prompt and ${N.CONTEXT_ANSWER_POSITIONS} generated tokens. The ${N.CONTEXT_RESIZED_CAP}-position graph recomputes those ${N.CONTEXT_REQUIRED_POSITIONS}, then generates token ${N.CONTEXT_NEXT_POSITION}.`,
    captionZh: `重启后，客户端重交 ${N.CONTEXT_PROMPT_POSITIONS} 个 prompt 和 ${N.CONTEXT_ANSWER_POSITIONS} 个已生成 token。${N.CONTEXT_RESIZED_CAP} 格新图先重算，再生成第 ${N.CONTEXT_NEXT_POSITION} 个 token。`,
    title: 'Follow-ups · 3 of 3: resize context length',
    titleZh: '后续选择 · 3/3：扩大 context length',
    mobileTitle: '3 of 3 · context length',
    mobileTitleZh: '3/3 · context length',
    subtitle: 'context length = most prompt + answer positions the started graph can hold',
    subtitleZh: 'context length = 启动后的图能容纳的 prompt + 回答位置上限',
    mobileSubtitle: 'prompt + answer ≤ graph positions',
    mobileSubtitleZh: 'prompt + 回答 ≤ 图的位置数',
    foot: 'Constructed caps and client resubmission; no restart timing reported.',
    footZh: '上限和客户端重交是构造例；原文没有重启耗时。',
    mobileFoot: 'Constructed caps + resubmission.',
    mobileFootZh: '构造上限和客户端重交。',
  }];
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
  const PHASE_COUNTS = [5, 4, 4, 8, 6];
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
  const gradientAt = (p: number) => {
    const count = Math.max(0, Math.min(N.GRAD_MICROBATCHES, p - 1));
    const terms = Array.from({ length: count }, (_, i) => `g${i + 1}`).join(' + ');
    if (count === N.GRAD_MICROBATCHES) return `${terms} = Σg`;
    return terms || '0';
  };
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [790, 720, 860, 340, 230][step] : [520, 480, 540, 540, 540][step]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(cur.mobileSubtitle, cur.mobileSubtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if step === 0 && !phone}
        <g opacity={phase === 0 ? 1 : 0} class="reveal">
          <text x="40" y="80" class="small strong">A1–A4 · {t('same 6-token beginning', '开头同为 6 个 token')}</text>
          <text x="380" y="80" class="small strong">B1–B4 · {t('same 6-token beginning', '开头同为 6 个 token')}</text>
          {#each Array.from({ length: N.ROUTE_REQUESTS_PER_GROUP }, (_, i) => i) as i}
            <rect x={40 + i * 80} y="94" width="70" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x={75 + i * 80} y="115" text-anchor="middle" class="small strong">A{i + 1}</text>
            <text x={75 + i * 80} y="136" text-anchor="middle" class="tiny">{N.ROUTE_LONG_DECODE} decode</text>
            <rect x={380 + i * 80} y="94" width="70" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x={415 + i * 80} y="115" text-anchor="middle" class="small strong">B{i + 1}</text>
            <text x={415 + i * 80} y="136" text-anchor="middle" class="tiny">{N.ROUTE_SHORT_DECODE} decode</text>
          {/each}
        </g>
        {#each [
          { x: 40, worker: 'worker 0', names: 'A1 · A2 · A3 · A4', each: N.ROUTE_LONG_DECODE, total: N.ROUTE_PREFIX_MAX_DECODE[0], show: 1 },
          { x: 380, worker: 'worker 1', names: 'B1 · B2 · B3 · B4', each: N.ROUTE_SHORT_DECODE, total: N.ROUTE_PREFIX_MAX_DECODE[1], show: 2 },
        ] as row}
          <g opacity={phase >= row.show ? 1 : 0} class="reveal" data-worker={row.worker}>
            <rect x={row.x} y="180" width="300" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x={row.x + 20} y="207" class="small strong">{row.worker}</text>
            <text x={row.x + 20} y="234" class="tiny">{row.names}</text>
            <text x={row.x + 20} y="263" class="result">{N.ROUTE_REQUESTS_PER_GROUP} × {row.each} = {row.total} decode</text>
            <rect x={row.x + 20} y="278" width={row.total * 7} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            {#if phase >= 3}
              <text x={row.x + 20} y="323" class="result">prefill = {N.ROUTE_SHARED_PREFIX_TOKENS} + {N.ROUTE_REQUESTS_PER_GROUP}×{N.ROUTE_UNIQUE_PROMPT_TOKENS} = {N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER}</text>
              <rect x={row.x + 20} y="338" width={N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER * 7} height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
            {/if}
          </g>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <rect x="40" y="378" width="640" height="82" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="360" y="408" text-anchor="middle" class="result">finish = max({N.ROUTE_PREFIX_MAX_DECODE[0]}, {N.ROUTE_PREFIX_MAX_DECODE[1]}) = {N.ROUTE_PREFIX_MAX_MAKESPAN}</text>
          <text x="360" y="438" text-anchor="middle" class="result">worker 1 idle = {N.ROUTE_PREFIX_MAX_MAKESPAN} − {N.ROUTE_PREFIX_MAX_DECODE[1]} = {N.ROUTE_PREFIX_MAX_IDLE}</text>
        </g>
        <rect x="130" y="466" width="12" height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="150" y="477" class="tiny">decode</text>
        <rect x="260" y="466" width="12" height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="280" y="477" class="tiny">prefill</text>
        <line x1="405" y1="472" x2="430" y2="472" stroke="var(--line)" stroke-dasharray="4 3" />
        <text x="440" y="477" class="tiny">idle</text>
      {:else if step === 0}
        <g opacity={phase === 0 ? 1 : 0} class="reveal">
          <text x="25" y="78" class="tiny strong">A1–A4 · {t('same beginning', '相同开头')}</text>
          <text x="25" y="158" class="tiny strong">B1–B4 · {t('same beginning', '相同开头')}</text>
          {#each Array.from({ length: N.ROUTE_REQUESTS_PER_GROUP }, (_, i) => i) as i}
            <rect x={25 + i * 65} y="90" width="58" height="48" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={54 + i * 65} y="109" text-anchor="middle" class="tiny strong">A{i + 1}</text>
            <text x={54 + i * 65} y="128" text-anchor="middle" class="tiny">{N.ROUTE_LONG_DECODE} decode</text>
            <rect x={25 + i * 65} y="170" width="58" height="48" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={54 + i * 65} y="189" text-anchor="middle" class="tiny strong">B{i + 1}</text>
            <text x={54 + i * 65} y="208" text-anchor="middle" class="tiny">{N.ROUTE_SHORT_DECODE} decode</text>
          {/each}
        </g>
        {#each [
          { y: 240, worker: 'worker 0', names: 'A1 · A2 · A3 · A4', each: N.ROUTE_LONG_DECODE, total: N.ROUTE_PREFIX_MAX_DECODE[0], show: 1 },
          { y: 415, worker: 'worker 1', names: 'B1 · B2 · B3 · B4', each: N.ROUTE_SHORT_DECODE, total: N.ROUTE_PREFIX_MAX_DECODE[1], show: 2 },
        ] as row}
          <g opacity={phase >= row.show ? 1 : 0} class="reveal" data-worker={row.worker}>
            <rect x="20" y={row.y} width="260" height="155" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="35" y={row.y + 25} class="small strong">{row.worker}</text>
            <text x="35" y={row.y + 49} class="tiny">{row.names}</text>
            <text x="35" y={row.y + 75} class="result">{N.ROUTE_REQUESTS_PER_GROUP} × {row.each} = {row.total} decode</text>
            <rect x="35" y={row.y + 86} width={row.total * 7} height="15" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            {#if phase >= 3}
              <text x="35" y={row.y + 125} class="result">prefill = {N.ROUTE_SHARED_PREFIX_TOKENS} + {N.ROUTE_REQUESTS_PER_GROUP}×{N.ROUTE_UNIQUE_PROMPT_TOKENS} = {N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER}</text>
              <rect x="35" y={row.y + 134} width={N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER * 7} height="14" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
            {/if}
          </g>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <rect x="20" y="600" width="260" height="80" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="630" text-anchor="middle" class="result">finish = max({N.ROUTE_PREFIX_MAX_DECODE[0]}, {N.ROUTE_PREFIX_MAX_DECODE[1]}) = {N.ROUTE_PREFIX_MAX_MAKESPAN}</text>
          <text x="150" y="658" text-anchor="middle" class="result">idle = {N.ROUTE_PREFIX_MAX_MAKESPAN} − {N.ROUTE_PREFIX_MAX_DECODE[1]} = {N.ROUTE_PREFIX_MAX_IDLE}</text>
        </g>
        <rect x="38" y="710" width="12" height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="56" y="721" class="tiny">decode</text>
        <rect x="128" y="710" width="12" height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="146" y="721" class="tiny">prefill</text>
        <line x1="220" y1="716" x2="240" y2="716" stroke="var(--line)" stroke-dasharray="4 3" />
        <text x="247" y="721" class="tiny">idle</text>
      {:else if step === 1 && !phone}
        <g opacity={phase >= 0 ? 1 : 0}>
          <rect x="40" y="78" width="640" height="64" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="360" y="103" text-anchor="middle" class="small strong">Step 1 · prefix maximum</text>
          <text x="360" y="128" text-anchor="middle" class="result">decode {N.ROUTE_PREFIX_MAX_DECODE[0]} vs {N.ROUTE_PREFIX_MAX_DECODE[1]} · prefill {N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER} + {N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER}</text>
        </g>
        {#each [
          { title: '1 of 3 · ROUTE REQUESTS', titleZh: '1/3 · 给请求选路', result: 'move A and B', resultZh: '移动 A 和 B', body: 'changes prefill + decode', bodyZh: '同时改变 prefill 和 decode' },
          { title: '2 of 3 · DELAY THE UPDATE', titleZh: '2/3 · 推迟权重更新', result: '1024 = 4 × 256', resultZh: '1024 = 4 × 256', body: 'smaller loss batches', bodyZh: '更小的 loss 批次' },
          { title: '3 of 3 · RESIZE THE GRAPH', titleZh: '3/3 · 扩大计算图', result: '12 → 17 positions', resultZh: '12 → 17 个位置', body: 'fits more, needs restart', bodyZh: '容量更大，但要重启' },
        ] as card, i}
          <g opacity={phase >= i + 1 ? 1 : 0} class="reveal" data-followup={i + 1}>
            <rect x={40 + i * 220} y="170" width="200" height="205" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={140 + i * 220} y="200" text-anchor="middle" class="tiny strong">{t(card.title, card.titleZh)}</text>
            <text x={140 + i * 220} y="242" text-anchor="middle" class="result">{t(card.result, card.resultZh)}</text>
            <text x={140 + i * 220} y="282" text-anchor="middle" class="small">{t(card.body, card.bodyZh)}</text>
            <text x={140 + i * 220} y="324" text-anchor="middle" class="tiny">{i === 0 ? t('where requests go', '请求去哪里') : i === 1 ? t('rollout still finishes first', '仍先完成 rollout') : t('how much the graph holds', '计算图能放多少')}</text>
          </g>
        {/each}
        <text x="360" y="425" text-anchor="middle" class="small">{t('blue = one follow-up for one cost', '蓝 = 针对一笔成本的一种选择')}</text>
      {:else if step === 1}
        <g>
          <rect x="20" y="76" width="260" height="82" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="103" text-anchor="middle" class="small strong">Step 1 · prefix maximum</text>
          <text x="150" y="130" text-anchor="middle" class="result">decode {N.ROUTE_PREFIX_MAX_DECODE[0]} vs {N.ROUTE_PREFIX_MAX_DECODE[1]} · prefill {N.ROUTE_PREFIX_MAX_PREFILL}</text>
        </g>
        {#each [
          { title: '1 of 3 · ROUTE REQUESTS', titleZh: '1/3 · 给请求选路', result: 'move A and B', resultZh: '移动 A 和 B', body: 'prefill + decode change', bodyZh: 'prefill 和 decode 都变' },
          { title: '2 of 3 · DELAY THE UPDATE', titleZh: '2/3 · 推迟权重更新', result: '1024 = 4 × 256', resultZh: '1024 = 4 × 256', body: 'rollout still finishes first', bodyZh: '仍先完成 rollout' },
          { title: '3 of 3 · RESIZE THE GRAPH', titleZh: '3/3 · 扩大计算图', result: '12 → 17 positions', resultZh: '12 → 17 个位置', body: 'fits more, needs restart', bodyZh: '容量更大，但要重启' },
        ] as card, i}
          <g opacity={phase >= i + 1 ? 1 : 0} class="reveal" data-followup={i + 1}>
            <rect x="20" y={180 + i * 155} width="260" height="140" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y={180 + i * 155 + 27} text-anchor="middle" class="tiny strong">{t(card.title, card.titleZh)}</text>
            <text x="150" y={180 + i * 155 + 62} text-anchor="middle" class="result">{t(card.result, card.resultZh)}</text>
            <text x="150" y={180 + i * 155 + 98} text-anchor="middle" class="small">{t(card.body, card.bodyZh)}</text>
          </g>
        {/each}
        <text x="150" y="675" text-anchor="middle" class="small">{t('blue = one follow-up', '蓝 = 一种后续选择')}</text>
      {:else if step === 2 && !phone}
        <g>
          <rect x="40" y="76" width="640" height="64" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="360" y="101" text-anchor="middle" class="small strong">{t('same eight requests', '同样八个请求')}</text>
          <text x="360" y="126" text-anchor="middle" class="tiny">A1–A4: {N.ROUTE_LONG_DECODE} decode · B1–B4: {N.ROUTE_SHORT_DECODE} · prefix {N.ROUTE_SHARED_PREFIX_TOKENS} · unique {N.ROUTE_UNIQUE_PROMPT_TOKENS}</text>
        </g>
        {#each [
          { title: 'PREFIX MAXIMUM', titleZh: 'PREFIX MAXIMUM', assignments: ['w0: A1 A2 A3 A4', 'w1: B1 B2 B3 B4'], decode: N.ROUTE_PREFIX_MAX_DECODE, prefillEach: N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER, prefill: N.ROUTE_PREFIX_MAX_PREFILL },
          { title: 'BALANCED ROUTING', titleZh: '均衡路由', assignments: ['w0: A1 A2 B1 B2', 'w1: A3 A4 B3 B4'], decode: N.ROUTE_BALANCED_DECODE, prefillEach: N.ROUTE_BALANCED_PREFILL_PER_WORKER, prefill: N.ROUTE_BALANCED_PREFILL },
        ] as panel, i}
          <g opacity={phase >= i + 1 ? 1 : 0} class="reveal" data-route-panel={i}>
            <rect x={40 + i * 340} y="160" width="300" height="240" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x={190 + i * 340} y="190" text-anchor="middle" class="small strong">{t(panel.title, panel.titleZh)}</text>
            <text x={60 + i * 340} y="220" class="tiny">{panel.assignments[0]}</text>
            <text x={60 + i * 340} y="243" class="tiny">{panel.assignments[1]}</text>
            <text x={60 + i * 340} y="277" class="result">decode = {panel.decode.join(' / ')}</text>
            {#each panel.decode as value, j}
              <rect x={60 + i * 340} y={290 + j * 28} width={value * 6} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            {/each}
            <text x={60 + i * 340} y="375" class="result">prefill = {panel.prefillEach} + {panel.prefillEach} = {panel.prefill}</text>
            <rect x={60 + i * 340} y="390" width={panel.prefill * 4.8} height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          </g>
        {/each}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x="40" y="415" width="640" height="62" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="360" y="453" text-anchor="middle" class="result">prefill {N.ROUTE_PREFIX_MAX_PREFILL} → {N.ROUTE_BALANCED_PREFILL} (+{N.ROUTE_PREFILL_ADDED}) · finish {N.ROUTE_PREFIX_MAX_MAKESPAN} → {N.ROUTE_BALANCED_MAKESPAN} (−{N.ROUTE_WAIT_SAVED})</text>
        </g>
        <rect x="230" y="485" width="12" height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="250" y="496" class="tiny">decode · 0–32</text>
        <rect x="390" y="485" width="12" height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="410" y="496" class="tiny">prefill · 0–40</text>
      {:else if step === 2}
        <g>
          <rect x="20" y="76" width="260" height="64" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="101" text-anchor="middle" class="small strong">A: {N.ROUTE_LONG_DECODE} each · B: {N.ROUTE_SHORT_DECODE} each</text>
          <text x="150" y="126" text-anchor="middle" class="tiny">prefix {N.ROUTE_SHARED_PREFIX_TOKENS} · unique {N.ROUTE_UNIQUE_PROMPT_TOKENS}</text>
        </g>
        {#each [
          { title: 'PREFIX MAXIMUM', titleZh: 'PREFIX MAXIMUM', assignments: ['w0: A1 A2 A3 A4', 'w1: B1 B2 B3 B4'], decode: N.ROUTE_PREFIX_MAX_DECODE, prefillEach: N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER, prefill: N.ROUTE_PREFIX_MAX_PREFILL },
          { title: 'BALANCED ROUTING', titleZh: '均衡路由', assignments: ['w0: A1 A2 B1 B2', 'w1: A3 A4 B3 B4'], decode: N.ROUTE_BALANCED_DECODE, prefillEach: N.ROUTE_BALANCED_PREFILL_PER_WORKER, prefill: N.ROUTE_BALANCED_PREFILL },
        ] as panel, i}
          {@const y = 160 + i * 260}
          <g opacity={phase >= i + 1 ? 1 : 0} class="reveal" data-route-panel={i}>
            <rect x="20" {y} width="260" height="240" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y={y + 27} text-anchor="middle" class="small strong">{t(panel.title, panel.titleZh)}</text>
            <text x="35" y={y + 52} class="tiny">{panel.assignments[0]}</text>
            <text x="35" y={y + 73} class="tiny">{panel.assignments[1]}</text>
            <text x="35" y={y + 103} class="result">decode = {panel.decode.join(' / ')}</text>
            {#each panel.decode as value, j}
              <rect x="35" y={y + 116 + j * 26} width={value * 6} height="16" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            {/each}
            <text x="35" y={y + 187} class="result">prefill = {panel.prefillEach}+{panel.prefillEach}={panel.prefill}</text>
            <rect x="35" y={y + 201} width={panel.prefill * 4.8} height="16" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          </g>
        {/each}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x="20" y="690" width="260" height="72" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="719" text-anchor="middle" class="result">prefill {N.ROUTE_PREFIX_MAX_PREFILL} → {N.ROUTE_BALANCED_PREFILL} (+{N.ROUTE_PREFILL_ADDED})</text>
          <text x="150" y="746" text-anchor="middle" class="result">finish {N.ROUTE_PREFIX_MAX_MAKESPAN} → {N.ROUTE_BALANCED_MAKESPAN} (−{N.ROUTE_WAIT_SAVED})</text>
        </g>
        <rect x="45" y="790" width="12" height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="63" y="801" class="tiny">decode · 0–32</text>
        <rect x="170" y="790" width="12" height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="188" y="801" class="tiny">prefill · 0–40</text>
      {:else if step === 3 && !phone}
        <g data-rollout="complete-records">
          <rect x="40" y="76" width="640" height="72" rx="12" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="360" y="103" text-anchor="middle" class="small strong">rollout · policy v0</text>
          <text x="360" y="132" text-anchor="middle" class="result">{phase >= 1 ? `${N.GRAD_TOTAL_REQUESTS.toLocaleString('en-US')} / ${N.GRAD_TOTAL_REQUESTS.toLocaleString('en-US')} complete · all trajectories ready` : `0 / ${N.GRAD_TOTAL_REQUESTS.toLocaleString('en-US')} complete · loss is waiting`}</text>
        </g>
        {#each Array.from({ length: N.GRAD_MICROBATCHES }, (_, i) => i) as i}
          <g class="reveal" data-microbatch={i + 1} data-microbatch-state={phase >= i + 2 ? 'added' : 'waiting'}>
            <rect x={40 + i * 160} y="160" width="145" height="84" rx="11" fill={phase >= i + 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i + 2 ? 'var(--fg)' : phase >= i + 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i + 2 ? 2.5 : 1} />
            <text x={112 + i * 160} y="185" text-anchor="middle" class="small strong">loss {i + 1}</text>
            <text x={112 + i * 160} y="210" text-anchor="middle" class="result">{N.GRAD_MICROBATCH_SIZE} records</text>
            {#if phase >= i + 2}<text x={112 + i * 160} y="234" text-anchor="middle" class="tiny">+ g{i + 1}</text>{/if}
          </g>
        {/each}
        <g data-training-state data-gradient={gradientAt(phase)} data-weights={phase >= 6 ? 'v1' : 'v0'}>
          <rect x="40" y="258" width="640" height="106" rx="12" fill="var(--bg)" stroke={phase >= 6 ? 'var(--gen)' : 'var(--line)'} />
          <rect x="60" y="276" width="12" height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="82" y="287" class="tiny strong">G · {t('accumulated gradient', '累积梯度')}</text>
          <text x="60" y="320" class="result">G = {gradientAt(phase)}</text>
          <rect x="430" y="276" width="12" height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="452" y="287" class="tiny strong">W · {t('model weights', '模型权重')}</text>
          <text x="452" y="320" class="result">{phase >= 6 ? 'v0 → v1' : 'v0'}</text>
          <text x="360" y="350" text-anchor="middle" class="tiny">{phase >= 6 ? t('G complete → update W once', 'G 已集齐 → W 更新一次') : t(`no weight update before all ${N.GRAD_MICROBATCHES} additions`, `${N.GRAD_MICROBATCHES} 次累加完成前，W 不更新`)}</text>
        </g>
        {#each [
          { title: 'loss batch', titleZh: 'loss 批次', result: `${N.GRAD_MICROBATCH_SIZE} records at a time`, resultZh: `每次 ${N.GRAD_MICROBATCH_SIZE} 条记录` },
          { title: 'rollout wait', titleZh: 'rollout 等待', result: `all ${N.GRAD_TOTAL_REQUESTS.toLocaleString('en-US')} before loss 1`, resultZh: `loss 1 前集齐 ${N.GRAD_TOTAL_REQUESTS} 条` },
          { title: 'switching cost', titleZh: '切换开销', result: 'possible · not timed', resultZh: '可能增加 · 未计时' },
        ] as card, i}
          <g opacity={phase >= 7 ? 1 : 0} class="reveal" data-cost-card={i}>
            <rect x={40 + i * 220} y="386" width="200" height="72" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x={140 + i * 220} y="414" text-anchor="middle" class="small strong">{t(card.title, card.titleZh)}</text>
            <text x={140 + i * 220} y="440" text-anchor="middle" class="result">{t(card.result, card.resultZh)}</text>
          </g>
        {/each}
        <rect x="220" y="500" width="12" height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="240" y="511" class="tiny">rollout + loss</text>
        <rect x="390" y="500" width="12" height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="410" y="511" class="tiny">one update</text>
      {:else if step === 3}
        <g data-rollout="complete-records">
          <rect x="20" y="58" width="260" height="42" rx="11" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="150" y="76" text-anchor="middle" class="tiny strong">rollout · policy v0</text>
          <text x="150" y="93" text-anchor="middle" class="result">{phase >= 1 ? `${N.GRAD_TOTAL_REQUESTS} / ${N.GRAD_TOTAL_REQUESTS} complete` : `0 / ${N.GRAD_TOTAL_REQUESTS} complete`}</text>
        </g>
        {#each Array.from({ length: N.GRAD_MICROBATCHES }, (_, i) => i) as i}
          <g class="reveal" data-microbatch={i + 1} data-microbatch-state={phase >= i + 2 ? 'added' : 'waiting'}>
            <rect x={20 + i * 67} y="110" width="60" height="54" rx="9" fill={phase >= i + 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i + 2 ? 'var(--fg)' : phase >= i + 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i + 2 ? 2.5 : 1} />
            <text x={50 + i * 67} y="127" text-anchor="middle" class="tiny strong">loss {i + 1}</text>
            <text x={50 + i * 67} y="143" text-anchor="middle" class="tiny">{N.GRAD_MICROBATCH_SIZE}</text>
            <text x={50 + i * 67} y="158" text-anchor="middle" class="result">{phase >= i + 2 ? `+ g${i + 1}` : t('waiting', '等待')}</text>
          </g>
        {/each}
        <g data-training-state data-gradient={gradientAt(phase)} data-weights={phase >= 6 ? 'v1' : 'v0'}>
          <rect x="20" y="174" width="260" height="82" rx="11" fill="var(--bg)" stroke={phase >= 6 ? 'var(--gen)' : 'var(--line)'} />
          <rect x="32" y="184" width="10" height="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="50" y="193" class="tiny strong">G · {t('accumulated gradient', '累积梯度')}</text>
          <text x="32" y="215" class="result">G = {gradientAt(phase)}</text>
          <rect x="32" y="225" width="10" height="10" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="50" y="234" class="tiny strong">W · {t('model weights', '模型权重')}</text>
          <text x="266" y="234" text-anchor="end" class="result">{phase >= 6 ? 'v0 → v1' : 'v0'}</text>
          <text x="150" y="250" text-anchor="middle" class="tiny">{phase >= 6 ? t('G complete → update once', 'G 已集齐 → 更新一次') : t(`${N.GRAD_MICROBATCHES} additions before W changes`, `${N.GRAD_MICROBATCHES} 次累加完成前，W 不更新`)}</text>
        </g>
        <g opacity={phase >= 7 ? 1 : 0} class="reveal" data-cost-card="compact">
          <rect x="20" y="264" width="260" height="48" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="282" text-anchor="middle" class="tiny">{t(`${N.GRAD_MICROBATCH_SIZE} at a time · all ${N.GRAD_TOTAL_REQUESTS.toLocaleString('en-US')} before loss 1`, `每批 ${N.GRAD_MICROBATCH_SIZE} 条 · loss 1 前集齐 ${N.GRAD_TOTAL_REQUESTS} 条`)}</text>
          <text x="150" y="302" text-anchor="middle" class="tiny">{t('switching cost · not timed', '切换开销 · 未计时')}</text>
        </g>
      {:else if step === 4 && !phone}
        <g data-context-old="12">
          <rect x="40" y="82" width="300" height="142" rx="12" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="190" y="110" text-anchor="middle" class="small strong">{t('server started · graph fixed', 'server 已启动 · 计算图已固定')}</text>
          <text x="190" y="139" text-anchor="middle" class="result">context length = {N.CONTEXT_INITIAL_CAP}</text>
          {#each Array.from({ length: N.CONTEXT_INITIAL_CAP }, (_, i) => i) as i}
            <rect x={62 + i * 21} y="160" width="17" height="24" rx="3" fill="var(--panel)" stroke="var(--line)" />
          {/each}
          <text x="190" y="207" text-anchor="middle" class="tiny">{t('12 positions available', '12 个可用位置')}</text>
        </g>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal" data-context-request="16">
          <rect x="380" y="82" width="300" height="142" rx="12" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="530" y="110" text-anchor="middle" class="small strong">{t('one request', '一个请求')}</text>
          <text x="530" y="139" text-anchor="middle" class="result">{N.CONTEXT_PROMPT_POSITIONS} prompt + {N.CONTEXT_ANSWER_POSITIONS} answer = {N.CONTEXT_REQUIRED_POSITIONS}</text>
          {#each Array.from({ length: N.CONTEXT_REQUIRED_POSITIONS }, (_, i) => i) as i}
            <rect x={400 + i * 16} y="160" width="13" height="24" rx="3" fill={phase >= 2 && i >= N.CONTEXT_INITIAL_CAP ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={phase >= 2 && i >= N.CONTEXT_INITIAL_CAP ? 'var(--eos)' : 'var(--accent)'} />
          {/each}
          <text x="530" y="207" text-anchor="middle" class="tiny">{phase >= 2 ? t(`${N.CONTEXT_REQUIRED_POSITIONS} > ${N.CONTEXT_INITIAL_CAP} · ${N.CONTEXT_REQUIRED_POSITIONS - N.CONTEXT_INITIAL_CAP} over`, `${N.CONTEXT_REQUIRED_POSITIONS} > ${N.CONTEXT_INITIAL_CAP} · 超 ${N.CONTEXT_REQUIRED_POSITIONS - N.CONTEXT_INITIAL_CAP} 格`) : t('16 positions requested', '需要 16 格')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal" data-restart="resize">
          <rect x="160" y="255" width="400" height="66" rx="12" fill="var(--eos-soft)" stroke="var(--eos)" />
          <text x="360" y="283" text-anchor="middle" class="small strong">{t('stop the old engine, then restart', '先停掉旧引擎，再重启')}</text>
          <text x="360" y="307" text-anchor="middle" class="result">{t(`new context length = ${N.CONTEXT_RESIZED_CAP}`, `新 context length = ${N.CONTEXT_RESIZED_CAP}`)}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal" data-context-new={N.CONTEXT_RESIZED_CAP} data-generation-bridge="client-resubmit" data-generation-state={phase >= 5 ? 'next-generated' : 'recomputed'}>
          <rect x="120" y="350" width="480" height="142" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="360" y="379" text-anchor="middle" class="small strong">{t('new graph · client resubmits', '新图 · 客户端重交')}</text>
          {#each Array.from({ length: N.CONTEXT_RESIZED_CAP }, (_, i) => i) as i}
            <rect data-context-position={i + 1} data-position-state={i < N.CONTEXT_REQUIRED_POSITIONS ? 'recomputed' : phase >= 5 ? 'generated' : 'free'} x={168 + i * 24} y="398" width="20" height="25" rx="3" fill={i < N.CONTEXT_REQUIRED_POSITIONS ? 'var(--accent-soft)' : phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={i < N.CONTEXT_REQUIRED_POSITIONS ? 'var(--accent)' : phase >= 5 ? 'var(--gen)' : 'var(--line)'} />
          {/each}
          <text x="360" y="450" text-anchor="middle" class="result">{phase >= 5 ? t(`${N.CONTEXT_REQUIRED_POSITIONS} recomputed + 1 new = ${N.CONTEXT_NEXT_POSITION} ≤ ${N.CONTEXT_RESIZED_CAP}`, `重算 ${N.CONTEXT_REQUIRED_POSITIONS} + 新生成 1 = ${N.CONTEXT_NEXT_POSITION} ≤ ${N.CONTEXT_RESIZED_CAP}`) : t(`${N.CONTEXT_PROMPT_POSITIONS} prompt + ${N.CONTEXT_ANSWER_POSITIONS} generated = ${N.CONTEXT_REQUIRED_POSITIONS} ≤ ${N.CONTEXT_RESIZED_CAP}`, `${N.CONTEXT_PROMPT_POSITIONS} 个 prompt + ${N.CONTEXT_ANSWER_POSITIONS} 个已生成 token = ${N.CONTEXT_REQUIRED_POSITIONS} ≤ ${N.CONTEXT_RESIZED_CAP}`)}</text>
          <text x="360" y="476" text-anchor="middle" class="small">{phase >= 5 ? t(`recompute ${N.CONTEXT_REQUIRED_POSITIONS} → generate token ${N.CONTEXT_NEXT_POSITION} · no engine state restored`, `重算 ${N.CONTEXT_REQUIRED_POSITIONS} 格 → 生成第 ${N.CONTEXT_NEXT_POSITION} 个 token · 不恢复引擎状态`) : t(`recompute all ${N.CONTEXT_REQUIRED_POSITIONS} · 1 free · no engine state restored`, `重算全部 ${N.CONTEXT_REQUIRED_POSITIONS} 格 · 空 1 格 · 不恢复引擎状态`)}</text>
        </g>
        <rect x="225" y="500" width="12" height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="245" y="511" class="tiny">{t('request positions', '请求位置')}</text>
        <rect x="405" y="500" width="12" height="12" fill="var(--eos-soft)" stroke="var(--eos)" />
        <text x="425" y="511" class="tiny">{t('overflow + restart', '超限 + 重启')}</text>
        {#if phase >= 5}
          <rect x="550" y="500" width="12" height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="570" y="511" class="tiny">{t('next token', '新 token')}</text>
        {/if}
      {:else if step === 4}
        <g opacity={phase < 4 ? 1 : 0} class="reveal">
          <g data-context-old="12">
            <rect x="20" y="65" width="125" height="70" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
            <text x="82" y="82" text-anchor="middle" class="small strong">{t('old graph', '旧图')}</text>
            <text x="82" y="100" text-anchor="middle" class="result">context = {N.CONTEXT_INITIAL_CAP}</text>
            {#each Array.from({ length: N.CONTEXT_INITIAL_CAP }, (_, i) => i) as i}
              <rect x={29 + i * 8} y="108" width="6" height="10" rx="1" fill="var(--panel)" stroke="var(--line)" />
            {/each}
            <text x="82" y="128" text-anchor="middle" class="tiny">{t('12 positions', '12 格')}</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal" data-context-request={N.CONTEXT_REQUIRED_POSITIONS}>
            <rect x="155" y="65" width="125" height="70" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
            <text x="217" y="82" text-anchor="middle" class="small strong">{t('one request', '一个请求')}</text>
            <text x="217" y="100" text-anchor="middle" class="result">{N.CONTEXT_PROMPT_POSITIONS} + {N.CONTEXT_ANSWER_POSITIONS} = {N.CONTEXT_REQUIRED_POSITIONS}</text>
            {#each Array.from({ length: N.CONTEXT_REQUIRED_POSITIONS }, (_, i) => i) as i}
              <rect x={163 + i * 6} y="108" width="5" height="10" rx="1" fill={phase >= 2 && i >= N.CONTEXT_INITIAL_CAP ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={phase >= 2 && i >= N.CONTEXT_INITIAL_CAP ? 'var(--eos)' : 'var(--accent)'} />
            {/each}
            <text x="217" y="128" text-anchor="middle" class="tiny">{phase >= 2 ? t(`${N.CONTEXT_REQUIRED_POSITIONS} > ${N.CONTEXT_INITIAL_CAP} · 4 over`, `超 ${N.CONTEXT_REQUIRED_POSITIONS - N.CONTEXT_INITIAL_CAP} 格`) : t('16 requested', '需要 16 格')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal" data-restart="resize">
            <rect x="35" y="148" width="230" height="42" rx="9" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="150" y="175" text-anchor="middle" class="small strong">{t(`restart · context = ${N.CONTEXT_RESIZED_CAP}`, `重启 · context = ${N.CONTEXT_RESIZED_CAP}`)}</text>
          </g>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x="150" y="72" text-anchor="middle" class="small strong">{t(`${N.CONTEXT_REQUIRED_POSITIONS} > ${N.CONTEXT_INITIAL_CAP} · 4 over → restart at ${N.CONTEXT_RESIZED_CAP}`, `${N.CONTEXT_REQUIRED_POSITIONS} > ${N.CONTEXT_INITIAL_CAP} · 超 4 格 → 以 ${N.CONTEXT_RESIZED_CAP} 格重启`)}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal" data-context-new={N.CONTEXT_RESIZED_CAP} data-generation-bridge="client-resubmit" data-generation-state={phase >= 5 ? 'next-generated' : 'recomputed'}>
          <rect x="20" y="86" width="260" height="104" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="104" text-anchor="middle" class="small strong">{t('client resubmits → new graph', '客户端重交 → 新图')}</text>
          {#each Array.from({ length: N.CONTEXT_RESIZED_CAP }, (_, i) => i) as i}
            <rect data-context-position={i + 1} data-position-state={i < N.CONTEXT_REQUIRED_POSITIONS ? 'recomputed' : phase >= 5 ? 'generated' : 'free'} x={46 + i * 13} y="113" width="11" height="14" rx="2" fill={i < N.CONTEXT_REQUIRED_POSITIONS ? 'var(--accent-soft)' : phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={i < N.CONTEXT_REQUIRED_POSITIONS ? 'var(--accent)' : phase >= 5 ? 'var(--gen)' : 'var(--line)'} />
          {/each}
          <text x="150" y="145" text-anchor="middle" class="result">{phase >= 5 ? `${N.CONTEXT_REQUIRED_POSITIONS} + 1 = ${N.CONTEXT_NEXT_POSITION} ≤ ${N.CONTEXT_RESIZED_CAP}` : `${N.CONTEXT_PROMPT_POSITIONS} + ${N.CONTEXT_ANSWER_POSITIONS} = ${N.CONTEXT_REQUIRED_POSITIONS} ≤ ${N.CONTEXT_RESIZED_CAP}`}</text>
          <text x="150" y="162" text-anchor="middle" class="small">{phase >= 5 ? t(`${N.CONTEXT_REQUIRED_POSITIONS} recomputed → token ${N.CONTEXT_NEXT_POSITION} generated`, `重算 ${N.CONTEXT_REQUIRED_POSITIONS} 格 → 生成第 ${N.CONTEXT_NEXT_POSITION} 个 token`) : t(`recompute all ${N.CONTEXT_REQUIRED_POSITIONS} · 1 free`, `重算全部 ${N.CONTEXT_REQUIRED_POSITIONS} 格 · 空 1 格`)}</text>
          <text x="150" y="179" text-anchor="middle" class="small">{t('no engine state restored', '不恢复引擎状态')}</text>
        </g>
        {#if phase >= 1}
          <rect x="10" y="192" width="10" height="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="26" y="201" class="tiny">{t('request', '请求')}</text>
        {/if}
        {#if phase >= 2}
          <rect x="80" y="192" width="10" height="10" fill="var(--eos-soft)" stroke="var(--eos)" />
          <text x="96" y="201" class="tiny">{t('overflow → restart', '超限 → 重启')}</text>
        {/if}
        {#if phase >= 5}
          <rect x="205" y="192" width="10" height="10" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="221" y="201" class="tiny">{t('next token', '新 token')}</text>
        {/if}
      {/if}
      {#if phone && cur.mobileFoot2}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="footnote">{t(cur.mobileFoot, cur.mobileFootZh)}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(cur.mobileFoot2, cur.mobileFoot2Zh)}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(cur.mobileFoot3, cur.mobileFoot3Zh)}</text>
      {:else if cur.foot2}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(cur.foot, cur.footZh)}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(cur.foot2, cur.foot2Zh)}</text>
      {:else}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11.7px; fill: var(--fg); }
  .footnote { font-size: 11.7px; }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 14px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 400ms; }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 11px; }
    .result { font-size: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
