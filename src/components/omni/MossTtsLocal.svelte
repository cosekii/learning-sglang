<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { MOSS_PROMPT_ROWS, MOSS_PROMPT_SHAPE, MOSS_PROMPT_ROW_COUNT, MOSS_CHANNEL_COUNT, MOSS_CODEBOOK_COUNT, MOSS_AUDIO_PAD, MOSS_AUDIO_START, MOSS_PROMPT_CELL_COUNT, MOSS_EMBEDDING_LOOKUP_COUNT, MOSS_PAD_LOOKUP_COUNT, MOSS_HIDDEN_SIZE, MOSS_BACKBONE_INPUT_SHAPE, MOSS_BACKBONE_LAST_ROW_INDEX, MOSS_LOCAL_DECISION_COUNT, MOSS_LOCAL_CALL_COUNT, MOSS_CONTINUE_TOKEN, MOSS_STOP_TOKEN, MOSS_CONSTRUCTED_CONTINUE_FRAMES, MOSS_AUDIO_CODES_SHAPE } from '../../omni/numbers';

  type Scene = 'prompt' | 'embedding' | 'local';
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
  }, {
    scene: 'local',
    caption: 'One g_t drives 12 local calls and 13 decisions. Continue emits a frame; stop discards its sampled row.',
    captionZh: '一个 g_t 驱动 12 次 local 调用和 13 次决策。continue 生成一帧，stop 丢弃采样行。',
    title: 'ONE LATENT, THIRTEEN DECISIONS',
    titleZh: '一条隐藏向量，十三次决策',
    phoneTitle: '12 CALLS · 13 DECISIONS',
    phoneTitleZh: '12 次调用 · 13 次决策',
    phases: ['hidden', 'text', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'continue', 'stop', 'compare'],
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
  const H = $derived(phone ? (cur.scene === 'local' ? 480 : cur.scene === 'embedding' ? 460 : 450) : 500);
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-prompt-rows={visibleRows} data-audio-start={audioStartReady} data-batch-stripped={batchStripped} data-handoff={handoffReady} data-embedding-lookups={embeddingLookupCount} data-embedding-pads={embeddingPadCount} data-embedding-sum={embeddingSumReady} data-backbone-matrix={backboneMatrixReady} data-global-latent={globalLatentReady} data-local-calls={localCallCount} data-decisions={decisionCount} data-continue-frames={continueFrameCount} data-stop-discarded={stopReady} data-audio-code-shape={compareReady ? MOSS_AUDIO_CODES_SHAPE.join(',') : 'pending'}>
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
      {:else if cur.scene === 'local'}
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
      <text x={W / 2} y={phone ? 426 : 414} text-anchor="middle" class="result" opacity={compareReady ? 1 : 0}>R: {MOSS_CONSTRUCTED_CONTINUE_FRAMES} continue frames → audio_codes[{MOSS_AUDIO_CODES_SHAPE.join(',')}] · stop +0</text>
      <text x={W / 2} y={phone ? 452 : 452} text-anchor="middle" class="result" opacity={compareReady ? 1 : 0}>{t(phone ? 'Which boundaries can 23 frames cross?' : 'Which boundaries can these 23 frames cross?', phone ? '这 23 帧能跨过哪些边界？' : '这 23 帧能跨过哪些边界？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed R · 23 frames · no duration claim' : 'Constructed R chooses 23 frames · no duration or sampling-output claim', phone ? '构造 R · 23 帧 · 不承诺时长' : '构造 R 选取 23 帧 · 不承诺时长或真实采样输出')}</text>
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
