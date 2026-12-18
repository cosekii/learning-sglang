<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { PP_SAMPLE_RATE, PP_FRAMES_PER_SECOND, PP_FRAME_S, PP_FRAME_MS, PP_SAMPLES_PER_FRAME, PP_PCM_BYTES_PER_SAMPLE, PP_FIRST_UNIT_FORWARDS, PP_LATER_UNIT_FORWARDS, PP_TOTAL_FORWARDS, PP_FIRST_OUTPUT_FRAMES, PP_SECOND_OUTPUT_FRAMES, PP_TOTAL_OUTPUT_FRAMES, PP_CODEBOOKS, PP_MERGE_PREVIOUS, PP_MERGE_CURRENT, PP_MERGE_OUTPUT, PP_FIRST_OUTPUT_SAMPLES, PP_SECOND_OUTPUT_SAMPLES, PP_TOTAL_OUTPUT_SAMPLES, PP_FIRST_OUTPUT_BYTES, PP_SECOND_OUTPUT_BYTES, PP_TOTAL_OUTPUT_BYTES, PP_FIRST_OUTPUT_MS, PP_SECOND_OUTPUT_START_MS, PP_TOTAL_OUTPUT_MS, PP_END_NEW_FORWARDS, PP_END_NEW_FRAMES } from '../../omni/numbers';

  type Scene = 'route' | 'forwards' | 'merge' | 'output' | 'end';
  type Step = { scene: Scene; caption: string; captionZh: string; title: string; titleZh: string; phoneTitle: string; phoneTitleZh: string };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps: Step[] = [{
    scene: 'route',
    caption: 'A new caller frame arrives every 80 ms, so the reply must keep pace. Preprocessing, Mimi encode, LM, and code2wav form the live route.',
    captionZh: '每 80 毫秒到一帧，回答必须跟上。实时路线是预处理、Mimi 编码、LM、code2wav。',
    title: 'ONE CALLER FRAME EVERY 80 ms',
    titleZh: '每 80 ms 来一个声音帧',
    phoneTitle: 'ONE FRAME · 80 ms',
    phoneTitleZh: '一帧 · 80 ms',
  }, {
    scene: 'forwards',
    caption: 'The first one-frame unit runs two LM forwards, and the next runs one. They return two reply frames, then one.',
    captionZh: '本例首个单帧单元做两次 LM 前向，后续做一次。分别返回两帧和一帧。',
    title: 'FIRST UNIT: F + 1 FORWARDS',
    titleZh: '首个单元：F + 1 次前向',
    phoneTitle: 'FIRST: F + 1',
    phoneTitleZh: '首个：F + 1',
  }, {
    scene: 'merge',
    caption: "A0 takes codebook zero from the prompt's last row. It takes the other seven from R0, predicted before C0.",
    captionZh: 'A0 的码本 0 取 prompt 最后一行。其余七码取 C0 前预测的 R0。',
    title: 'MERGE TWO REPLY ROWS',
    titleZh: '拼接两行回答码',
    phoneTitle: 'MERGE TWO ROWS',
    phoneTitleZh: '拼接两行',
  }, {
    scene: 'output',
    caption: 'Mimi turns each eight-code frame into 1,920 samples and code2wav emits timed PCM16 chunks.',
    captionZh: 'Mimi 把每个八码帧变成 1,920 个采样，再输出 PCM16。',
    title: 'PCM16 OUT ON ONE TIME SCALE',
    titleZh: 'PCM16 用同一把时间尺',
    phoneTitle: 'PCM16 · ONE SCALE',
    phoneTitleZh: 'PCM16 · 同一把尺',
  }, {
    scene: 'end',
    caption: 'Empty end-of-input starts no generation and adds no flush chunk. The open response finishes with input_audio_ended.',
    captionZh: '空输入结束不再生成，也不补发。已打开的回答以 input_audio_ended 结束。',
    title: 'EMPTY END · NO FLUSH',
    titleZh: '空输入结束 · 不补发',
    phoneTitle: 'EMPTY END · 0',
    phoneTitleZh: '空输入结束 · 0',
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

  const PHASE_COUNTS = [7, 8, 6, 7, 6], PHASE_MS = 1500, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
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

  const finalPhase = $derived(PHASE_COUNTS[step] - 1);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 400 : 500);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const route = [
    { name: 'preprocessing', nameZh: '预处理', detail: 'C0 → Mimi', detailZh: 'C0 → Mimi' },
    { name: 'Mimi encode', nameZh: 'Mimi 编码', detail: 'C0 sound → 8 codes', detailZh: 'C0 声音 → 8 个码' },
    { name: 'LM', nameZh: 'LM', detail: 'reply text + codes', detailZh: '文字 + 回答码' },
    { name: 'code2wav', nameZh: 'code2wav', detail: 'reply codes → sound', detailZh: '回答码 → 声音' },
  ];
  const activeStage = $derived(phase === 0 ? -1 : travellerStage);
  const travellerStage = $derived(Math.min(Math.max(phase - 1, 0), 3));
  const desktopPoint = $derived(phase === 0 ? { x: 30, y: 190 } : { x: 105 + travellerStage * 170, y: 190 });
  const phonePoints = [{ x: 12, y: 176 }, { x: 294, y: 176 }, { x: 294, y: 238 }, { x: 12, y: 238 }];
  const phonePoint = $derived(phase === 0 ? { x: 20, y: 172 } : phonePoints[travellerStage]);
  const forwardsDone = $derived([0, 1, 2, 2, 2, 3, 3, 3][phase]);
  const replyFramesDone = $derived([0, 0, 0, 2, 2, 2, 3, 3, 3][phase]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-frame-ms={PP_FRAME_MS} data-frame-samples={PP_SAMPLES_PER_FRAME}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'route'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 42 : 55} class="small">{t(`C0 = caller frame 0 · ${PP_FRAMES_PER_SECOND} frames = 1 second`, `C0 = 听者第 0 帧 · ${PP_FRAMES_PER_SECOND} 帧 = 1 秒`)}</text>
      <text x={phone ? 18 : 30} y={phone ? 60 : 77} class="small">{t(phone ? 'Mimi codes = sound numbers · LM = reply model' : 'Mimi codes = numbers for sound · LM = model writing the reply', phone ? 'Mimi 码 = 声音数字 · LM = 回答模型' : 'Mimi 码 = 描述声音的数字 · LM = 写回答的模型')}</text>

      <rect x={phone ? 18 : 30} y={phone ? 72 : 94} width={phone ? 264 : 660} height={phone ? 66 : 68} rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 30 : 48} y={phone ? 94 : 119} class="code">{fmt(PP_SAMPLE_RATE)} samples/s ÷ {PP_FRAMES_PER_SECOND} = {fmt(PP_SAMPLES_PER_FRAME)} samples</text>
      <text x={phone ? 30 : 48} y={phone ? 120 : 145} class="code">1 frame = {PP_FRAME_S} s = {PP_FRAME_MS} ms</text>

      {#if !phone}
        <text x="30" y="178" class="tag">{t('unit 0 = the work started by C0', '单元 0 = 由 C0 启动的工作')}</text>
        {#each route as stage, i}
          {@const x = 30 + i * 170}
          {#if i > 0}<path d={`M ${x - 18} 240 H ${x - 4}`} stroke="var(--line)" stroke-width="2" />{/if}
          <rect data-route-stage={stage.name} data-active={activeStage === i} x={x} y="204" width="150" height="76" rx="9" fill={activeStage === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={activeStage === i ? 'var(--accent)' : 'var(--line)'} stroke-width={activeStage === i ? 3 : 1} />
          <text x={x + 75} y="230" text-anchor="middle" class="small strong">{t(stage.name, stage.nameZh)}</text>
          <text x={x + 75} y="255" text-anchor="middle" class="tag">{t(stage.detail, stage.detailZh)}</text>
        {/each}
        <circle data-traveller="unit-0" cx={desktopPoint.x} cy={desktopPoint.y} r="7" fill="var(--accent)" style="transition: cx 700ms, cy 700ms" />
        <rect x="30" y="296" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="48" y="306" class="tag">{t('blue = current work', '蓝 = 当前工作')}</text>
        <rect x="320" y="296" width="10" height="10" rx="2" fill="var(--gen)" />
        <text x="338" y="306" class="tag">{t('orange = next 80 ms reply window', '橙 = 下一段 80 ms 回答窗')}</text>
        <text x="30" y="330" class="tag">{t('caller input: C0 at 0 ms · next frame at 80 ms', '听者输入：C0 在 0 ms · 下一帧在 80 ms')}</text>
        <rect x="30" y="344" width="300" height="42" rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x="180" y="370" text-anchor="middle" class="small">0–80 ms · {t('separate reply playing', '另一条回答在播放')}</text>
        <rect x="350" y="344" width="300" height="42" rx="7" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 5 ? 3 : 1} />
        <text x="500" y="370" text-anchor="middle" class="small">80–160 ms · {t(phase >= 5 ? 'next reply needed' : 'next window', phase >= 5 ? '需要下一段回答' : '下一个播放窗')}</text>
        <text data-next-question="first-unit-forwards" x="360" y="420" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('First unit: one caller frame → how many LM forwards?', '首个单元：一个声音帧 → 几次 LM 前向？')}</text>
        <text x="360" y="456" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0}>{t('Next: count the first and later units.', '下一步：数首个和后续单元。')}</text>
        <text x="360" y="490" text-anchor="middle" class="footnote">{t('Separate deadline ruler · not the reply built here · no measured latency', '单独的期限尺 · 不算这次回答的声音 · 未测延迟')}</text>
      {:else}
        <text x="18" y="150" class="tag">{t('C0 at 0 ms · next caller frame at 80 ms', 'C0 在 0 ms · 下一帧在 80 ms')}</text>
        <text x="140" y="166" class="tag">{t('unit 0 = work started by C0', '单元 0 = C0 启动的工作')}</text>
        {#each route as stage, i}
          {@const x = i === 2 ? 168 : i === 3 ? 18 : 18 + (i % 2) * 150}
          {@const y = 180 + Math.floor(i / 2) * 62}
          <rect data-route-stage={stage.name} data-active={activeStage === i} x={x} y={y} width="114" height="48" rx="7" fill={activeStage === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={activeStage === i ? 'var(--accent)' : 'var(--line)'} stroke-width={activeStage === i ? 2 : 1} />
          <text x={x + 57} y={y + 19} text-anchor="middle" class="small strong">{t(stage.name, stage.nameZh)}</text>
          <text x={x + 57} y={y + 37} text-anchor="middle" class="tag">{t(stage.detail, stage.detailZh)}</text>
        {/each}
        <circle data-traveller="unit-0" cx={phonePoint.x} cy={phonePoint.y} r="6" fill="var(--accent)" />
        <rect x="18" y="300" width="9" height="9" rx="2" fill="var(--accent)" />
        <text x="33" y="309" class="tag">{t('blue = work', '蓝 = 工作')}</text>
        <rect x="100" y="300" width="9" height="9" rx="2" fill="var(--gen)" />
        <text x="115" y="309" class="tag">{t('orange = next 80 ms reply', '橙 = 下一段 80 ms 回答')}</text>
        <rect x="18" y="318" width="126" height="30" rx="6" fill="var(--bg)" stroke="var(--line)" />
        <text x="81" y="338" text-anchor="middle" class="small">0–80 · {t('separate reply', '另一条回答')}</text>
        <rect x="156" y="318" width="126" height="30" rx="6" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 5 ? 2 : 1} />
        <text x="219" y="338" text-anchor="middle" class="small">80–160 · {t(phase >= 5 ? 'reply needed' : 'next', phase >= 5 ? '须就绪' : '下一窗')}</text>
        <text data-next-question="first-unit-forwards" x="150" y="366" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('1 caller frame → how many forwards?', '1 个声音帧 → 几次前向？')}</text>
        <text x="150" y="390" text-anchor="middle" class="footnote">{t('separate ruler · not this reply · no timing', '单独期限尺 · 不算这次回答 · 未测时间')}</text>
      {/if}
      {:else if cur.scene === 'forwards'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 40 : 50} class="small">{t(phone ? 'forward = one LM pass · F = caller frames' : 'forward = one LM pass · F = caller frames per unit · A0/A1/A2 = reply frames', phone ? '前向 = LM 计算一遍 · F = caller 帧数' : '前向 = LM 计算一遍 · F = 单元内 caller 帧数 · A0/A1/A2 = 回答帧')}</text>
      <text x={phone ? 18 : 30} y={phone ? 58 : 72} class="small">{t(phone ? '[frames, codes] · P = prompt row · R = new LM row' : '[frames, codes per frame] · P = the last prompt row · R0/R1/R2 = new LM rows', phone ? '[帧数, 码数] · P = prompt 行 · R = 新 LM 行' : '[帧数, 每帧码数] · P = prompt 最后一行 · R0/R1/R2 = 新 LM 行')}</text>
      {#if !phone}
        <g data-unit="first">
          <rect x="30" y="82" width="320" height="286" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="108" class="small strong">FIRST UNIT · F + 1</text>
          <text x="48" y="136" class="code">input C0 · 1 caller frame</text>
          <rect data-forward="A0" x="48" y="154" width="130" height="48" rx="7" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} opacity={phase >= 1 ? 1 : 0.25} />
          <text x="113" y="184" text-anchor="middle" class="code" opacity={phase >= 1 ? 1 : 0.25}>before C0 → R0</text>
          <rect data-forward="A1" x="200" y="154" width="130" height="48" rx="7" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} opacity={phase >= 2 ? 1 : 0.25} />
          <text x="265" y="184" text-anchor="middle" class="code" opacity={phase >= 2 ? 1 : 0.25}>reads C0 → R1</text>
          <rect data-unit-output="first" x="48" y="230" width="282" height="58" rx="8" fill={phase >= 3 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 3 ? 3 : 1} opacity={phase >= 3 ? 1 : 0.25} />
          <text x="189" y="255" text-anchor="middle" class="code" opacity={phase >= 3 ? 1 : 0.25}>P + R0 → A0 · R0 + R1 → A1</text>
          <text x="189" y="278" text-anchor="middle" class="tag" opacity={phase >= 3 ? 1 : 0.25}>[{PP_FIRST_OUTPUT_FRAMES}, 8] = {PP_FIRST_OUTPUT_FRAMES} frames × 8 codes</text>
          <text x="48" y="330" class="tag">{t('first = before C0, then C0', '首个 = 先 C0 之前，再 C0')}</text>
          <rect x="48" y="344" width="10" height="10" rx="2" fill="var(--accent)" />
          <text x="66" y="354" class="tag">{t('blue = LM forwards', '蓝 = LM 前向')}</text>
        </g>
        <g data-unit="later">
          <rect x="370" y="82" width="320" height="286" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="388" y="108" class="small strong">LATER UNIT · F</text>
          <text x="388" y="136" class="code" opacity={phase >= 4 ? 1 : 0.25}>{phase >= 4 ? 'input C1 · 1 caller frame' : 'input: waiting'}</text>
          <rect data-forward="A2" x="460" y="154" width="130" height="48" rx="7" fill={phase >= 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 3 : 1} opacity={phase >= 5 ? 1 : 0.25} />
          <text x="525" y="184" text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0.25}>reads C1 → R2</text>
          <rect data-unit-output="later" x="388" y="230" width="282" height="58" rx="8" fill={phase >= 6 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 6 ? 3 : 1} opacity={phase >= 6 ? 1 : 0.25} />
          <text x="529" y="255" text-anchor="middle" class="code" opacity={phase >= 6 ? 1 : 0.25}>R1 + R2 → A2</text>
          <text x="529" y="278" text-anchor="middle" class="tag" opacity={phase >= 6 ? 1 : 0.25}>[{PP_SECOND_OUTPUT_FRAMES}, 8] = {PP_SECOND_OUTPUT_FRAMES} frame × 8 codes</text>
          <text x="388" y="330" class="tag">{t('later = one forward for C1', '后续 = 为 C1 做一次前向')}</text>
          <rect x="388" y="344" width="10" height="10" rx="2" fill="var(--gen)" />
          <text x="406" y="354" class="tag">{t('orange = packaged reply frames', '橙 = 装好的回答帧')}</text>
        </g>
        <text x="360" y="400" text-anchor="middle" class="code">forwards done = {forwardsDone} · reply frames = {replyFramesDone}</text>
        <text x="360" y="428" text-anchor="middle" class="small strong">first: F + 1 = 1 + 1 = {PP_FIRST_UNIT_FORWARDS} · later: F = {PP_LATER_UNIT_FORWARDS} · total = {PP_TOTAL_FORWARDS}</text>
        <text data-next-question="codebook-merge" x="360" y="458" text-anchor="middle" class="result" opacity={phase >= 7 ? 1 : 0}>{t('Which two rows supply A0’s eight codes?', 'A0 的八个码来自哪两行？')}</text>
        <text x="360" y="490" text-anchor="middle" class="footnote">{t('Public session rule · constructed C0/C1 · no latency measured', '公开 session 规则 · 构造 C0/C1 · 未测延迟')}</text>
      {:else}
        <g data-unit="first">
          <rect x="18" y="64" width="126" height="238" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="85" class="small strong">FIRST · F + 1</text>
          <text x="28" y="108" class="code">C0 · 1 frame</text>
          <rect data-forward="A0" x="28" y="122" width="106" height="32" rx="5" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} opacity={phase >= 1 ? 1 : 0.25} />
          <text x="81" y="143" text-anchor="middle" class="code" opacity={phase >= 1 ? 1 : 0.25}>before C0 → R0</text>
          <rect data-forward="A1" x="28" y="164" width="106" height="32" rx="5" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} opacity={phase >= 2 ? 1 : 0.25} />
          <text x="81" y="185" text-anchor="middle" class="code" opacity={phase >= 2 ? 1 : 0.25}>reads C0 → R1</text>
          <rect data-unit-output="first" x="28" y="216" width="106" height="50" rx="6" fill={phase >= 3 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} opacity={phase >= 3 ? 1 : 0.25} />
          <text x="81" y="231" text-anchor="middle" class="code" opacity={phase >= 3 ? 1 : 0.25}>P+R0 → A0</text>
          <text x="81" y="246" text-anchor="middle" class="code" opacity={phase >= 3 ? 1 : 0.25}>R0+R1 → A1</text>
          <text x="81" y="261" text-anchor="middle" class="tag" opacity={phase >= 3 ? 1 : 0.25}>[{PP_FIRST_OUTPUT_FRAMES}, 8] · {PP_FIRST_OUTPUT_FRAMES} frames</text>
          <rect x="28" y="278" width="9" height="9" rx="2" fill="var(--accent)" />
          <text x="43" y="287" class="tag">{t('blue = forwards', '蓝 = 前向')}</text>
        </g>
        <g data-unit="later">
          <rect x="156" y="64" width="126" height="238" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="166" y="85" class="small strong">LATER · F</text>
          <text x="166" y="108" class="code" opacity={phase >= 4 ? 1 : 0.25}>{phase >= 4 ? 'C1 · 1 frame' : 'waiting'}</text>
          <rect data-forward="A2" x="166" y="164" width="106" height="32" rx="5" fill={phase >= 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} opacity={phase >= 5 ? 1 : 0.25} />
          <text x="219" y="185" text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0.25}>reads C1 → R2</text>
          <rect data-unit-output="later" x="166" y="216" width="106" height="50" rx="6" fill={phase >= 6 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--gen)' : 'var(--line)'} opacity={phase >= 6 ? 1 : 0.25} />
          <text x="219" y="237" text-anchor="middle" class="code" opacity={phase >= 6 ? 1 : 0.25}>R1+R2 → A2</text>
          <text x="219" y="256" text-anchor="middle" class="tag" opacity={phase >= 6 ? 1 : 0.25}>[{PP_SECOND_OUTPUT_FRAMES}, 8] · {PP_SECOND_OUTPUT_FRAMES} frame</text>
          <rect x="166" y="278" width="9" height="9" rx="2" fill="var(--gen)" />
          <text x="181" y="287" class="tag">{t('orange = outputs', '橙 = 输出')}</text>
        </g>
        <text x="150" y="320" text-anchor="middle" class="code">forwards {forwardsDone} · frames {replyFramesDone}</text>
        <text x="150" y="342" text-anchor="middle" class="small strong">first 1+1={PP_FIRST_UNIT_FORWARDS} · later 1={PP_LATER_UNIT_FORWARDS} · total {PP_TOTAL_FORWARDS}</text>
        <text data-next-question="codebook-merge" x="150" y="366" text-anchor="middle" class="result" opacity={phase >= 7 ? 1 : 0}>{t('A0: which two rows?', 'A0 来自哪两行？')}</text>
        <text x="150" y="390" text-anchor="middle" class="footnote">{t('public rule · constructed · no timing', '公开规则 · 构造例 · 未测时间')}</text>
      {/if}
      {:else if cur.scene === 'merge'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 44 : 56} class="small">{t(phone ? 'codebook = code table · cb0 = table 0' : 'codebook = one of eight code tables · cb0 = table 0', phone ? '码本 = 声音码表 · cb0 = 第 0 张表' : '码本 = 八张声音码表之一 · cb0 = 第 0 张表')}</text>
      <text x={phone ? 18 : 30} y={phone ? 66 : 82} class="small">{t(phone ? 'P = prompt row · R0 = before C0' : 'P = last prompt row · R0 = predicted before C0 (Step 2)', phone ? 'P = prompt 行 · R0 = C0 前预测' : 'P = prompt 最后一行 · R0 = C0 前预测的行（第 2 步）')}</text>
      {#if !phone}
        <rect data-merge="previous" x="30" y="104" width="320" height="82" rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
        <text x="48" y="130" class="small strong">P = prompt's last reply row</text>
        <text x="48" y="160" class="code">[{PP_MERGE_PREVIOUS.join(', ')}]</text>
        <rect data-merge="current" x="370" y="104" width="320" height="82" rx="9" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
        <text x="388" y="130" class="small strong">R0 = predicted before C0</text>
        <text x="388" y="160" class="code">[{PP_MERGE_CURRENT.join(', ')}]</text>
        <rect x="30" y="200" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="48" y="210" class="tag">{t('blue = P, the previous row', '蓝 = P，旧回答行')}</text>
        <rect x="370" y="200" width="10" height="10" rx="2" fill="var(--gen)" />
        <text x="388" y="210" class="tag">{t('orange = R0, the current row', '橙 = R0，当前行')}</text>
        <rect data-merge="output" x="30" y="234" width="660" height="82" rx="9" fill="var(--bg)" stroke={phase >= 4 ? 'var(--gen)' : phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 || phase === 4 ? 3 : 1} opacity={phase >= 3 ? 1 : 0.25} />
        <text x="48" y="261" class="small strong" opacity={phase >= 3 ? 1 : 0.25}>A0 = merged reply frame</text>
        <text x="48" y="290" class="code" opacity={phase >= 3 ? 1 : 0.25}>{phase >= 4 ? `[${PP_MERGE_OUTPUT.join(', ')}]` : '[0, ?, ?, ?, ?, ?, ?, ?]'}</text>
        <text x="360" y="346" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.25}>A0 = P cb0 + R0 cb1…cb7 · 1 + 7 = {PP_CODEBOOKS}</text>
        <text data-next-question="pcm16" x="360" y="420" text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('How do A0, A1 and A2 become PCM16?', 'A0、A1、A2 怎样变成 PCM16？')}</text>
        <text x="360" y="490" text-anchor="middle" class="footnote">{t('Public merge values · constructed labels, not natural speech', '公开拼接数值 · 构造标签，不是自然语音')}</text>
      {:else}
        <rect data-merge="previous" x="18" y="84" width="264" height="58" rx="7" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
        <text x="28" y="105" class="small strong">P = [{PP_MERGE_PREVIOUS.join(', ')}]</text>
        <text x="28" y="130" class="tag">prompt's last row</text>
        <rect data-merge="current" x="18" y="154" width="264" height="58" rx="7" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
        <text x="28" y="175" class="small strong">R0 = [{PP_MERGE_CURRENT.join(', ')}]</text>
        <text x="28" y="200" class="tag">predicted before C0</text>
        <rect x="18" y="222" width="9" height="9" rx="2" fill="var(--accent)" />
        <text x="33" y="231" class="tag">{t('blue = P', '蓝 = P')}</text>
        <rect x="156" y="222" width="9" height="9" rx="2" fill="var(--gen)" />
        <text x="171" y="231" class="tag">{t('orange = R0', '橙 = R0')}</text>
        <rect data-merge="output" x="18" y="246" width="264" height="58" rx="7" fill="var(--bg)" stroke={phase >= 4 ? 'var(--gen)' : phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 || phase === 4 ? 2 : 1} opacity={phase >= 3 ? 1 : 0.25} />
        <text x="28" y="267" class="small strong" opacity={phase >= 3 ? 1 : 0.25}>A0 = merged frame</text>
        <text x="28" y="292" class="code" opacity={phase >= 3 ? 1 : 0.25}>{phase >= 4 ? `[${PP_MERGE_OUTPUT.join(', ')}]` : '[0, ?, ?, ?, ?, ?, ?, ?]'}</text>
        <text x="150" y="326" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.25}>P cb0 + R0 cb1–7 · 1+7={PP_CODEBOOKS}</text>
        <text data-next-question="pcm16" x="150" y="356" text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('A0–A2 → PCM16: how?', 'A0–A2 → PCM16：怎样？')}</text>
        <text x="150" y="390" text-anchor="middle" class="footnote">{t('public merge values · constructed labels', '公开拼接值 · 构造标签')}</text>
      {/if}
      {:else if cur.scene === 'output'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 44 : 56} class="small">{t(phone ? 'PCM16 = 2 B/sample · TimedChunk = timed sound' : 'PCM16 = 2 bytes per sample · TimedChunk = a sound chunk with a media interval', phone ? 'PCM16 = 2 B/采样 · TimedChunk = 定时声音' : 'PCM16 = 每采样 2 字节 · TimedChunk = 带媒体时间的音频片段')}</text>
      {#if !phone}
        <g data-output-unit="first">
          <rect x="30" y="82" width="320" height="210" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="108" class="small strong">FIRST UNIT · A0 + A1</text>
          <text x="48" y="136" class="code">codes [{PP_FIRST_OUTPUT_FRAMES}, {PP_CODEBOOKS}]</text>
          <rect data-decode="first" x="48" y="150" width="282" height="48" rx="7" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} opacity={phase >= 1 ? 1 : 0.25} />
          <text x="189" y="180" text-anchor="middle" class="code" opacity={phase >= 1 ? 1 : 0.25}>{PP_FIRST_OUTPUT_FRAMES} × {fmt(PP_SAMPLES_PER_FRAME)} = {fmt(PP_FIRST_OUTPUT_SAMPLES)} samples</text>
          <rect data-pcm="first" x="48" y="212" width="282" height="58" rx="7" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} opacity={phase >= 2 ? 1 : 0.25} />
          <text x="189" y="237" text-anchor="middle" class="code" opacity={phase >= 2 ? 1 : 0.25}>{fmt(PP_FIRST_OUTPUT_SAMPLES)} × {PP_PCM_BYTES_PER_SAMPLE} B = {fmt(PP_FIRST_OUTPUT_BYTES)} B</text>
          <text x="189" y="259" text-anchor="middle" class="tag" opacity={phase >= 2 ? 1 : 0.25}>{t('client: text + PCM16', '客户端：文字 + PCM16')}</text>
        </g>
        <g data-output-unit="later">
          <rect x="370" y="82" width="320" height="210" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="388" y="108" class="small strong">LATER UNIT · A2</text>
          <text x="388" y="136" class="code" opacity={phase >= 3 ? 1 : 0.25}>{phase >= 3 ? `codes [${PP_SECOND_OUTPUT_FRAMES}, ${PP_CODEBOOKS}]` : 'codes: waiting'}</text>
          <rect data-decode="later" x="388" y="150" width="282" height="48" rx="7" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 ? 3 : 1} opacity={phase >= 4 ? 1 : 0.25} />
          <text x="529" y="180" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.25}>{PP_SECOND_OUTPUT_FRAMES} × {fmt(PP_SAMPLES_PER_FRAME)} = {fmt(PP_SECOND_OUTPUT_SAMPLES)} samples</text>
          <rect data-pcm="later" x="388" y="212" width="282" height="58" rx="7" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 5 ? 3 : 1} opacity={phase >= 5 ? 1 : 0.25} />
          <text x="529" y="237" text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0.25}>{fmt(PP_SECOND_OUTPUT_SAMPLES)} × {PP_PCM_BYTES_PER_SAMPLE} B = {fmt(PP_SECOND_OUTPUT_BYTES)} B</text>
          <text x="529" y="259" text-anchor="middle" class="tag" opacity={phase >= 5 ? 1 : 0.25}>{t('client: text + PCM16', '客户端：文字 + PCM16')}</text>
        </g>
        <rect x="30" y="302" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="48" y="312" class="tag">{t('blue = decode work', '蓝 = 解码工作')}</text>
        <rect x="370" y="302" width="10" height="10" rx="2" fill="var(--gen)" />
          <text x="388" y="312" class="tag">{t('orange = PCM16 output', '橙 = PCM16 输出')}</text>
        <path d="M 60 324 V 330 M 460 324 V 330 M 660 324 V 330" stroke="var(--fg)" stroke-width="2" />
        <rect data-timed-chunk="first" x="60" y="330" width="400" height="42" rx="7" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
        <text x="260" y="356" text-anchor="middle" class="small">TimedChunk · 0–{PP_FIRST_OUTPUT_MS} ms</text>
        <rect data-timed-chunk="later" x="460" y="330" width="200" height="42" rx="7" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} />
        <text x="560" y="356" text-anchor="middle" class="small">TimedChunk · {PP_SECOND_OUTPUT_START_MS}–{PP_TOTAL_OUTPUT_MS} ms</text>
        <rect data-next-question="empty-end" x="30" y="390" width="660" height="66" rx="9" fill={phase >= 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 6 ? 3 : 1} opacity={phase >= 6 ? 1 : 0.25} />
        <text x="48" y="417" class="small strong" opacity={phase >= 6 ? 1 : 0.25}>NEXT · EMPTY END-OF-INPUT</text>
        <text x="48" y="442" class="result" opacity={phase >= 6 ? 1 : 0.25}>{t('Another forward and a flush chunk, or not?', '会再做前向并补发一段吗？')}</text>
        <text x="360" y="478" text-anchor="middle" class="small strong">{PP_TOTAL_OUTPUT_FRAMES} frames = {fmt(PP_FIRST_OUTPUT_SAMPLES)} + {fmt(PP_SECOND_OUTPUT_SAMPLES)} = {fmt(PP_TOTAL_OUTPUT_SAMPLES)} samples = {fmt(PP_FIRST_OUTPUT_BYTES)} + {fmt(PP_SECOND_OUTPUT_BYTES)} = {fmt(PP_TOTAL_OUTPUT_BYTES)} B = {PP_TOTAL_OUTPUT_MS} ms</text>
        <text x="360" y="496" text-anchor="middle" class="footnote">{t('TimedChunk media intervals · not measured latency', 'TimedChunk 媒体区间 · 不是实测延迟')}</text>
      {:else}
        <g data-output-unit="first">
          <rect x="18" y="64" width="126" height="168" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="85" class="small strong">FIRST · A0+A1</text>
          <text x="28" y="108" class="code">codes [{PP_FIRST_OUTPUT_FRAMES}, {PP_CODEBOOKS}]</text>
          <rect data-decode="first" x="28" y="120" width="106" height="40" rx="5" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} opacity={phase >= 1 ? 1 : 0.25} />
          <text x="81" y="136" text-anchor="middle" class="code" opacity={phase >= 1 ? 1 : 0.25}>{PP_FIRST_OUTPUT_FRAMES} × {fmt(PP_SAMPLES_PER_FRAME)}</text>
          <text x="81" y="151" text-anchor="middle" class="code" opacity={phase >= 1 ? 1 : 0.25}>= {fmt(PP_FIRST_OUTPUT_SAMPLES)} samples</text>
          <rect data-pcm="first" x="28" y="164" width="106" height="52" rx="5" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} opacity={phase >= 2 ? 1 : 0.25} />
          <text x="81" y="181" text-anchor="middle" class="code" opacity={phase >= 2 ? 1 : 0.25}>{fmt(PP_FIRST_OUTPUT_SAMPLES)} × {PP_PCM_BYTES_PER_SAMPLE} B</text>
          <text x="81" y="196" text-anchor="middle" class="code" opacity={phase >= 2 ? 1 : 0.25}>= {fmt(PP_FIRST_OUTPUT_BYTES)} B</text>
          <text x="81" y="210" text-anchor="middle" class="tag" opacity={phase >= 2 ? 1 : 0.25}>text + PCM16</text>
        </g>
        <g data-output-unit="later">
          <rect x="156" y="64" width="126" height="168" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="166" y="85" class="small strong">LATER · A2</text>
          <text x="166" y="108" class="code" opacity={phase >= 3 ? 1 : 0.25}>{phase >= 3 ? `codes [${PP_SECOND_OUTPUT_FRAMES}, ${PP_CODEBOOKS}]` : 'waiting'}</text>
          <rect data-decode="later" x="166" y="120" width="106" height="40" rx="5" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} opacity={phase >= 4 ? 1 : 0.25} />
          <text x="219" y="136" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.25}>{PP_SECOND_OUTPUT_FRAMES} × {fmt(PP_SAMPLES_PER_FRAME)}</text>
          <text x="219" y="151" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.25}>= {fmt(PP_SECOND_OUTPUT_SAMPLES)} samples</text>
          <rect data-pcm="later" x="166" y="164" width="106" height="52" rx="5" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} opacity={phase >= 5 ? 1 : 0.25} />
          <text x="219" y="181" text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0.25}>{fmt(PP_SECOND_OUTPUT_SAMPLES)} × {PP_PCM_BYTES_PER_SAMPLE} B</text>
          <text x="219" y="196" text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0.25}>= {fmt(PP_SECOND_OUTPUT_BYTES)} B</text>
          <text x="219" y="210" text-anchor="middle" class="tag" opacity={phase >= 5 ? 1 : 0.25}>text + PCM16</text>
        </g>
        <rect x="18" y="240" width="9" height="9" rx="2" fill="var(--accent)" />
        <text x="33" y="249" class="tag">{t('blue = decode', '蓝 = 解码')}</text>
        <rect x="156" y="240" width="9" height="9" rx="2" fill="var(--gen)" />
          <text x="171" y="249" class="tag">{t('orange = PCM16', '橙 = PCM16')}</text>
        <path d="M 18 258 V 264 M 186 258 V 264 M 270 258 V 264" stroke="var(--fg)" stroke-width="2" />
        <rect data-timed-chunk="first" x="18" y="264" width="168" height="30" rx="6" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
        <text x="102" y="284" text-anchor="middle" class="small">TimedChunk · 0–{PP_FIRST_OUTPUT_MS}</text>
        <rect data-timed-chunk="later" x="186" y="264" width="84" height="30" rx="6" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} />
        <text x="228" y="284" text-anchor="middle" class="small">{PP_SECOND_OUTPUT_START_MS}–{PP_TOTAL_OUTPUT_MS}</text>
        <rect data-next-question="empty-end" x="18" y="296" width="264" height="42" rx="7" fill={phase >= 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--accent)' : 'var(--line)'} opacity={phase >= 6 ? 1 : 0.25} />
        <text x="28" y="313" class="small strong" opacity={phase >= 6 ? 1 : 0.25}>NEXT · EMPTY END</text>
        <text x="28" y="330" class="result" opacity={phase >= 6 ? 1 : 0.25}>{t('Another forward + flush?', '再做前向并补发？')}</text>
        <text x="150" y="350" text-anchor="middle" class="small strong">{PP_FIRST_OUTPUT_FRAMES} + {PP_SECOND_OUTPUT_FRAMES} = {PP_TOTAL_OUTPUT_FRAMES} frames</text>
        <text x="150" y="367" text-anchor="middle" class="small strong">{fmt(PP_FIRST_OUTPUT_SAMPLES)} + {fmt(PP_SECOND_OUTPUT_SAMPLES)} = {fmt(PP_TOTAL_OUTPUT_SAMPLES)} samples</text>
        <text x="150" y="384" text-anchor="middle" class="small strong">{fmt(PP_FIRST_OUTPUT_BYTES)} + {fmt(PP_SECOND_OUTPUT_BYTES)} = {fmt(PP_TOTAL_OUTPUT_BYTES)} B · {PP_TOTAL_OUTPUT_MS} ms</text>
        <text x="150" y="397" text-anchor="middle" class="footnote">{t('TimedChunk intervals · no latency measured', 'TimedChunk 区间 · 未测延迟')}</text>
      {/if}
      {:else if cur.scene === 'end'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 44 : 56} class="small">{t(phone ? 'flush = extra sound · EOS = end marker, not sound' : 'flush = extra audio after input ends · EOS = an end marker, not sound', phone ? 'flush = 补发声音 · EOS = 结束标记，不是声音' : 'flush = 输入结束后补声音 · EOS = 结束标记，不是声音')}</text>
      {#if !phone}
        <rect x="30" y="88" width="320" height="210" rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x="48" y="114" class="small strong">BEFORE END · OPEN RESPONSE</text>
        <text x="48" y="146" class="code">{PP_TOTAL_FORWARDS} forwards · {PP_TOTAL_OUTPUT_FRAMES} reply frames</text>
        <text x="48" y="178" class="code">A0+A1: 0–{PP_FIRST_OUTPUT_MS} ms · A2: {PP_SECOND_OUTPUT_START_MS}–{PP_TOTAL_OUTPUT_MS} ms</text>
        <text x="48" y="210" class="tag">{t('client already received text + PCM16', '客户端已收到文字 + PCM16')}</text>
        <text x="48" y="250" class="code">audio so far = {PP_TOTAL_OUTPUT_MS} ms</text>
        <rect data-end-state={phase} x="390" y="88" width="300" height="210" rx="10" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--gen)' : phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 ? 3 : 1} />
        <text x="408" y="114" class="small strong">EMPTY END-OF-INPUT</text>
        <text x="408" y="146" class="code" opacity={phase >= 1 ? 1 : 0.25}>{phase >= 1 ? 'input = 0 B' : 'input: waiting'}</text>
        <text x="408" y="178" class="code" opacity={phase >= 2 ? 1 : 0.25}>{phase >= 2 ? 'no LM pass' : 'LM: waiting'}</text>
        <text x="408" y="210" class="code" opacity={phase >= 2 ? 1 : 0.25}>{phase >= 3 ? '{text: "", pcm: b""} · eos = true' : 'payload: waiting'}</text>
        <text x="408" y="250" class="code" opacity={phase >= 3 ? 1 : 0.25}>{phase >= 4 ? 'response.done = reply finishes' : 'response: open'}</text>
        <text x="408" y="274" class="code" opacity={phase >= 3 ? 1 : 0.25}>{phase >= 4 ? 'reason: input_audio_ended' : 'reason: waiting'}</text>
        <rect x="30" y="316" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="48" y="326" class="tag">{t('blue = end request and empty EOS', '蓝 = 结束请求和空 EOS')}</text>
        <rect x="390" y="316" width="10" height="10" rx="2" fill="var(--gen)" />
          <text x="408" y="326" class="tag">{t('orange = response.done', '橙 = 回答结束')}</text>
        <text x="360" y="368" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.25}>empty end → no LM pass → empty EOS → response.done</text>
        <text x="360" y="410" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.25}>{PP_END_NEW_FORWARDS} forwards · {PP_END_NEW_FRAMES} new frames · 0 flush samples · 0 new audio events</text>
        <text x="360" y="440" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0.25}>RECAP · first = 2 frames · later = 1 frame · A0 = P cb0 + R0 cb1…cb7</text>
        <text x="360" y="466" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0.25}>{t('Empty end: no LM pass · no new audio · response done · 240 ms total', '空输入结束：不做 LM · 没有新声音 · 回答结束 · 共 240 ms')}</text>
        <text x="360" y="490" text-anchor="middle" class="footnote">{t('Empty EOS is a control chunk · it carries no audio samples', '空 EOS 是控制片段 · 不含声音采样')}</text>
      {:else}
        <rect x="18" y="66" width="264" height="94" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="86" class="small strong">BEFORE END · OPEN RESPONSE</text>
        <text x="28" y="110" class="code">{PP_TOTAL_FORWARDS} forwards · {PP_TOTAL_OUTPUT_FRAMES} frames · {PP_TOTAL_OUTPUT_MS} ms</text>
        <text x="28" y="133" class="code">A0+A1: 0–{PP_FIRST_OUTPUT_MS} · A2: {PP_SECOND_OUTPUT_START_MS}–{PP_TOTAL_OUTPUT_MS}</text>
        <text x="28" y="151" class="tag">text + PCM16 {t('received', '已收到')}</text>
        <rect data-end-state={phase} x="18" y="172" width="264" height="124" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--gen)' : phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 ? 2 : 1} />
        <text x="28" y="192" class="small strong">EMPTY END</text>
        <text x="28" y="214" class="code" opacity={phase >= 1 ? 1 : 0.25}>{phase >= 1 ? 'input = 0 B' : 'input: waiting'}</text>
        <text x="28" y="236" class="code" opacity={phase >= 2 ? 1 : 0.25}>{phase >= 2 ? 'no LM pass · empty EOS' : 'LM: waiting'}</text>
        <text x="28" y="258" class="code" opacity={phase >= 2 ? 1 : 0.25}>{phase >= 3 ? '{text:"", pcm:b""} · eos=true' : 'payload: waiting'}</text>
        <text x="28" y="272" class="code" opacity={phase >= 3 ? 1 : 0.25}>{phase >= 4 ? 'response.done = reply finishes' : 'response: open'}</text>
        <text x="28" y="288" class="code" opacity={phase >= 3 ? 1 : 0.25}>{phase >= 4 ? 'reason: input_audio_ended' : 'reason: waiting'}</text>
        <rect x="18" y="302" width="9" height="9" rx="2" fill="var(--accent)" />
        <text x="33" y="311" class="tag">{t('blue = empty EOS', '蓝 = 空 EOS')}</text>
        <rect x="156" y="302" width="9" height="9" rx="2" fill="var(--gen)" />
          <text x="171" y="311" class="tag">{t('orange = done', '橙 = 结束')}</text>
        <text x="150" y="326" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0.25}>empty end → no LM pass → EOS → done</text>
        <text x="150" y="342" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0.25}>{PP_END_NEW_FORWARDS} forwards · {PP_END_NEW_FRAMES} frames · 0 samples · 0 events</text>
        <text x="150" y="358" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0.25}>RECAP · first 2 frames · later 1 frame</text>
        <text x="150" y="374" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0.25}>A0 = P cb0 + R0 cb1–7</text>
        <text x="150" y="390" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0.25}>{t('empty end: +0 audio · done · 240 ms', '空输入结束：+0 声音 · 结束 · 240 ms')}</text>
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
