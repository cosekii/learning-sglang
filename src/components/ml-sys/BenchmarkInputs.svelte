<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { BENCH_INPUT_PLAN_MS, BENCH_REQUEST_IDS, BENCH_SGLANG_COMMIT, BENCH_X_INPUT_LENS, BENCH_X_INPUT_TOTAL, BENCH_X_OUTPUT_LENS, BENCH_X_OUTPUT_TOTAL, BENCH_X_PRE_SEND_TOTAL, BENCH_Y_INPUT_LENS, BENCH_Y_INPUT_TOTAL, BENCH_Y_OUTPUT_LENS, BENCH_Y_OUTPUT_TOTAL, BENCH_Y_PRE_SEND_TOTAL } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; zh: string };
  const L = (en: string, zh: string): Localized => ({ en, zh });
  type StepSpec = {
    caption: string; captionZh: string; title: string; titleZh: string; mobileTitle: string; mobileTitleZh: string;
    subtitle: Localized; footnote: Localized; note: Localized; actions: readonly Localized[]; desktopH: number; phoneH: number;
  };
  const steps: StepSpec[] = [{
    caption: `The same trace sends four requests. X carries ${BENCH_X_PRE_SEND_TOTAL} pre-send tokens; Y carries ${BENCH_Y_PRE_SEND_TOTAL}.`,
    captionZh: `同一 trace 发送四个请求。X 的发送前 token 账是 ${BENCH_X_PRE_SEND_TOTAL}，Y 是 ${BENCH_Y_PRE_SEND_TOTAL}。`,
    title: 'One arrival plan, two token bills', titleZh: '同一到达计划，两本 token 账',
    mobileTitle: 'Same trace, 74 or 96 tokens', mobileTitleZh: '同一 trace，74 或 96 个 token',
    subtitle: L('a dataset row holds prompt text and two lengths', '每行数据保存 prompt 文本和两个长度'),
    footnote: L('constructed rows · no tokenizer or server run', '构造数据行 · 未运行 tokenizer 或服务器'),
    note: L('Pre-send tokens = input + requested output, not time or memory.', '发送前 token = 输入 + 申请输出，不是时间或显存。'),
    desktopH: 600, phoneH: 650,
    actions: [
      L('Ch.38 fixes when the four requests start.', '第 38 章已经固定四个请求何时发送。'),
      L('Dataset X gives each request a different length pair.', '数据集 X 给每个请求一组不同长度。'),
      L('Dataset Y fixes every pair to input 16 and requested output 8.', '数据集 Y 把每组长度固定为输入 16、申请输出 8。'),
      L(`The pre-send totals are ${BENCH_X_PRE_SEND_TOTAL} and ${BENCH_Y_PRE_SEND_TOTAL}.`, `发送前 token 合计分别是 ${BENCH_X_PRE_SEND_TOTAL} 和 ${BENCH_Y_PRE_SEND_TOTAL}。`),
    ],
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
  const PHASE_MS = 1400, REST_MS = 3000;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].actions.length;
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
  const current = $derived(cur.actions[Math.min(phase, cur.actions.length - 1)]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const datasets = $derived([
    { id: 'X', inputs: BENCH_X_INPUT_LENS, outputs: BENCH_X_OUTPUT_LENS, inputTotal: BENCH_X_INPUT_TOTAL, outputTotal: BENCH_X_OUTPUT_TOTAL, total: BENCH_X_PRE_SEND_TOTAL, ratio: '0.5', color: 'var(--accent)' },
    { id: 'Y', inputs: BENCH_Y_INPUT_LENS, outputs: BENCH_Y_OUTPUT_LENS, inputTotal: BENCH_Y_INPUT_TOTAL, outputTotal: BENCH_Y_OUTPUT_TOTAL, total: BENCH_Y_PRE_SEND_TOTAL, ratio: '1', color: 'var(--gen)' },
  ]);
  const panel = (index: number) => phone
    ? { x: 12, y: 164 + index * 164, w: 276, h: 152 }
    : { x: 20 + index * 350, y: 170, w: 330, h: 280 };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.actions.length - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={10} />{/if}
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 14 : 20} y="56" class="label">{t(cur.subtitle.en, cur.subtitle.zh)}</text>
      <text x={phone ? 14 : 20} y="82" class="action">{t(current.en, current.zh)}</text>
      {#if step === 0}
        <rect x="20" y="98" width={W - 40} height="52" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="34" y="119" class="small">Ch.38 Step 3 · {t('same four successful requests', '同样四个成功请求')}</text>
        <text x="34" y="139" class="mono">trace = [{BENCH_INPUT_PLAN_MS.join(', ')}] ms</text>
        {#each datasets as dataset, i}
          {@const box = panel(i)}
          {@const populated = phase >= i + 1}
          <g data-dataset={dataset.id} data-populated={populated}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill="var(--panel)" stroke={populated ? dataset.color : 'var(--line)'} />
            <rect x={box.x + 14} y={box.y + 14} width="12" height="12" rx="2" fill={dataset.color} />
            <text x={box.x + 34} y={box.y + 25} class="boxtitle">DATASET {dataset.id} · range_ratio = {dataset.ratio}</text>
            {#if populated}
              {#each BENCH_REQUEST_IDS as id, j}
                <text x={box.x + 16} y={box.y + (phone ? 53 : 66) + j * (phone ? 18 : 34)} class="mono" data-length-row={id} in:fly={{ y: 6, duration: 300 }}>
                  {id} · {t('input', '输入')} {dataset.inputs[j]} + {t('requested', '申请')} {dataset.outputs[j]}
                </text>
              {/each}
              <text x={box.x + 16} y={box.y + (phone ? 126 : 222)} class="small">Σ input = {dataset.inputTotal} · Σ requested = {dataset.outputTotal}</text>
              {#if phase >= 3}
                <text x={box.x + 16} y={box.y + (phone ? 144 : 254)} class="total" data-pre-send-total={dataset.total}>Σ pre-send = {dataset.total} tokens</text>
              {/if}
            {/if}
          </g>
        {/each}
        {#if phase >= 3}
          <rect x="20" y={phone ? 500 : 478} width={W - 40} height={phone ? 82 : 62} rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y={phone ? 528 : 505} text-anchor="middle" class="total">{t('MAP · 1 lengths → 2 prompt text', '地图 · 1 长度 → 2 prompt 文本')}</text>
          <text x={W / 2} y={phone ? 555 : 530} text-anchor="middle" class="small">{t('3 selected rows → 4 reported output tokens', '3 入选数据行 → 4 返回的输出 token')}</text>
        {/if}
      {/if}
      <text x={W / 2} y={H - 34} text-anchor="middle" class="note">{t(cur.note.en, cur.note.zh)}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">SGLang {BENCH_SGLANG_COMMIT.slice(0, 7)} · {t(cur.footnote.en, cur.footnote.zh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  .note { font-size: 13px; fill: var(--fg); }
  @media (min-width: 601px) { .footnote { font-size: 12px; } }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small, .note { font-size: 11px; }
    .action, .boxtitle, .total { font-size: 11px; }
    .mono { font-size: 10px; }
  }
</style>
