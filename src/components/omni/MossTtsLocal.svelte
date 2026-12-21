<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { MOSS_PROMPT_ROWS, MOSS_PROMPT_SHAPE, MOSS_PROMPT_ROW_COUNT, MOSS_CHANNEL_COUNT, MOSS_CODEBOOK_COUNT, MOSS_AUDIO_PAD, MOSS_AUDIO_START, MOSS_PROMPT_CELL_COUNT, MOSS_EMBEDDING_LOOKUP_COUNT, MOSS_PAD_LOOKUP_COUNT, MOSS_HIDDEN_SIZE, MOSS_BACKBONE_INPUT_SHAPE, MOSS_BACKBONE_LAST_ROW_INDEX, MOSS_LOCAL_DECISION_COUNT } from '../../omni/numbers';

  type Scene = 'prompt' | 'embedding';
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
    scene: 'prompt',
    caption: 'Fake processing gives hello nine 13-channel rows. The last row starts audio; its other entries are pads.',
    captionZh: 'fake processor 把 hello 变成 9 行，每行 13 项。最后一行启动声音，其余 12 项都是 pad。',
    title: 'NINE ROWS, THIRTEEN INPUTS EACH',
    titleZh: '九行数据，每行十三项输入',
    phoneTitle: '9 ROWS × 13 INPUTS',
    phoneTitleZh: '9 行 × 13 项',
    phases: ['request', 'batch', 'rows-3', 'rows-6', 'rows-9', 'audio-start', 'strip', 'handoff', 'question'],
  }, {
    scene: 'embedding',
    caption: 'Thirteen embeddings sum into one 2,560-wide input. The backbone reads all nine rows and emits g_t.',
    captionZh: '13 份 embedding 相加，得到一条 2560 维输入。backbone 读取全部九行，给出 g_t。',
    title: 'THIRTEEN EMBEDDINGS → ONE BACKBONE INPUT',
    titleZh: '十三份向量加成一条 backbone 输入',
    phoneTitle: '13 LOOKUPS → 1 INPUT',
    phoneTitleZh: '13 次查表 → 1 条输入',
    phases: ['row', 'text', 'pads-4', 'pads-8', 'pads-12', 'sum', 'matrix', 'backbone', 'question'],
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
  const H = $derived(phone ? (cur.scene === 'embedding' ? 460 : 450) : 500);
  const visibleRows = $derived(phase < 2 ? 0 : phase === 2 ? 3 : phase === 3 ? 6 : MOSS_PROMPT_ROW_COUNT);
  const audioStartReady = $derived(phase >= 5);
  const batchStripped = $derived(phase >= 6);
  const handoffReady = $derived(phase >= 7);
  const promptShapeText = $derived(batchStripped ? `prompt_rows[${MOSS_PROMPT_ROW_COUNT},${MOSS_CHANNEL_COUNT}]` : `input_ids[${MOSS_PROMPT_SHAPE.join(',')}]`);
  const embeddingLookupCount = $derived(cur.scene !== 'embedding' ? 0 : phase === 0 ? 0 : phase === 1 ? 1 : phase === 2 ? 5 : phase === 3 ? 9 : MOSS_EMBEDDING_LOOKUP_COUNT);
  const embeddingPadCount = $derived(Math.max(0, embeddingLookupCount - 1));
  const embeddingSumReady = $derived(cur.scene === 'embedding' && phase >= 5);
  const backboneMatrixReady = $derived(cur.scene === 'embedding' && phase >= 6);
  const globalLatentReady = $derived(cur.scene === 'embedding' && phase >= 7);
  const embeddingStrips = Array.from({ length: MOSS_EMBEDDING_LOOKUP_COUNT }, (_, index) => index);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-prompt-rows={visibleRows} data-audio-start={audioStartReady} data-batch-stripped={batchStripped} data-handoff={handoffReady} data-embedding-lookups={embeddingLookupCount} data-embedding-pads={embeddingPadCount} data-embedding-sum={embeddingSumReady} data-backbone-matrix={backboneMatrixReady} data-global-latent={globalLatentReady}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'prompt'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 54} class="small">{t(phone ? 'constructed R · fake · no model run' : 'CONSTRUCTED REQUEST R · public fake processor · no model run', phone ? '构造 R · fake · 未运行模型' : '构造请求 R · 公开 fake processor · 未运行模型')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 76} class="small">{t(phone ? 'prepare → frames → sound → bytes' : 'Pipeline: preprocessing → tts_engine → vocoder → raw PCM', phone ? '准备 → 帧 → 声音 → 字节' : '路线：预处理 → 生成帧 → 解码声音 → 写字节')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 96} class="small">{t(phone ? 'code = row in a sound-choice table' : 'channel 0 = text/control · channels 1–12 = sound codes', phone ? '声音码 = 声音选项表的一行' : '第 0 项是文本／控制，第 1–12 项是声音码')}</text>

      <g data-request-r>
        <rect x={phone ? 18 : 30} y={phone ? 86 : 116} width={phone ? 116 : 160} height={phone ? 42 : 48} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === 0 ? 3 : 1} />
        <text x={phone ? 76 : 110} y={phone ? 113 : 146} text-anchor="middle" class="code strong">R: hello</text>
        <text x={phone ? 146 : 208} y={phone ? 113 : 146} class="small">→ preprocessing</text>
      </g>

      <g data-processor-output opacity={phase >= 1 ? 1 : 0.18}>
        <rect x={phone ? 18 : 30} y={phone ? 140 : 180} width={phone ? 264 : 660} height={phone ? 42 : 48} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 157 : 199} class="code">{phase >= 1 ? promptShapeText : t('waiting for R', '等待 R')}</text>
        <text x={phone ? 28 : 48} y={phone ? 174 : 218} class="small">{phase >= 1 ? t('len("hello") % 7 + 4 = 9 rows · 1 + 12 = 13 channels', 'len("hello") % 7 + 4 = 9 行 · 1 + 12 = 13 项') : t('The processor has not returned yet.', 'processor 还没有返回。')}</text>
      </g>

      {#if phase >= 2}
        <text x={phone ? 18 : 30} y={phone ? 198 : 250} class="small strong">{t(phone ? `${visibleRows} / 9 rows · text | 1024 × 12` : `${visibleRows} / 9 prompt rows · one text/control + 12 audio pads`, phone ? `${visibleRows} / 9 行 · 文本 | 1024 × 12` : `${visibleRows} / 9 个 prompt 行 · 1 个文本／控制 + 12 个声音 pad`)}</text>
        {#each MOSS_PROMPT_ROWS as row, r}
          {@const shown = r < visibleRows}
          {@const textValue = r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? MOSS_AUDIO_START : row[0]}
          <g data-prompt-row={r} opacity={shown ? 1 : 0.12}>
            <text x={phone ? 40 : 142} y={phone ? 218 + r * 18 : 277 + r * 18} text-anchor="end" class="tag">r{r}</text>
            {#if phone}
              <rect x="50" y={207 + r * 18} width={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 60 : 34} height="16" rx="3" fill={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen)' : 'var(--line)'} />
              <text x={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 80 : 67} y={219 + r * 18} text-anchor="middle" class="code">{textValue}</text>
              <rect x={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 116 : 90} y={207 + r * 18} width={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 142 : 168} height="16" rx="3" fill="var(--accent-soft)" stroke="var(--line)" />
              <text x={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 187 : 174} y={219 + r * 18} text-anchor="middle" class="code">{MOSS_AUDIO_PAD} × {MOSS_CODEBOOK_COUNT}</text>
            {:else}
              {#each row as value, c}
                <rect x={160 + c * 40} y={264 + r * 18} width="38" height="16" rx="3" fill={c === 0 && r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={c === 0 && r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen)' : 'var(--line)'} />
                <text x={179 + c * 40} y={277 + r * 18} text-anchor="middle" class="code">{c === 0 ? textValue : value}</text>
              {/each}
            {/if}
          </g>
        {/each}
      {/if}

      <g data-handoff-chain opacity={batchStripped ? 1 : 0.12}>
        <text data-strip-batch x={W / 2} y={phone ? 380 : 452} text-anchor="middle" class="result">input_ids[0] → prompt_rows[{MOSS_PROMPT_ROW_COUNT},{MOSS_CHANNEL_COUNT}]{handoffReady && !phone ? ` → tts_engine · ${MOSS_PROMPT_CELL_COUNT} cells` : ''}</text>
        {#if handoffReady && phone}
          <text data-handoff x={W / 2} y="398" text-anchor="middle" class="result">R: {MOSS_PROMPT_CELL_COUNT} cells → tts_engine</text>
        {/if}
      </g>
      <text x={W / 2} y={phone ? 420 : 470} text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0}>{t(phone ? '13 IDs → one backbone input?' : 'How do 13 IDs become one backbone input?', phone ? '13 个 ID 怎样变成一条 backbone 输入？' : '13 个 ID 怎样变成一条 backbone 输入？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'fake fixture · 9 × 13 = 117 cells' : 'Public fake fixture · 9 × 13 = 117 cells · no frame timing', phone ? '公开 fake fixture · 9 × 13 = 117 格' : '公开 fake fixture · 9 × 13 = 117 格 · 不含帧时长')}</text>
      {:else if cur.scene === 'embedding'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 54} class="small">{t(phone ? 'embedding = 2,560 numbers per ID' : 'embedding = the 2,560 numbers looked up for one ID', phone ? 'embedding = 每个 ID 对应的 2560 个数' : 'embedding = 每个 ID 查出的 2560 个数')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 76} class="small">{t(phone ? 'backbone = model reading all 9 rows' : 'backbone = the model that reads all nine input rows', phone ? 'backbone = 读取全部九行的模型' : 'backbone = 读取全部九行输入的模型')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 96} class="small">{t(phone ? 'g_t = last computed row for decisions' : 'g_t = the last computed row used by the next decisions', phone ? 'g_t = 供后续决策使用的最后计算行' : 'g_t = 供后续决策使用的最后计算行')}</text>

      <g data-embedding-row>
        <rect x={phone ? 18 : 30} y={phone ? 86 : 110} width={phone ? 264 : 660} height={phone ? 48 : 56} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 108 : 134} class="code">r{MOSS_BACKBONE_LAST_ROW_INDEX}: [{MOSS_AUDIO_START}, {MOSS_AUDIO_PAD} × {MOSS_PAD_LOOKUP_COUNT}]</text>
        <text x={phone ? 28 : 48} y={phone ? 128 : 156} class="small">{t('One text/control lookup + 12 audio lookups', '1 次文本／控制查表 + 12 次声音查表')}</text>
      </g>

      <g data-embedding-tables>
        <rect x={phone ? 18 : 30} y={phone ? 146 : 180} width={phone ? 264 : 660} height={phone ? 134 : 132} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 164 : 200} class="small strong">{t('13 tables · pad rows return zero', '13 张表 · pad 行返回零')}</text>
        <text x={phone ? 272 : 672} y={phone ? 164 : 200} text-anchor="end" class="code">lookups: {embeddingLookupCount} / {MOSS_EMBEDDING_LOOKUP_COUNT}</text>
        {#each embeddingStrips as index}
          {@const col = index < 7 ? 0 : 1}
          {@const row = index < 7 ? index : index - 7}
          {@const x = phone ? (col === 0 ? 28 : 156) : (col === 0 ? 48 : 386)}
          {@const y = (phone ? 180 : 206) + row * 14}
          <g data-embedding-lookup={index} opacity={index < embeddingLookupCount ? 1 : 0.14}>
            <rect x={x} y={y} width={phone ? 14 : 20} height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + (phone ? 20 : 28)} y={y + 8} class="code">{index === 0 ? 'T' : index - 1}</text>
            <rect x={x + (phone ? 34 : 48)} y={y} width={phone ? 82 : 250} height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <!-- The strip is the looked-up vector; its width is symbolic. -->
          </g>
        {/each}
      </g>

      <g data-embedding-sum-card opacity={embeddingSumReady ? 1 : 0.14}>
        <rect x={phone ? 18 : 30} y={phone ? 292 : 324} width={phone ? 264 : 660} height={phone ? 44 : 54} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 314 : 350} class="code">x{MOSS_BACKBONE_LAST_ROW_INDEX}[{MOSS_HIDDEN_SIZE}] = E_text({MOSS_AUDIO_START}) + 0 × {MOSS_PAD_LOOKUP_COUNT}</text>
        <rect x={phone ? 28 : 48} y={phone ? 324 : 360} width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 44 : 66} y={phone ? 333 : 370} class="tag">{t('blue = values computed for R', '蓝 = 为 R 算出的值')}</text>
      </g>

      <g data-backbone-card>
        <rect x={phone ? 18 : 30} y={phone ? 348 : 390} width={phone ? 264 : 660} height={phone ? 60 : 64} rx="8" fill="var(--bg)" stroke={globalLatentReady ? 'var(--accent)' : 'var(--line)'} stroke-width={globalLatentReady ? 2 : 1} />
        <text x={phone ? 28 : 48} y={phone ? 372 : 416} class="code" opacity={backboneMatrixReady ? 1 : 0.14}>x0…x8 → [{MOSS_BACKBONE_INPUT_SHAPE.join(',')}] → Qwen3 backbone</text>
        <text x={phone ? 28 : 48} y={phone ? 396 : 440} class="code strong" opacity={globalLatentReady ? 1 : 0.14}>last row r{MOSS_BACKBONE_LAST_ROW_INDEX} → g_t[{MOSS_HIDDEN_SIZE}]</text>
      </g>
      <text x={W / 2} y={phone ? 432 : 466} text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0}>{t(phone ? `g_t → ${MOSS_LOCAL_DECISION_COUNT} decisions?` : `How does g_t make ${MOSS_LOCAL_DECISION_COUNT} decisions?`, phone ? `g_t 怎样做出 ${MOSS_LOCAL_DECISION_COUNT} 个决策？` : `g_t 怎样做出 ${MOSS_LOCAL_DECISION_COUNT} 个决策？`)}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'source shapes · no activations' : 'Source shapes · no activation values or latency measured', phone ? '源码形状 · 无激活值' : '源码形状 · 未测激活值或延迟')}</text>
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
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .tag { font-size: 11px; fill: var(--fg); }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .tag { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 4); }
  }
</style>
