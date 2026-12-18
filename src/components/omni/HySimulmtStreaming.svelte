<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { HY_SAMPLE_RATE, HY_TURN_SAMPLES, HY_SEGMENT_SAMPLES, HY_DECODE_INTERVAL_MS, HY_HOP_LENGTH, HY_MEL_FRAME_MS, HY_TURN_MEL_FRAMES, HY_TURN_ENCODER_FRAMES, HY_TURN_AUDIO_POSITIONS, HY_TURN_FULL_PAIRS, HY_TURN_PADDED_PAIRS, HY_PARTIAL1_TEXT } from '../../omni/numbers';

  type Scene = 'timeline' | 'packing' | 'emptyTurn';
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
    caption: 'A final-only request waits for all 51,200 samples. Hy-SimulMT can try after 25,600, then again at 51,200.',
    captionZh: '只等最终结果，要收满 51,200 个采样。收到 25,600 个可先试译，收满后再试。',
    title: 'TRY BEFORE THE SEGMENT CLOSES',
    titleZh: '在输入结束前先试译',
    phoneTitle: 'TRY BEFORE THE END',
    phoneTitleZh: '结束前先试译',
    phases: ['empty', 'final-only', 'first-partial', 'second-partial', 'question'],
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
    caption: 'An empty answer still appends its sample boundary and empty text. The next request carries that record.',
    captionZh: '空结果也会记下声音边界和空文字。下一次请求会带上这条记录。',
    title: 'EMPTY TEXT STILL MAKES HISTORY',
    titleZh: '空译文也写入历史',
    phoneTitle: 'EMPTY TEXT → HISTORY',
    phoneTitleZh: '空译文 → 历史',
    phases: ['initial', 'build', 'result', 'append', 'question'],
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
  const H = $derived(phone ? (cur.scene === 'packing' ? 470 : cur.scene === 'emptyTurn' ? 450 : 400) : (cur.scene === 'packing' ? 500 : cur.scene === 'emptyTurn' ? 470 : 460));
  const fmt = (n: number) => n.toLocaleString('en-US');
  const finalSamples = $derived(phase >= 1 ? HY_SEGMENT_SAMPLES : 0);
  const partialSamples = $derived(phase >= 3 ? HY_SEGMENT_SAMPLES : phase >= 2 ? HY_TURN_SAMPLES : 0);
  const partialRequestCount = $derived(phase >= 3 ? 2 : phase >= 2 ? 1 : 0);
  const melFrames = $derived(cur.scene === 'packing' && phase >= 1 ? HY_TURN_MEL_FRAMES : 0);
  const encoderFrames = $derived(cur.scene === 'packing' && phase >= 3 ? HY_TURN_ENCODER_FRAMES : 0);
  const audioPositions = $derived(cur.scene === 'packing' && phase >= 5 ? HY_TURN_AUDIO_POSITIONS : 0);
  const pendingEndSample = $derived(cur.scene === 'emptyTurn' && phase >= 1 ? HY_TURN_SAMPLES : 0);
  const historyCount = $derived(cur.scene === 'emptyTurn' && phase >= 3 ? 1 : 0);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-final-samples={finalSamples} data-partial-samples={partialSamples} data-partial-request-count={partialRequestCount} data-mel-frames={melFrames} data-encoder-frames={encoderFrames} data-audio-positions={audioPositions} data-history-count={historyCount} data-pending-end-sample={pendingEndSample}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'timeline'}
        <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
        <text x={phone ? 18 : 30} y={phone ? 42 : 55} class="small">{t('partial = an attempt before input closes', 'partial = 输入结束前的一次尝试')}</text>
        <rect x={phone ? 18 : 30} y={phone ? 58 : 74} width={phone ? 264 : 660} height={phone ? 68 : 60} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 30 : 48} y={phone ? 82 : 99} class="code">{fmt(HY_SAMPLE_RATE)} samples/s × {HY_DECODE_INTERVAL_MS / 1000} s = {fmt(HY_TURN_SAMPLES)} samples</text>
        <text x={phone ? 30 : 48} y={phone ? 108 : 125} class="code">{fmt(HY_TURN_SAMPLES)} × 2 = {fmt(HY_SEGMENT_SAMPLES)} samples = 3.2 s</text>

        {#if !phone}
          <g data-panel="final-only">
            <rect x="30" y="150" width="660" height="108" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="174" class="small strong">{t('WITHOUT PARTIALS · teaching comparison', '不做 PARTIAL · 教学对照')}</text>
            <rect x="48" y="190" width="600" height="22" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <rect data-final-audio x="48" y="190" width={600 * finalSamples / HY_SEGMENT_SAMPLES} height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="48" y="230" class="tag">0</text>
            <text x="348" y="230" text-anchor="middle" class="tag">1.6 s</text>
            <text x="648" y="230" text-anchor="end" class="tag">3.2 s</text>
            <text x="48" y="250" class="code" opacity={phase >= 1 ? 1 : 0.2}>{phase >= 1 ? `request eligible · ${fmt(HY_SEGMENT_SAMPLES)} samples` : 'request: waiting'}</text>
          </g>
          <g data-panel="partials">
            <rect x="30" y="274" width="660" height="108" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="298" class="small strong">{t('WITH PARTIALS · same audio-time scale', '使用 PARTIAL · 同一把声音时间尺')}</text>
            <rect x="48" y="314" width="600" height="22" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <rect data-partial-audio x="48" y="314" width={600 * partialSamples / HY_SEGMENT_SAMPLES} height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="48" y="354" class="tag">0</text>
            <text x="348" y="354" text-anchor="middle" class="tag">1.6 s</text>
            <text x="648" y="354" text-anchor="end" class="tag">3.2 s</text>
            <text x="48" y="374" class="code" opacity={phase >= 2 ? 1 : 0.2}>{phase >= 3 ? `partial 1 at ${fmt(HY_TURN_SAMPLES)} · partial 2 at ${fmt(HY_SEGMENT_SAMPLES)}` : phase >= 2 ? `partial 1 eligible · ${fmt(HY_TURN_SAMPLES)} samples` : 'partials: waiting'}</text>
          </g>
          <rect x="30" y="392" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="402" class="tag">{t('blue = received audio', '蓝 = 已收到的声音')}</text>
          <text data-next-question="audio-positions" x="360" y="420" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('What fills one early request?', '一次提前请求装有什么？')}</text>
          <text x="360" y="450" text-anchor="middle" class="footnote">{t('Audio arrival only · decode time not measured', '只画声音到达 · 未测 decode 时间')}</text>
        {:else}
          <g data-panel="final-only">
            <rect x="18" y="140" width="264" height="94" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="160" class="small strong">{t('WITHOUT PARTIALS', '不做 PARTIAL')}</text>
            <rect x="28" y="174" width="244" height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-final-audio x="28" y="174" width={244 * finalSamples / HY_SEGMENT_SAMPLES} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="207" class="tag">0</text>
            <text x="150" y="207" text-anchor="middle" class="tag">1.6 s</text>
            <text x="272" y="207" text-anchor="end" class="tag">3.2 s</text>
            <text x="28" y="226" class="code" opacity={phase >= 1 ? 1 : 0.2}>{phase >= 1 ? `request · ${fmt(HY_SEGMENT_SAMPLES)}` : 'request: waiting'}</text>
          </g>
          <g data-panel="partials">
            <rect x="18" y="244" width="264" height="94" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="264" class="small strong">{t('WITH PARTIALS · same scale', '使用 PARTIAL · 同一尺')}</text>
            <rect x="28" y="278" width="244" height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-partial-audio x="28" y="278" width={244 * partialSamples / HY_SEGMENT_SAMPLES} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="311" class="tag">0</text>
            <text x="150" y="311" text-anchor="middle" class="tag">1.6 s</text>
            <text x="272" y="311" text-anchor="end" class="tag">3.2 s</text>
            <text x="28" y="330" class="code" opacity={phase >= 2 ? 1 : 0.2}>{phase >= 3 ? `partial 1: ${fmt(HY_TURN_SAMPLES)} · 2: ${fmt(HY_SEGMENT_SAMPLES)}` : phase >= 2 ? `partial 1 · ${fmt(HY_TURN_SAMPLES)}` : 'partials: waiting'}</text>
          </g>
          <rect x="18" y="348" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="33" y="357" class="tag">{t('blue = received audio', '蓝 = 已收到声音')}</text>
          <text data-next-question="audio-positions" x="150" y="370" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('What fills an early request?', '提前请求装什么？')}</text>
          <text x="150" y="394" text-anchor="middle" class="footnote">{t('audio arrival · no decode timing', '声音到达 · 未测 decode')}</text>
        {/if}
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
            <text x="48" y="222" class="code">1.6 seconds</text>
          </g>
          <path d="M 182 179 H 196" stroke="var(--line)" stroke-width="2" />
          <g data-shape="mel" opacity={phase >= 1 ? 1 : 0.2}>
            <rect x="200" y="104" width="150" height="150" rx="9" fill="var(--accent-soft)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
            <text x="218" y="130" class="small strong">MEL</text>
            <text x="218" y="164" class="code">100 + 60</text>
            <text x="218" y="188" class="code">= {HY_TURN_MEL_FRAMES} frames</text>
            <text x="218" y="222" class="code">10 ms each</text>
          </g>
          <path d="M 352 179 H 366" stroke="var(--line)" stroke-width="2" />
          <g data-shape="convolution" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="370" y="104" width="150" height="150" rx="9" fill="var(--accent-soft)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
            <text x="388" y="130" class="small strong">CONVOLVE</text>
            <text x="388" y="164" class="code">100 → 13</text>
            <text x="388" y="188" class="code">60 → 8</text>
            <text x="388" y="222" class="code">separate blocks</text>
          </g>
          <path d="M 522 179 H 536" stroke="var(--line)" stroke-width="2" />
          <g data-shape="positions" opacity={phase >= 3 ? 1 : 0.2}>
            <rect x="540" y="104" width="150" height="150" rx="9" fill="var(--accent-soft)" stroke={phase >= 3 && phase <= 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 3 && phase <= 5 ? 3 : 1} />
            <text x="558" y="130" class="small strong">PAIR + PAD</text>
            <text x="558" y="164" class="code">13 + 8 = {HY_TURN_ENCODER_FRAMES}</text>
            <text x="558" y="188" class="code" opacity={phase >= 4 ? 1 : 0.2}>{HY_TURN_FULL_PAIRS} full pairs</text>
            <text x="558" y="212" class="code" opacity={phase >= 5 ? 1 : 0.2}>+ {HY_TURN_PADDED_PAIRS} padded pair</text>
            <text x="558" y="238" class="code" opacity={phase >= 5 ? 1 : 0.2}>= {HY_TURN_AUDIO_POSITIONS} positions</text>
          </g>
          <rect x="30" y="280" width="660" height="104" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="306" class="code">{HY_HOP_LENGTH} hop samples ÷ {fmt(HY_SAMPLE_RATE)} samples/s = {HY_MEL_FRAME_MS} ms per mel frame</text>
          <text x="48" y="332" class="code">E(160) = 1 × 13 + ⌊(60 + 7) ÷ 8⌋ = {HY_TURN_ENCODER_FRAMES}</text>
          <text x="48" y="358" class="code">A(160) = ⌊({HY_TURN_ENCODER_FRAMES} + 1) ÷ 2⌋ = {HY_TURN_AUDIO_POSITIONS}</text>
          <text x="48" y="378" class="tag">21 frames = 20 in full pairs + 1 real + 1 pad</text>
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
            <text x="28" y="158" class="code">100 + 60 = {HY_TURN_MEL_FRAMES} mel frames</text>
            <text x="28" y="180" class="code">100 → 13 · 60 → 8</text>
          </g>
          <g data-shape="convolution" opacity={phase >= 3 ? 1 : 0.2}>
            <rect x="18" y="202" width="264" height="50" rx="7" fill="var(--accent-soft)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="224" class="code">13 + 8 = {HY_TURN_ENCODER_FRAMES} encoder frames</text>
            <text x="28" y="243" class="tag">condensed sound features</text>
          </g>
          <g data-shape="positions" opacity={phase >= 4 ? 1 : 0.2}>
            <rect x="18" y="260" width="264" height="70" rx="7" fill="var(--accent-soft)" stroke={phase >= 4 && phase <= 5 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="282" class="code">{HY_TURN_FULL_PAIRS} full pairs + {HY_TURN_PADDED_PAIRS} padded pair</text>
            <text x="28" y="303" class="code" opacity={phase >= 5 ? 1 : 0.2}>1 real + 1 pad = last pair</text>
            <text x="28" y="323" class="code" opacity={phase >= 5 ? 1 : 0.2}>= {HY_TURN_AUDIO_POSITIONS} audio positions</text>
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
            <text x="48" y="120" class="small strong">REQUEST · partial 1</text>
            <text x="48" y="150" class="code">is_final = false</text>
            <text x="48" y="178" class="code">history = []</text>
            <text x="48" y="202" class="tag">key present</text>
            <text x="48" y="238" class="code" opacity={phase >= 1 ? 1 : 0.2}>pending_end:</text>
            <text x="48" y="264" class="code" opacity={phase >= 1 ? 1 : 0.2}>{fmt(pendingEndSample)} samples</text>
            <text x="48" y="300" class="tag">cumulative audio 0–25,600</text>
          </g>
          <path d="M 234 209 H 254" stroke="var(--line)" stroke-width="2" />
          <g data-result="empty" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="260" y="94" width="200" height="230" rx="9" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
            <text x="278" y="120" class="small strong">EMPTY RESULT</text>
            <text x="278" y="154" class="code">generated_text</text>
            <text x="278" y="184" class="code">= {JSON.stringify(HY_PARTIAL1_TEXT)}</text>
            <text x="278" y="222" class="code">returned text</text>
            <text x="278" y="252" class="code">= {JSON.stringify(HY_PARTIAL1_TEXT)}</text>
            <text x="278" y="292" class="tag">no visible characters</text>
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
            <text x="28" y="107" class="code">is_final = false · key present</text>
            <text x="28" y="130" class="code" opacity={phase >= 1 ? 1 : 0.2}>pending_end = {fmt(pendingEndSample)}</text>
          </g>
          <g data-result="empty" opacity={phase >= 2 ? 1 : 0.2}>
            <rect x="18" y="154" width="264" height="62" rx="7" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y="177" class="code">generated_text = ""</text>
            <text x="28" y="200" class="code">returned text = ""</text>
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
  }
</style>
