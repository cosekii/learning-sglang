<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { OFF_POLICY_FIRST, STALENESS_AREAL_COMMIT } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; zh: string };
  type Tone = 'blue' | 'orange' | 'red' | 'grey';
  type Card = { id: string; title: Localized; lines: readonly Localized[]; chips?: readonly string[]; tone: Tone };
  type Frame = { action: Localized; cards: readonly Card[]; note?: Localized };
  type StepSpec = {
    caption: string; captionZh: string; title: string; titleZh: string; mobileTitle: string; mobileTitleZh: string;
    subtitle: Localized; footnote: Localized; kind: 'flow' | 'compare' | 'clip';
    desktopH: number; phoneH: number; cardH: number; phoneCardH: number; frames: readonly [Frame, ...Frame[]];
  };
  const L = (en: string, zh: string): Localized => ({ en, zh });
  const card = (id: string, title: Localized, tone: Tone, lines: readonly Localized[], chips: readonly string[] = []): Card => ({ id, title, tone, lines, chips });
  const first = OFF_POLICY_FIRST;
  const v0 = card('v0', L('v0 behavior · made token x', 'v0 behavior · 生成 token x'), 'grey', [
    L('rollout weights', 'rollout 权重'),
    L(`p_behave(x) = ${first.behaviorProb.toFixed(2)}`, `p_behave(x) = ${first.behaviorProb.toFixed(2)}`),
    L('the token came from these weights', 'token 由这版权重生成'),
  ], ['x']);
  const v1 = card('v1', L('v1 proximal · previous trainer', 'v1 proximal · 上一版训练权重'), 'orange', [
    L('last broadcast weights', '最近广播的权重'),
    L(`p_prox(x) = ${first.proximalProb.toFixed(2)}`, `p_prox(x) = ${first.proximalProb.toFixed(2)}`),
    L('the loss compares against these', 'loss 以这版权重为参照'),
  ], ['x']);
  const v2 = card('v2', L('v2 current · training now', 'v2 current · 当前训练权重'), 'blue', [
    L('training weights now', '当前训练权重'),
    L(`p_theta(x) = ${first.currentProb.toFixed(2)}`, `p_theta(x) = ${first.currentProb.toFixed(2)}`),
    L(`3 × behavior probability (${first.currentProb / first.behaviorProb} × ${first.behaviorProb})`, `behavior 概率的 3 倍（${first.currentProb / first.behaviorProb} × ${first.behaviorProb}）`),
  ], ['x']);

  const behaviorRatio = card('behavior-ratio', L('behavior correction · v1 ÷ v0', 'behavior 修正 · v1 ÷ v0'), 'orange', [
    L('where did this sample come from?', '样本来自哪版权重？'),
    L('w = p_prox(x) ÷ p_behave(x)', 'w = p_prox(x) ÷ p_behave(x)'),
    L(`w = ${first.proximalProb.toFixed(2)} ÷ ${first.behaviorProb.toFixed(2)} = ${first.behaviorWeight.toFixed(2)}`, `w = ${first.proximalProb.toFixed(2)} ÷ ${first.behaviorProb.toFixed(2)} = ${first.behaviorWeight.toFixed(2)}`),
    L('larger w gives this token more weight', 'w 越大，这个 token 的权重越大'),
  ], ['x']);
  const policyRatio = card('policy-ratio', L('current-policy ratio · v2 ÷ v1', 'current-policy 比率 · v2 ÷ v1'), 'blue', [
    L('how much did the score change?', '分数相对参照变了多少？'),
    L('r = p_theta(x) ÷ p_prox(x)', 'r = p_theta(x) ÷ p_prox(x)'),
    L(`r = ${first.currentProb.toFixed(2)} ÷ ${first.proximalProb.toFixed(2)} = ${first.ratio.toFixed(2)}`, `r = ${first.currentProb.toFixed(2)} ÷ ${first.proximalProb.toFixed(2)} = ${first.ratio.toFixed(2)}`),
    L('r = 1 would mean no change', 'r = 1 表示分数没有变化'),
  ], ['x']);
  const behaviorRatioDone = { ...behaviorRatio, chips: [`w = ${first.behaviorWeight.toFixed(2)}`, 'x'] };
  const policyRatioDone = { ...policyRatio, chips: [`r = ${first.ratio.toFixed(2)}`, 'x'] };

  const steps: StepSpec[] = [{
    caption: 'Ch. 36 trains a v0 token at v2. Three policy versions score it differently.',
    captionZh: '第 36 章用 v2 训练 v0 生成的 token。三个权重版本给出不同分数。',
    title: 'One token, three weight versions', titleZh: '一个 token，三版权重',
    mobileTitle: 'Three scores for token x', mobileTitleZh: 'token x 的三份分数',
    subtitle: L('policy = the weights that assign a token’s probability', 'policy = 给 token 概率的那版权重'),
    footnote: L('constructed decoupled-PPO token · same input x throughout', '构造的 decoupled-PPO token · 全程使用同一个输入 x'),
    kind: 'flow', desktopH: 480, phoneH: 650, cardH: 290, phoneCardH: 155,
    frames: [
      { action: L('v0 behavior generated token x with probability 0.25.', 'v0 behavior 以 0.25 的概率生成 token x。'), cards: [v0] },
      { action: L('v1 is the previous trainer weights: the loss’s reference.', 'v1 是上一版训练权重，也是 loss 的参照。'), cards: [v0, v1] },
      { action: L('v2 scores the same token during training.', 'v2 在训练时给同一个 token 打分。'), cards: [v0, v1, v2], note: L('The token and its reward stay fixed; only the scoring weights differ.', 'token 和 reward 不变，只有打分权重不同。') },
    ],
  }, {
    caption: 'Two ratios compare the same token under different weights. Neither ratio is a loss yet.',
    captionZh: '两组比率比较同一 token 在不同权重下的分数。它们还不是 loss。',
    title: 'Two ratios answer two questions', titleZh: '两组比率回答两个问题',
    mobileTitle: 'w = 2.00 · r = 1.50', mobileTitleZh: 'w = 2.00 · r = 1.50',
    subtitle: L('importance ratio = one policy’s probability ÷ another’s', 'importance ratio = 一版权重的概率 ÷ 另一版的概率'),
    footnote: L('default token mode · both probabilities come from Step 1', '默认 token 模式 · 两个概率都来自第 1 步'),
    kind: 'compare', desktopH: 480, phoneH: 590, cardH: 290, phoneCardH: 200,
    frames: [
      { action: L('First compare v1 with the v0 weights that produced x.', '先把 v1 与生成 x 的 v0 权重相比。'), cards: [behaviorRatio] },
      { action: L('Then compare v2 with the v1 reference.', '再把 v2 与 v1 参照权重相比。'), cards: [behaviorRatio, policyRatio] },
      { action: L('Name the outputs w and r; keep them separate.', '把两个结果记为 w 和 r，不要混用。'), cards: [behaviorRatioDone, policyRatioDone], note: L('Default importance_sampling_level=token: every token gets its own r.', '默认 importance_sampling_level=token：每个 token 各自计算 r。') },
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
  const PHASE_MS = 1500, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].frames.length;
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
  const current = $derived(cur.frames[Math.min(phase, cur.frames.length - 1)]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const top = $derived(cur.kind === 'clip' ? 170 : 100);
  const toneFill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : tone === 'red' ? 'var(--eos-soft)' : 'var(--panel)';
  const toneStroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : tone === 'red' ? 'var(--eos)' : 'var(--line)';
  const cardBox = (index: number, count: number) => {
    if (phone) return { x: 15, y: top + index * (cur.phoneCardH + 18), w: 270, h: cur.phoneCardH };
    const w = (680 - (count - 1) * 20) / count;
    return { x: 20 + index * (w + 20), y: top, w, h: cur.cardH };
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.frames.length - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && cur.frames.length > 1}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={12} />{/if}
      <text x={phone ? 15 : 20} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 15 : 20} y="54" class="label">{t(cur.subtitle.en, cur.subtitle.zh)}</text>
      {#key phase}<text x={phone ? 15 : 20} y="80" class="action" transition:fade={{ duration: 250 }}>{t(current.action.en, current.action.zh)}</text>{/key}
      {#each current.cards as item, i (item.id)}
        {@const box = cardBox(i, current.cards.length)}
        <g data-card={item.id} in:fly={{ y: 12, duration: 350 }}>
          <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill={toneFill(item.tone)} stroke={toneStroke(item.tone)} stroke-width="2" />
          <text x={box.x + 14} y={box.y + 28} class="boxtitle">{t(item.title.en, item.title.zh)}</text>
          {#each item.lines as line, j}
            <text x={box.x + 14} y={box.y + 58 + j * 25} class={j === 1 ? 'mono' : 'small'}>{t(line.en, line.zh)}</text>
          {/each}
          {#each item.chips ?? [] as chip, j}
            <rect x={box.x + 14 + j * 48} y={box.y + box.h - 43} width="38" height="27" rx="5" fill="var(--bg)" stroke={toneStroke(item.tone)} />
            <text x={box.x + 33 + j * 48} y={box.y + box.h - 24} text-anchor="middle" class="mono">{chip}</text>
          {/each}
        </g>
        {#if i < current.cards.length - 1}
          {#if phone}
            <text x="150" y={box.y + box.h + 14} text-anchor="middle" class="arrow">↓</text>
          {:else}
            {@const nextBox = cardBox(i + 1, current.cards.length)}
            <text x={(box.x + box.w + nextBox.x) / 2} y={box.y + box.h / 2} text-anchor="middle" class="arrow">→</text>
          {/if}
        {/if}
      {/each}
      {#if current.note}<text x={W / 2} y={H - 38} text-anchor="middle" class="small">{t(current.note.en, current.note.zh)}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">AReaL {STALENESS_AREAL_COMMIT.slice(0, 7)} · {t(cur.footnote.en, cur.footnote.zh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .arrow { font-size: 20px; fill: var(--muted); }
  @media (min-width: 601px) {
    .footnote, .boxtitle { font-size: 12px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .action { font-size: 11px; }
    .mono { font-size: 10px; }
  }
</style>
