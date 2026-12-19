<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { HIGGS_SAMPLE_RATE, HIGGS_FRAME_RATE, HIGGS_REAL_CODEBOOKS, HIGGS_FRAME_MS, HIGGS_SAMPLES_PER_FRAME, HIGGS_CODES_PER_SECOND, HIGGS_MINI_CODEBOOKS, HIGGS_MINI_FRAMES, HIGGS_RAW_CODES, HIGGS_BOC, HIGGS_EOC, HIGGS_DELAYED_ROWS, HIGGS_DELAYED_CODES, HIGGS_DELAYED_REAL_CELLS, HIGGS_DELAYED_BOC_CELLS, HIGGS_DELAYED_EOC_CELLS, HIGGS_CODEBOOK_VOCAB, HIGGS_FUSED_OFFSETS, HIGGS_FIRST_FUSED_IDS, HIGGS_TEACHING_VECTORS, HIGGS_TEACHING_EMBEDDING, HIGGS_HEAD_SCORE_SHAPE } from '../../omni/numbers';

  type Scene = 'media' | 'delay' | 'embedding';
  type Step = {
    scene: Scene;
    caption: string;
    captionZh: string;
    title: string;
    titleZh: string;
    phoneTitle: string;
    phoneTitleZh: string;
    phases: readonly string[];
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps: Step[] = [{
    scene: 'media',
    caption: 'Higgs writes 200 codes every second. Streaming must preserve each code’s time and codebook.',
    captionZh: 'Higgs 每秒写 200 个声音码。流式播放不能弄乱每个码的时间和所属码本。',
    title: '200 CODES EACH SECOND, IN EIGHT TABLES',
    titleZh: '每秒 200 个声音码，分在八张表',
    phoneTitle: '8 TABLES · 25 Hz',
    phoneTitleZh: '8 张表 · 25 Hz',
    phases: ['unit', 't0', 't1', 't2', 't3', 't4', 't5', 'question'],
  }, {
    scene: 'delay',
    caption: 'Delay starts codebook 1 one row late and codebook 2 two rows late. Six frames become eight rows.',
    captionZh: 'delay 让码本 1 晚一行、码本 2 晚两行。六帧因此变成八行。',
    title: 'DELAY · SIX FRAMES BECOME EIGHT ROWS',
    titleZh: 'DELAY · 六帧变成八行',
    phoneTitle: '6 → 8 ROWS',
    phoneTitleZh: '6 帧 → 8 行',
    phases: ['rule', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'recap'],
  }, {
    scene: 'embedding',
    caption: 'One shared code table turns three codes into one input. It also supplies scores for the next row.',
    captionZh: '把三个码查出的向量相加，得到一条输入。head 给下一行的候选码打分。',
    title: 'THREE CODES → ONE INPUT · ONE SHARED TABLE',
    titleZh: '三个码的向量相加 · 一张共享码表',
    phoneTitle: '3 CODES → 1 INPUT',
    phoneTitleZh: '3 个码 → 1 条输入',
    phases: ['row', 'cb0', 'cb1', 'cb2', 'sum', 'head', 'recap'],
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  let reducedMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_MS = 1200, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].phases.length;
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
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

  const finalPhase = $derived(cur.phases.length - 1);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? (cur.scene === 'embedding' ? 300 : 320) : 500);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const visibleFrameCount = $derived(Math.min(phase, HIGGS_MINI_FRAMES));
  const visibleCodeCount = $derived(visibleFrameCount * HIGGS_MINI_CODEBOOKS);
  const delayedRowCount = $derived(cur.scene === 'delay' ? Math.min(phase, HIGGS_DELAYED_ROWS) : 0);
  const delayedRealCount = $derived(HIGGS_DELAYED_CODES.slice(0, delayedRowCount).flat().filter((code) => code !== HIGGS_BOC && code !== HIGGS_EOC).length);
  const codeText = (code: number) => code === HIGGS_BOC ? 'B' : code === HIGGS_EOC ? 'E' : String(code);
  const fusedLookupCount = $derived(cur.scene === 'embedding' ? Math.min(phase, HIGGS_MINI_CODEBOOKS) : 0);
  const fusedInputReady = $derived(cur.scene === 'embedding' && phase >= 4);
  const headReady = $derived(cur.scene === 'embedding' && phase >= 5);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-visible-frame-count={visibleFrameCount} data-visible-code-count={visibleCodeCount} data-delayed-row-count={delayedRowCount} data-delayed-real-count={delayedRealCount} data-fused-lookup-count={fusedLookupCount} data-fused-input-ready={fusedInputReady} data-head-ready={headReady} data-hidden-vector={headReady ? '7,8' : 'waiting'}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'media'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">{t(phone ? 'codebook = choice table · code = row number' : 'codebook = a table of sound choices · a code = the chosen row number', phone ? '码本 = 声音选项表 · 声音码 = 行号' : '码本是一张声音选项表，声音码是所选那一行的编号')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">frame = {t('one time row across the codebooks', '同一时刻在所有码本里各占一行')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">{t(phone ? 'Real: 8 codebooks · 25 frames/s' : 'The real model has 8 codebooks and 25 frames each second.', phone ? '真实：8 个码本 · 25 帧/秒' : '真实模型有 8 个码本，每秒 25 帧。')}</text>

      <g data-media-unit>
        <rect x={phone ? 18 : 30} y={phone ? 82 : 116} width={phone ? 264 : 660} height={phone ? 54 : 74} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 104 : 144} class="code strong">{HIGGS_REAL_CODEBOOKS} × {HIGGS_FRAME_RATE} = {HIGGS_CODES_PER_SECOND} codes / second</text>
        <text x={phone ? 28 : 48} y={phone ? 130 : 170} class="code">{phone ? `${fmt(HIGGS_SAMPLE_RATE)} samples/s ÷${HIGGS_FRAME_RATE}/s =${fmt(HIGGS_SAMPLES_PER_FRAME)} samples/frame` : `${fmt(HIGGS_SAMPLE_RATE)} samples/s ÷ ${HIGGS_FRAME_RATE} frames/s = ${fmt(HIGGS_SAMPLES_PER_FRAME)} samples/frame`}</text>
      </g>

      <text x={phone ? 18 : 30} y={phone ? 150 : 216} class="small strong">{t(phone ? 'TEACHING GRID · 3, not real 8' : 'TEACHING GRID · 3 codebooks, not the real model’s 8', phone ? '教学网格 · 3 个码本，不是真实的 8 个' : '教学网格 · 3 个码本，不是真实模型的 8 个')}</text>
      <text x={phone ? 18 : 30} y={phone ? 166 : 238} class="small">N={HIGGS_MINI_CODEBOOKS}, T={HIGGS_MINI_FRAMES} · {phone ? t(`${visibleCodeCount} / 18 codes`, `${visibleCodeCount} / 18 个码`) : t('18 codes in six time rows', '六个时间行，共 18 个码')}</text>
      {#each Array(HIGGS_MINI_CODEBOOKS) as _, c}
        <text x={phone ? 93 + c * 62 : 265 + c * 130} y={phone ? 179 : 264} text-anchor="middle" class="tag">cb{c}</text>
      {/each}
      {#each HIGGS_RAW_CODES as row, r}
        <text x={phone ? 48 : 190} y={phone ? 196 + r * 14 : 290 + r * 27} text-anchor="end" class="tag">t{r}</text>
        {#each row as code, c}
          {@const shown = r < visibleFrameCount}
          <g data-raw-cell={`${r}-${c}`} opacity={shown ? 1 : 0.15}>
            <rect x={phone ? 66 + c * 62 : 210 + c * 130} y={phone ? 185 + r * 14 : 270 + r * 27} width={phone ? 54 : 110} height={phone ? 12 : 24} rx="4" fill="var(--accent-soft)" stroke={r === visibleFrameCount - 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={r === visibleFrameCount - 1 ? 2 : 1} />
            <text x={phone ? 93 + c * 62 : 265 + c * 130} y={phone ? 196 + r * 14 : 287 + r * 27} text-anchor="middle" class="code">{code}</text>
          </g>
        {/each}
      {/each}
      {#if !phone}<text x="30" y="444" class="code">visible: {visibleFrameCount} / {HIGGS_MINI_FRAMES} frames · {visibleCodeCount} / 18 codes</text>{/if}
      <text data-next-question="delay" x={W / 2} y={phone ? 292 : 470} text-anchor="middle" class="result" opacity={phase >= 7 ? 1 : 0}>{t(phone ? 'Which codebook writes first?' : 'All three codebooks share each time row. Which writes first?', phone ? '哪个码本先写？' : '三个码本共享每个时间行。哪个先写？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '40 ms per frame · no latency measured' : `${HIGGS_FRAME_MS} ms per frame · no latency or audio quality measured`, phone ? '每帧 40 ms · 未测延迟' : `每帧 ${HIGGS_FRAME_MS} ms · 未测延迟或音质`)}</text>
      {:else if cur.scene === 'delay'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">delay = {t(phone ? 'cb1 waits 1 row · cb2 waits 2' : 'codebook 1 starts one row late; codebook 2 starts two rows late', phone ? '码本 1 晚 1 行 · 码本 2 晚 2 行' : '码本 1 晚一行开始，码本 2 晚两行开始')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">B = BOC {t('start marker', '开始标记')} · E = EOC {t('end marker', '结束标记')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">{HIGGS_MINI_FRAMES} + {HIGGS_MINI_CODEBOOKS} − 1 = {HIGGS_DELAYED_ROWS} rows · {HIGGS_DELAYED_REAL_CELLS} real + {HIGGS_DELAYED_BOC_CELLS} B + {HIGGS_DELAYED_EOC_CELLS} E = 24</text>
      <text x={phone ? 18 : 40} y={phone ? 94 : 118} class="small strong">RAW · 6 × 3</text>
      <text x={phone ? 156 : 400} y={phone ? 94 : 118} class="small strong">DELAYED · {delayedRowCount} / {HIGGS_DELAYED_ROWS} ROWS</text>
      {#each Array(HIGGS_MINI_CODEBOOKS) as _, c}
        <text x={phone ? 33 + c * 34 : 76 + c * 82} y={phone ? 108 : 140} text-anchor="middle" class="tag">cb{c}</text>
        <text x={phone ? 174 + c * 40 : 436 + c * 82} y={phone ? 108 : 140} text-anchor="middle" class="tag">cb{c}</text>
      {/each}
      {#each HIGGS_RAW_CODES as row, r}
        {#each row as code, c}
          <rect x={phone ? 18 + c * 34 : 40 + c * 82} y={phone ? 118 + r * 18 : 150 + r * 28} width={phone ? 30 : 72} height={phone ? 16 : 24} rx="4" fill="var(--accent-soft)" stroke="var(--line)" />
          <text x={phone ? 33 + c * 34 : 76 + c * 82} y={phone ? 130 + r * 18 : 168 + r * 28} text-anchor="middle" class="code">{code}</text>
        {/each}
      {/each}
      <path d={phone ? 'M 126 190 H 144' : 'M 300 250 H 370'} stroke="var(--fg)" stroke-width="2" />
      <path d={phone ? 'M 138 184 L 146 190 L 138 196' : 'M 360 242 L 372 250 L 360 258'} stroke="var(--fg)" stroke-width="2" fill="none" />
      {#each HIGGS_DELAYED_CODES as row, r}
        {@const shown = r < delayedRowCount}
        {#each row as code, c}
          {@const special = code === HIGGS_BOC || code === HIGGS_EOC}
          <g data-delay-cell={`${r}-${c}`} opacity={shown ? 1 : 0.12}>
            <rect x={phone ? 156 + c * 40 : 400 + c * 82} y={phone ? 118 + r * 18 : 150 + r * 28} width={phone ? 36 : 72} height={phone ? 16 : 24} rx="4" fill={special ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={r === delayedRowCount - 1 ? 'var(--fg)' : 'var(--line)'} stroke-width={r === delayedRowCount - 1 ? 2 : 1} />
            <text x={phone ? 174 + c * 40 : 436 + c * 82} y={phone ? 130 + r * 18 : 168 + r * 28} text-anchor="middle" class="code">{codeText(code)}</text>
          </g>
        {/each}
      {/each}
      <rect x={phone ? 18 : 40} y={phone ? 274 : 410} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 58} y={phone ? 282 : 420} class="tag">{t('blue = real codes', '蓝 = 真实码')}</text>
      <rect x={phone ? 156 : 330} y={phone ? 274 : 410} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 171 : 348} y={phone ? 282 : 420} class="tag">{t('orange = B / E markers', '橙 = B / E 标记')}</text>
      <text data-next-question="embedding" x={W / 2} y={phone ? 296 : 462} text-anchor="middle" class="result" opacity={phase >= 9 ? 1 : 0}>{t(phone ? '3 codes → 1 input: how?' : 'One delayed row holds three codes. How do they become one input?', phone ? '3 个码的向量：怎样相加？' : '一个延迟行有三个码，查出的向量怎样相加？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'delay changes position, not values' : 'apply_delay_pattern shifts each codebook by its index', phone ? 'delay 只改位置，不改数值' : 'apply_delay_pattern 按码本序号移动每一列')}</text>
      {:else if cur.scene === 'embedding'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">code table = {t('stored vectors for every codebook entry', '为每个码本条目保存的向量')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">fused input = {t('add the three looked-up vectors', '把查到的三个向量相加')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">head = {t('last scoring layer · L = 1 row', '最后的打分层 · L = 1 行')}</text>
      <g data-delayed-input-row>
        <rect x={phone ? 18 : 30} y={phone ? 78 : 116} width={phone ? 264 : 660} height={phone ? 36 : 50} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 92 : 138} class="code">[1,B,B] = [1,{HIGGS_BOC},{HIGGS_BOC}] · D=2</text>
        <text x={phone ? 28 : 48} y={phone ? 108 : 160} class="code">offsets = {t('table starts', '表内起始行')} · [{HIGGS_FUSED_OFFSETS.join(', ')}]</text>
      </g>
      {#each HIGGS_FIRST_FUSED_IDS as id, c}
        {@const shown = c < fusedLookupCount}
        <g data-fused-lookup={c} opacity={shown ? 1 : 0.15}>
          <rect x={phone ? 18 + c * 90 : 30 + c * 230} y={phone ? 120 : 182} width={phone ? 84 : 200} height={phone ? 62 : 118} rx="7" fill="var(--bg)" stroke={c === fusedLookupCount - 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={c === fusedLookupCount - 1 ? 2 : 1} />
          <text x={phone ? 24 + c * 90 : 48 + c * 230} y={phone ? 134 : 206} class="small strong">{phone ? `cb${c}` : `cb${c} · ${c === 0 ? 1 : HIGGS_BOC} + ${HIGGS_FUSED_OFFSETS[c]}`}</text>
          {#if phone}
            <text x={24 + c * 90} y="148" class="code">{c === 0 ? 1 : HIGGS_BOC}+{HIGGS_FUSED_OFFSETS[c]}</text>
            <text x={24 + c * 90} y="162" class="code">= {id}</text>
            <text x={24 + c * 90} y="176" class="code orange">[{HIGGS_TEACHING_VECTORS[c].join(',')}]</text>
          {:else}
            <text x={48 + c * 230} y="236" class="code">id = {id}</text>
            <text x={48 + c * 230} y="268" class="code orange">E[{id}] = [{HIGGS_TEACHING_VECTORS[c].join(',')}]</text>
            <text x={48 + c * 230} y="290" class="tag">{t('constructed vector', '构造向量')}</text>
          {/if}
        </g>
      {/each}
      <g data-fused-sum opacity={fusedInputReady ? 1 : 0.15}>
        <rect x={phone ? 18 : 30} y={phone ? 188 : 320} width={phone ? 264 : 660} height={phone ? 38 : 64} rx="8" fill="var(--gen-soft)" stroke={fusedInputReady ? 'var(--gen)' : 'var(--line)'} />
        <text x={phone ? 28 : 48} y={phone ? 202 : 344} class="small strong">{t('SUM · one backbone input', '相加 · 一条 backbone 输入')}</text>
        <text x={phone ? 28 : 48} y={phone ? 220 : 370} class="code">[1,2]+[10,20]+[100,200] = [{HIGGS_TEACHING_EMBEDDING.join(',')}]</text>
      </g>
      <g data-fused-head opacity={headReady ? 1 : 0.15}>
        <rect x={phone ? 18 : 30} y={phone ? 232 : 400} width={phone ? 264 : 660} height={phone ? 46 : 56} rx="8" fill="var(--bg)" stroke={headReady ? 'var(--gen)' : 'var(--line)'} />
        {#if phone}
          <text x="28" y="244" class="small strong">backbone = {t('main model', '主模型')}</text>
          <text x="28" y="260" class="code">[111,222] → hidden [7,8]</text>
          <text x="28" y="276" class="code">head: hidden → scores [1,3,1026]</text>
        {:else}
          <text x="48" y="422" class="code">backbone = {t('main model', '主模型')} · [111,222] → hidden [7,8] ({t('constructed', '构造')})</text>
          <text x="48" y="444" class="code">head = {t('last scoring layer', '最后的打分层')} · hidden → scores [L,N,V]=[1,3,1026]</text>
        {/if}
      </g>
      {#if !phone}<text x="360" y="474" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('lookups → [111,222] → backbone → hidden [7,8] → head', '查表 → [111,222] → backbone → hidden [7,8] → head')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed vectors · shared input and head' : 'Constructed vectors · the modality embedding and head share this table', phone ? '构造向量 · 输入和 head 共享此表' : '构造向量 · modality embedding 和 head 共享这张表')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .tag { font-size: 13px; fill: var(--fg); }
  .footnote { font-size: 13px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 11px; }
    .tag { font-size: 11px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 4); }
  }
</style>
