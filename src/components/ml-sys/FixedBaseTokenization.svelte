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
  const T = N.AGENT_TOKENIZATION;
  const steps = [{
    caption: `This rollout adds ${T.totalTokens} tokens: ${T.assistantTokens} assistant and ${T.toolTokens} tool. Only the ${T.assistantTokens} assistant tokens enter loss.`,
    captionZh: `这次 rollout 新增 ${T.totalTokens} 个 token：${T.assistantTokens} 个来自 assistant，${T.toolTokens} 个来自 tool。只有 ${T.assistantTokens} 个 assistant token 参与 loss。`,
    title: 'Ten new tokens, but only seven train', titleZh: '新增 10 个 token，只有 7 个参与训练',
    mobileTitle: '10 new tokens · 7 enter loss', mobileTitleZh: '10 个新 token · 7 个参与 loss',
    foot: 'Constructed symbolic IDs · not output from a tokenizer run.', footZh: '构造的符号 ID · 未运行真实 tokenizer。',
    mobileFoot: 'Constructed IDs · no tokenizer run.', mobileFootZh: '构造 ID · 未运行 tokenizer。',
    phaseCount: 4, desktopH: 600, phoneH: 830,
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
  const fillFor = (mask: number | null) => mask === null ? 'var(--panel)' : mask === 1 ? 'var(--accent-soft)' : 'var(--gen-soft)';
  const strokeFor = (mask: number | null) => mask === null ? 'var(--line)' : mask === 1 ? 'var(--accent)' : 'var(--gen)';
</script>

{#snippet tokenRow(ids: string[], mask: (number | null)[], x: number, y: number, cellW: number, name: string)}
  {#each ids as id, i}
    <rect x={x + i * cellW} {y} width={cellW - 3} height="38" rx="5" fill={fillFor(mask[i])} stroke={strokeFor(mask[i])} />
    <text data-token-row={name} x={x + i * cellW + (cellW - 3) / 2} y={y + 25} text-anchor="middle" class="mono">{id}</text>
  {/each}
{/snippet}

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 30} y="60" class="label">{phone ? t('Messages keep their roles in the ID list.', 'ID 列表也要保留消息角色。') : t('Messages carry roles; the flattened ID list must keep them.', '消息带有角色；摊平成 ID 列表后仍要保留角色。')}</text>
        {#each [
          { role: 'assistant', ids: T.firstAssistant, mask: [1, 1, 1, 1, 1] },
          { role: 'tool', ids: T.tool, mask: [0, 0, 0] },
          { role: 'assistant', ids: T.followUp, mask: [1, 1] },
        ] as message, i}
          {@const x = phone ? 20 : 30 + i * 230}
          {@const y = phone ? 84 + i * 142 : 92}
          <rect {x} {y} width={phone ? 260 : 200} height={phone ? 122 : 150} rx="11" fill={i === 1 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={i === 1 ? 'var(--gen)' : 'var(--accent)'} />
          <text x={x + 14} y={y + 28} class="small strong">{message.role}</text>
          <text x={x + 14} y={y + 55} class="tiny">{t(`${message.ids.length} new tokens`, `${message.ids.length} 个新 token`)}</text>
          <text x={x + 14} y={y + 84} class="mono">{message.ids.join(' ')}</text>
          {#if !phone}<text x={x + 14} y={y + 116} class="tiny">{t(message.role === 'assistant' ? 'model wrote these' : 'tool returned these', message.role === 'assistant' ? '模型写出' : '工具返回')}</text>{/if}
        {/each}
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={phone ? 20 : 30} y={phone ? 526 : 306} class="small strong">{t('Flattened response IDs', '摊平后的 response ID')}</text>
          {@render tokenRow(T.response, Array(T.totalTokens).fill(null), phone ? 25 : 60, phone ? 544 : 326, phone ? 25 : 60, 'flat')}
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 20 : 30} y={phone ? 634 : 420} class="small strong">loss_mask</text>
          {@render tokenRow(T.response.map((_, i) => String(T.lossMask[i])), T.lossMask, phone ? 25 : 60, phone ? 652 : 440, phone ? 25 : 60, 'loss')}
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 746 : 532} text-anchor="middle" class="result">{T.assistantTokens} assistant → 1 · {T.toolTokens} tool → 0</text>
          <text x={W / 2} y={phone ? 786 : 564} text-anchor="middle" class="small strong">{t('Next: what can change IDs at a text join?', '下一步：文字接缝会怎样改变 ID？')}</text>
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .mono, .result { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .result { font-size: 15px; }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) { .footnote { font-size: 14px; } }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .mono { font-size: 10px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
