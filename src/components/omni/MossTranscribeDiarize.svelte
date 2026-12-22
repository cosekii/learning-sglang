<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MOSS_DIA_DURATION_S,
    MOSS_DIA_SHORT_DURATION_S,
    MOSS_DIA_MIN_TOKENS,
    MOSS_DIA_DEFAULT_BUDGET,
    MOSS_DIA_SHORT_BUDGET,
    MOSS_DIA_TOKENS_PER_AUDIO_SECOND,
    MOSS_DIA_WINDOW_COUNT,
    MOSS_DIA_TOTAL_SAMPLES,
    MOSS_DIA_WINDOW_SAMPLES,
    MOSS_DIA_FEATURE_STRIDE,
    MOSS_DIA_WINDOW_EMBEDDINGS,
    MOSS_DIA_AUDIO_EMBEDDINGS,
    MOSS_DIA_HIDDEN_SIZE,
    MOSS_DIA_PREFILL_CHUNK_SIZE,
    MOSS_DIA_PREFILL_CHUNKS,
    MOSS_DIA_MARKUP_ROWS,
    MOSS_DIA_SEGMENTS,
    MOSS_DIA_STREAM_DEFAULT_INTERVAL_MS,
    MOSS_DIA_STREAM_TEST_INTERVAL_MS,
    MOSS_DIA_STREAM_TEST_WAIT_MS,
    MOSS_DIA_STREAM_TEST_BATCH,
    MOSS_DIA_STREAM_INCOMPLETE_HEX,
    MOSS_DIA_STREAM_COMPLETION_HEX,
    MOSS_DIA_STREAM_COMPLETION_TEXT,
    MOSS_DIA_HOTWORD_PROMPT,
    MOSS_DIA_HOTWORDS,
    MOSS_DIA_HOTWORD_SUFFIX,
    MOSS_DIA_HOTWORD_INSTRUCTION,
    MOSS_DIA_HOTWORD_COUNT,
    MOSS_DIA_COMPARE_DURATION_S,
    MOSS_DIA_COMPARE_REQUEST_BUDGET,
    MOSS_DIA_COMPARE_OPERATOR_BUDGET,
    MOSS_DIA_COMPARE_DURATION_BUDGET,
    MOSS_DIA_COMPARE_REMAINING_CONTEXT,
    MOSS_DIA_COMPARE_OPERATOR_FINAL,
    MOSS_DIA_COMPARE_REQUEST_FINAL,
    MOSS_DIA_COMPARE_DURATION_FINAL,
  } from '../../omni/numbers';

  type Scene = 'budget' | 'embeddings' | 'markup' | 'streaming' | 'hotwords' | 'response' | 'precedence';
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
    scene: 'budget',
    caption: `A ${MOSS_DIA_DURATION_S}-second recording gets ${MOSS_DIA_DEFAULT_BUDGET.toLocaleString('en-US')} output tokens. Six seconds still gets ${MOSS_DIA_SHORT_BUDGET}.`,
    captionZh: `${MOSS_DIA_DURATION_S} 秒录音有 ${MOSS_DIA_DEFAULT_BUDGET.toLocaleString('en-US')} 个输出 token。6 秒录音仍有 ${MOSS_DIA_SHORT_BUDGET} 个。`,
    title: 'DURATION SETS ROOM FOR WORDS, SPEAKERS AND TIMES',
    titleZh: '声音长度决定文字、说话人和时间戳的空间',
    phoneTitle: `${MOSS_DIA_DURATION_S} s → ${MOSS_DIA_DEFAULT_BUDGET.toLocaleString('en-US')} TOKENS`,
    phoneTitleZh: `${MOSS_DIA_DURATION_S} 秒 → ${MOSS_DIA_DEFAULT_BUDGET.toLocaleString('en-US')} token`,
    phases: ['recording', 'route', 'budget', 'comparison', 'question'],
  }, {
    scene: 'embeddings',
    caption: `Twelve 30-second windows each make ${MOSS_DIA_WINDOW_EMBEDDINGS} vectors. The prompt receives ${MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')}.`,
    captionZh: `12 个 30 秒 window 各产生 ${MOSS_DIA_WINDOW_EMBEDDINGS} 个向量。prompt 共收到 ${MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')} 个。`,
    title: 'TWELVE WINDOWS BECOME 4,500 CONTINUOUS VECTORS',
    titleZh: '12 个 window 变成 4,500 个连续向量',
    phoneTitle: `12 WINDOWS → ${MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')} VECTORS`,
    phoneTitleZh: `12 个 window → ${MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')} 向量`,
    phases: ['samples', 'windows', 'one-window', 'total', 'prompt', 'question'],
  }, {
    scene: 'markup',
    caption: `Prefill reads ${MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')} positions in two chunks. Decode writes two speaker-labelled segments.`,
    captionZh: `prefill 分两块读取 ${MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')} 个位置。decode 写出两条带说话人的片段。`,
    title: 'PREFILL TWO CHUNKS · DECODE TWO LABELLED SEGMENTS',
    titleZh: '两次 prefill · decode 两条带标签的片段',
    phoneTitle: '2 CHUNKS → 2 SEGMENTS',
    phoneTitleZh: '2 块 → 2 个片段',
    phases: ['prompt', 'prefill', 'first-markup', 'second-markup', 'segments', 'question'],
  }, {
    scene: 'streaming',
    caption: 'First text emits; later text waits. Incomplete trailing UTF-8 waits too.',
    captionZh: '首段文字先发出，后续文字要等待。末尾 UTF-8 不完整时也等待。',
    title: 'A PENDING BUFFER GATES EACH CLIENT DELTA',
    titleZh: '等待缓冲区决定每次客户端 delta',
    phoneTitle: 'TOKENS → BUFFER → DELTAS',
    phoneTitleZh: 'token → 缓冲 → delta',
    phases: ['prefill-hold', 'first', 'pending', 'interval', 'utf8-hold', 'utf8-release', 'question'],
  }, {
    scene: 'hotwords',
    caption: 'Two hotwords append to the instruction. They do not restrict the decoding vocabulary.',
    captionZh: '两个 hotword 追加到指令中，不限制 decode 词表。',
    title: 'HOTWORDS JOIN THE INSTRUCTION, NOT THE VOCABULARY',
    titleZh: 'hotword 加入指令，不加入 decode 词表',
    phoneTitle: 'HOTWORDS → INSTRUCTION',
    phoneTitleZh: 'hotword → 指令',
    phases: ['prompt', 'terms', 'append', 'model-input', 'question'],
  }, {
    scene: 'response',
    caption: 'The caller reads two labelled segments and applied_keyterms=2.',
    captionZh: '调用方读取两个带标签的片段和 applied_keyterms=2。',
    title: '2 SEGMENTS + 2 HOTWORDS FOR THE CALLER',
    titleZh: '两个片段和两个已应用 hotword 交给调用方',
    phoneTitle: '2 SEGMENTS OUT',
    phoneTitleZh: '2 个片段 → 调用方',
    phases: ['route', 'markup', 'first-segment', 'second-segment', 'caller', 'question'],
  }, {
    scene: 'precedence',
    caption: `Request ${MOSS_DIA_COMPARE_REQUEST_BUDGET} beats fixed ${MOSS_DIA_COMPARE_OPERATOR_BUDGET}. Context ${MOSS_DIA_COMPARE_REMAINING_CONTEXT} clamps it to ${MOSS_DIA_COMPARE_REQUEST_FINAL}.`,
    captionZh: `请求值 ${MOSS_DIA_COMPARE_REQUEST_BUDGET} 胜过固定值 ${MOSS_DIA_COMPARE_OPERATOR_BUDGET}。剩余上下文 ${MOSS_DIA_COMPARE_REMAINING_CONTEXT} 截到 ${MOSS_DIA_COMPARE_REQUEST_FINAL}。`,
    title: 'REQUEST → SERVER FIXED → DURATION → CONTEXT CLAMP',
    titleZh: '请求值 → 服务器固定值 → 时长公式 → 上下文截断',
    phoneTitle: `${MOSS_DIA_COMPARE_REQUEST_BUDGET} → ${MOSS_DIA_COMPARE_REQUEST_FINAL} CLAMPED`,
    phoneTitleZh: `${MOSS_DIA_COMPARE_REQUEST_BUDGET} → 截断后 ${MOSS_DIA_COMPARE_REQUEST_FINAL}`,
    phases: ['inputs', 'operator', 'request', 'duration', 'clamp-a', 'clamp-b', 'clamp-c', 'summary'],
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

  const PHASE_MS = 1500, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.phases.length;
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
  const H = $derived(phone ? (cur.scene === 'embeddings' || cur.scene === 'streaming' || cur.scene === 'hotwords' ? 450 : cur.scene === 'markup' ? 460 : cur.scene === 'response' ? 304 : cur.scene === 'precedence' ? 324 : 390) : 500);
  const budgetVisible = $derived(phase >= 2);
  const comparisonVisible = $derived(phase >= 3);
  const questionVisible = $derived(phase >= 4);
  const route = ['audio', 'vectors', 'prefill', 'decode', 'response'];
  const responseRoute = [
    `${MOSS_DIA_DURATION_S} s audio`,
    `${MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')} vectors`,
    `${MOSS_DIA_PREFILL_CHUNKS.join('+')} prefill`,
  ];
  const responsePhoneRoute = [
    `${MOSS_DIA_DURATION_S} s`,
    MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US'),
    MOSS_DIA_PREFILL_CHUNKS.join('+'),
  ];
  const parsedSegmentCount = $derived(cur.scene === 'response' ? Math.min(Math.max(phase - 1, 0), 2) : 0);
  const callerSegmentCount = $derived(cur.scene === 'response' && phase >= 4 ? 2 : 0);
  const precedenceCases = [
    { id: 'A', title: 'NO REQUEST · SERVER FIXED', titleZh: '无请求值 · 服务器固定', request: '—', operator: MOSS_DIA_COMPARE_OPERATOR_BUDGET, selected: MOSS_DIA_COMPARE_OPERATOR_BUDGET, final: MOSS_DIA_COMPARE_OPERATOR_FINAL },
    { id: 'B', title: 'REQUEST + SERVER FIXED', titleZh: '请求值 + 服务器固定', request: MOSS_DIA_COMPARE_REQUEST_BUDGET, operator: MOSS_DIA_COMPARE_OPERATOR_BUDGET, selected: MOSS_DIA_COMPARE_REQUEST_BUDGET, final: MOSS_DIA_COMPARE_REQUEST_FINAL },
    { id: 'C', title: 'NO REQUEST · NO FIXED', titleZh: '无请求值 · 无固定值', request: '—', operator: '—', selected: MOSS_DIA_COMPARE_DURATION_BUDGET, final: MOSS_DIA_COMPARE_DURATION_FINAL },
  ] as const;
  const precedenceSelectedCount = $derived(cur.scene === 'precedence' ? Math.min(phase, 3) : 0);
  const precedenceClampCount = $derived(cur.scene === 'precedence' ? Math.min(Math.max(phase - 3, 0), 3) : 0);
  const precedenceSummary = $derived(cur.scene === 'precedence' && phase >= 7);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-scene={cur.scene} data-budget={budgetVisible ? MOSS_DIA_DEFAULT_BUDGET : 0} data-comparison={comparisonVisible}
      data-parsed-segments={parsedSegmentCount} data-caller-segments={callerSegmentCount}
      data-precedence-selected={precedenceSelectedCount} data-precedence-clamped={precedenceClampCount} data-precedence-summary={precedenceSummary}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? (cur.scene === 'response' ? 236 : 214) : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'budget'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'NEW RECORDING · max_new_tokens omitted' : 'NEW CONSTRUCTED RECORDING · one request, max_new_tokens omitted', phone ? '新构造录音 · 未填 max_new_tokens' : '新构造录音 · 一个请求，未填写 max_new_tokens')}</text>
        <text x={phone ? 18 : 30} y={phone ? 60 : 80} class="small">{t('budget = most output tokens the model may write', '预算 = 模型最多写出的输出 token 数')}</text>

        <g data-route>
          {#each route as name, i}
            <rect x={phone ? 18 + i * 54 : 30 + i * 132} y={phone ? 76 : 100} width={phone ? 48 : 116} height={phone ? 42 : 58} rx="7"
              fill={phase >= Math.min(i + 1, 1) ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= Math.min(i + 1, 1) ? 'var(--accent)' : 'var(--line)'} />
            <text x={phone ? 42 + i * 54 : 88 + i * 132} y={phone ? 101 : 135} text-anchor="middle" class="code">{name}</text>
          {/each}
        </g>

        <g data-budget-card opacity={budgetVisible ? 1 : 0.25} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 136 : 184} width={phone ? 264 : 660} height={phone ? 100 : 126} rx="9" fill="var(--bg)" stroke={budgetVisible ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 30 : 50} y={phone ? 158 : 210} class="small strong">{t('THIS RECORDING · stock duration-scaled default', '这段录音 · 默认按声音长度计算')}</text>
          <text x={phone ? 30 : 50} y={phone ? 184 : 240} class="result">max({MOSS_DIA_SHORT_BUDGET}, {MOSS_DIA_DURATION_S} × {MOSS_DIA_TOKENS_PER_AUDIO_SECOND}) = {MOSS_DIA_DEFAULT_BUDGET.toLocaleString('en-US')} tokens</text>
          <text x={phone ? 30 : 50} y={phone ? 207 : 268} class="code">{t('room for [time][speaker] words [time]', '容纳 [时间][说话人] 文字 [时间]')}</text>
          <text x={phone ? 30 : 50} y={phone ? 226 : 292} class="code">{t('a cap, not a promise to write 3,600', '这是上限，不保证一定写满 3,600')}</text>
        </g>

        <g data-budget-comparison opacity={comparisonVisible ? 1 : 0} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 250 : 334} width={phone ? 264 : 660} height={phone ? 76 : 72} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 30 : 50} y={phone ? 274 : 360} class="result">{MOSS_DIA_SHORT_DURATION_S} s → max({MOSS_DIA_SHORT_BUDGET}, {MOSS_DIA_SHORT_DURATION_S * MOSS_DIA_TOKENS_PER_AUDIO_SECOND}) = {MOSS_DIA_SHORT_BUDGET} tokens</text>
          <text x={phone ? 30 : 50} y={phone ? 300 : 388} class="small">{t('3,600 is about 7× 512; long meetings need more markup and words', '3,600 约为 512 的 7 倍；长会议需要更多标记和文字')}</text>
        </g>

        <text x={W / 2} y={phone ? 350 : 440} text-anchor="middle" class="result" opacity={questionVisible ? 1 : 0}>{t('What fills the audio side of this prompt?', '这个 prompt 的声音一侧装有什么？')}</text>
      {/if}

      {#if cur.scene === 'embeddings'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t('continuous vector = 1,024 floats the decoder reads', '连续向量 = decoder 读取的 1,024 个浮点数')}</text>
        <text x={phone ? 18 : 30} y={phone ? 62 : 82} class="result">{MOSS_DIA_DURATION_S} s × 16,000 = {MOSS_DIA_TOTAL_SAMPLES.toLocaleString('en-US')} samples</text>

        <g data-window-strip opacity={phase >= 1 ? 1 : 0.2} style="transition: opacity 300ms">
          {#each Array.from({ length: MOSS_DIA_WINDOW_COUNT }, (_, i) => i) as i}
            <rect x={phone ? 18 + i * 22 : 30 + i * 54} y={phone ? 84 : 104} width={phone ? 18 : 46} height={phone ? 32 : 46} rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={phone ? 27 + i * 22 : 53 + i * 54} y={phone ? 104 : 133} text-anchor="middle" class="code">{i === 11 ? '11' : i === 0 ? '0' : '·'}</text>
          {/each}
          <text x={phone ? 18 : 30} y={phone ? 132 : 172} class="code">12 windows · each 30 s = {MOSS_DIA_WINDOW_SAMPLES.toLocaleString('en-US')} samples</text>
        </g>

        <g data-one-window opacity={phase >= 2 ? 1 : 0.15} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 146 : 194} width={phone ? 264 : 660} height={phone ? 76 : 84} rx="8" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 30 : 50} y={phone ? 168 : 218} class="small strong">{t(phone ? 'ONE WINDOW · after the 4× time merge' : 'ONE WINDOW · feature positions after the 4× time merge', '一个 WINDOW · 4× 时间合并后的特征位置')}</text>
          <text x={phone ? 30 : 50} y={phone ? 194 : 246} class="result">({MOSS_DIA_WINDOW_SAMPLES.toLocaleString('en-US')}−1) ÷ {MOSS_DIA_FEATURE_STRIDE} floor + 1 = {MOSS_DIA_WINDOW_EMBEDDINGS}</text>
          <text x={phone ? 30 : 50} y={phone ? 212 : 266} class="code">stride = 160 × 2 × 4 = {MOSS_DIA_FEATURE_STRIDE} samples</text>
        </g>

        <g data-total-embeddings opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 236 : 298} width={phone ? 264 : 660} height={phone ? 62 : 68} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 30 : 50} y={phone ? 262 : 326} class="result">{phone ? `12 × ${MOSS_DIA_WINDOW_EMBEDDINGS} = ${MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')} vectors` : `12 × ${MOSS_DIA_WINDOW_EMBEDDINGS} = ${MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')} continuous vectors`}</text>
          <text x={phone ? 30 : 50} y={phone ? 284 : 350} class="code">E_audio[{MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')}, {MOSS_DIA_HIDDEN_SIZE}]</text>
        </g>

        <g data-prompt-embeddings opacity={phase >= 4 ? 1 : 0.1} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 312 : 386} width={phone ? 264 : 660} height={phone ? 76 : 64} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 30 : 50} y={phone ? 334 : 410} class="code">IDs: [10,151669,P,…,P,151670,11]</text>
          <text x={phone ? 30 : 50} y={phone ? 356 : 432} class="code">{t(phone ? 'float row: text + E_audio + text' : 'float row (not IDs): text vectors + E_audio + text vectors', '浮点行（不是 ID）：文本向量 + E_audio + 文本向量')}</text>
        </g>
        <text x={W / 2} y={phone ? 414 : 474} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('How do these vectors become labelled text?', '这些向量怎样变成带标签的文字？')}</text>
      {/if}

      {#if cur.scene === 'markup'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t('segment = start + speaker-prefixed text + end', '片段 = 开始时间 + 带说话人前缀的文字 + 结束时间')}</text>
        <g data-prefill>
          <rect x={phone ? 18 : 30} y={phone ? 62 : 82} width={phone ? 264 : 660} height={phone ? 62 : 70} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 30 : 50} y={phone ? 84 : 106} class="small strong">PREFILL · {MOSS_DIA_AUDIO_EMBEDDINGS.toLocaleString('en-US')} prompt positions</text>
          <rect x={phone ? 30 : 50} y={phone ? 96 : 120} width={(phone ? 232 : 610) * MOSS_DIA_PREFILL_CHUNKS[0] / MOSS_DIA_AUDIO_EMBEDDINGS} height={phone ? 16 : 18} rx="4" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 38 : 58} y={phone ? 109 : 134} class="code">{phase >= 1 ? `${MOSS_DIA_PREFILL_CHUNKS[0]} read` : 'waiting'}</text>
          <rect x={(phone ? 38 : 60) + (phone ? 232 : 610) * MOSS_DIA_PREFILL_CHUNKS[0] / MOSS_DIA_AUDIO_EMBEDDINGS} y={phone ? 96 : 120} width={(phone ? 232 : 610) * MOSS_DIA_PREFILL_CHUNKS[1] / MOSS_DIA_AUDIO_EMBEDDINGS} height={phone ? 16 : 18} rx="4" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x={(phone ? 42 : 68) + (phone ? 232 : 610) * MOSS_DIA_PREFILL_CHUNKS[0] / MOSS_DIA_AUDIO_EMBEDDINGS} y={phone ? 109 : 134} class="code">{phase >= 1 ? `+${MOSS_DIA_PREFILL_CHUNKS[1]}` : '…'}</text>
        </g>

        <g data-markup-rows>
          <text x={phone ? 18 : 30} y={phone ? 148 : 182} class="small strong">DECODE · one token at a time, markup preserved</text>
          {#each MOSS_DIA_MARKUP_ROWS as row, i}
            <g opacity={phase >= i + 2 ? 1 : 0.15} style="transition: opacity 300ms">
              <rect x={phone ? 18 : 30} y={phone ? 160 + i * 48 : 196 + i * 54} width={phone ? 264 : 660} height={phone ? 38 : 44} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={phone ? 30 : 50} y={phone ? 184 + i * 48 : 224 + i * 54} class="code">{row}</text>
            </g>
          {/each}
        </g>

        <g data-segment-rows opacity={phase >= 4 ? 1 : 0.1} style="transition: opacity 300ms">
          <text x={phone ? 18 : 30} y={phone ? 274 : 326} class="small strong">verbose_json · two response segments</text>
          {#each MOSS_DIA_SEGMENTS as segment, i}
            <rect x={phone ? 18 : 30} y={phone ? 286 + i * 54 : 340 + i * 48} width={phone ? 264 : 660} height={phone ? 44 : 40} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={phone ? 30 : 50} y={phone ? 313 + i * 54 : 366 + i * 48} class="code">{phone ? `${segment.id} · ${segment.start.toFixed(1)}–${segment.end.toFixed(1)} · ${segment.text}` : `id=${segment.id} · start=${segment.start.toFixed(1)} · end=${segment.end.toFixed(1)} · text="${segment.text}"`}</text>
          {/each}
        </g>
        <text x={W / 2} y={phone ? 434 : 466} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('When can decoded text reach the client?', 'decode 出的文字何时能交给客户端？')}</text>
      {/if}

      {#if cur.scene === 'streaming'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t('pending = decoded text waiting for one client delta', 'pending = 等待组成一次客户端 delta 的文字')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 78} class="small">{t(phone ? 'UTF-8 = character bytes · partial tail waits' : 'UTF-8 = bytes that make characters; a trailing incomplete sequence waits', 'UTF-8 = 组成字符的字节；末尾序列不完整时等待')}</text>
        <g data-prefill-gate>
          <rect x={phone ? 18 : 30} y={phone ? 72 : 94} width={phone ? 264 : 660} height={phone ? 40 : 48} rx="7" fill={phase >= 1 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={phase >= 1 ? 'var(--gen)' : 'var(--accent)'} />
          <text x={phone ? 30 : 50} y={phone ? 97 : 124} class="code">{phase >= 1 ? t('prefill done → pending buffer opens', 'prefill 完成 → 缓冲区放行') : t(phone ? `${MOSS_DIA_AUDIO_EMBEDDINGS}>${MOSS_DIA_PREFILL_CHUNK_SIZE} · prefill → no delta` : `${MOSS_DIA_AUDIO_EMBEDDINGS} > ${MOSS_DIA_PREFILL_CHUNK_SIZE} · chunked prefill holds stream output`, phone ? `${MOSS_DIA_AUDIO_EMBEDDINGS}>${MOSS_DIA_PREFILL_CHUNK_SIZE} · prefill 中不发 delta` : `${MOSS_DIA_AUDIO_EMBEDDINGS} > ${MOSS_DIA_PREFILL_CHUNK_SIZE} · 分块 prefill 期间不发流式文字`)}</text>
        </g>
        <text x={phone ? 18 : 30} y={phone ? 128 : 164} class="small strong">{t(phone ? `TEST interval=${MOSS_DIA_STREAM_TEST_INTERVAL_MS} ms · default=${MOSS_DIA_STREAM_DEFAULT_INTERVAL_MS} ms` : `PUBLIC TEST · interval=${MOSS_DIA_STREAM_TEST_INTERVAL_MS} ms · production default=${MOSS_DIA_STREAM_DEFAULT_INTERVAL_MS} ms`, phone ? `测试间隔=${MOSS_DIA_STREAM_TEST_INTERVAL_MS} ms · 默认=${MOSS_DIA_STREAM_DEFAULT_INTERVAL_MS} ms` : `公开测试 · 间隔=${MOSS_DIA_STREAM_TEST_INTERVAL_MS} ms · 生产默认=${MOSS_DIA_STREAM_DEFAULT_INTERVAL_MS} ms`)}</text>

        <g data-stream-first opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 138 : 176} width={phone ? 264 : 660} height={phone ? 42 : 44} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 30 : 50} y={phone ? 156 : 196} class="code">token A</text>
          <text x={phone ? 30 : 50} y={phone ? 174 : 214} class="code">pending=[] → emit "A"</text>
        </g>
        <g data-stream-pending opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 184 : 228} width={phone ? 264 : 660} height={phone ? 42 : 44} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 30 : 50} y={phone ? 202 : 248} class="code">token B</text>
          <text x={phone ? 30 : 50} y={phone ? 220 : 266} class="code">pending=[B] → no delta</text>
        </g>
        <g data-stream-interval opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 230 : 280} width={phone ? 264 : 660} height={phone ? 42 : 44} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 30 : 50} y={phone ? 248 : 300} class="code">wait {MOSS_DIA_STREAM_TEST_WAIT_MS} ms + token C</text>
          <text x={phone ? 30 : 50} y={phone ? 266 : 318} class="code">pending=[] → emit "{MOSS_DIA_STREAM_TEST_BATCH}"</text>
        </g>

        <text x={phone ? 18 : 30} y={phone ? 292 : 348} class="small strong">{t('PUBLIC UTF-8 TEST · same pending buffer', '公开 UTF-8 测试 · 同一个等待缓冲区')}</text>
        <g data-utf8-hold opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 302 : 360} width={phone ? 264 : 660} height={phone ? 42 : 40} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 30 : 50} y={phone ? 320 : 380} class="code">bytes {MOSS_DIA_STREAM_INCOMPLETE_HEX}</text>
          <text x={phone ? 30 : 50} y={phone ? 338 : 396} class="code">{t(phone ? 'trailing char incomplete → no delta' : 'trailing character incomplete → no delta', '末尾字符不完整 → 不发 delta')}</text>
        </g>
        <g data-utf8-release opacity={phase >= 5 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 350 : 408} width={phone ? 264 : 660} height={phone ? 42 : 40} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 30 : 50} y={phone ? 368 : 428} class="code">bytes {MOSS_DIA_STREAM_COMPLETION_HEX}</text>
          <text x={phone ? 30 : 50} y={phone ? 386 : 444} class="code">pending=[] → emit "{MOSS_DIA_STREAM_COMPLETION_TEXT}"</text>
        </g>
        <text x={W / 2} y={phone ? 420 : 474} text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('How do hotwords change this request?', 'hotword 怎样改变这个请求？')}</text>
      {/if}

      {#if cur.scene === 'hotwords'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t('hotword = a name or term added to the instruction', 'hotword = 添加到指令中的名字或术语')}</text>
        <g data-original-prompt>
          <rect x={phone ? 18 : 30} y={phone ? 72 : 88} width={phone ? 264 : 660} height={phone ? 58 : 66} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 30 : 50} y={phone ? 94 : 112} class="small strong">ORIGINAL INSTRUCTION</text>
          <text x={phone ? 30 : 50} y={phone ? 118 : 140} class="result">{MOSS_DIA_HOTWORD_PROMPT}</text>
        </g>
        <g data-hotword-terms opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 146 : 174} width={phone ? 264 : 660} height={phone ? 64 : 66} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 30 : 50} y={phone ? 168 : 198} class="small strong">keyterms · two strings</text>
          <text x={phone ? 30 : 50} y={phone ? 194 : 226} class="result">[{MOSS_DIA_HOTWORDS.map((term) => `"${term}"`).join(', ')}]</text>
        </g>
        <g data-hotword-instruction opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 226 : 260} width={phone ? 264 : 660} height={phone ? 92 : 94} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 30 : 50} y={phone ? 248 : 284} class="small strong">INSTRUCTION SENT TO THE CHAT TEMPLATE</text>
          <text x={phone ? 30 : 50} y={phone ? 272 : 310} class="code">{MOSS_DIA_HOTWORD_PROMPT}</text>
          <text x={phone ? 30 : 50} y={phone ? 296 : 336} class="result">{MOSS_DIA_HOTWORD_SUFFIX}</text>
        </g>
        <g data-hotword-consumer opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 334 : 374} width={phone ? 264 : 660} height={phone ? 56 : 56} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 30 : 50} y={phone ? 356 : 398} class="code">{t('model reads this instruction', '模型读取这条指令')}</text>
          <text x={phone ? 30 : 50} y={phone ? 378 : 422} class="code">applied_keyterms={MOSS_DIA_HOTWORD_COUNT} · {t('no accuracy claim', '不声称识别更准')}</text>
        </g>
        <text x={W / 2} y={phone ? 420 : 466} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('What does the caller finally receive?', '调用方最后收到什么？')}</text>
      {/if}

      {#if cur.scene === 'response'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? '360 s recap · separate 3 s verbose_json' : '360 s request recap above · separate 3 s verbose_json below, not Step 4 deltas', phone ? '上：360 秒回顾 · 下：独立 3 秒 verbose_json' : '上：360 秒请求回顾 · 下：独立 3 秒 verbose_json，不是第 4 步 delta')}</text>
        <g data-response-route>
          {#if phone}
            <text x="18" y="58" class="code">{responsePhoneRoute.join(' → ')}</text>
          {:else}
            {#each responseRoute as name, i}
              <rect x={30 + i * 132} y="82" width="116" height="54" rx="6" fill="var(--bg)" stroke="var(--line)" />
              <text x={88 + i * 132} y="108" text-anchor="middle" class="code">{name}</text>
            {/each}
          {/if}
        </g>

        <g data-response-markup opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
          {#if !phone}<rect x="30" y="154" width="320" height="170" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />{/if}
          <text x={phone ? 18 : 48} y={phone ? 76 : 178} class="small strong">{t('SEPARATE 3 s PARSER FIXTURE', '独立 3 秒 parser fixture')}</text>
          {#if !phone}<text x="48" y="198" class="code">decoded markup → parse_segments</text>{/if}
          {#each MOSS_DIA_MARKUP_ROWS as row, i}
            <text x={phone ? 18 : 48} y={phone ? 94 + i * 18 : 239 + i * 50} class="code">{row}</text>
          {/each}
        </g>

        <g data-response-records>
          {#if !phone}
            <rect x="370" y="154" width="320" height="170" rx="8" fill="var(--bg)" stroke="var(--gen)" />
            <text x="388" y="198" class="code">parsed: {parsedSegmentCount} / {MOSS_DIA_SEGMENTS.length}</text>
          {/if}
          <text x={phone ? 18 : 388} y={phone ? 130 : 178} class="small strong">{phone ? t(`not Step 4 deltas · parse_segments · ${parsedSegmentCount}/${MOSS_DIA_SEGMENTS.length}`, `不是第 4 步 delta · parse_segments · ${parsedSegmentCount}/${MOSS_DIA_SEGMENTS.length}`) : 'verbose_json · parse_segments'}</text>
          {#each MOSS_DIA_SEGMENTS as segment, i}
            <g data-response-segment={segment.id} data-state={parsedSegmentCount > i ? 'parsed' : 'waiting'} opacity={parsedSegmentCount > i ? 1 : 0.28} style="transition: opacity 300ms">
              <rect x={phone ? 18 : 388} y={phone ? 138 + i * 24 : 214 + i * 50} width={phone ? 264 : 284} height={phone ? 20 : 42} rx="5" fill={parsedSegmentCount > i ? 'var(--gen-soft)' : 'var(--bg)'} stroke={parsedSegmentCount > i ? 'var(--gen)' : 'var(--line)'} />
              {#if parsedSegmentCount > i}
                {#if phone}
                  <text x="26" y={153 + i * 24} class="code">{segment.id} · {segment.start.toFixed(1)}–{segment.end.toFixed(1)} · {segment.text}</text>
                {:else}
                  <text x="400" y={231 + i * 50} class="code">id={segment.id} · start={segment.start.toFixed(1)} · end={segment.end.toFixed(1)}</text>
                  <text x="400" y={249 + i * 50} class="code">text="{segment.text}"</text>
                {/if}
              {:else}
                <text x={phone ? 26 : 400} y={phone ? 153 + i * 24 : 239 + i * 50} class="code">segment {i} · {t('waiting', '等待')}</text>
              {/if}
            </g>
          {/each}
        </g>

        <g data-response-caller opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
          {#if !phone}<rect x="30" y="342" width="320" height="108" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />{/if}
          <text x={phone ? 18 : 48} y={phone ? 196 : 366} class="small strong">CALLER · applied_keyterms={MOSS_DIA_HOTWORD_COUNT}{phone ? ` · ${callerSegmentCount}/${MOSS_DIA_SEGMENTS.length}` : ''}</text>
          <text x={phone ? 18 : 48} y={phone ? 212 : 390} class="code">payload.get("segments", []){phone ? '' : ` → ${callerSegmentCount} / ${MOSS_DIA_SEGMENTS.length}`}</text>
          {#if callerSegmentCount === MOSS_DIA_SEGMENTS.length}
            <text x={phone ? 18 : 48} y={phone ? 228 : 412} class="code">[0.00–1.20] {MOSS_DIA_SEGMENTS[0].text}</text>
            <text x={phone ? 18 : 48} y={phone ? 244 : 434} class="code">[1.30–3.00] {MOSS_DIA_SEGMENTS[1].text}</text>
          {:else}
            <text x={phone ? 18 : 48} y={phone ? 228 : 412} class="code">{t('caller display: waiting', '调用方显示：等待')}</text>
          {/if}
        </g>

        <g data-response-next opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">
          {#if !phone}<rect x="370" y="342" width="320" height="108" rx="8" fill="var(--bg)" stroke="var(--line)" />{/if}
          <text x={phone ? 18 : 388} y={phone ? 258 : 366} class="small strong">{t(phone ? `NEXT · new 60 s · duration ${MOSS_DIA_COMPARE_DURATION_BUDGET}` : 'NEXT · NEW 60 s COMPARISON', phone ? `下一步 · 新 60 秒比较 · 时长值 ${MOSS_DIA_COMPARE_DURATION_BUDGET}` : '下一步 · 新的 60 秒比较例')}</text>
          {#if !phone}<text x="388" y="390" class="code">duration candidate = {MOSS_DIA_COMPARE_DURATION_BUDGET} tokens</text>{/if}
          <text x={phone ? 18 : 388} y={phone ? 276 : 412} class="code">{t(phone ? 'request vs server: which cap wins?' : 'request vs server-fixed cap: which wins?', phone ? '请求值和服务器固定值冲突时，谁先生效？' : '请求值和服务器固定值冲突时，谁先生效？')}</text>
          {#if !phone}<text x="388" y="434" class="code">{t('Then what does the context clamp do?', '随后上下文截断会做什么？')}</text>{/if}
        </g>
      {/if}

      {#if cur.scene === 'precedence'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? `NEW ${MOSS_DIA_COMPARE_DURATION_S} s · duration=${MOSS_DIA_COMPARE_DURATION_BUDGET} · context=${MOSS_DIA_COMPARE_REMAINING_CONTEXT}` : `request = caller field · server fixed = operator cap · remaining context = free output space`, phone ? `新 ${MOSS_DIA_COMPARE_DURATION_S} 秒比较 · 时长值=${MOSS_DIA_COMPARE_DURATION_BUDGET} · 上下文=${MOSS_DIA_COMPARE_REMAINING_CONTEXT}` : '请求值 = 调用方字段 · 服务器固定值 = operator 上限 · 剩余上下文 = 可写输出的空间')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="small">{t(phone ? 'request=caller · fixed=operator · constructed' : `NEW ${MOSS_DIA_COMPARE_DURATION_S} s AUDIO FOR A/B/C · duration=max(${MOSS_DIA_MIN_TOKENS},${MOSS_DIA_COMPARE_DURATION_S}×${MOSS_DIA_TOKENS_PER_AUDIO_SECOND})=${MOSS_DIA_COMPARE_DURATION_BUDGET} · remaining=${MOSS_DIA_COMPARE_REMAINING_CONTEXT} (constructed)`, phone ? '请求值=调用方 · 固定值=operator · 构造例' : `A/B/C 另用新的 ${MOSS_DIA_COMPARE_DURATION_S} 秒比较例 · 时长公式=max(${MOSS_DIA_MIN_TOKENS},${MOSS_DIA_COMPARE_DURATION_S}×${MOSS_DIA_TOKENS_PER_AUDIO_SECOND})=${MOSS_DIA_COMPARE_DURATION_BUDGET} · 剩余=${MOSS_DIA_COMPARE_REMAINING_CONTEXT}（构造）`)}</text>
        <g data-precedence-cases>
          {#each precedenceCases as item, i}
            <g data-precedence-case={item.id} data-selected={precedenceSelectedCount > i} data-final={precedenceClampCount > i ? item.final : 'pending'}>
              <rect x={phone ? 18 : 30 + i * 225} y={phone ? 72 + i * 68 : 104} width={phone ? 264 : 210} height={phone ? 58 : 280} rx="8" fill={precedenceClampCount > i ? 'var(--gen-soft)' : precedenceSelectedCount > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={precedenceClampCount > i ? 'var(--gen)' : precedenceSelectedCount > i ? 'var(--accent)' : 'var(--line)'} />
              <text x={phone ? 28 : 48 + i * 225} y={phone ? 88 + i * 68 : 128} class="small strong">{item.id} · {t(item.title, item.titleZh)}</text>
              <text x={phone ? 28 : 48 + i * 225} y={phone ? 106 + i * 68 : 154} class="code">request={item.request} · fixed={item.operator}{phone ? ` · duration=${MOSS_DIA_COMPARE_DURATION_BUDGET}` : ''}</text>
              {#if !phone}<text x={48 + i * 225} y="176" class="code">duration={MOSS_DIA_COMPARE_DURATION_BUDGET}</text>{/if}
              {#if !phone}<text x={48 + i * 225} y="198" class="code">remaining={MOSS_DIA_COMPARE_REMAINING_CONTEXT}</text>{/if}
              <text data-selected-label x={phone ? 28 : 48 + i * 225} y={phone ? 122 + i * 68 : 230} class="code" style:fill={precedenceSelectedCount > i ? 'var(--accent)' : 'var(--fg)'}>{precedenceSelectedCount > i ? `selected=${item.selected}` : t('selected: pending', '选择值：等待')}</text>
              {#if phone && precedenceClampCount > i}
                <text data-clamp-label x="140" y={122 + i * 68} class="code" style:fill="var(--gen)">→ min({item.selected},{MOSS_DIA_COMPARE_REMAINING_CONTEXT})={item.final}</text>
              {/if}
              {#if !phone}
                <text x={48 + i * 225} y="258" class="small strong">{precedenceSelectedCount > i ? t(item.id === 'B' ? 'request value wins' : item.id === 'A' ? 'fixed value wins' : 'duration formula wins', item.id === 'B' ? '请求值生效' : item.id === 'A' ? '固定值生效' : '时长公式生效') : t('waiting for selection', '等待选择')}</text>
              {/if}
              {#if !phone}<text x={48 + i * 225} y="286" class="code" style:fill="var(--gen)" opacity={precedenceClampCount > i ? 1 : 0}>{`min(${item.selected},${MOSS_DIA_COMPARE_REMAINING_CONTEXT})=${item.final}`}</text>{/if}
              {#if !phone}<text x={48 + i * 225} y="316" class="result" opacity={precedenceClampCount > i ? 1 : 0}>final={item.final}</text>{/if}
            </g>
          {/each}
        </g>
        <g data-precedence-summary opacity={precedenceSummary ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 280 : 414} text-anchor="middle" class="result">{t(phone ? 'request → fixed → duration → clamp' : 'request → server fixed → duration → context clamp', phone ? '请求值 → 固定值 → 时长公式 → 截断' : '请求值 → 服务器固定值 → 时长公式 → 上下文截断')}</text>
          <text x={W / 2} y={phone ? 296 : 444} text-anchor="middle" class="small strong">{t(phone ? `CHAPTER CLOSES · min(selected,${MOSS_DIA_COMPARE_REMAINING_CONTEXT})` : 'CHAPTER CLOSES · choose the first present cap, then clamp', phone ? `本章收尾 · min(选择值,${MOSS_DIA_COMPARE_REMAINING_CONTEXT})` : '本章收尾 · 先选第一个存在的上限，再做上下文截断')}</text>
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed example · tests read, not run' : 'Constructed example · public implementation and tests read, not run', phone ? '构造例 · 测试只读未跑' : '构造例 · 公开实现和测试只读未跑')}</text>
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
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
    :global(.viz:has(svg[data-scene="response"]) > .controls .caption),
    :global(.viz:has(svg[data-scene="precedence"]) > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 2); }
  }
</style>
