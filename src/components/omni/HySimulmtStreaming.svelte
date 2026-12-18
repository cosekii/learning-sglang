<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { HY_SAMPLE_RATE, HY_TURN_SAMPLES, HY_SEGMENT_SAMPLES, HY_DECODE_INTERVAL_MS, HY_HOP_LENGTH, HY_MEL_FRAME_MS, HY_TURN_MEL_FRAMES, HY_TURN_ENCODER_FRAMES, HY_TURN_AUDIO_POSITIONS, HY_TURN_FULL_PAIRS, HY_TURN_PADDED_PAIRS, HY_PARTIAL1_TEXT, HY_PARTIAL2_TEXT, HY_PARTIAL_AUDIO_POSITIONS, HY_SEGMENT_ENCODER_FRAMES, HY_TURN_END, HY_FINAL_TEXT, HY_FINAL_AUDIO_POSITIONS, HY_SEGMENT_MEL_FRAMES, HY_FINAL_FULL_PAIRS } from '../../omni/numbers';

  type Scene = 'timeline' | 'packing' | 'emptyTurn' | 'resubmit' | 'freshFinal' | 'delivery';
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
    scene: 'timeline',
    caption: 'Hy-SimulMT can try after 25,600 samples, then again at 51,200. Final-only waits for all 51,200 samples.',
    captionZh: '收到 25,600 个采样可先试译，收满 51,200 个后再试。final-only 要等全部采样。',
    title: 'TRY BEFORE THE SEGMENT CLOSES',
    titleZh: '在输入结束前先试译',
    phoneTitle: 'TRY BEFORE THE END',
    phoneTitleZh: '结束前先试译',
    phases: ['empty', 'first-partial', 'second-partial', 'final-only', 'question'],
  }, {
    scene: 'packing',
    caption: 'One 1.6 s turn becomes 160 mel frames, then 21 encoder frames. Pairing those frames makes 11 audio positions.',
    captionZh: '1.6 秒声音先变成 160 个 mel 帧，再变成 21 个 encoder 帧。两两合并后得到 11 个音频位置。',
    title: 'PACK 1.6 SECONDS INTO 11 POSITIONS',
    titleZh: '把 1.6 秒装进 11 个音频位置',
    phoneTitle: '1.6 SECONDS → 11 POSITIONS',
    phoneTitleZh: '1.6 秒 → 11 格',
    phases: ['samples', 'mel', 'convolution', 'encoder', 'pairs', 'padding', 'question'],
  }, {
    scene: 'emptyTurn',
    caption: 'A successful empty partial still appends its sample boundary and empty text. The next request carries that record.',
    captionZh: '成功的空 partial 也会记下声音边界和空文字。下一次请求会带上这条记录。',
    title: 'EMPTY TEXT STILL MAKES HISTORY',
    titleZh: '空译文也写入历史',
    phoneTitle: 'EMPTY TEXT → HISTORY',
    phoneTitleZh: '空译文 → 历史',
    phases: ['initial', 'build', 'result', 'append', 'question'],
  }, {
    scene: 'resubmit',
    caption: 'Request 2 resends all 51,200 samples and the empty turn. Two 11-position turns make 22.',
    captionZh: '第二个请求重发 51,200 个采样和空轮。两个 11 格轮次共占 22 格。',
    title: 'RESUBMIT TWO TURNS',
    titleZh: '重发两个轮次',
    phoneTitle: 'TWO TURNS · 22 POSITIONS',
    phoneTitleZh: '两轮 · 22 格',
    phases: ['initial', 'cumulative', 'split', 'previous-turn', 'current-turn', 'result', 'append'],
  }, {
    scene: 'freshFinal',
    caption: 'The final omits history and uses one whole clip. The same 42 encoder frames fill 21 positions, not 22.',
    captionZh: 'final 不带历史，只读整段声音。同样的 42 个 encoder 帧占 21 格，不是 22 格。',
    title: 'FINAL STARTS WITHOUT HISTORY',
    titleZh: 'final 不带历史重新翻译',
    phoneTitle: 'FINAL · NO HISTORY · 21',
    phoneTitleZh: 'final · 不带历史 · 21 格',
    phases: ['partial', 'commit', 'ordinary', 'whole', 'positions', 'result', 'question'],
  }, {
    scene: 'delivery',
    caption: 'The client shows the partial text, then replaces it with the final. transcription.completed uses the final text.',
    captionZh: '客户端先显示「你好」，再替换成最终译文。transcription.completed 使用最终译文。',
    title: 'ONE SEGMENT REACHES THE CLIENT',
    titleZh: '同一段译文交给客户端',
    phoneTitle: 'ONE SEGMENT TO CLIENT',
    phoneTitleZh: '同一段交给客户端',
    phases: ['initial', 'empty-suppressed', 'partial-event', 'commit-receipt', 'final-event', 'committed', 'completed', 'recap'],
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
  const H = $derived(phone ? (cur.scene === 'packing' ? 470 : cur.scene === 'emptyTurn' ? 450 : cur.scene === 'resubmit' ? 488 : cur.scene === 'freshFinal' ? 500 : cur.scene === 'delivery' ? 520 : 470) : (cur.scene === 'packing' ? 500 : cur.scene === 'emptyTurn' ? 470 : cur.scene === 'resubmit' ? 500 : cur.scene === 'freshFinal' ? 520 : cur.scene === 'delivery' ? 540 : 520));
  const fmt = (n: number) => n.toLocaleString('en-US');
  const finalSamples = $derived(phase >= 3 ? HY_SEGMENT_SAMPLES : 0);
  const partialSamples = $derived(phase >= 2 ? HY_SEGMENT_SAMPLES : phase >= 1 ? HY_TURN_SAMPLES : 0);
  const partialRequestCount = $derived(phase >= 2 ? 2 : phase >= 1 ? 1 : 0);
  const melFrames = $derived(cur.scene === 'packing' && phase >= 1 ? HY_TURN_MEL_FRAMES : 0);
  const encoderFrames = $derived(cur.scene === 'packing' && phase >= 3 ? HY_TURN_ENCODER_FRAMES : 0);
  const audioPositions = $derived(cur.scene === 'packing' && phase >= 5 ? HY_TURN_AUDIO_POSITIONS : 0);
  const pendingEndSample = $derived(cur.scene === 'emptyTurn' && phase >= 1 ? HY_TURN_SAMPLES : 0);
  const historyCount = $derived(cur.scene === 'emptyTurn' ? (phase >= 3 ? 1 : 0) : cur.scene === 'resubmit' ? (phase >= 6 ? 2 : 1) : cur.scene === 'freshFinal' ? 2 : 0);
  const partial2Positions = $derived(cur.scene === 'resubmit' && phase >= 4 ? HY_PARTIAL_AUDIO_POSITIONS : 0);
  const turnPositions = Array.from({ length: HY_TURN_AUDIO_POSITIONS }, (_, index) => index);
  const finalPositions = $derived(cur.scene === 'freshFinal' && phase >= 4 ? HY_FINAL_AUDIO_POSITIONS : 0);
  const partialCells = Array.from({ length: HY_PARTIAL_AUDIO_POSITIONS }, (_, index) => index);
  const finalCells = Array.from({ length: HY_FINAL_AUDIO_POSITIONS }, (_, index) => index);
  const clientText = $derived(cur.scene === 'delivery' ? (phase >= 4 ? HY_FINAL_TEXT : phase >= 2 ? HY_PARTIAL2_TEXT : HY_PARTIAL1_TEXT) : '');
  const committedCount = $derived(cur.scene === 'delivery' && phase >= 5 ? 1 : 0);
  const completed = $derived(cur.scene === 'delivery' && phase >= 6);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-final-samples={finalSamples} data-partial-samples={partialSamples} data-partial-request-count={partialRequestCount} data-mel-frames={melFrames} data-encoder-frames={encoderFrames} data-audio-positions={audioPositions} data-history-count={historyCount} data-pending-end-sample={pendingEndSample} data-partial2-positions={partial2Positions} data-final-positions={finalPositions} data-client-text={clientText} data-committed-count={committedCount} data-completed={completed}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'timeline'}
        <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
        <text x={phone ? 18 : 30} y={phone ? 42 : 55} class="small">{t('NEW CONSTRUCTED EXAMPLE', '新构造例')}</text>
        <text x={phone ? 18 : 30} y={phone ? 62 : 75} class="small">{t('English speech → Chinese text', '英文语音 → 中文文字')}</text>
        <text x={phone ? 18 : 30} y={phone ? 82 : 95} class="small">{t(phone ? 'audio → Hy-SimulMT → client text' : 'ROUTE · audio → Hy-SimulMT model → client text', phone ? '声音 → Hy-SimulMT → 客户端文字' : '路线 · 声音 → Hy-SimulMT 模型 → 客户端文字')}</text>
        <text x={phone ? 18 : 30} y={phone ? 102 : 115} class="small">{t('partial = an attempt before input closes', 'partial = 输入结束前的一次尝试')}</text>
        <g transform="translate(0 20)">
        <rect x={phone ? 18 : 30} y={phone ? 98 : 114} width={phone ? 264 : 660} height={phone ? 68 : 60} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 30 : 48} y={phone ? 122 : 139} class="code">{fmt(HY_SAMPLE_RATE)} samples/s × {HY_DECODE_INTERVAL_MS / 1000} s = {fmt(HY_TURN_SAMPLES)} samples</text>
        <text x={phone ? 30 : 48} y={phone ? 148 : 165} class="code">{fmt(HY_TURN_SAMPLES)} × 2 = {fmt(HY_SEGMENT_SAMPLES)} samples = 3.2 s</text>

        {#if !phone}
          <g data-panel="partials">
            <rect x="30" y="190" width="660" height="108" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="214" class="small strong">{t('WITH PARTIALS · shipped path · same audio-time scale', '使用 PARTIAL · 实际路线 · 同一把声音时间尺')}</text>
            <rect x="48" y="230" width="600" height="22" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <rect data-partial-audio x="48" y="230" width={600 * partialSamples / HY_SEGMENT_SAMPLES} height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="48" y="270" class="tag">0</text>
            <text x="348" y="270" text-anchor="middle" class="tag">1.6 s</text>
            <text x="648" y="270" text-anchor="end" class="tag">3.2 s</text>
            <text x="48" y="290" class="code" opacity={phase >= 1 ? 1 : 0.2}>{phase >= 2 ? t(`partial 1 at ${fmt(HY_TURN_SAMPLES)} · partial 2 at ${fmt(HY_SEGMENT_SAMPLES)}`, `partial 1：${fmt(HY_TURN_SAMPLES)} · partial 2：${fmt(HY_SEGMENT_SAMPLES)}`) : phase >= 1 ? t(`partial 1 eligible · ${fmt(HY_TURN_SAMPLES)} samples`, `partial 1 可发起 · ${fmt(HY_TURN_SAMPLES)} 个采样`) : t('partials: waiting', 'partials：等待')}</text>
          </g>
          <g data-panel="final-only">
            <rect x="30" y="314" width="660" height="108" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="338" class="small strong">{t('FINAL-ONLY · teaching comparison', '只做 FINAL · 教学对照')}</text>
            <rect x="48" y="354" width="600" height="22" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <rect data-final-audio x="48" y="354" width={600 * finalSamples / HY_SEGMENT_SAMPLES} height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="48" y="394" class="tag">0</text>
            <text x="348" y="394" text-anchor="middle" class="tag">1.6 s</text>
            <text x="648" y="394" text-anchor="end" class="tag">3.2 s</text>
            <text x="48" y="414" class="code" opacity={phase >= 3 ? 1 : 0.2}>{phase >= 3 ? t(`request eligible · ${fmt(HY_SEGMENT_SAMPLES)} samples`, `请求可发起 · ${fmt(HY_SEGMENT_SAMPLES)} 个采样`) : t('request: waiting', '请求：等待')}</text>
          </g>
          <rect x="30" y="432" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="442" class="tag">{t('blue = received audio', '蓝 = 已收到的声音')}</text>
          <text data-next-question="audio-positions" x="360" y="460" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('What fills one early request?', '一次提前请求装有什么？')}</text>
          <text x="360" y="490" text-anchor="middle" class="footnote">{t('Audio arrival only · decode time not measured', '只画声音到达 · 未测 decode 时间')}</text>
        {:else}
          <g data-panel="partials">
            <rect x="18" y="182" width="264" height="94" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="202" class="small strong">{t('WITH PARTIALS · shipped · same scale', '使用 PARTIAL · 实际路线 · 同一尺')}</text>
            <rect x="28" y="216" width="244" height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-partial-audio x="28" y="216" width={244 * partialSamples / HY_SEGMENT_SAMPLES} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="249" class="tag">0</text>
            <text x="150" y="249" text-anchor="middle" class="tag">1.6 s</text>
            <text x="272" y="249" text-anchor="end" class="tag">3.2 s</text>
            <text x="28" y="268" class="code" opacity={phase >= 1 ? 1 : 0.2}>{phase >= 2 ? `partial 1: ${fmt(HY_TURN_SAMPLES)} · 2: ${fmt(HY_SEGMENT_SAMPLES)}` : phase >= 1 ? `partial 1 · ${fmt(HY_TURN_SAMPLES)}` : t('partials: waiting', 'partials：等待')}</text>
          </g>
          <g data-panel="final-only">
            <rect x="18" y="286" width="264" height="94" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="306" class="small strong">{t('FINAL-ONLY · teaching comparison', '只做 FINAL · 教学对照')}</text>
            <rect x="28" y="320" width="244" height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-final-audio x="28" y="320" width={244 * finalSamples / HY_SEGMENT_SAMPLES} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="353" class="tag">0</text>
            <text x="150" y="353" text-anchor="middle" class="tag">1.6 s</text>
            <text x="272" y="353" text-anchor="end" class="tag">3.2 s</text>
            <text x="28" y="372" class="code" opacity={phase >= 3 ? 1 : 0.2}>{phase >= 3 ? `${t('request', '请求')} · ${fmt(HY_SEGMENT_SAMPLES)}` : t('request: waiting', '请求：等待')}</text>
          </g>
          <rect x="18" y="390" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="33" y="399" class="tag">{t('blue = received audio', '蓝 = 已收到声音')}</text>
          <text data-next-question="audio-positions" x="150" y="420" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('What fills an early request?', '提前请求装什么？')}</text>
          <text x="150" y="440" text-anchor="middle" class="footnote">{t('audio arrival · no decode timing', '声音到达 · 未测 decode')}</text>
        {/if}
        </g>
      {:else if cur.scene === 'packing'}
        <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
        <text x={phone ? 18 : 30} y={phone ? 42 : 55} class="small">{t(phone ? 'mel = 10 ms of sound features' : 'mel frame = 10 ms of sound features · encoder frame = condensed features', phone ? 'mel 帧 = 10 ms 声音特征' : 'mel 帧 = 10 ms 声音特征 · encoder 帧 = 压缩后的特征')}</text>
        <text x={phone ? 18 : 30} y={phone ? 62 : 78} class="small">{t(phone ? 'audio position = prompt sound slot' : 'audio position = one sound slot in the model prompt', phone ? '音频位置 = prompt 声音格' : '音频位置 = 模型 prompt 里留给声音的一格')}</text>
        {#if !phone}
          <g data-shape="samples">
            <rect x="30" y="104" width="150" height="150" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="48" y="130" class="small strong">SOUND</text>
            <text x="48" y="164" class="code">{fmt(HY_TURN_SAMPLES)}</text>
            <text x="48" y="188" class="code">samples</text>
            <text x="48" y="222" class="code">{t('1.6 seconds', '1.6 秒')}</text>
          </g>
          <path d="M 182 179 H 196" stroke="var(--line)" stroke-width="2" />
          <g data-shape="mel" opacity={phase >= 1 ? 1 : 0.2}>
            <rect x="200" y="104" width="150" height="150" rx="9" fill="var(--accent-soft)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
            <text x="218" y="130" class="small strong">MEL</text>
            <text x="218" y="164" class="code">100 + 60</text>
            <text x="218" y="188" class="code">= {phase >= 1 ? HY_TURN_MEL_FRAMES : '…'} frames</text>
            <text x="218" y="222" class="code">{t('10 ms each', '每帧 10 ms')}</text>
          </g>
          <path d="M 352 179 H 366" stroke="var(--line)" stroke-width="2" />
          <g data-shape="convolution" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="370" y="104" width="150" height="150" rx="9" fill="var(--accent-soft)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
            <text x="388" y="130" class="small strong">CONVOLVE</text>
            <text x="388" y="164" class="code">100 → {phase >= 2 ? 13 : '…'}</text>
            <text x="388" y="188" class="code">60 → {phase >= 2 ? 8 : '…'}</text>
            <text x="388" y="222" class="code">{t('separate blocks', '分别处理两块')}</text>
          </g>
          <path d="M 522 179 H 536" stroke="var(--line)" stroke-width="2" />
          <g data-shape="positions" opacity={phase >= 3 ? 1 : 0.2}>
            <rect x="540" y="104" width="150" height="150" rx="9" fill="var(--accent-soft)" stroke={phase >= 3 && phase <= 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 3 && phase <= 5 ? 3 : 1} />
            <text x="558" y="130" class="small strong">PAIR + PAD</text>
            <text x="558" y="164" class="code">13 + 8 = {phase >= 3 ? HY_TURN_ENCODER_FRAMES : '…'}</text>
            <text x="558" y="188" class="code" opacity={phase >= 4 ? 1 : 0.2}>{phase >= 4 ? HY_TURN_FULL_PAIRS : '…'} full pairs</text>
            <text x="558" y="212" class="code orange" opacity={phase >= 5 ? 1 : 0.2}>+ {phase >= 5 ? HY_TURN_PADDED_PAIRS : '…'} padded pair</text>
            <text x="558" y="238" class="code" opacity={phase >= 5 ? 1 : 0.2}>= {phase >= 5 ? HY_TURN_AUDIO_POSITIONS : '…'} positions</text>
          </g>
          <rect x="30" y="280" width="660" height="104" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="306" class="code">{HY_HOP_LENGTH} hop samples ÷ {fmt(HY_SAMPLE_RATE)} samples/s = {HY_MEL_FRAME_MS} ms per mel frame</text>
          <text x="48" y="332" class="code">E(160) = 1 × 13 + ⌊(60 + 7) ÷ 8⌋ = {HY_TURN_ENCODER_FRAMES}</text>
          <text x="48" y="358" class="code">A(160) = ⌊({HY_TURN_ENCODER_FRAMES} + 1) ÷ 2⌋ = {HY_TURN_AUDIO_POSITIONS}</text>
          <text x="48" y="378" class="tag">{t('21 frames = 20 in full pairs + 1 real + 1 pad', '21 帧 = 20 帧组成完整 pair + 1 真实帧 + 1 补帧')}</text>
          <rect x="30" y="398" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="408" class="tag">{t('blue = sound representations', '蓝 = 声音的不同表示')}</text>
          <rect x="260" y="398" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="278" y="408" class="tag">{t('orange = added padding', '橙 = 额外补帧')}</text>
          <text data-next-question="empty-history" x="360" y="450" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('If this attempt returns no text, what remains?', '若这次没有文字，还会留下什么？')}</text>
          <text x="360" y="490" text-anchor="middle" class="footnote">{t('Prompt shape only · no timing or quality measured', '只画 prompt 形状 · 未测时间或质量')}</text>
        {:else}
          <g data-shape="samples">
            <rect x="18" y="76" width="264" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="98" class="code">{fmt(HY_TURN_SAMPLES)} samples · 1.6 s</text>
            <text x="28" y="118" class="tag">input sound</text>
          </g>
          <g data-shape="mel" opacity={phase >= 1 ? 1 : 0.2}>
            <rect x="18" y="136" width="264" height="58" rx="7" fill="var(--accent-soft)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="158" class="code">100 + 60 = {phase >= 1 ? HY_TURN_MEL_FRAMES : '…'} mel frames</text>
            <text x="28" y="180" class="code">{t('10 ms each', '每帧 10 ms')}</text>
          </g>
          <g data-shape="convolution" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="18" y="202" width="264" height="50" rx="7" fill="var(--accent-soft)" stroke={phase >= 2 && phase <= 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="224" class="code">{phase >= 3 ? `13 + 8 = ${HY_TURN_ENCODER_FRAMES} encoder frames` : `100 → ${phase >= 2 ? 13 : '…'} · 60 → ${phase >= 2 ? 8 : '…'}`}</text>
            <text x="28" y="243" class="tag">{phase >= 3 ? t('condensed sound features', '压缩后的声音特征') : t('separate blocks', '分别处理两块')}</text>
          </g>
          <g data-shape="positions" opacity={phase >= 4 ? 1 : 0.2}>
            <rect x="18" y="260" width="264" height="70" rx="7" fill="var(--accent-soft)" stroke={phase >= 4 && phase <= 5 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="282" class="code">{phase >= 4 ? HY_TURN_FULL_PAIRS : '…'} full pairs + {phase >= 5 ? HY_TURN_PADDED_PAIRS : '…'} padded pair</text>
            <text x="28" y="303" class="code" opacity={phase >= 5 ? 1 : 0.2}>1 real +</text>
            <text x="92" y="303" class="code orange" opacity={phase >= 5 ? 1 : 0.2}>1 pad</text>
            <text x="140" y="303" class="code" opacity={phase >= 5 ? 1 : 0.2}>= last pair</text>
            <text x="28" y="323" class="code" opacity={phase >= 5 ? 1 : 0.2}>= {phase >= 5 ? HY_TURN_AUDIO_POSITIONS : '…'} audio positions</text>
          </g>
          <rect x="18" y="338" width="264" height="54" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="359" class="code">E(160) = 13 + 8 = {HY_TURN_ENCODER_FRAMES}</text>
          <text x="28" y="380" class="code">A(160) = ⌊22 ÷ 2⌋ = {HY_TURN_AUDIO_POSITIONS}</text>
          <rect x="18" y="400" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="33" y="409" class="tag">{t('blue = sound', '蓝 = 声音')}</text>
          <rect x="120" y="400" width="9" height="9" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="135" y="409" class="tag">{t('orange = padding', '橙 = 补帧')}</text>
          <text data-next-question="empty-history" x="150" y="438" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Empty result: what remains?', '空结果留下什么？')}</text>
          <text x="150" y="460" text-anchor="middle" class="footnote">{t('shape only · no timing', '只画形状 · 未测时间')}</text>
        {/if}
      {:else if cur.scene === 'emptyTurn'}
        <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
        <text x={phone ? 18 : 30} y={phone ? 44 : 58} class="small">{t(phone ? 'history = audio end + text per turn' : 'history = per-turn notes: audio end boundary + returned text', phone ? 'history = 每轮的声音边界 + 文字' : 'history = 每轮记录：声音结束边界 + 返回文字')}</text>
        {#if !phone}
          <g data-request="partial-1">
            <rect x="30" y="94" width="200" height="230" rx="9" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
            <text x="48" y="120" class="small strong">{t('REQUEST', '请求')} · partial 1</text>
            <text x="48" y="150" class="code">is_final = false</text>
            <text x="48" y="178" class="code">history = []</text>
            <text x="48" y="202" class="tag">{t('history key present', 'history 字段存在')}</text>
            <text x="48" y="238" class="code" opacity={phase >= 1 ? 1 : 0.2}>pending_end:</text>
            <text x="48" y="264" class="code" opacity={phase >= 1 ? 1 : 0.2}>{fmt(pendingEndSample)} samples</text>
            <text x="48" y="300" class="tag">{t('audio 0–25,600', '声音 0–25,600')}</text>
          </g>
          <path d="M 234 209 H 254" stroke="var(--line)" stroke-width="2" />
          <g data-result="empty" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="260" y="94" width="200" height="230" rx="9" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
            <text x="278" y="120" class="small strong">{t('EMPTY RESULT', '空结果')}</text>
            <text x="278" y="154" class="code">generated_text</text>
            <text x="278" y="184" class="code">= {phase >= 2 ? JSON.stringify(HY_PARTIAL1_TEXT) : 'waiting'}</text>
            <text x="278" y="222" class="code">{t('returned text', '返回文字')}</text>
            <text x="278" y="252" class="code">= {JSON.stringify(HY_PARTIAL1_TEXT)}</text>
            <text x="278" y="292" class="tag">{t('no visible characters', '没有可见文字')}</text>
          </g>
          <path d="M 464 209 H 484" stroke="var(--line)" stroke-width="2" />
          <g data-history="partial-1" opacity={phase >= 3 ? 1 : 0.2}>
            <rect x="490" y="94" width="200" height="230" rx="9" fill="var(--accent-soft)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 3 : 1} />
            <text x="508" y="120" class="small strong">HISTORY</text>
            <text x="508" y="152" class="code">records = {historyCount}</text>
            <text x="508" y="188" class="code">{historyCount ? '{' : '[]'}</text>
            {#if historyCount}
              <text x="508" y="216" class="code">end_sample:</text>
              <text x="508" y="240" class="code">25,600,</text>
              <text x="508" y="268" class="code">text: ""</text>
              <text x="508" y="296" class="code">{'}'}</text>
            {/if}
          </g>
          <text x="360" y="356" text-anchor="middle" class="code" opacity={phase >= 3 ? 1 : 0.2}>H1 = H0 ++ [(25,600, "")] · 0 → 1 record</text>
          <rect x="30" y="378" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="388" class="tag">{t('blue = retained turn record', '蓝 = 保留的逐轮记录')}</text>
          <text data-next-question="resubmit" x="360" y="426" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('How does request 2 use this record?', '第二个请求怎样使用这条记录？')}</text>
          <text x="360" y="460" text-anchor="middle" class="footnote">{t('Constructed empty result · public state rule · not a model run', '构造空结果 · 公开状态规则 · 未运行模型')}</text>
        {:else}
          <g data-request="partial-1">
            <rect x="18" y="62" width="264" height="82" rx="7" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="84" class="small strong">PARTIAL 1 · history = []</text>
            <text x="28" y="107" class="code">is_final = false · {t('key present', '字段存在')}</text>
            <text x="28" y="130" class="code" opacity={phase >= 1 ? 1 : 0.2}>pending_end = {fmt(pendingEndSample)}</text>
          </g>
          <g data-result="empty" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="18" y="154" width="264" height="62" rx="7" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="177" class="code">generated_text = {phase >= 2 ? '""' : 'waiting'}</text>
            <text x="28" y="200" class="code">{t('returned text', '返回文字')} = ""</text>
          </g>
          <g data-history="partial-1" opacity={phase >= 3 ? 1 : 0.2}>
            <rect x="18" y="226" width="264" height="92" rx="7" fill="var(--accent-soft)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="249" class="small strong">HISTORY · records = {historyCount}</text>
            <text x="28" y="274" class="code">{historyCount ? '{ end_sample: 25,600,' : '[]'}</text>
            {#if historyCount}<text x="28" y="299" class="code">text: "" }</text>{/if}
          </g>
          <text x="150" y="340" text-anchor="middle" class="code" opacity={phase >= 3 ? 1 : 0.2}>H1 = H0 ++ [(25,600, "")]</text>
          <rect x="18" y="354" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="33" y="363" class="tag">{t('blue = retained record', '蓝 = 保留记录')}</text>
          <text data-next-question="resubmit" x="150" y="398" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('Request 2: what is sent?', '请求 2 发送什么？')}</text>
          <text x="150" y="440" text-anchor="middle" class="footnote">{t('constructed empty · public rule', '构造空结果 · 公开规则')}</text>
        {/if}
      {:else if cur.scene === 'resubmit'}
        <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
        <text x={phone ? 18 : 30} y={phone ? 42 : 56} class="small">{t(phone ? 'cumulative = sample 0 through current end' : 'cumulative resubmission = sample 0 through the current end', phone ? '累计重发 = 从采样 0 到当前末尾' : '累计重发 = 从采样 0 到当前末尾的全部声音')}</text>
        <g data-request="partial-2">
          <rect x={phone ? 18 : 30} y={phone ? 54 : 78} width={phone ? 264 : 660} height={phone ? 56 : 64} rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x={phone ? 28 : 48} y={phone ? 76 : 103} class="code">REQUEST 2 · audio 0–{fmt(HY_SEGMENT_SAMPLES)}</text>
          <text x={phone ? 28 : 48} y={phone ? 98 : 128} class="code" opacity={phase >= 1 ? 1 : 0.2}>history = [{historyCount > 0 ? '{end_sample:25,600,text:""}' : 'waiting'}]</text>
        </g>
        {#if !phone}
          <g data-turn="previous" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="30" y="158" width="320" height="182" rx="9" fill="var(--bg)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 3 : 1} />
            <text x="48" y="182" class="small strong">{t('TURN 1 · previous', '第 1 轮 · 前一轮')}</text>
            <text x="48" y="208" class="code">0–25,600 samples</text>
            <text x="48" y="234" class="code" opacity={phase >= 3 ? 1 : 0.2}>160 mel → 21 encoder → 11 positions</text>
            {#each turnPositions as cell}
              <rect data-position-cell="previous" x={48 + cell * 24} y="248" width="18" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 3 ? 1 : 0.2} />
            {/each}
            <text x="48" y="292" class="code" opacity={phase >= 3 ? 1 : 0.2}>text: "" + {HY_TURN_END}</text>
            <text x="48" y="318" class="tag">{t('EOT = end of this previous turn', 'EOT = 前一轮的结束标记')}</text>
          </g>
          <g data-turn="current" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="370" y="158" width="320" height="182" rx="9" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 ? 3 : 1} />
            <text x="388" y="182" class="small strong">{t('TURN 2 · current', '第 2 轮 · 当前轮')}</text>
            <text x="388" y="208" class="code">25,600–51,200 samples</text>
            <text x="388" y="234" class="code" opacity={phase >= 4 ? 1 : 0.2}>160 mel → 21 encoder → 11 positions</text>
            {#each turnPositions as cell}
              <rect data-position-cell="current" x={388 + cell * 24} y="248" width="18" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 4 ? 1 : 0.2} />
            {/each}
            <text x="388" y="292" class="code" opacity={phase >= 4 ? 1 : 0.2}>{t('current answer · no EOT yet', '当前回答 · 还没有 EOT')}</text>
            <text x="388" y="318" class="tag">{t('new audio after the history boundary', '历史边界之后的新声音')}</text>
          </g>
          <text x="360" y="366" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.2}>21 + 21 = {HY_SEGMENT_ENCODER_FRAMES} encoder frames · 11 + 11 = {HY_PARTIAL_AUDIO_POSITIONS} positions</text>
          <text x="360" y="394" text-anchor="middle" class="code orange" opacity={phase >= 5 ? 1 : 0.2}>Hy-SimulMT → generated_text = {HY_PARTIAL2_TEXT} · {t('joined partial', '拼接 partial')} = {HY_PARTIAL2_TEXT}</text>
          <text x="360" y="420" text-anchor="middle" class="code" opacity={phase >= 6 ? 1 : 0.2}>{t('history records', 'history 记录数')} = {historyCount} · append (51,200, {HY_PARTIAL2_TEXT})</text>
          <rect x="30" y="428" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="438" class="tag">{t('blue = audio + retained history', '蓝 = 声音 + 保留历史')}</text>
          <rect x="330" y="428" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="348" y="438" class="tag">{t('orange = generated translation', '橙 = 生成的译文')}</text>
          <text data-next-question="fresh-final" x="360" y="466" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Final request, same sound: 22 positions again?', 'final 同样的声音，还是 22 格吗？')}</text>
          <text x="360" y="490" text-anchor="middle" class="footnote">{t('Request contents only · no cache-reuse or timing claim', '只画请求内容 · 不推断 cache 复用或耗时')}</text>
        {:else}
          <g data-turn="previous" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="18" y="118" width="264" height="94" rx="7" fill="var(--bg)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="137" class="small strong">{t('TURN 1 · previous', '第 1 轮 · 前一轮')}</text>
            <text x="28" y="157" class="code">0–25,600 · 160 mel</text>
            <text x="28" y="176" class="code" opacity={phase >= 3 ? 1 : 0.2}>21 encoder → 11 positions</text>
            {#each turnPositions as cell}
              <rect data-position-cell="previous" x={28 + cell * 13} y="183" width="10" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 3 ? 1 : 0.2} />
            {/each}
            <text x="28" y="206" class="code" opacity={phase >= 3 ? 1 : 0.2}>"" + {HY_TURN_END} · {t('turn end', '本轮结束')}</text>
          </g>
          <g data-turn="current" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="18" y="220" width="264" height="94" rx="7" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="239" class="small strong">{t('TURN 2 · current', '第 2 轮 · 当前轮')}</text>
            <text x="28" y="259" class="code">25,600–51,200 · 160 mel</text>
            <text x="28" y="278" class="code" opacity={phase >= 4 ? 1 : 0.2}>21 encoder → 11 positions</text>
            {#each turnPositions as cell}
              <rect data-position-cell="current" x={28 + cell * 13} y="285" width="10" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 4 ? 1 : 0.2} />
            {/each}
            <text x="28" y="308" class="code" opacity={phase >= 4 ? 1 : 0.2}>{t('current answer · no EOT yet', '当前回答 · 还没有 EOT')}</text>
          </g>
          <text x="150" y="330" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.2}>42 encoder · 11 + 11 = {HY_PARTIAL_AUDIO_POSITIONS}</text>
          <text x="150" y="352" text-anchor="middle" class="code orange" opacity={phase >= 5 ? 1 : 0.2}>Hy-SimulMT → generated_text</text>
          <text x="150" y="374" text-anchor="middle" class="code orange" opacity={phase >= 5 ? 1 : 0.2}>{HY_PARTIAL2_TEXT} · {t('joined partial', '拼接 partial')} = {HY_PARTIAL2_TEXT}</text>
          <text x="150" y="396" text-anchor="middle" class="code" opacity={phase >= 6 ? 1 : 0.2}>{t('history records', 'history 记录数')} = {historyCount}</text>
          <rect x="18" y="416" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="33" y="425" class="tag">{t('blue = audio + history', '蓝 = 声音 + 历史')}</text>
          <rect x="180" y="416" width="9" height="9" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="195" y="425" class="tag">{t('orange = translation', '橙 = 译文')}</text>
          <text data-next-question="fresh-final" x="150" y="456" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Final: still 22 positions?', 'final 还是 22 格吗？')}</text>
          <text x="150" y="478" text-anchor="middle" class="footnote">{t('contents only · no timing', '只画内容 · 未测时间')}</text>
        {/if}
      {:else if cur.scene === 'freshFinal'}
        <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
        <text x={phone ? 18 : 30} y={phone ? 42 : 56} class="small">{t(phone ? 'fresh final = whole clip, no history' : 'fresh final = ordinary whole-segment translation · empty list ≠ omitted field', phone ? 'fresh final = 整段翻译，不带历史' : 'fresh final = 普通整段翻译 · 空列表 ≠ 省略字段')}</text>
        {#if !phone}
          <g data-panel="partial-final-comparison">
            <rect x="30" y="104" width="320" height="240" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="130" class="small strong">PARTIAL 2 · TWO TURNS</text>
            <text x="48" y="156" class="code">{t('history present · simultaneous', 'history 存在 · 同声传译')}</text>
            <text x="48" y="180" class="code">audio 0–51,200</text>
            <text x="48" y="204" class="code">2 × (160 → 21 → 11)</text>
            {#each partialCells as cell}
              <rect data-partial-cell x={48 + cell * 12} y="220" width="10" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            {/each}
            <text x="48" y="254" class="code">11 + 11 = {HY_PARTIAL_AUDIO_POSITIONS} positions</text>
            <text x="48" y="280" class="code">21 + 21 = {HY_SEGMENT_ENCODER_FRAMES} encoder frames</text>
            <text x="48" y="306" class="tag">{t('two odd tails · two pads', '两个奇数尾 · 两个补帧')}</text>
          </g>
          <g data-panel="fresh-final">
            <rect x="370" y="104" width="320" height="240" rx="9" fill="var(--bg)" stroke={phase >= 1 && phase <= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 && phase <= 4 ? 3 : 1} />
            <text x="388" y="130" class="small strong">FINAL · ONE WHOLE CLIP</text>
            <text x="388" y="156" class="code" opacity={phase >= 1 ? 1 : 0.2}>commit · is_final = true</text>
            <text x="388" y="180" class="code" opacity={phase >= 2 ? 1 : 0.2}>{t('history omitted · ordinary', phone ? '省略 history · 普通翻译' : '省略 history · 普通整段翻译')}</text>
            <text x="388" y="204" class="code" opacity={phase >= 3 ? 1 : 0.2}>{HY_SEGMENT_MEL_FRAMES} mel → {HY_SEGMENT_ENCODER_FRAMES} encoder</text>
            {#each finalCells as cell}
              <rect data-final-cell x={388 + cell * 12} y="220" width="10" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 4 ? 1 : 0.2} />
            {/each}
            <text x="388" y="254" class="code" opacity={phase >= 4 ? 1 : 0.2}>{phase >= 4 ? HY_FINAL_FULL_PAIRS : '…'} full pairs = {phase >= 4 ? HY_FINAL_AUDIO_POSITIONS : '…'} positions</text>
            <text x="388" y="280" class="code" opacity={phase >= 3 ? 1 : 0.2}>same {HY_SEGMENT_ENCODER_FRAMES} encoder frames</text>
            <text x="388" y="306" class="tag" opacity={phase >= 4 ? 1 : 0.2}>{t('even chain · no odd tail', '偶数链 · 没有奇数尾')}</text>
          </g>
          <text x="360" y="376" text-anchor="middle" class="code orange" opacity={phase >= 5 ? 1 : 0.2}>Hy-SimulMT → final generated_text = {HY_FINAL_TEXT}</text>
          <text x="360" y="402" text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0.2}>{t('old history', '旧 history')} = {historyCount} records · {t('not sent · no append', '未发送 · 未追加')}</text>
          <rect x="30" y="418" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="428" class="tag">{t('blue = audio positions', '蓝 = 音频位置')}</text>
          <rect x="300" y="418" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="318" y="428" class="tag">{t('orange = final translation', '橙 = 最终译文')}</text>
          <text data-next-question="client-delivery" x="360" y="468" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Which text does the client keep?', '客户端保留哪份文字？')}</text>
          <text x="360" y="510" text-anchor="middle" class="footnote">{t('Prompt shape only · no speed or quality comparison', '只比较 prompt 形状 · 不比较速度或质量')}</text>
        {:else}
          <g data-panel="partial-final-comparison">
            <rect x="18" y="58" width="264" height="130" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="78" class="small strong">PARTIAL 2 · TWO TURNS</text>
            <text x="28" y="98" class="code">{t('history present · simultaneous', 'history 存在 · 同声传译')}</text>
            <text x="28" y="118" class="code">2 × (160 → 21 → 11)</text>
            {#each partialCells as cell}
              <rect data-partial-cell x={28 + cell * 10} y="128" width="8" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            {/each}
            <text x="28" y="154" class="code">11 + 11 = {HY_PARTIAL_AUDIO_POSITIONS} · 42 encoder</text>
            <rect x="28" y="163" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="43" y="172" class="tag">{t('blue = audio positions', '蓝 = 音频位置')}</text>
          </g>
          <g data-panel="fresh-final">
            <rect x="18" y="198" width="264" height="164" rx="7" fill="var(--bg)" stroke={phase >= 1 && phase <= 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="218" class="small strong">FINAL · ONE WHOLE CLIP</text>
            <text x="28" y="238" class="code" opacity={phase >= 1 ? 1 : 0.2}>commit · is_final = true</text>
            <text x="28" y="258" class="code" opacity={phase >= 2 ? 1 : 0.2}>{t('history omitted · ordinary', phone ? '省略 history · 普通翻译' : '省略 history · 普通整段翻译')}</text>
            <text x="28" y="278" class="code" opacity={phase >= 3 ? 1 : 0.2}>0–51,200 · {HY_SEGMENT_MEL_FRAMES} mel</text>
            <text x="28" y="298" class="code" opacity={phase >= 3 ? 1 : 0.2}>{HY_SEGMENT_MEL_FRAMES} mel → {HY_SEGMENT_ENCODER_FRAMES} encoder</text>
            {#each finalCells as cell}
              <rect data-final-cell x={28 + cell * 10} y="316" width="8" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 4 ? 1 : 0.2} />
            {/each}
            <text x="28" y="342" class="code" opacity={phase >= 4 ? 1 : 0.2}>{phase >= 4 ? HY_FINAL_FULL_PAIRS : '…'} pairs = {phase >= 4 ? HY_FINAL_AUDIO_POSITIONS : '…'} positions</text>
            <text x="28" y="360" class="tag" opacity={phase >= 4 ? 1 : 0.2}>{t('even chain · no odd tail', '偶数链 · 没有奇数尾')}</text>
          </g>
          <text x="150" y="390" text-anchor="middle" class="code orange" opacity={phase >= 5 ? 1 : 0.2}>Hy-SimulMT → final = {HY_FINAL_TEXT}</text>
          <text x="150" y="414" text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0.2}>{t('old history', '旧 history')}: {historyCount} · {t('not sent · no append', '未发送 · 未追加')}</text>
          <rect x="18" y="424" width="9" height="9" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="33" y="433" class="tag">{t('orange = final translation', '橙 = 最终译文')}</text>
          <text data-next-question="client-delivery" x="150" y="464" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Which text does the client keep?', '客户端保留哪份文字？')}</text>
          <text x="150" y="490" text-anchor="middle" class="footnote">{t('shape only · no speed or quality claim', '只画形状 · 不比较速度或质量')}</text>
        {/if}
      {:else if cur.scene === 'delivery'}
        <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
        <text x={phone ? 18 : 30} y={phone ? 42 : 56} class="small">{t('one persistent client text record · segment 0', '同一个客户端文字记录 · segment 0')}</text>
        {#if !phone}
          <g data-result-recap="partial-1">
            <rect x="30" y="78" width="200" height="88" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="103" class="small strong">PARTIAL 1</text>
            <text x="48" y="128" class="code">text = "" · history +1</text>
            <text x="48" y="151" class="tag">unchanged empty text</text>
          </g>
          <g data-result-recap="partial-2">
            <rect x="260" y="78" width="200" height="88" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="278" y="103" class="small strong">PARTIAL 2 · 22</text>
            <text x="278" y="128" class="code orange">text = {HY_PARTIAL2_TEXT}</text>
            <text x="278" y="151" class="tag">is_final=false · 3200 ms</text>
          </g>
          <g data-result-recap="final">
            <rect x="490" y="78" width="200" height="88" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="508" y="103" class="small strong">FINAL · 21</text>
            <text x="508" y="128" class="code orange">text = {HY_FINAL_TEXT}</text>
            <text x="508" y="151" class="tag">fresh whole segment</text>
          </g>
          <g data-client-record>
            <rect x="30" y="190" width="200" height="220" rx="9" fill="var(--bg)" stroke={phase >= 2 && phase <= 4 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 2 && phase <= 4 ? 3 : 1} />
            <text x="48" y="216" class="small strong">CLIENT · segment 0</text>
            <text x="48" y="252" class="code">last_text:</text>
            <text data-client-text-value x="48" y="282" class="code orange">{clientText === '' ? '""' : clientText}</text>
            <text x="48" y="322" class="code" opacity={phase >= 5 ? 1 : 0.2}>committed_segments:</text>
            <text x="48" y="348" class="code" opacity={phase >= 5 ? 1 : 0.2}>{committedCount} record</text>
            <text x="48" y="384" class="tag" opacity={phase >= 5 ? 1 : 0.2}>{committedCount ? HY_FINAL_TEXT : 'waiting'}</text>
          </g>
          <g data-event-stream>
            <rect x="260" y="190" width="430" height="220" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="278" y="216" class="small strong">PROTOCOL EVENTS · constructed order</text>
            <text x="278" y="244" class="code" opacity={phase >= 1 ? 1 : 0.2}>partial 1 → no new transcription.segment</text>
            <text x="278" y="272" class="code" opacity={phase >= 2 ? 1 : 0.2}>transcription.segment · is_final=false · {HY_PARTIAL2_TEXT}</text>
            <text x="278" y="300" class="code" opacity={phase >= 3 ? 1 : 0.2}>input_audio_buffer.committed · segment 0</text>
            <text x="278" y="328" class="code orange" opacity={phase >= 4 ? 1 : 0.2}>transcription.segment · is_final=true · {HY_FINAL_TEXT}</text>
            <text x="278" y="356" class="code" opacity={phase >= 5 ? 1 : 0.2}>committed_segments +1</text>
            <text x="278" y="384" class="code orange" opacity={phase >= 6 ? 1 : 0.2}>transcription.done → transcription.completed</text>
          </g>
          <rect x="30" y="424" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="434" class="tag">{t('blue = audio + retained history', '蓝 = 声音 + 保留历史')}</text>
          <rect x="330" y="424" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="348" y="434" class="tag">{t('orange = client-visible translation', '橙 = 客户端可见译文')}</text>
          <text x="360" y="466" text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0.2}>RECAP · cumulative audio + turn history → partials</text>
          <text x="360" y="492" text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0.2}>whole audio + no history → final · 22 positions ≠ 21 positions</text>
          <text x="360" y="530" text-anchor="middle" class="footnote">{t('Event order, not measured timing · consume the final committed segment', '事件顺序，不是实测时间 · 读取最终 committed segment')}</text>
        {:else}
          <g data-result-recap="all">
            <rect x="18" y="54" width="264" height="74" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="76" class="code">partial 1: "" · history +1</text>
            <text x="28" y="98" class="code orange">partial 2: 22 · {HY_PARTIAL2_TEXT} · 3200 ms</text>
            <text x="28" y="120" class="code orange">final: 21 · {HY_FINAL_TEXT}</text>
          </g>
          <g data-client-record>
            <rect x="18" y="136" width="264" height="56" rx="7" fill="var(--bg)" stroke={phase >= 2 && phase <= 4 ? 'var(--gen)' : 'var(--line)'} />
            <text x="28" y="157" class="small strong">CLIENT · segment 0</text>
            <text data-client-text-value x="28" y="180" class="code orange">last_text = {clientText === '' ? '""' : clientText}</text>
          </g>
          <g data-event-stream>
            <rect x="18" y="200" width="264" height="208" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="222" class="code" opacity={phase >= 1 ? 1 : 0.2}>partial 1: no transcription.segment</text>
            <text x="28" y="246" class="code" opacity={phase >= 2 ? 1 : 0.2}>transcription.segment · is_final=false</text>
            <text x="28" y="266" class="code" opacity={phase >= 2 ? 1 : 0.2}>{HY_PARTIAL2_TEXT} · audio_end_ms=3200</text>
            <text x="28" y="290" class="code" opacity={phase >= 3 ? 1 : 0.2}>input_audio_buffer.committed</text>
            <text x="28" y="314" class="code orange" opacity={phase >= 4 ? 1 : 0.2}>transcription.segment · is_final=true</text>
            <text x="28" y="334" class="code orange" opacity={phase >= 4 ? 1 : 0.2}>{HY_FINAL_TEXT}</text>
            <text x="28" y="358" class="code" opacity={phase >= 5 ? 1 : 0.2}>committed_segments +{committedCount}</text>
            <text x="28" y="382" class="code orange" opacity={phase >= 6 ? 1 : 0.2}>transcription.done →</text>
            <text x="28" y="402" class="code orange" opacity={phase >= 6 ? 1 : 0.2}>transcription.completed · {HY_FINAL_TEXT}</text>
          </g>
          <text x="150" y="432" text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0.2}>RECAP · cumulative audio + history → partials</text>
          <text x="150" y="454" text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0.2}>whole audio + no history → final · 22 ≠ 21</text>
          <rect x="18" y="470" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="33" y="479" class="tag">{t('blue = audio + history', '蓝 = 声音 + 历史')}</text>
          <rect x="180" y="470" width="9" height="9" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="195" y="479" class="tag">{t('orange = visible text', '橙 = 可见译文')}</text>
          <text x="150" y="510" text-anchor="middle" class="footnote">{t('event order · consume final segment', '事件顺序 · 读取最终 segment')}</text>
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
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .orange { fill: var(--gen); }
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
  }
</style>
