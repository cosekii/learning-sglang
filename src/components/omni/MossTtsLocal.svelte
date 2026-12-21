<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { MOSS_PROMPT_ROWS, MOSS_PROMPT_SHAPE, MOSS_PROMPT_ROW_COUNT, MOSS_CHANNEL_COUNT, MOSS_CODEBOOK_COUNT, MOSS_AUDIO_PAD, MOSS_AUDIO_START, MOSS_PROMPT_CELL_COUNT, MOSS_EMBEDDING_LOOKUP_COUNT, MOSS_PAD_LOOKUP_COUNT, MOSS_HIDDEN_SIZE, MOSS_BACKBONE_INPUT_SHAPE, MOSS_BACKBONE_LAST_ROW_INDEX, MOSS_LOCAL_DECISION_COUNT, MOSS_LOCAL_CALL_COUNT, MOSS_CONTINUE_TOKEN, MOSS_STOP_TOKEN, MOSS_CONSTRUCTED_CONTINUE_FRAMES, MOSS_AUDIO_CODES_SHAPE, MOSS_AR_CHUNKS, MOSS_PUBLIC_AR_CHUNKS, MOSS_VOCODER_TEST_CHUNKS, MOSS_VOCODER_PRODUCTION_CHUNKS, MOSS_PUBLIC_AR_FRAME_COUNT, MOSS_VOCODER_TEST_STEADY_FRAMES, MOSS_VOCODER_PRODUCTION_STEADY_FRAMES, MOSS_VOCODER_FIRST_TEST_FRAMES, MOSS_VOCODER_BATCH_SHAPE, MOSS_VOCODER_R_CODES, MOSS_VOCODER_S_CODES, MOSS_STEREO_CHANNELS, MOSS_PCM_STEREO, MOSS_PCM_MONO, MOSS_PCM_SCALED, MOSS_PCM_INT16, MOSS_PCM_HEX, MOSS_PCM_BYTES, MOSS_PCM_BYTE_LENGTH, MOSS_PCM_SAMPLE_RATE, MOSS_PCM_CHANNELS, MOSS_INT16_MAX } from '../../omni/numbers';

  type Scene = 'prompt' | 'embedding' | 'local' | 'chunks' | 'vocoder' | 'pcm';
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
    caption: 'A client needs sound bytes, but R starts as 117 IDs. Fake processing gives hello nine 13-channel rows; the last starts audio with 12 pads.',
    captionZh: '客户端要声音字节，R 起初只有 117 个 ID。fake processor 把 hello 变成 9 行 13 项；末行启动声音，其余 12 项是 pad。',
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
  }, {
    scene: 'local',
    caption: 'One g_t drives 12 local calls and 13 decisions. Continue emits a frame; stop discards its sampled row.',
    captionZh: '一个 g_t 驱动 12 次 local 调用和 13 次决策。continue 生成一帧，stop 丢弃采样行。',
    title: 'ONE LATENT, THIRTEEN DECISIONS',
    titleZh: '一条隐藏向量，十三次决策',
    phoneTitle: '12 CALLS · 13 DECISIONS',
    phoneTitleZh: '12 次调用 · 13 次决策',
    phases: ['hidden', 'text', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'continue', 'stop', 'compare'],
  }, {
    scene: 'chunks',
    caption: 'AR transport and vocoder decoding cut the same 23 frames differently. Their boundaries do not need to match.',
    captionZh: 'AR 传输和 vocoder 解码按不同边界切分同样的 23 帧，不需要对齐。',
    title: 'SAME 23 FRAMES, INDEPENDENT BOUNDARIES',
    titleZh: '同样 23 帧，各自独立切分',
    phoneTitle: '23 FRAMES · 2 CUTTERS',
    phoneTitleZh: '23 帧 · 两种切法',
    phases: ['rows', 'ar-first', 'ar-5', 'ar-10', 'ar-15', 'ar-20', 'ar-tail', 'seven-check', 'voc-initial', 'voc-steady', 'voc-tail', 'voc-default', 'compare'],
  }, {
    scene: 'vocoder',
    caption: 'The vocoder strips engine rows and stacks two slots into [12,2,5].',
    captionZh: 'vocoder 去掉 engine 行的控制列，把两个 slot 叠成 [12,2,5]。',
    title: 'TWO SLOTS → [12,2,5]',
    titleZh: '两个 slot → [12,2,5]',
    phoneTitle: '[12,5] × 2 → [12,2,5]',
    phoneTitleZh: '[12,5] × 2 → [12,2,5]',
    phases: ['rows', 'strip', 'slot-r', 'slot-s', 'stack', 'decode', 'waveform'],
  }, {
    scene: 'pcm',
    caption: 'The response averages stereo to mono, then truncates 0.5 × 32,767 to 16,383. The client gets eight raw PCM bytes.',
    captionZh: '响应先把立体声平均成单声道，再把 0.5 × 32,767 截断为 16,383。客户端得到 8 字节 raw PCM。',
    title: 'STEREO FLOATS → MONO INT16 → RAW PCM',
    titleZh: '立体声浮点数 → 单声道 int16 → raw PCM',
    phoneTitle: '0.5 → 16383 → ff 3f',
    phoneTitleZh: '0.5 → 16383 → ff 3f',
    phases: ['stereo', 'mono', 'scale', 'int16', 'bytes', 'recap', 'question'],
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
  const H = $derived(phone ? (cur.scene === 'prompt' || cur.scene === 'embedding' || cur.scene === 'local' || cur.scene === 'pcm' ? 300 : cur.scene === 'chunks' ? 292 : 296) : 500);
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
  const localPositions = Array.from({ length: MOSS_LOCAL_CALL_COUNT }, (_, index) => index);
  const localCallCount = $derived(cur.scene !== 'local' ? 0 : phase <= 1 ? phase : Math.min(phase - 1, MOSS_LOCAL_CALL_COUNT));
  const decisionCount = $derived(cur.scene !== 'local' ? 0 : Math.min(phase, MOSS_LOCAL_DECISION_COUNT));
  const continueReady = $derived(cur.scene === 'local' && phase >= 14);
  const stopReady = $derived(cur.scene === 'local' && phase >= 15);
  const compareReady = $derived(cur.scene === 'local' && phase >= 16);
  const continueFrameCount = $derived(compareReady ? MOSS_CONSTRUCTED_CONTINUE_FRAMES : continueReady ? 1 : 0);
  const localPositionX = (index: number) => phone ? 18 + (index % 6) * 44 : 66 + index * 51;
  const localPositionY = (index: number) => phone ? (index < 6 ? 112 : 208) : 130;
  const localDecisionY = (index: number) => phone ? (index < 6 ? 170 : 238) : 208;
  const frameIndexes = Array.from({ length: MOSS_CONSTRUCTED_CONTINUE_FRAMES }, (_, index) => index);
  const arSentFrames = $derived(cur.scene !== 'chunks' ? 0 : MOSS_AR_CHUNKS.slice(0, Math.min(phase, MOSS_AR_CHUNKS.length)).reduce((sum, size) => sum + size, 0));
  const arVisibleChunks = $derived(cur.scene !== 'chunks' ? 0 : Math.min(phase, MOSS_AR_CHUNKS.length));
  const vocoderSentFrames = $derived(cur.scene !== 'chunks' || phase < 8 ? 0 : phase === 8 ? 5 : phase === 9 ? 15 : MOSS_CONSTRUCTED_CONTINUE_FRAMES);
  const vocoderVisibleChunks = $derived(cur.scene !== 'chunks' || phase < 8 ? 0 : Math.min(phase - 7, MOSS_VOCODER_TEST_CHUNKS.length));
  const publicSevenReady = $derived(cur.scene === 'chunks' && phase >= 7);
  const productionChunksReady = $derived(cur.scene === 'chunks' && phase >= 11);
  const chunkCompareReady = $derived(cur.scene === 'chunks' && phase >= 12);
  const withOffsets = (sizes: readonly number[]) => {
    let start = 0;
    return sizes.map((size, index) => {
      const current = { size, index, start };
      start += size;
      return current;
    });
  };
  const arLayout = withOffsets(MOSS_AR_CHUNKS);
  const vocoderTestLayout = withOffsets(MOSS_VOCODER_TEST_CHUNKS);
  const vocoderProductionLayout = withOffsets(MOSS_VOCODER_PRODUCTION_CHUNKS);
  const frameX = (index: number) => phone ? 70 + index * 9 : 150 + index * 23.5;
  const chunkX = (start: number) => phone ? 70 + start * 9 : 150 + start * 23.5;
  const chunkWidth = (size: number) => phone ? size * 9 : size * 23.5;
  const vocoderStripReady = $derived(cur.scene === 'vocoder' && phase >= 1);
  const vocoderSlotRReady = $derived(cur.scene === 'vocoder' && phase >= 2);
  const vocoderSlotSReady = $derived(cur.scene === 'vocoder' && phase >= 3);
  const vocoderBatchReady = $derived(cur.scene === 'vocoder' && phase >= 4);
  const vocoderDecodeReady = $derived(cur.scene === 'vocoder' && phase >= 5);
  const vocoderWaveformReady = $derived(cur.scene === 'vocoder' && phase >= 6);
  const pcmStage = $derived(cur.scene !== 'pcm' ? 'not-applicable' : cur.phases[phase]);
  const pcmRecapReady = $derived(cur.scene === 'pcm' && phase >= 5);
  const durationQuestionReady = $derived(cur.scene === 'pcm' && phase >= 6);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-prompt-rows={visibleRows} data-audio-start={audioStartReady} data-batch-stripped={batchStripped} data-handoff={handoffReady} data-embedding-lookups={embeddingLookupCount} data-embedding-pads={embeddingPadCount} data-embedding-sum={embeddingSumReady} data-backbone-matrix={backboneMatrixReady} data-global-latent={globalLatentReady} data-local-calls={localCallCount} data-decisions={decisionCount} data-continue-frames={continueFrameCount} data-stop-discarded={stopReady} data-audio-code-shape={compareReady ? MOSS_AUDIO_CODES_SHAPE.join(',') : 'pending'} data-ar-sent-frames={arSentFrames} data-ar-visible-chunks={arVisibleChunks} data-vocoder-sent-frames={vocoderSentFrames} data-vocoder-visible-chunks={vocoderVisibleChunks} data-public-seven={publicSevenReady} data-production-chunks={productionChunksReady} data-chunk-compare={chunkCompareReady} data-vocoder-strip={vocoderStripReady} data-vocoder-slot-r={vocoderSlotRReady} data-vocoder-slot-s={vocoderSlotSReady} data-vocoder-batch-shape={vocoderBatchReady ? MOSS_VOCODER_BATCH_SHAPE.join(',') : 'pending'} data-vocoder-decode={vocoderDecodeReady} data-vocoder-waveform={vocoderWaveformReady} data-pcm-stage={pcmStage} data-pcm-recap={pcmRecapReady} data-duration-question={durationQuestionReady}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'prompt'}
      {#if phone}
      <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      <text x="18" y="34" class="small">{t('channel = input slot · code = sound-table row', '通道 = 输入位置 · 声音码 = 声音表行号')}</text>
      <text x="18" y="50" class="small">{t('0=text/control · 1–12=sound codes · pad=empty', '0=文本／控制 · 1–12=声音码 · pad=空位')}</text>
      <text x="18" y="66" class="small">preprocessing → tts_engine → vocoder → raw PCM</text>
      <g data-request-r>
        <rect x="18" y="76" width="264" height="26" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === 0 ? 3 : 1} />
        <text x="28" y="94" class="code strong">constructed R: hello → fake</text>
      </g>
      <g data-processor-output opacity={phase >= 1 ? 1 : 0.18}>
        <rect x="18" y="106" width="264" height="36" rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="121" class="code">{phase >= 1 ? promptShapeText : t('waiting for R', '等待 R')}</text>
        <text x="28" y="136" class="small">{phase >= 1 ? t('len("hello") % 7 + 4 = 9 rows · 1 + 12 = 13 channels', 'len("hello") % 7 + 4 = 9 行 · 1 + 12 = 13 项') : t('The processor has not returned yet.', 'processor 还没有返回。')}</text>
      </g>
      {#if phase >= 2}
        <text x="18" y="154" class="small strong">{t(`${visibleRows} / 9 rows · text | 1024 × 12`, `${visibleRows} / 9 行 · 文本 | 1024 × 12`)}</text>
        {#each MOSS_PROMPT_ROWS as row, r}
          {@const shown = r < visibleRows}
          {@const textValue = r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? `8→${MOSS_AUDIO_START}` : r}
          {@const x = r < 5 ? 18 : 156}
          {@const y = 170 + (r % 5) * 17}
          <g data-prompt-row={r} opacity={shown ? 1 : 0.12}>
            <rect x={x} y={y - 12} width="126" height="15" rx="3" fill={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen)' : 'var(--line)'} />
            <text x={x + 5} y={y} class="code">r{r}: {textValue} | {MOSS_AUDIO_PAD}×12</text>
          </g>
        {/each}
      {/if}
      <g data-handoff-chain opacity={batchStripped ? 1 : 0.12}>
        <text data-strip-batch x="150" y="254" text-anchor="middle" class="code">{handoffReady ? `input_ids[0] → [9,13] · ${MOSS_PROMPT_CELL_COUNT} cells → tts_engine` : `input_ids[0] → prompt_rows[${MOSS_PROMPT_ROW_COUNT},${MOSS_CHANNEL_COUNT}]`}</text>
      </g>
      <text x="150" y="272" text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0}>{t('13 IDs → one backbone input?', '13 个 ID 怎样变成一条 backbone 输入？')}</text>
      <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('fake fixture · no model run · 117 cells', '公开 fake fixture · 未运行模型 · 117 格')}</text>
      {:else}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 54} class="small">{t(phone ? 'constructed R · fake · no model run' : 'CONSTRUCTED REQUEST R · public fake processor · no model run', phone ? '构造 R · fake · 未运行模型' : '构造请求 R · 公开 fake processor · 未运行模型')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 76} class="small">{t(phone ? 'prepare → frames → sound → bytes' : 'Pipeline: preprocessing → tts_engine → vocoder → raw PCM', phone ? '准备 → 帧 → 声音 → 字节' : '路线：预处理 → 生成帧 → 解码声音 → 写字节')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 96} class="small">{t(phone ? 'code = row in a sound-choice table' : 'channel 0 = text/control · channels 1–12 = sound codes · pad = empty audio slot', phone ? '声音码 = 声音选项表的一行' : '第 0 项是文本／控制，第 1–12 项是声音码；pad 是空的声音位')}</text>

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
          {@const textValue = r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? `8→${MOSS_AUDIO_START}` : r}
          <g data-prompt-row={r} opacity={shown ? 1 : 0.12}>
            <text x={r === MOSS_PROMPT_ROW_COUNT - 1 ? 130 : 142} y={277 + r * 18} text-anchor="end" class="tag">r{r}</text>
            {#if phone}
              <rect x="50" y={207 + r * 18} width={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 60 : 34} height="16" rx="3" fill={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen)' : 'var(--line)'} />
              <text x={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 80 : 67} y={219 + r * 18} text-anchor="middle" class="code">{textValue}</text>
              <rect x={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 116 : 90} y={207 + r * 18} width={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 142 : 168} height="16" rx="3" fill="var(--accent-soft)" stroke="var(--line)" />
              <text x={r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 187 : 174} y={219 + r * 18} text-anchor="middle" class="code">{MOSS_AUDIO_PAD} × {MOSS_CODEBOOK_COUNT}</text>
            {:else}
              {#each row as value, c}
                <rect x={c === 0 && r === MOSS_PROMPT_ROW_COUNT - 1 ? 138 : 160 + c * 40} y={264 + r * 18} width={c === 0 && r === MOSS_PROMPT_ROW_COUNT - 1 ? 60 : 38} height="16" rx="3" fill={c === 0 && r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={c === 0 && r === MOSS_PROMPT_ROW_COUNT - 1 && audioStartReady ? 'var(--gen)' : 'var(--line)'} />
                <text x={c === 0 && r === MOSS_PROMPT_ROW_COUNT - 1 ? 168 : 179 + c * 40} y={277 + r * 18} text-anchor="middle" class="code">{c === 0 ? textValue : value}</text>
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
      {/if}
      {:else if cur.scene === 'embedding'}
      {#if phone}
      <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      <text x="18" y="34" class="small">{t('embedding = 2,560 numbers per ID', 'embedding = 每个 ID 对应的 2560 个数')}</text>
      <text x="18" y="50" class="small">{t('backbone = model reading all 9 rows', 'backbone = 读取全部九行的模型')}</text>
      <text x="18" y="66" class="small">{t('g_t = last computed row for decisions', 'g_t = 供后续决策使用的最后计算行')}</text>
      <g data-embedding-row>
        <rect x="18" y="74" width="264" height="34" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="28" y="90" class="code">r{MOSS_BACKBONE_LAST_ROW_INDEX}: [{MOSS_AUDIO_START}, {MOSS_AUDIO_PAD} × {MOSS_PAD_LOOKUP_COUNT}]</text>
        <text x="28" y="106" class="small">{t('1 text/control lookup + 12 audio lookups', '1 次文本／控制查表 + 12 次声音查表')}</text>
      </g>
      <g data-embedding-tables>
        <rect x="18" y="114" width="264" height="52" rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="128" class="small strong">{t('13 tables · pad = zero', '13 张表 · pad = 零')}</text>
        <text x="272" y="128" text-anchor="end" class="code">{embeddingLookupCount} / {MOSS_EMBEDDING_LOOKUP_COUNT}</text>
        {#each embeddingStrips as index}
          {@const col = index % 7}
          {@const row = Math.floor(index / 7)}
          {@const x = 28 + col * 36}
          {@const y = 136 + row * 16}
          <g data-embedding-lookup={index} opacity={index < embeddingLookupCount ? 1 : 0.14}>
            <rect x={x} y={y} width="30" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 15} y={y + 10} text-anchor="middle" class="code">{index === 0 ? 'T' : index - 1}</text>
          </g>
        {/each}
      </g>
      <g data-embedding-sum-card opacity={embeddingSumReady ? 1 : 0.14}>
        <rect x="18" y="172" width="264" height="38" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="28" y="190" class="code">{embeddingSumReady ? `x${MOSS_BACKBONE_LAST_ROW_INDEX}[${MOSS_HIDDEN_SIZE}] = E_text(${MOSS_AUDIO_START}) + 0 × ${MOSS_PAD_LOOKUP_COUNT}` : '13 lookup vectors → sum pending'}</text>
        <rect x="28" y="198" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="44" y="207" class="tag">{t('blue = values computed for R', '蓝 = 为 R 算出的值')}</text>
      </g>
      <g data-backbone-card>
        <rect x="18" y="216" width="264" height="40" rx="7" fill="var(--bg)" stroke={globalLatentReady ? 'var(--accent)' : 'var(--line)'} stroke-width={globalLatentReady ? 2 : 1} />
        <text x="28" y="232" class="code" opacity={backboneMatrixReady ? 1 : 0.14}>{backboneMatrixReady ? `x0…x8 → [${MOSS_BACKBONE_INPUT_SHAPE.join(',')}] → Qwen3 backbone` : 'nine rows → backbone input pending'}</text>
        <text x="28" y="252" class="code strong" opacity={globalLatentReady ? 1 : 0.14}>{globalLatentReady ? `last row r${MOSS_BACKBONE_LAST_ROW_INDEX} → g_t[${MOSS_HIDDEN_SIZE}]` : 'last hidden row → g_t pending'}</text>
      </g>
      <text x="150" y="276" text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0}>{t(`g_t → ${MOSS_LOCAL_DECISION_COUNT} decisions?`, `g_t 怎样做出 ${MOSS_LOCAL_DECISION_COUNT} 个决策？`)}</text>
      <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('source shapes · no activations', '源码形状 · 无激活值')}</text>
      {:else}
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
        <text x={phone ? 28 : 48} y={phone ? 314 : 350} class="code">{embeddingSumReady ? `x${MOSS_BACKBONE_LAST_ROW_INDEX}[${MOSS_HIDDEN_SIZE}] = E_text(${MOSS_AUDIO_START}) + 0 × ${MOSS_PAD_LOOKUP_COUNT}` : '13 lookup vectors → sum pending'}</text>
        <rect x={phone ? 28 : 48} y={phone ? 324 : 360} width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 44 : 66} y={phone ? 333 : 370} class="tag">{t('blue = values computed for R', '蓝 = 为 R 算出的值')}</text>
      </g>

      <g data-backbone-card>
        <rect x={phone ? 18 : 30} y={phone ? 348 : 390} width={phone ? 264 : 660} height={phone ? 60 : 64} rx="8" fill="var(--bg)" stroke={globalLatentReady ? 'var(--accent)' : 'var(--line)'} stroke-width={globalLatentReady ? 2 : 1} />
        <text x={phone ? 28 : 48} y={phone ? 372 : 416} class="code" opacity={backboneMatrixReady ? 1 : 0.14}>{backboneMatrixReady ? `x0…x8 → [${MOSS_BACKBONE_INPUT_SHAPE.join(',')}] → Qwen3 backbone` : 'nine rows → backbone input pending'}</text>
        <text x={phone ? 28 : 48} y={phone ? 396 : 440} class="code strong" opacity={globalLatentReady ? 1 : 0.14}>{globalLatentReady ? `last row r${MOSS_BACKBONE_LAST_ROW_INDEX} → g_t[${MOSS_HIDDEN_SIZE}]` : 'last hidden row → g_t pending'}</text>
      </g>
      <text x={W / 2} y={phone ? 432 : 466} text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0}>{t(phone ? `g_t → ${MOSS_LOCAL_DECISION_COUNT} decisions?` : `How does g_t make ${MOSS_LOCAL_DECISION_COUNT} decisions?`, phone ? `g_t 怎样做出 ${MOSS_LOCAL_DECISION_COUNT} 个决策？` : `g_t 怎样做出 ${MOSS_LOCAL_DECISION_COUNT} 个决策？`)}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'source shapes · no activations' : 'Source shapes · no activation values or latency measured', phone ? '源码形状 · 无激活值' : '源码形状 · 未测激活值或延迟')}</text>
      {/if}
      {:else if cur.scene === 'local'}
      {#if phone}
      <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      <text x="18" y="34" class="small">{t('local transformer = reader inside one frame', 'local transformer = 帧内的小读取器')}</text>
      <text x="18" y="50" class="small">{t('Lk = local call k · ck = code in table k', 'Lk = 第 k 次 local 调用 · ck = 表 k 选中的码')}</text>
      <text x="18" y="66" class="small">{t('position 0 also chooses continue/stop', '位置 0 还选择 continue 或 stop')}</text>
      <text x="28" y="82" class="code strong">L {localCallCount} / {MOSS_LOCAL_CALL_COUNT} · decisions {decisionCount} / {MOSS_LOCAL_DECISION_COUNT}</text>
      <text x="272" y="82" text-anchor="end" class="code">g_t[{MOSS_HIDDEN_SIZE}]</text>
      {#each localPositions as index}
        {@const x = index === 0 ? 10 : 60 + (index - 1) * 20}
        {@const nextX = index === 0 ? 60 : 60 + index * 20}
        {@const width = index === 0 ? 40 : 18}
        <g data-local-position={index} opacity={index < localCallCount ? 1 : 0.16}>
          <rect x={x} y="92" width={width} height="20" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={x + width / 2} y="106" text-anchor="middle" class="code">L{index}</text>
        </g>
        {#if index < MOSS_LOCAL_CALL_COUNT - 1}
          <line data-feedback-arrow={index} x1={x + width} y1="102" x2={nextX} y2="102" stroke="var(--accent)" opacity={decisionCount >= index + 3 ? 1 : 0.12} />
        {/if}
        <g data-code-decision={index} opacity={decisionCount >= index + 2 ? 1 : 0.14}>
          <rect x={x} y="120" width={width} height={index === 0 ? 36 : 24} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={x + width / 2} y={index === 0 ? 132 : 136} text-anchor="middle" class="code">c{index}</text>
        </g>
        {#if index === 0}
          <text data-text-decision x={x + width / 2} y="151" text-anchor="middle" class="code" opacity={decisionCount >= 1 ? 1 : 0.14} style={`fill: ${stopReady ? 'var(--eos)' : 'var(--fg)'}`}>{stopReady ? 'stop' : 'continue'}</text>
        {/if}
      {/each}
      <text x="150" y="174" text-anchor="middle" class="small" opacity={decisionCount >= MOSS_LOCAL_DECISION_COUNT ? 1 : 0.14}>c11 → feedback sum · {t('no L12 follows', '后面没有 L12')}</text>
      <g data-continue-panel opacity={continueReady ? 1 : 0.12}>
        <rect x="10" y="184" width="135" height="54" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="18" y="200" class="small strong">{t('CONTINUE · emit', 'CONTINUE · 发出')}</text>
        <text x="18" y="216" class="code">[{MOSS_CONTINUE_TOKEN}, c0…c11]</text>
        <text x="18" y="232" class="small">{t('+output / next backbone', '+输出 / 下一次 backbone')}</text>
      </g>
      <g data-stop-panel opacity={stopReady ? 1 : 0.12}>
        <rect x="155" y="184" width="135" height="54" rx="7" fill="var(--eos-soft)" stroke="var(--eos)" />
        <text x="163" y="200" class="small strong">{t('STOP · discard', 'STOP · 丢弃')}</text>
        <text x="163" y="216" class="code">[{MOSS_STOP_TOKEN}, c0…c11]</text>
        <text x="163" y="232" class="small">{t('output +0 · finished', '输出 +0 · 完成')}</text>
      </g>
      <text x="150" y="256" text-anchor="middle" class="code strong" opacity={compareReady ? 1 : 0}>R: rows[{MOSS_CONSTRUCTED_CONTINUE_FRAMES},{MOSS_CHANNEL_COUNT}] → codes[{MOSS_AUDIO_CODES_SHAPE.join(',')}] · stop +0</text>
      <text x="150" y="276" text-anchor="middle" class="result" opacity={compareReady ? 1 : 0}>{t('Which boundaries can 23 frames cross?', '这 23 帧能跨过哪些边界？')}</text>
      <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('constructed R · 23 frames · no duration claim', '构造 R · 23 帧 · 不承诺时长')}</text>
      {:else}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 54} class="small">{t(phone ? 'local transformer = reader inside one frame' : 'local transformer = the small reader that works inside one frame', phone ? 'local transformer = 帧内的小读取器' : 'local transformer = 在一帧内部工作的小读取器')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 76} class="small">{t(phone ? 'Lk = local call k · ck = code in table k' : 'Lk = local call k · ck = the chosen row in sound table k', phone ? 'Lk = 第 k 次 local 调用 · ck = 表 k 选中的码' : 'Lk = 第 k 次 local 调用 · ck = 声音表 k 选中的行号')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 96} class="small">{t(phone ? 'position 0 also chooses continue/stop' : 'Position 0 makes the continue/stop choice as well as code c0.', phone ? '位置 0 还选择 continue 或 stop' : '位置 0 除了选择 c0，还选择 continue 或 stop。')}</text>
      <text x={phone ? 28 : 48} y={phone ? 94 : 120} class="code strong">local calls: {localCallCount} / {MOSS_LOCAL_CALL_COUNT} · decisions: {decisionCount} / {MOSS_LOCAL_DECISION_COUNT}</text>
      <text x={phone ? 272 : 672} y={phone ? 94 : 120} text-anchor="end" class="code">g_t[{MOSS_HIDDEN_SIZE}]</text>

      {#each localPositions as index}
        {@const x = localPositionX(index)}
        {@const y = localPositionY(index)}
        <g data-local-position={index} opacity={index < localCallCount ? 1 : 0.16}>
          <rect x={x} y={y} width={phone ? 40 : 45} height={phone ? 24 : 30} rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={x + (phone ? 20 : 22.5)} y={y + (phone ? 16 : 20)} text-anchor="middle" class="code">L{index}</text>
        </g>
        {#if index < MOSS_LOCAL_CALL_COUNT - 1}
          <text data-feedback-arrow={index} x={x + (phone ? 42 : 48)} y={y + (phone ? 16 : 20)} class="code" opacity={decisionCount >= index + 3 ? 1 : 0.12}>→</text>
        {/if}
        <g data-code-decision={index} opacity={decisionCount >= index + 2 ? 1 : 0.14}>
          <rect x={x} y={localDecisionY(index)} width={phone ? 40 : 45} height={phone ? 26 : 34} rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={x + (phone ? 20 : 22.5)} y={localDecisionY(index) + (phone ? 17 : 22)} text-anchor="middle" class="code">c{index}</text>
        </g>
      {/each}
      <g data-text-decision opacity={decisionCount >= 1 ? 1 : 0.14}>
        <rect x={localPositionX(0)} y={phone ? 142 : 172} width={phone ? 40 : 45} height={phone ? 22 : 26} rx="4" fill={stopReady ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={stopReady ? 'var(--eos)' : 'var(--accent)'} />
        <text x={localPositionX(0) + (phone ? 20 : 22.5)} y={phone ? 157 : 189} text-anchor="middle" class="code">{stopReady ? 'stop' : 'continue'}</text>
      </g>
      <text x={W / 2} y={phone ? 274 : 256} text-anchor="middle" class="small" opacity={decisionCount >= MOSS_LOCAL_DECISION_COUNT ? 1 : 0.14}>c11 → feedback sum · {t('no L12 follows', '后面没有 L12')}</text>

      <g data-continue-panel opacity={continueReady ? 1 : 0.12}>
        <rect x={phone ? 18 : 30} y={phone ? 284 : 272} width={phone ? 264 : 320} height={phone ? 56 : 108} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 302 : 296} class="small strong">{t('CONTINUE · emitted', 'CONTINUE · 生成并发出去')}</text>
        <text x={phone ? 28 : 48} y={phone ? 320 : 322} class="code">[{MOSS_CONTINUE_TOKEN}, c0…c11]</text>
        <text x={phone ? 28 : 48} y={phone ? 336 : 348} class="small">{t(phone ? '→ output + next backbone' : '→ output_rows + stream', phone ? '→ 输出 + 下一次 backbone' : '→ output_rows + stream')}</text>
        {#if !phone}<text x="48" y="372" class="small">→ Σ13 embeddings[2560] → next backbone</text>{/if}
      </g>
      <g data-stop-panel opacity={stopReady ? 1 : 0.12}>
        <rect x={phone ? 18 : 370} y={phone ? 350 : 272} width={phone ? 264 : 320} height={phone ? 56 : 108} rx="8" fill="var(--eos-soft)" stroke="var(--eos)" />
        <text x={phone ? 28 : 388} y={phone ? 368 : 296} class="small strong">{t('STOP · sampled, then discarded', 'STOP · 先采样，再丢弃')}</text>
        <text x={phone ? 28 : 388} y={phone ? 386 : 322} class="code">[{MOSS_STOP_TOKEN}, c0…c11]</text>
        <text x={phone ? 28 : 388} y={phone ? 402 : 348} class="small">{t(phone ? 'output +0 · no next input' : 'output_rows += 0 · no next input', phone ? '输出 +0 · 无下一输入' : 'output_rows += 0 · 无下一输入')}</text>
        {#if !phone}<text x="388" y="372" class="small">request finished · vocoder gets no row</text>{/if}
      </g>
      <text x={W / 2} y={phone ? 426 : 414} text-anchor="middle" class="result" opacity={compareReady ? 1 : 0}>R: output_rows[{MOSS_CONSTRUCTED_CONTINUE_FRAMES},{MOSS_CHANNEL_COUNT}] → adapter → audio_codes[{MOSS_AUDIO_CODES_SHAPE.join(',')}] · stop +0</text>
      <text x={W / 2} y={phone ? 452 : 452} text-anchor="middle" class="result" opacity={compareReady ? 1 : 0}>{t(phone ? 'Which boundaries can 23 frames cross?' : 'Which boundaries can these 23 frames cross?', phone ? '这 23 帧能跨过哪些边界？' : '这 23 帧能跨过哪些边界？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed R · 23 frames · no duration claim' : 'Constructed R chooses 23 frames · no duration or sampling-output claim', phone ? '构造 R · 23 帧 · 不承诺时长' : '构造 R 选取 23 帧 · 不承诺时长或真实采样输出')}</text>
      {/if}
      {:else if cur.scene === 'chunks'}
      {#if phone}
      <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      <text x="18" y="34" class="small">{t('chunk = frames sent or decoded together', 'chunk = 一次发送或解码的帧')}</text>
      <text x="18" y="50" class="small">{t('blue = R frames · stop adds no cell', '蓝格 = R 的帧 · stop 不加格')}</text>
      <text x="18" y="66" class="small">{t('AR 1→5 · VOC 5→10/25 · tails flush', 'AR 先1后5 · VOC 先5后10/25 · 尾块发出')}</text>
      <text x="18" y="80" class="small strong">R · 23 frames</text>
      {#each frameIndexes as index}
        <rect data-frame-cell={index} x={frameX(index)} y="86" width="8" height="14" rx="2" fill="var(--accent-soft)" stroke={index === arSentFrames - 1 && phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={index === arSentFrames - 1 && phase >= 1 ? 2 : 1} opacity={phase === 0 ? 0.4 : index < arSentFrames ? 1 : 0.25} />
      {/each}
      <text x="18" y="114" class="small strong">AR transport</text>
      {#each arLayout as chunk}
        <g data-ar-chunk={chunk.index} opacity={chunk.index < arVisibleChunks ? 1 : 0.12}>
          <rect x={chunkX(chunk.start)} y="118" width={chunkWidth(chunk.size) - 2} height="16" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={chunkX(chunk.start) + chunkWidth(chunk.size) / 2} y="130" text-anchor="middle" class="code">{chunk.size}</text>
        </g>
      {/each}

      <text x="18" y="148" class="small strong">VOC test · steady {MOSS_VOCODER_TEST_STEADY_FRAMES}</text>
      {#each vocoderTestLayout as chunk}
        <g data-vocoder-chunk={chunk.index} opacity={chunk.index < vocoderVisibleChunks ? 1 : 0.12}>
          <rect x={chunkX(chunk.start)} y="152" width={chunkWidth(chunk.size) - 2} height="16" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={chunkX(chunk.start) + chunkWidth(chunk.size) / 2} y="164" text-anchor="middle" class="code">{chunk.size}</text>
        </g>
      {/each}
      <g data-production-chunk-lane opacity={productionChunksReady ? 1 : 0.12}>
        <text x="18" y="182" class="small strong">VOC production · steady {MOSS_VOCODER_PRODUCTION_STEADY_FRAMES}</text>
        {#each vocoderProductionLayout as chunk}
          <rect x={chunkX(chunk.start)} y="186" width={chunkWidth(chunk.size) - 2} height="16" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={chunkX(chunk.start) + chunkWidth(chunk.size) / 2} y="198" text-anchor="middle" class="code">{chunk.size}</text>
        {/each}
      </g>
      <g data-public-seven-fixture opacity={publicSevenReady ? 1 : 0.12}>
        <text x="150" y="216" text-anchor="middle" class="small strong">{t('PUBLIC 7-FRAME FIXTURE · not R', '公开七帧 fixture · 不是 R')}</text>
        <text x="150" y="232" text-anchor="middle" class="code">first 1 + later 5 + tail 1 = [{MOSS_PUBLIC_AR_CHUNKS.join(',')}] · {MOSS_PUBLIC_AR_FRAME_COUNT} frames</text>
      </g>
      <text x="150" y="248" text-anchor="middle" class="result" opacity={chunkCompareReady ? 1 : 0}>same 23 frames · AR cuts ≠ VOC cuts</text>
      <text x="150" y="266" text-anchor="middle" class="result" opacity={chunkCompareReady ? 1 : 0}>{t('Inside one vocoder window?', '一个 vocoder 窗口里发生什么？')}</text>
      <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('frame counts only · no clock or latency', '只数帧 · 不涉及时钟或延迟')}</text>
      {:else}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 54} class="small">{t(phone ? 'chunk = frames sent or decoded together' : 'chunk = the frames sent or decoded in one call', phone ? 'chunk = 一次发送或解码的帧' : 'chunk = 一次发送或解码的一组帧')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 76} class="small">{t(phone ? 'blue = R frames · stop adds no cell' : 'Blue cells = R’s 23 continue frames · stop adds no cell', phone ? '蓝格 = R 的帧 · stop 不加格' : '蓝格 = R 的 23 个 continue 帧 · stop 不增加格子')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 96} class="small">{t(phone ? 'test steady 10 ≠ production 25' : 'AR: first 1, then 5 · VOC: initial 5, test 10 / production 25 · tails flush', phone ? '测试 steady 10 ≠ 生产 steady 25' : 'AR 先 1 后 5；VOC 先 5，测试后 10／生产后 25；尾块都发出。')}</text>

      <text x={phone ? 18 : 30} y={phone ? 114 : 132} class="small strong">R · 23 frames</text>
      {#each frameIndexes as index}
        {@const x = frameX(index)}
        {@const y = phone ? 96 : 112}
        <rect data-frame-cell={index} x={x} y={y} width={phone ? 8 : 22} height={phone ? 28 : 36} rx="2" fill="var(--accent-soft)" stroke={index === arSentFrames - 1 && phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={index === arSentFrames - 1 && phase >= 1 ? 2 : 1} opacity={phase === 0 ? 0.4 : index < arSentFrames ? 1 : 0.25} />
      {/each}

      <text x={phone ? 18 : 30} y={phone ? 174 : 204} class="small strong">AR transport</text>
      {#each arLayout as chunk}
        <g data-ar-chunk={chunk.index} opacity={chunk.index < arVisibleChunks ? 1 : 0.12}>
          <rect x={chunkX(chunk.start)} y={phone ? 150 : 180} width={chunkWidth(chunk.size) - 2} height={phone ? 34 : 40} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={chunkX(chunk.start) + chunkWidth(chunk.size) / 2} y={phone ? 172 : 205} text-anchor="middle" class="code">{chunk.size}</text>
        </g>
      {/each}
      <text x={phone ? 272 : 672} y={phone ? 196 : 232} text-anchor="end" class="code">[{MOSS_AR_CHUNKS.join(',')}]</text>

      <text x={phone ? 18 : 30} y={phone ? 244 : 274} class="small strong">VOC test · steady {MOSS_VOCODER_TEST_STEADY_FRAMES}</text>
      {#each vocoderTestLayout as chunk}
        <g data-vocoder-chunk={chunk.index} opacity={chunk.index < vocoderVisibleChunks ? 1 : 0.12}>
          <rect x={chunkX(chunk.start)} y={phone ? 220 : 250} width={chunkWidth(chunk.size) - 2} height={phone ? 34 : 40} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={chunkX(chunk.start) + chunkWidth(chunk.size) / 2} y={phone ? 242 : 275} text-anchor="middle" class="code">{chunk.size}</text>
        </g>
      {/each}
      <text x={phone ? 272 : 672} y={phone ? 266 : 302} text-anchor="end" class="code">[{MOSS_VOCODER_TEST_CHUNKS.join(',')}]</text>

      <g data-production-chunk-lane opacity={productionChunksReady ? 1 : 0.12}>
        <text x={phone ? 18 : 30} y={phone ? 314 : 344} class="small strong">VOC production · steady {MOSS_VOCODER_PRODUCTION_STEADY_FRAMES}</text>
        {#each vocoderProductionLayout as chunk}
          <rect x={chunkX(chunk.start)} y={phone ? 290 : 320} width={chunkWidth(chunk.size) - 2} height={phone ? 34 : 40} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={chunkX(chunk.start) + chunkWidth(chunk.size) / 2} y={phone ? 312 : 345} text-anchor="middle" class="code">{chunk.size}</text>
        {/each}
        <text x={phone ? 272 : 672} y={phone ? 336 : 372} text-anchor="end" class="code">[{MOSS_VOCODER_PRODUCTION_CHUNKS.join(',')}]</text>
      </g>

      <g data-public-seven-fixture opacity={publicSevenReady ? 1 : 0.12}>
        <text x={W / 2} y={phone ? 360 : 400} text-anchor="middle" class="small strong">{t(phone ? 'PUBLIC 7-FRAME FIXTURE · not R' : 'PUBLIC 7-FRAME FIXTURE · not request R', phone ? '公开七帧 fixture · 不是 R' : '公开七帧 fixture · 不是请求 R')}</text>
        <text x={W / 2} y={phone ? 380 : 420} text-anchor="middle" class="code">first 1 + later 5 + tail 1 = [{MOSS_PUBLIC_AR_CHUNKS.join(',')}] · {MOSS_PUBLIC_AR_FRAME_COUNT} frames</text>
      </g>
      <text x={W / 2} y={phone ? 420 : 448} text-anchor="middle" class="result" opacity={chunkCompareReady ? 1 : 0}>same {MOSS_CONSTRUCTED_CONTINUE_FRAMES} frames · AR boundaries ≠ vocoder boundaries</text>
      <text x={W / 2} y={phone ? 452 : 470} text-anchor="middle" class="result" opacity={chunkCompareReady ? 1 : 0}>{t(phone ? 'What happens inside one vocoder window?' : 'What happens inside one vocoder window?', phone ? '一个 vocoder 窗口里发生什么？' : '一个 vocoder 窗口里发生什么？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'frame counts only · no clock or latency' : 'Frame counts only · no clock, samples per frame, or latency', phone ? '只数帧 · 不涉及时钟或延迟' : '只数帧 · 不涉及时钟、每帧采样数或延迟')}</text>
      {/if}
      {:else if cur.scene === 'vocoder'}
      {#if phone}
      <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      <text x="18" y="34" class="small">{t('slot = request place · B = slots · T = frames', 'slot = 请求位置 · B = slot 数 · T = 帧数')}</text>
      <text x="18" y="50" class="small">{t('12=codebooks · blue=R · orange=constructed S', '12=码本 · 蓝=R · 橙=构造 S')}</text>
      <text x="18" y="66" class="small">{t('engine output_rows[5,13] → strip control', 'engine output_rows[5,13] → 去掉控制列')}</text>
      <g data-vocoder-inputs>
        <rect x="18" y="74" width="264" height="56" rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="90" class="code">R row 0: [{vocoderStripReady ? '' : `${MOSS_CONTINUE_TOKEN}, `}0…11]</text>
        <text x="28" y="107" class="code">S row 0: [{vocoderStripReady ? '' : `${MOSS_CONTINUE_TOKEN}, `}100…111]</text>
        <text x="28" y="124" class="small">t=0…4 · R_t[c]=t+c · S_t[c]=100+t+c</text>
      </g>
      <text x="150" y="142" text-anchor="middle" class="small" opacity={vocoderStripReady ? 1 : 0.12}>{t('Remove control → 12 codes per frame', '去掉控制列 → 每帧保留 12 个码')}</text>
      <g data-vocoder-slot-r opacity={vocoderSlotRReady ? 1 : 0.12}>
        <rect x="18" y="148" width="127" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="26" y="164" class="small strong">slot R · transpose</text>
        <text x="26" y="180" class="code">{vocoderSlotRReady ? '[5,12] → [12,5]' : '[5,12] → pending'}</text>
        <text x="26" y="196" class="code">{vocoderSlotRReady ? 'first: [0…11]' : '5 time rows'}</text>
      </g>
      <g data-vocoder-slot-s opacity={vocoderSlotSReady ? 1 : 0.12}>
        <rect x="155" y="148" width="127" height="52" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="163" y="164" class="small strong">slot S · transpose</text>
        <text x="163" y="180" class="code">{vocoderSlotSReady ? '[5,12] → [12,5]' : '[5,12] → pending'}</text>
        <text x="163" y="196" class="code">{vocoderSlotSReady ? 'first: [100…111]' : '5 time rows'}</text>
      </g>
      <g data-vocoder-batch opacity={vocoderBatchReady ? 1 : 0.12}>
        <rect x="18" y="202" width="264" height="40" rx="7" fill="var(--bg)" stroke="var(--accent)" />
        <text x="150" y="217" text-anchor="middle" class="result">{vocoderBatchReady ? `[12,5] × 2 → [${MOSS_VOCODER_BATCH_SHAPE.join(',')}]` : 'two transposed slots → stack pending'}</text>
      </g>
      <g data-vocoder-decoder opacity={vocoderDecodeReady ? 1 : 0.12}>
        <text x="150" y="235" text-anchor="middle" class="small">quantizer: codes→vectors · decoder → per-slot shapes</text>
      </g>
      <text x="150" y="254" text-anchor="middle" class="result" opacity={vocoderWaveformReady ? 1 : 0}>stereo float32 · R[2,S_R] · S[2,S_S]</text>
      <text x="150" y="270" text-anchor="middle" class="result" opacity={vocoderWaveformReady ? 1 : 0}>{t('How do floats become HTTP bytes?', '浮点采样怎样变成 HTTP 字节？')}</text>
      <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('S_R and S_S symbolic · no sample count', 'S_R、S_S 用符号表示 · 无采样数')}</text>
      {:else}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 54} class="small">{t(phone ? 'slot = one request’s place in a decode call' : 'slot = one request’s place in a vocoder call', phone ? 'slot = 请求在一次解码中的位置' : 'slot = 一个请求在一次 vocoder 调用中的位置')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 76} class="small">{t(phone ? 'B = request slots · T = frames per slot' : 'B = request slots · T = frames in each slot · 12 = codebooks', phone ? 'B = 请求 slot · T = 每个 slot 的帧' : 'B = 请求 slot 数 · T = 每个 slot 的帧数 · 12 = 码本数')}</text>
      <text x="30" y="96" class="small">{t('engine output_rows[5,13] · quantizer = codes → vectors · Blue = R · orange = constructed S', 'engine output_rows[5,13] · quantizer = 声音码 → 向量 · 蓝 = R · 橙 = 构造 S')}</text>

      <g data-vocoder-inputs>
        <rect x={phone ? 18 : 30} y={phone ? 86 : 100} width={phone ? 264 : 660} height="70" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 108 : 124} class="code">R row 0: [{vocoderStripReady ? '' : `${MOSS_CONTINUE_TOKEN}, `}{phone ? '0…11' : MOSS_VOCODER_R_CODES[0].join(',')}]</text>
        <text x={phone ? 28 : 48} y={phone ? 130 : 146} class="code">S row 0: [{vocoderStripReady ? '' : `${MOSS_CONTINUE_TOKEN}, `}{phone ? '100…111' : MOSS_VOCODER_S_CODES[0].join(',')}]</text>
        <text x={phone ? 28 : 48} y={phone ? 152 : 166} class="small">{phone ? 't=0…4 · R_t[c]=t+c · S_t[c]=100+t+c' : 'R_t[c] = t + c · S_t[c] = 100 + t + c · t = 0…4'}</text>
      </g>
      <text x={W / 2} y={phone ? 164 : 188} text-anchor="middle" class="small" opacity={vocoderStripReady ? 1 : 0.12}>{t('Remove the control column → 12 codes per frame', '去掉控制列 → 每帧保留 12 个码')}</text>

      <g data-vocoder-slot-r opacity={vocoderSlotRReady ? 1 : 0.12}>
        <rect x={phone ? 18 : 30} y={phone ? 174 : 194} width={phone ? 264 : 320} height={phone ? 58 : 72} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 192 : 216} class="small strong">slot R · transpose 5 rows</text>
        <text x={phone ? 28 : 48} y={phone ? 210 : 238} class="code">{vocoderSlotRReady ? '[5,12] → [12,5]' : '[5,12] → transpose pending'}</text>
        <text x={phone ? 28 : 48} y={phone ? 226 : 258} class="code">{vocoderSlotRReady ? 'first column: [0…11]' : 'five time rows → columns pending'}</text>
      </g>
      <g data-vocoder-slot-s opacity={vocoderSlotSReady ? 1 : 0.12}>
        <rect x={phone ? 18 : 370} y={phone ? 240 : 194} width={phone ? 264 : 320} height={phone ? 58 : 72} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 28 : 388} y={phone ? 258 : 216} class="small strong">slot S · transpose 5 rows</text>
        <text x={phone ? 28 : 388} y={phone ? 276 : 238} class="code">{vocoderSlotSReady ? '[5,12] → [12,5]' : '[5,12] → transpose pending'}</text>
        <text x={phone ? 28 : 388} y={phone ? 292 : 258} class="code">{vocoderSlotSReady ? 'first column: [100…111]' : 'five time rows → columns pending'}</text>
      </g>

      <g data-vocoder-batch opacity={vocoderBatchReady ? 1 : 0.12}>
        <rect x={phone ? 18 : 30} y={phone ? 314 : 280} width={phone ? 264 : 660} height={phone ? 50 : 56} rx="8" fill="var(--bg)" stroke="var(--accent)" />
        <text x={W / 2} y={phone ? 336 : 306} text-anchor="middle" class="result">{vocoderBatchReady ? `[12,5] + [12,5] → [${MOSS_VOCODER_BATCH_SHAPE.join(',')}]` : 'two transposed slots → batch pending'}</text>
        <text x={W / 2} y={phone ? 356 : 328} text-anchor="middle" class="small">{t('stack along B = request slots', '沿请求 slot 轴 B 叠放')}</text>
      </g>
      <g data-vocoder-decoder opacity={vocoderDecodeReady ? 1 : 0.12}>
        <rect x={phone ? 18 : 30} y={phone ? 376 : 350} width={phone ? 264 : 660} height={phone ? 50 : 60} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={W / 2} y={phone ? 398 : 376} text-anchor="middle" class="small strong">quantizer + streaming decoder</text>
        <text x={W / 2} y={phone ? 418 : 400} text-anchor="middle" class="small">per-slot output shapes · sample values not derived</text>
      </g>
      <text x={W / 2} y={phone ? 446 : 440} text-anchor="middle" class="result" opacity={vocoderWaveformReady ? 1 : 0}>{t(phone ? 'R → [2,S_R] · S → [2,S_S] · stereo float32' : 'R → stereo float32 [2,S_R] · S → stereo float32 [2,S_S]', phone ? 'R → [2,S_R] · S → [2,S_S] · 立体声 float32' : 'R → 立体声 float32 [2,S_R] · S → 立体声 float32 [2,S_S]')}</text>
      <text x={W / 2} y={phone ? 470 : 466} text-anchor="middle" class="result" opacity={vocoderWaveformReady ? 1 : 0}>{t(phone ? 'How do floats become HTTP bytes?' : 'How do float waveform values become HTTP bytes?', phone ? '浮点采样怎样变成 HTTP 字节？' : '浮点波形值怎样变成 HTTP 字节？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'S_R and S_S symbolic · no sample count' : 'S_R and S_S stay symbolic · no production sample count', phone ? 'S_R、S_S 用符号表示 · 无采样数' : 'S_R、S_S 保持符号 · 不写生产采样数')}</text>
      {/if}
      {:else if cur.scene === 'pcm'}
      {#if phone}
      <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      <text x="18" y="34" class="small">{t('constructed R excerpt · not a sample count', '构造 R 片段 · 不是生产采样数')}</text>
      <text x="18" y="50" class="small">{t('blue = R · stereo [2,4] · response_format = pcm', '蓝 = R · 立体声 [2,4] · response_format = pcm')}</text>
      <text x="18" y="66" class="small">mean stereo → int16 max {MOSS_INT16_MAX} → bytes</text>
      <g data-pcm-stereo>
        <rect x="18" y="74" width="264" height="46" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        {#each MOSS_PCM_STEREO as channel, channelIndex}
          <text x="28" y={94 + channelIndex * 22} class="code">{channelIndex === 0 ? 'L' : 'R'}</text>
          {#each channel as sample, index}
            <rect x={62 + index * 45} y={82 + channelIndex * 22} width="40" height="16" rx="3" fill="var(--bg)" stroke="var(--accent)" />
            <text x={82 + index * 45} y={94 + channelIndex * 22} text-anchor="middle" class="code">{sample}</text>
          {/each}
        {/each}
      </g>
      <rect x="18" y="126" width="264" height="50" rx="7" fill="var(--bg)" stroke="var(--accent)" />
      <g data-pcm-mono opacity={phase >= 1 ? 1 : 0.12}>
        <text x="150" y="141" text-anchor="middle" class="code">{phase >= 1 ? `mono[3] = (${MOSS_PCM_STEREO[0][3]} + ${MOSS_PCM_STEREO[1][3]}) ÷ 2 = ${MOSS_PCM_MONO[3]}` : 'stereo pairs → mono pending'}</text>
        <text x="150" y="157" text-anchor="middle" class="code">{phase >= 1 ? `[${MOSS_PCM_MONO.join(', ')}]` : 'four mono samples pending'}</text>
      </g>
      <g data-pcm-scale opacity={phase >= 2 ? 1 : 0.12}>
        <text x="150" y="173" text-anchor="middle" class="code">{phase >= 3 ? `${MOSS_PCM_MONO[0]} × ${MOSS_INT16_MAX} = ${MOSS_PCM_SCALED[0]} → trunc ${MOSS_PCM_INT16[0]}` : phase >= 2 ? `${MOSS_PCM_MONO[0]} × ${MOSS_INT16_MAX} = ${MOSS_PCM_SCALED[0]}` : 'mono values → scale pending'}</text>
      </g>
      <g data-pcm-bytes opacity={phase >= 4 ? 1 : 0.12}>
        <rect x="18" y="182" width="264" height="34" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="150" y="198" text-anchor="middle" class="code">{phase >= 4 ? `${MOSS_PCM_INT16[0]} = 0x${MOSS_PCM_HEX[0]} = 63×256+255` : 'int16 → byte split pending'}</text>
        <text x="150" y="214" text-anchor="middle" class="code">{phase >= 4 ? `low ff + high 3f → ff 3f × 4 = ${MOSS_PCM_BYTE_LENGTH} B LE` : 'raw bytes pending'}</text>
      </g>
      <g data-chapter-recap opacity={pcmRecapReady ? 1 : 0}>
        <text x="18" y="230" class="code">1 rows[9,13] → 2 Σ13 → [9,2560] → g_t</text>
        <text x="18" y="244" class="code">3 12 calls + 13 decisions · 23 frames / stop +0</text>
        <text x="18" y="258" class="code">4 AR≠VOC → 5 [12,2,5] → stereo → 6 PCM {MOSS_PCM_BYTE_LENGTH} B</text>
      </g>
      <text x="150" y="274" text-anchor="middle" class="result" opacity={durationQuestionReady ? 1 : 0}>{t('8 B → client · next: what sets R’s frames?', '8 字节 → 客户端 · 下一章：什么决定 R 的帧数？')}</text>
      <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('48 kHz · mono int16 · no WAV header', '48 kHz · 单声道 int16 · 无 WAV 头')}</text>
      {:else}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 54} class="small">{t(phone ? 'constructed R excerpt · not a sample count' : 'Constructed four-sample excerpt from R · not a production sample count', phone ? '构造 R 片段 · 不是生产采样数' : 'R 的四采样构造片段 · 不是生产采样数')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 76} class="small">{t(phone ? 'blue = R values · response_format = pcm' : 'Blue = R’s float32 values · response_format = pcm', phone ? '蓝 = R 的浮点值 · response_format = pcm' : '蓝 = R 的 float32 值 · response_format = pcm')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 96} class="small">{t(phone ? 'mean channels first, then int16' : `select_audio_delta averages channels · encode_pcm scales by int16 max ${MOSS_INT16_MAX}`, phone ? '先平均通道，再写 int16' : `select_audio_delta 先平均通道，encode_pcm 再乘 int16 最大值 ${MOSS_INT16_MAX}`)}</text>

      <g data-pcm-stereo>
        <rect x={phone ? 18 : 30} y={phone ? 86 : 100} width={phone ? 264 : 660} height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        {#each MOSS_PCM_STEREO as channel, channelIndex}
          <text x={phone ? 28 : 48} y={(phone ? 106 : 120) + channelIndex * 24} class="code">{channelIndex === 0 ? 'L' : 'R'}</text>
          {#each channel as sample, index}
            <rect x={(phone ? 62 : 130) + index * (phone ? 45 : 70)} y={(phone ? 96 : 110) + channelIndex * 24} width={phone ? 40 : 62} height="18" rx="3" fill="var(--bg)" stroke="var(--accent)" />
            <text x={(phone ? 82 : 161) + index * (phone ? 45 : 70)} y={(phone ? 109 : 123) + channelIndex * 24} text-anchor="middle" class="code">{sample}</text>
          {/each}
        {/each}
        <text x={phone ? 272 : 672} y={phone ? 140 : 154} text-anchor="end" class="code">stereo [2,4]</text>
      </g>
      <g data-pcm-mono opacity={phase >= 1 ? 1 : 0.12}>
        <rect x={phone ? 18 : 30} y={phone ? 156 : 170} width={phone ? 264 : 660} height={phone ? 44 : 50} rx="8" fill="var(--bg)" stroke="var(--accent)" />
        <text x={W / 2} y={phone ? 176 : 192} text-anchor="middle" class="code">{phase >= 1 ? `mono[3] = (${MOSS_PCM_STEREO[0][3]} + ${MOSS_PCM_STEREO[1][3]}) ÷ 2 = ${MOSS_PCM_MONO[3]}` : 'stereo pairs → mono pending'}</text>
        <text x={W / 2} y={phone ? 194 : 214} text-anchor="middle" class="code">{phase >= 1 ? `[${MOSS_PCM_MONO.join(', ')}]` : 'four mono samples pending'}</text>
      </g>
      <g data-pcm-scale opacity={phase >= 2 ? 1 : 0.12}>
        <rect x={phone ? 18 : 30} y={phone ? 212 : 232} width={phone ? 264 : 660} height={phone ? 44 : 50} rx="8" fill="var(--bg)" stroke="var(--accent)" />
        <text x={W / 2} y={phone ? 232 : 254} text-anchor="middle" class="code">{phase >= 2 ? `${MOSS_PCM_MONO[0]} × ${MOSS_INT16_MAX} = ${MOSS_PCM_SCALED[0]}` : 'mono values → scale pending'}</text>
        <text x={W / 2} y={phone ? 250 : 276} text-anchor="middle" class="code" opacity={phase >= 3 ? 1 : 0.12}>{phase >= 3 ? `trunc → ${MOSS_PCM_INT16.join(', ')}` : 'int16 conversion pending'}</text>
      </g>
      <g data-pcm-bytes opacity={phase >= 4 ? 1 : 0.12}>
        <rect x={phone ? 18 : 30} y={phone ? 268 : 294} width={phone ? 264 : 660} height="50" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={W / 2} y={phone ? 290 : 316} text-anchor="middle" class="code">{phase >= 4 ? `${MOSS_PCM_INT16[0]} = 0x${MOSS_PCM_HEX[0]} = 63×256+255 → low ff + high 3f = ff 3f` : 'int16 → byte split pending'}</text>
        <text x={W / 2} y={phone ? 310 : 336} text-anchor="middle" class="code">{phase >= 4 ? `ff 3f × 4 = ${MOSS_PCM_BYTE_LENGTH} raw bytes · PCM16LE on this path` : 'raw bytes pending'}</text>
      </g>

      <g data-chapter-recap opacity={pcmRecapReady ? 1 : 0}>
        {#if !phone}
          <text x="30" y="370" class="code">1 prompt_rows[9,13]</text>
          <text x="30" y="392" class="code">2 sum 13 → [9,2560] → g_t</text>
          <text x="30" y="414" class="code">3 12 calls + 13 decisions · 23 frames / stop +0</text>
          <text x="380" y="370" class="code">4 AR [1,5,5,5,5,2] · VOC [5,10,8] / [5,18]</text>
          <text x="380" y="392" class="code">5 [12,5] × 2 → [12,2,5] → stereo</text>
          <text x="380" y="414" class="code">6 0.5 → 16383 → ff 3f × 4 = 8 B → client</text>
        {/if}
        {#if phone}
          <text x="18" y="338" class="code">1 prompt_rows[9,13]</text>
          <text x="18" y="358" class="code">2 sum 13 → [9,2560] → g_t</text>
          <text x="18" y="378" class="code">3 12 calls + 13 decisions · 23 / stop +0</text>
          <text x="18" y="398" class="code">4 AR [1,5,5,5,5,2] · VOC [5,10,8] / [5,18]</text>
          <text x="18" y="418" class="code">5 [12,5] × 2 → [12,2,5] → stereo</text>
          <text x="18" y="438" class="code">6 0.5 → 16383 → ff 3f × 4 = 8 B</text>
        {/if}
      </g>
      <text x={W / 2} y={phone ? 462 : 452} text-anchor="middle" class="result" opacity={durationQuestionReady ? 1 : 0}>{t(phone ? 'Next: what chooses R’s frame count?' : 'Next: what chooses how many frames R produces?', phone ? '下一章：什么决定 R 的帧数？' : '下一章：什么决定 R 生成多少帧？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '48 kHz · mono int16 · no WAV header' : 'response_format = pcm · 48 kHz · 1 channel · int16 · no WAV header', phone ? '48 kHz · 单声道 int16 · 无 WAV 头' : 'response_format = pcm · 48 kHz · 单声道 int16 · 无 WAV 头')}</text>
      {/if}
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
