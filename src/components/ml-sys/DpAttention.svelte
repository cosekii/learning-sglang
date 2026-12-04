<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DP_ATTENTION as D } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Four GPUs store the same four requests. Their KV cache uses 16 GB for 4 GB of history.',
    captionZh: '四张 GPU 保存同样四个请求。16 GB 只装着 4 GB 不同历史。',
    title: 'Four copies of the same history', titleZh: '同一段历史，保存四份',
    mobileTitle: 'The same history · four copies', mobileTitleZh: '同一段历史 · 四份',
    foot: 'Constructed 1 GB histories · enough independent history parts can be split instead.',
    footZh: '每个请求的 KV 是构造的 1 GB · 独立历史部分足够时可拆开。',
    mobileFoot: 'Enough history parts can split · constructed GB.', mobileFootZh: '历史部分足够时可拆开 · KV 为构造值。',
    phaseCount: 5, desktopH: 570, phoneH: 830,
  }, {
    caption: 'DP attention gives each GPU a different request. Its KV cache keeps only the history for that request.',
    captionZh: 'DP attention 让每卡负责不同请求。每卡只留自己请求的历史。',
    title: 'Different requests, different GPUs', titleZh: '不同请求，分给不同 GPU',
    mobileTitle: 'One request per GPU', mobileTitleZh: '每张 GPU 一个请求',
    foot: 'Initial PR1970 example · requests stay with their attention worker.',
    footZh: '初版 PR1970 构造例 · 请求留在自己的 attention worker。',
    mobileFoot: 'Initial example · no request migration.', mobileFootZh: '初版构造例 · 不迁移请求。',
    phaseCount: 5, desktopH: 650, phoneH: 1080,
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
  const PHASE_MS = 1100, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].phaseCount;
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
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const gpuPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 148 + Math.floor(rank / 2) * 244, w: 124, h: 216 }
    : { x: 25 + rank * 172, y: 158, w: 150, h: 254 };
  const dpPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 148 + Math.floor(rank / 2) * 410, w: 124, h: 380 }
    : { x: 25 + rank * 172, y: 158, w: 150, h: 380 };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 30} y={phone ? 54 : 58} class="label">{phone ? t('TP = split one layer · same batch on every GPU', 'TP = 分一层 · 同批请求到每卡') : t('TP = one layer split across GPUs · the same batch reaches every GPU', 'TP = 把同一层分给多张 GPU · 同一批请求到达每卡')}</text>
        <text x={phone ? 18 : 30} y={phone ? 78 : 82} class="small">{t('KV cache = saved attention history', 'KV cache = 保存的 attention 历史')}</text>
        <text x={phone ? 18 : 30} y={phone ? 102 : 106} class="small">{phone ? t('Shared compressed history · copied on every GPU', '一份共用压缩历史 · 复制到每卡') : t('This model has one shared compressed history per token · this TP setup copies it', '这个模型每个 token 共用一份压缩历史 · 这套 TP 设置把它复制')}</text>
        <text x={phone ? 18 : 30} y={phone ? 128 : 134} class="tiny"><tspan fill="var(--accent)">■</tspan> {t('stored KV copy', '保存的 KV 副本')}</text>
        <text data-physical-total x={phone ? 282 : 690} y={phone ? 128 : 134} text-anchor="end" class="tiny">{t('total KV', '实际 KV')} = {phase * D.worldSize * D.requestKvGb} GB</text>
        {#each D.requests as _, rank}
          {@const p = gpuPosition(rank)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 12} y={p.y + 27} class="small strong">GPU {rank}</text>
          <text data-gpu-count={rank} x={p.x + p.w - 12} y={p.y + 27} text-anchor="end" class="tiny">{phase} × 1 GB</text>
          {#each D.requests as request, i}
            {@const visible = phase >= i + 1}
            <rect data-kv-cell={`${rank}-${request}`} x={p.x + 12} y={p.y + 44 + i * (phone ? 39 : 45)} width={p.w - 24} height={phone ? 31 : 36} rx="6" fill={visible ? 'var(--accent-soft)' : 'var(--panel)'} stroke={visible ? 'var(--accent)' : 'var(--line)'} opacity={visible ? 1 : 0.35} />
            <text x={p.x + 22} y={p.y + (phone ? 66 : 68) + i * (phone ? 39 : 45)} class="tiny">{request} · {visible ? '1 GB' : '—'}</text>
          {/each}
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <rect x={phone ? 18 : 50} y={phone ? 650 : 438} width={phone ? 264 : 620} height={phone ? 112 : 78} rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 684 : 468} text-anchor="middle" class="result">4 × 1 GB × 4 = {D.baselinePhysicalKvGb} GB</text>
          <text x={W / 2} y={phone ? 714 : 496} text-anchor="middle" class="small">{t('requests × KV per request × copies = physical KV', '请求数 × 每请求 KV × 副本数 = 实际 KV')}</text>
          <text x={W / 2} y={phone ? 744 : 540} text-anchor="middle" class="result">{t(`only ${D.dpPhysicalKvGb} GB of different history`, `不同历史只有 ${D.dpPhysicalKvGb} GB`)}</text>
        </g>
      {/if}
      {#if step === 1}
        <text x={phone ? 18 : 30} y={phone ? 54 : 58} class="label">{phone ? t('DP attention = each GPU handles its own request', 'DP attention = 每卡处理自己的请求') : t('DP attention = each GPU runs attention for its own requests', 'DP attention = 每张 GPU 处理自己请求的 attention')}</text>
        <text x={phone ? 18 : 30} y={phone ? 82 : 86} class="small">{phone ? t('Four GPUs · one request each', '四张 GPU · 每卡一个请求') : t('Same four GPUs · one request per GPU in this example', '仍是四张 GPU · 本例每卡负责一个请求')}</text>
        <text x={phone ? 18 : 30} y={phone ? 110 : 114} class="tiny"><tspan fill="var(--accent)">■</tspan> {t('stored KV copy', '保存的 KV 副本')}</text>
        <text data-dp-total x={phone ? 282 : 690} y={phone ? 110 : 114} text-anchor="end" class="tiny">{t('DP total', 'DP 总量')} = {D.baselinePhysicalKvGb - phase * 3} GB</text>
        {#each D.requests as _, rank}
          {@const p = dpPosition(rank)}
          {@const assigned = phase >= rank + 1}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 12} y={p.y + 26} class="small strong">GPU {rank}</text>
          <text x={p.x + 12} y={p.y + 52} class="tiny strong">{t('TP · four copies', 'TP · 四份历史')}</text>
          {#each D.requests as request, i}
            <rect x={p.x + 12} y={p.y + 68 + i * 34} width={p.w - 24} height="27" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={p.x + 21} y={p.y + 87 + i * 34} class="tiny">{request} · 1 GB</text>
          {/each}
          <text x={p.x + 12} y={p.y + 216} class="tiny strong">{assigned ? t('DP · local owner', 'DP · 本地负责') : t('DP · not assigned yet', 'DP · 尚未分配')}</text>
          {#each D.requests as request, i}
            {@const own = i === rank}
            <rect data-dp-cell={`${rank}-${request}`} x={p.x + 12} y={p.y + 236 + i * 34} width={p.w - 24} height="27" rx="5" fill={assigned && own ? 'var(--accent-soft)' : assigned ? 'var(--panel)' : 'var(--accent-soft)'} stroke={assigned && own ? 'var(--accent)' : assigned ? 'var(--line)' : 'var(--accent)'} opacity={assigned && !own ? 0.45 : 1} />
            <text x={p.x + 21} y={p.y + 255 + i * 34} class="tiny">{request} · {assigned ? own ? '1 GB' : t('removed', '删除') : '1 GB'}</text>
          {/each}
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 988 : 576} text-anchor="middle" class="result">16 − 4 × 3 = {D.dpPhysicalKvGb} GB</text>
          <text x={W / 2} y={phone ? 1020 : 608} text-anchor="middle" class="small">{t('four requests × three extra copies removed', '四个请求 × 各删三份额外副本')}</text>
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 17px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) { .footnote { font-size: 12px; } }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
