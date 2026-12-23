<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    DRAMA3_DEFAULT_STAGES,
    DRAMA3_FP8_ENGINE_WEIGHT_GB,
    DRAMA3_INT4_ENGINE_WEIGHT_GB,
    DRAMA3_WEIGHT_BAR_SCALE_GB,
    DRAMA3_WEIGHT_SAVING_GB,
    DRAMA3_WEIGHT_SAVING_PERCENT,
    DRAMA3_SPEAKER_ACCEPTED_ID,
    DRAMA3_SPEAKER_COOKBOOK_COUNT,
    DRAMA3_SPEAKER_REJECTED_ID,
    DRAMA3_SPEAKER_SERVER_COUNT,
    DRAMA3_REFERENCE_SAMPLE_RATE,
    DRAMA3_REFERENCE_SAMPLES_PER_FRAME,
    DRAMA3_REFERENCE_ROWS_PER_SECOND,
    DRAMA3_REFERENCE_EXAMPLE_SECONDS,
    DRAMA3_REFERENCE_EXAMPLE_ROWS,
    DRAMA3_REFERENCE_MAX_SECONDS,
    DRAMA3_REFERENCE_OVER_SECONDS,
    DRAMA3_MAX_PROMPT_ROWS,
    DRAMA3_REMAINING_PROMPT_ROWS,
    DRAMA3_TOY_CODEBOOK_COUNT,
    DRAMA3_TOY_ROW_WIDTH,
    DRAMA3_TOY_SEMANTIC_BEGIN,
    DRAMA3_TOY_TEXT_ROWS,
    DRAMA3_TOY_AUDIO_CODES,
    DRAMA3_TOY_AUDIO_ROWS,
    DRAMA3_CONTEXT_LENGTH,
    DRAMA3_MAX_NEW_FRAMES,
    DRAMA3_GENERATION_ROWS,
    DRAMA3_STREAM_EVENTS,
    DRAMA3_STREAM_SCHEDULE,
  } from '../../omni/numbers';

  type Scene = 'opening' | 'speakers' | 'reference' | 'layout' | 'budget' | 'windows';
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
    scene: 'opening',
    caption: 'Int4 cuts engine weights from 37.0 to 20.8 GB. The request crosses three stages.',
    captionZh: 'int4 把引擎权重从 37.0 降到 20.8 GB。请求经过三个阶段变成声音。',
    title: 'LESS WEIGHT MEMORY · THREE STAGES',
    titleZh: '更少权重显存 · 三个阶段',
    phoneTitle: '20.8 GB · 3 STAGES',
    phoneTitleZh: '20.8 GB · 三个阶段',
    phases: ['fp8', 'int4', 'saving', 'preprocessing', 'engine', 'vocoder', 'question'],
  }, {
    scene: 'speakers',
    caption: 'Speaker 0 passes. Speaker 1 gets HTTP 400 before reference encoding.',
    captionZh: 'speaker 0 可以通过。speaker 1 在参考编码前收到 HTTP 400。',
    title: 'THE SPEAKER GATE · ONLY 0 PASSES',
    titleZh: 'speaker 校验 · 只有 0 通过',
    phoneTitle: 'ONLY SPEAKER 0',
    phoneTitleZh: '只有 speaker 0',
    phases: ['cookbook', 'request-a', 'accept-a', 'request-b', 'reject-b', 'question'],
  }, {
    scene: 'reference',
    caption: 'Two seconds add about 43 reference rows. A 61-second clip fails the 60-second limit.',
    captionZh: '两秒参考声音约增加 43 行。61 秒的参考声音超过 60 秒上限。',
    title: 'REFERENCE SECONDS BECOME PROMPT ROWS',
    titleZh: '参考声音秒数变成 prompt 行',
    phoneTitle: '2 s → ABOUT 43 ROWS',
    phoneTitleZh: '2 秒 → 约 43 行',
    phases: ['rate', 'clip', 'rows', 'cap', 'too-long', 'question'],
  }, {
    scene: 'layout',
    caption: 'Text rows pad their codebook columns with zero. Audio rows carry every codebook.',
    captionZh: '文字行的码本列补零。声音行带上全部码本。',
    title: 'TEXT AND AUDIO SHARE ONE ROW WIDTH',
    titleZh: '文字和声音共用相同的行宽',
    phoneTitle: 'ROWS HAVE 3 COLUMNS',
    phoneTitleZh: '每行有 3 列',
    phases: ['inputs', 'text', 'audio-1', 'audio-2', 'engine', 'question'],
  }, {
    scene: 'budget',
    caption: 'New frames fit the remaining context and the 2,048-frame cap. A request can be smaller.',
    captionZh: '新帧同时受剩余 context 和 2,048 帧上限约束。请求可以更小。',
    title: 'TWO LIMITS FOR NEW AUDIO FRAMES',
    titleZh: '新声音帧的两个上限',
    phoneTitle: 'CONTEXT + 2,048 CAP',
    phoneTitleZh: 'context＋2,048 上限',
    phases: ['rule', 'a-input', 'a-result', 'b-input', 'b-result', 'c-input', 'c-result', 'd-input', 'd-result', 'question'],
  }, {
    scene: 'windows',
    caption: 'Frames 1–4 go to the vocoder separately. Later frames wait for complete 10, 12, 32, then 64-frame windows.',
    captionZh: '前 4 帧逐个交给 vocoder。后续帧凑满 10、12、32、64 帧窗口再交付。',
    title: 'FIRST FRAMES STREAM · LATER WINDOWS WAIT',
    titleZh: '前 4 帧逐帧交付 · 后续窗口等待',
    phoneTitle: 'FIRST 4 · WINDOWS',
    phoneTitleZh: '前 4 帧 · 后续完整窗口',
    phases: ['rule', ...DRAMA3_STREAM_EVENTS.map((event) => `generated-${event.generated}`), 'close'],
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
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reducedMotion = motionQuery.matches);
    update();
    updateMotion();
    query.addEventListener('change', update);
    motionQuery.addEventListener('change', updateMotion);
    return () => {
      query.removeEventListener('change', update);
      motionQuery.removeEventListener('change', updateMotion);
    };
  });

  const PHASE_MS = 1500, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.phases.length;
    phase = 0;
    if (reducedMotion) { phase = count - 1; return; }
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
  const H = $derived(phone ? (cur.scene === 'windows' ? 320 : 480) : 500);
  const weightWidth = (gb: number) => (phone ? 190 : 400) * gb / DRAMA3_WEIGHT_BAR_SCALE_GB;
  const stageNotes = [
    { en: 'prepare text + references', zh: '准备文本和参考声音' },
    { en: 'make new audio frames', zh: '生成新的声音帧' },
    { en: 'turn frames into sound', zh: '把声音帧变成声音' },
  ] as const;
  const legends = {
    opening: { en: 'BLUE = new · public weight costs', zh: '蓝色 = 本相新内容 · 公开权重数据' },
    speakers: { en: 'BLUE = new · same text, different tag', zh: '蓝色 = 本相新内容 · 相同文本，不同 tag' },
    reference: { en: 'BLUE = new · constructed clip, public limits', zh: '蓝色 = 本相新内容 · 构造声音例，公开限制' },
    layout: { en: 'BLUE = new · constructed two-codebook rows', zh: '蓝色 = 本相新内容 · 构造两码本行' },
    budget: { en: 'BLUE = new · constructed sizes, public rules', zh: '蓝色 = 本相新内容 · 构造数值，公开规则' },
    windows: { en: 'BLUE = current · constructed counts', zh: '蓝色 = 本相记录 · 构造帧数' },
  } as const;
  const streamRows = [
    { size: 10, waitingEvent: 4, sentEvent: 5 },
    { size: 12, waitingEvent: 6, sentEvent: 7 },
    { size: 32, waitingEvent: null, sentEvent: 8 },
    { size: 64, waitingEvent: null, sentEvent: 9 },
  ] as const;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-scene={cur.scene}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <rect x={phone ? 18 : 30} y={phone ? 30 : 46} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 34 : 46} y={phone ? 40 : 58} class="small strong">{t(legends[cur.scene].en, legends[cur.scene].zh)}</text>

      {#if cur.scene === 'opening'}
      <g data-weight="fp8" style={phase === 0 ? 'color: var(--accent)' : ''}>
        <text x={phone ? 18 : 42} y={phone ? 68 : 90} class="small strong" fill={phase === 0 ? 'var(--accent)' : 'var(--fg)'}>FP8 · {t('engine weights', '引擎权重')}</text>
        <rect x={phone ? 18 : 42} y={phone ? 80 : 104} width={weightWidth(DRAMA3_FP8_ENGINE_WEIGHT_GB)} height="28" rx="5" fill="var(--accent-soft)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} style="transition: width 500ms" />
        <text x={phone ? 218 : 458} y={phone ? 99 : 124} class="result">{DRAMA3_FP8_ENGINE_WEIGHT_GB.toFixed(1)} GB</text>
      </g>
      <g data-weight="int4" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 400ms">
        <text x={phone ? 18 : 42} y={phone ? 136 : 164} class="small strong" fill={phase === 1 ? 'var(--accent)' : 'var(--fg)'}>int4 · {t('engine weights', '引擎权重')}</text>
        <rect x={phone ? 18 : 42} y={phone ? 148 : 178} width={weightWidth(DRAMA3_INT4_ENGINE_WEIGHT_GB)} height="28" rx="5" fill="var(--accent-soft)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} style="transition: width 500ms" />
        <text x={phone ? 218 : 458} y={phone ? 167 : 198} class="result">{DRAMA3_INT4_ENGINE_WEIGHT_GB.toFixed(1)} GB</text>
      </g>
      <g data-weight-saving opacity={phase >= 2 ? 1 : 0} style="transition: opacity 400ms">
        {#if phone}
          <text x="18" y="202" class="result" fill="var(--accent)">{DRAMA3_WEIGHT_SAVING_GB.toFixed(1)} GB {t('less', '更少')}</text>
          <text x="18" y="222" class="code">37.0−20.8=16.2 · 16.2÷37.0={DRAMA3_WEIGHT_SAVING_PERCENT.toFixed(1)}%</text>
        {:else}
          <rect x="520" y="76" width="160" height="126" rx="8" fill="var(--bg)" stroke="var(--accent)" />
          <text x="600" y="110" text-anchor="middle" class="result" fill="var(--accent)">−{DRAMA3_WEIGHT_SAVING_GB.toFixed(1)} GB</text>
          <text x="600" y="140" text-anchor="middle" class="result">−{DRAMA3_WEIGHT_SAVING_PERCENT.toFixed(1)}%</text>
          <text x="600" y="170" text-anchor="middle" class="code">37.0−20.8</text>
        {/if}
      </g>

      <text x={phone ? 18 : 42} y={phone ? 240 : 266} class="code">/v1/audio/speech · {t('one request', '一个请求')}</text>
      {#each DRAMA3_DEFAULT_STAGES as stage, i}
        {@const reveal = phase >= 3 + i}
        {@const active = phase === 3 + i}
        {#if phone}
          <g data-stage={stage} opacity={reveal ? 1 : 0} style="transition: opacity 400ms">
            <rect x="38" y={254 + i * 56} width="224" height="42" rx="7" fill="var(--bg)" stroke={active ? 'var(--accent)' : 'var(--line)'} />
            <text x="150" y={273 + i * 56} text-anchor="middle" class="small strong" fill={active ? 'var(--accent)' : 'var(--fg)'}>{stage}</text>
            <text x="150" y={289 + i * 56} text-anchor="middle" class="tiny">{t(stageNotes[i].en, stageNotes[i].zh)} · GPU 0</text>
            {#if i > 0}<path d={`M150 ${246 + i * 56} V${252 + i * 56}`} stroke="var(--accent)" stroke-width="2" />{/if}
          </g>
        {:else}
          <g data-stage={stage} opacity={reveal ? 1 : 0} style="transition: opacity 400ms">
            <rect x={42 + i * 223} y="286" width="190" height="104" rx="8" fill="var(--bg)" stroke={active ? 'var(--accent)' : 'var(--line)'} />
            <text x={137 + i * 223} y="318" text-anchor="middle" class="small strong" fill={active ? 'var(--accent)' : 'var(--fg)'}>{stage}</text>
            <text x={137 + i * 223} y="346" text-anchor="middle" class="tiny">{t(stageNotes[i].en, stageNotes[i].zh)}</text>
            <text x={137 + i * 223} y="372" text-anchor="middle" class="code">GPU 0</text>
            {#if i > 0}<path d={`M${9 + i * 223} 338 H${39 + i * 223}`} stroke="var(--accent)" stroke-width="2" />{/if}
          </g>
        {/if}
      {/each}
      <text data-route-output x={phone ? 150 : 583} y={phone ? 438 : 420} text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0}>{t('PCM / WAV to the caller', 'PCM / WAV 交给调用方')}</text>
      <text data-opening-question x={W / 2} y={phone ? 456 : 452} text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0} style={phase === 6 ? 'fill: var(--accent); transition: opacity 400ms' : 'transition: opacity 400ms'}>{t('Next: which speaker tag passes?', '下一问：哪个 speaker tag 能通过？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'int4 keeps some parts in bf16' : 'int4 quantizes listed modules; the rest stay in bf16 · no fit claim', phone ? 'int4 仍有部分权重使用 bf16' : 'int4 只量化列出的模块，其余仍为 bf16 · 不据此保证能装下')}</text>
      {:else if cur.scene === 'speakers'}
      <g data-speaker-bridge>
        <rect x={phone ? 18 : 42} y={phone ? 58 : 76} width={phone ? 264 : 636} height={phone ? 70 : 64} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 54} y={phone ? 80 : 100} class="code">cookbook: {DRAMA3_SPEAKER_COOKBOOK_COUNT} speaker tags · 0…15</text>
        <text x={phone ? 28 : 54} y={phone ? 106 : 126} class="code">server@21b825: {DRAMA3_SPEAKER_SERVER_COUNT} accepted tag · only {DRAMA3_SPEAKER_ACCEPTED_ID}</text>
      </g>

      <g data-speaker-request="a" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 400ms">
        <rect x={phone ? 18 : 42} y={phone ? 146 : 160} width={phone ? 264 : 310} height={phone ? 106 : 190} rx="8" fill="var(--bg)" stroke={phase === 1 || phase === 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 54} y={phone ? 166 : 186} class="small strong">A · {t('public accept example', '公开通过例')}</text>
        <text x={phone ? 28 : 54} y={phone ? 192 : 220} class="result">&lt;|speaker:{DRAMA3_SPEAKER_ACCEPTED_ID}|&gt; Hello</text>
        <text data-speaker-accept x={phone ? 28 : 54} y={phone ? 220 : 258} class="result" opacity={phase >= 2 ? 1 : 0} fill="var(--accent)">{t('ACCEPT', '通过')} · speaker {DRAMA3_SPEAKER_ACCEPTED_ID}</text>
        <text x={phone ? 28 : 54} y={phone ? 240 : 286} class="code" opacity={phase >= 2 ? 1 : 0}>{t('prompt rows → tts_engine', 'prompt 行 → tts_engine')}</text>
        {#if !phone}<text x="54" y="316" class="code" opacity={phase >= 2 ? 1 : 0}>{t('reference encoding may follow', '随后可进行参考编码')}</text>{/if}
      </g>

      <g data-speaker-request="b" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 400ms">
        <rect x={phone ? 18 : 368} y={phone ? 272 : 160} width={phone ? 264 : 310} height={phone ? 106 : 190} rx="8" fill="var(--bg)" stroke={phase === 3 || phase === 4 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 380} y={phone ? 292 : 186} class="small strong">B · {t('public rejection example', '公开拒绝例')}</text>
        <text x={phone ? 28 : 380} y={phone ? 318 : 220} class="result">&lt;|speaker:{DRAMA3_SPEAKER_REJECTED_ID}|&gt; Hello</text>
        <text data-speaker-reject x={phone ? 28 : 380} y={phone ? 346 : 258} class="result" opacity={phase >= 4 ? 1 : 0} fill="var(--accent)">HTTP 400 · speaker {DRAMA3_SPEAKER_REJECTED_ID}</text>
        <text x={phone ? 28 : 380} y={phone ? 366 : 286} class="code" opacity={phase >= 4 ? 1 : 0}>{t('stop before reference encoding', '在参考编码前停止')}</text>
        {#if !phone}<text x="380" y="316" class="code" opacity={phase >= 4 ? 1 : 0}>{t('no prompt rows produced', '不生成 prompt 行')}</text>{/if}
      </g>
      <text data-speaker-question x={W / 2} y={phone ? 420 : 420} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0} style={phase === 5 ? 'fill: var(--accent); transition: opacity 400ms' : 'transition: opacity 400ms'}>{t('Next: how many rows does a clip cost?', '下一问：一段参考声音占多少行？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'HTTP 400 = request rejected' : 'HTTP 400 = reject the caller request · pinned implementation', phone ? 'HTTP 400 = 拒绝请求' : 'HTTP 400 = 拒绝调用方请求 · 固定实现')}</text>
      {:else if cur.scene === 'reference'}
      <g data-reference-definition>
        <rect x={phone ? 18 : 42} y={phone ? 58 : 72} width={phone ? 264 : 636} height={phone ? 62 : 64} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 54} y={phone ? 80 : 96} class="code">{t('reference clip = an example voice', '参考声音 = 给模型听的示例声音')}</text>
        <text x={phone ? 28 : 54} y={phone ? 104 : 122} class="code">1 codec frame = {DRAMA3_REFERENCE_SAMPLES_PER_FRAME.toLocaleString('en-US')} {t('samples', '个采样')}</text>
      </g>
      <text data-reference-rate x={W / 2} y={phone ? 152 : 166} text-anchor="middle" class="result" opacity={phase >= 0 ? 1 : 0}>{DRAMA3_REFERENCE_SAMPLE_RATE.toLocaleString('en-US')} ÷ {DRAMA3_REFERENCE_SAMPLES_PER_FRAME.toLocaleString('en-US')} ≈ {DRAMA3_REFERENCE_ROWS_PER_SECOND} rows/s</text>

      <g data-reference-clip opacity={phase >= 1 ? 1 : 0} style="transition: opacity 400ms">
        <rect x={phone ? 18 : 42} y={phone ? 176 : 196} width={phone ? 264 : 394} height={phone ? 92 : 108} rx="8" fill="var(--bg)" stroke={phase === 1 || phase === 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 54} y={phone ? 198 : 222} class="small strong">{t('CONSTRUCTED CLIP', '构造声音例')} · {DRAMA3_REFERENCE_EXAMPLE_SECONDS} s</text>
        <text data-reference-rows x={phone ? 28 : 54} y={phone ? 228 : 256} class="result" opacity={phase >= 2 ? 1 : 0} fill="var(--accent)">{DRAMA3_REFERENCE_EXAMPLE_SECONDS} × {DRAMA3_REFERENCE_ROWS_PER_SECOND} ≈ {DRAMA3_REFERENCE_EXAMPLE_ROWS} {t('rows', '行')}</text>
        <text x={phone ? 28 : 54} y={phone ? 252 : 282} class="code" opacity={phase >= 2 ? 1 : 0}>{t('audio rows join text + template rows', '声音行加入文本行和模板行')}</text>
      </g>
      <g data-reference-cap opacity={phase >= 3 ? 1 : 0} style="transition: opacity 400ms">
        <rect x={phone ? 18 : 458} y={phone ? 282 : 196} width={phone ? 264 : 220} height={phone ? 64 : 108} rx="8" fill="var(--bg)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 470} y={phone ? 304 : 222} class="small strong">{t('WHOLE PROMPT', '整个 prompt')}</text>
        <text x={phone ? 28 : 470} y={phone ? 330 : 254} class="result">≤ {DRAMA3_MAX_PROMPT_ROWS.toLocaleString('en-US')} rows</text>
        {#if !phone}<text x="470" y="282" class="code">8,192−43=8,149 {t('other rows', '其他行')}</text>{/if}
      </g>
      {#if phone}<text data-reference-remaining x="28" y="332" class="code" opacity={phase >= 3 ? 1 : 0}>8,192−43=8,149 {t('other rows', '其他行')}</text>{/if}

      <g data-reference-too-long opacity={phase >= 4 ? 1 : 0} style="transition: opacity 400ms">
        <rect x={phone ? 18 : 42} y={phone ? 362 : 330} width={phone ? 264 : 636} height={phone ? 52 : 60} rx="8" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 54} y={phone ? 384 : 354} class="result">{DRAMA3_REFERENCE_OVER_SECONDS} s &gt; {DRAMA3_REFERENCE_MAX_SECONDS} s · HTTP 400</text>
        <text x={phone ? 28 : 54} y={phone ? 404 : 376} class="code">{t('each reference is checked before encoding', '每条参考声音都在编码前检查')}</text>
      </g>
      <text data-reference-question x={W / 2} y={phone ? 440 : 442} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0} style={phase === 5 ? 'fill: var(--accent); transition: opacity 400ms' : 'transition: opacity 400ms'}>{t('Next: what sits inside one audio row?', '下一问：一行声音数据里有什么？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'about 21.5 rows/s · not an exact frame count' : 'about 21.5 rows/s · exact prompt rows come from the encoded clip', phone ? '约 21.5 行／秒 · 不是精确帧数' : '约 21.5 行／秒 · 精确 prompt 行数由编码结果决定')}</text>
      {:else if cur.scene === 'layout'}
      <g data-layout-input>
        <rect x={phone ? 18 : 42} y={phone ? 58 : 70} width={phone ? 264 : 636} height={phone ? 108 : 90} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 54} y={phone ? 80 : 96} class="code">CONSTRUCTED · text IDs = [7,8] · {DRAMA3_TOY_CODEBOOK_COUNT} codebooks</text>
        <text x={phone ? 28 : 54} y={phone ? 104 : 122} class="code">reference codes = [[11,12],[21,22]]</text>
        <text x={phone ? 28 : 54} y={phone ? 128 : 148} class="code">semantic_begin={DRAMA3_TOY_SEMANTIC_BEGIN} · audio main = {DRAMA3_TOY_SEMANTIC_BEGIN}+c0</text>
        {#if phone}<text x="28" y="152" class="tiny">{t('codebook = a numbered list of sound codes', '码本 = 一张声音码的编号表')}</text>{/if}
      </g>
      {#if !phone}<text x="54" y="182" class="tiny">{t('codebook = a numbered list of sound codes', '码本 = 一张声音码的编号表')}</text>{/if}

      <g data-layout-header>
        <text x={phone ? 18 : 72} y={phone ? 190 : 208} class="small strong">row</text>
        <text x={phone ? 88 : 220} y={phone ? 190 : 208} class="small strong">main</text>
        <text x={phone ? 158 : 400} y={phone ? 190 : 208} class="small strong">c0</text>
        <text x={phone ? 228 : 560} y={phone ? 190 : 208} class="small strong">c1</text>
      </g>
      {#each [
        { id: 'T1', values: DRAMA3_TOY_TEXT_ROWS[0], reveal: 1, kind: 'text' },
        { id: 'T2', values: DRAMA3_TOY_TEXT_ROWS[1], reveal: 1, kind: 'text' },
        { id: 'A1', values: DRAMA3_TOY_AUDIO_ROWS[0], reveal: 2, kind: 'audio' },
        { id: 'A2', values: DRAMA3_TOY_AUDIO_ROWS[1], reveal: 3, kind: 'audio' },
      ] as item, i}
        <g data-layout-row={item.id} data-kind={item.kind} opacity={phase >= item.reveal ? 1 : 0} style="transition: opacity 400ms">
          <rect x={phone ? 18 : 42} y={phone ? 202 + i * 40 : 220 + i * 42} width={phone ? 264 : 636} height={phone ? 32 : 34} rx="5" fill="var(--bg)" stroke={phase === item.reveal ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 24 : 72} y={phone ? 224 + i * 40 : 243 + i * 42} class="code">{item.id}</text>
          {#each item.values as value, j}
            <text x={phone ? [88, 158, 228][j] : [220, 400, 560][j]} y={phone ? 224 + i * 40 : 243 + i * 42} class="result" fill={phase === item.reveal ? 'var(--accent)' : 'var(--fg)'}>{value}</text>
          {/each}
        </g>
      {/each}
      <text data-layout-engine x={W / 2} y={phone ? 388 : 424} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0} style={phase === 4 ? 'fill: var(--accent); transition: opacity 400ms' : 'transition: opacity 400ms'}>4 rows × {DRAMA3_TOY_ROW_WIDTH} columns → tts_engine</text>
      <text data-layout-question x={W / 2} y={phone ? 434 : 458} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0} style={phase === 5 ? 'fill: var(--accent); transition: opacity 400ms' : 'transition: opacity 400ms'}>{t('Next: how many new frames fit?', '下一问：还能生成多少帧？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'text pads c0,c1 with 0 · audio keeps all codes' : 'text pads codebook columns with 0 · audio rows use semantic_begin + c0 in main', phone ? '文字的 c0、c1 补零 · 声音保留全部码' : '文字的码本列补零 · 声音行的 main 是 semantic_begin+c0')}</text>
      {:else if cur.scene === 'budget'}
      <g data-budget-rule>
        <rect x={phone ? 18 : 42} y={phone ? 58 : 66} width={phone ? 264 : 636} height={phone ? 68 : 54} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 82 : 98} text-anchor="middle" class="result">unset → min({DRAMA3_MAX_NEW_FRAMES.toLocaleString('en-US')}, {DRAMA3_CONTEXT_LENGTH.toLocaleString('en-US')}−prompt)</text>
        <text x={W / 2} y={phone ? 108 : 118} text-anchor="middle" class="code">{t('1 new frame = 1 new row after the prompt', '1 个新帧 = prompt 后的 1 个新行')}</text>
      </g>
      {#each DRAMA3_GENERATION_ROWS as row, i}
        {@const inputPhase = 1 + i * 2}
        {@const resultPhase = inputPhase + 1}
        {@const x = phone ? 18 + (i % 2) * 136 : 42}
        {@const y = phone ? 140 + Math.floor(i / 2) * 112 : 136 + i * 68}
        <g data-budget-row={row.id} opacity={phase >= inputPhase ? 1 : 0} style="transition: opacity 350ms">
          <rect x={x} y={y} width={phone ? 128 : 636} height={phone ? 100 : 58} rx="7" fill="var(--bg)" stroke={phase === inputPhase || phase === resultPhase ? 'var(--accent)' : 'var(--line)'} />
          {#if phone}
            <text x={x + 10} y={y + 20} class="small strong">{row.id} · prompt {row.prompt.toLocaleString('en-US')}</text>
            <text x={x + 10} y={y + 42} class="code">request = {row.request === null ? 'unset' : row.request.toLocaleString('en-US')}</text>
            <text x={x + 10} y={y + 64} class="code">{row.remaining.toLocaleString('en-US')} {t('left', '剩余')}</text>
            <text data-budget-result={row.id} x={x + 10} y={y + 86} class="result" opacity={phase >= resultPhase ? 1 : 0} fill="var(--accent)">{row.rejected ? 'HTTP 400' : `cap ${row.selected.toLocaleString('en-US')}`}</text>
          {:else}
            <text x={x + 12} y={y + 22} class="small strong">{row.id} · prompt {row.prompt.toLocaleString('en-US')} · request {row.request === null ? 'unset' : row.request.toLocaleString('en-US')}</text>
            <text data-budget-result={row.id} x={x + 12} y={y + 45} class="result" opacity={phase >= resultPhase ? 1 : 0} fill="var(--accent)">{row.remaining.toLocaleString('en-US')} {t('left', '剩余')} → {row.rejected ? 'HTTP 400' : `cap ${row.selected.toLocaleString('en-US')}`}</text>
          {/if}
        </g>
      {/each}
      <text data-budget-question x={W / 2} y={phone ? 408 : 442} text-anchor="middle" class="result" opacity={phase >= 9 ? 1 : 0} style={phase === 9 ? 'fill: var(--accent); transition: opacity 400ms' : 'transition: opacity 400ms'}>{t('Next: when can early frames reach the vocoder?', '下一问：早期帧何时能交给 vocoder？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed inputs · no generation run' : 'constructed inputs · explicit requests must also fit both limits', phone ? '构造输入 · 未运行生成' : '构造输入 · 显式请求也必须同时满足两个上限')}</text>
      {:else if cur.scene === 'windows'}
      <g data-stream-rule>
        <rect x={phone ? 18 : 42} y={phone ? 50 : 70} width={phone ? 264 : 636} height={phone ? 48 : 56} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 70 : 94} text-anchor="middle" class="code">{t(phone ? 'delivery = new frames → vocoder inbox' : 'one stream delivery = new frames → vocoder inbox', phone ? '交付 = 新帧 → vocoder 收件' : '一次流式交付 = 新帧 → vocoder 收件')}</text>
        <text x={W / 2} y={phone ? 90 : 116} text-anchor="middle" class="code">{t('default sizes', '默认帧数')}: {DRAMA3_STREAM_SCHEDULE.join(' · ')} {t('frames', '帧')}</text>
      </g>

      <g data-stream-row="first" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 350ms">
        <rect x={phone ? 18 : 42} y={phone ? 106 : 138} width={phone ? 264 : 636} height={phone ? 58 : 64} rx="7" fill="var(--bg)" stroke={phase >= 1 && phase <= 4 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 54} y={phone ? 122 : 158} class="small strong">FIRST 4</text>
        <text x={phone ? 92 : 130} y={phone ? 122 : 158} class="tiny">{t('one frame per message', '每帧一条消息')}</text>
        {#each DRAMA3_STREAM_EVENTS.slice(0, 4) as event, i}
          {@const active = phase === i + 1}
          <text data-stream-frame={event.generated} data-delivered={event.delivered} x={phone ? (i % 2 === 0 ? 28 : 158) : 270 + i * 95} y={phone ? 142 + Math.floor(i / 2) * 18 : 180} class="result" opacity={phase >= i + 1 ? 1 : 0} fill={active ? 'var(--accent)' : 'var(--fg)'} style="transition: opacity 350ms">{event.generated} → vocoder</text>
        {/each}
      </g>

      {#each streamRows as row, i}
        {@const revealEvent = row.waitingEvent ?? row.sentEvent}
        {@const sent = phase >= row.sentEvent + 1}
        {@const active = phase === revealEvent + 1 || phase === row.sentEvent + 1}
        {@const event = sent ? DRAMA3_STREAM_EVENTS[row.sentEvent] : DRAMA3_STREAM_EVENTS[revealEvent]}
        {@const earlierWait = row.waitingEvent === null ? null : DRAMA3_STREAM_EVENTS[row.waitingEvent]}
        {@const x = phone ? 18 + (i % 2) * 136 : 42}
        {@const y = phone ? 172 + Math.floor(i / 2) * 50 : 212 + i * 60}
        <g data-stream-row={row.size} data-stream-state={sent ? 'sent' : 'waiting'} data-generated={event.generated} data-streamed={event.streamed} data-waiting={event.waiting} data-delivered={event.delivered} opacity={phase >= revealEvent + 1 ? 1 : 0} style="transition: opacity 350ms">
          <rect x={x} y={y} width={phone ? 128 : 636} height={phone ? 44 : 52} rx="7" fill="var(--bg)" stroke={active ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? x + 8 : 54} y={y + (phone ? 16 : 19)} class="small strong">{phone ? (sent ? `+${row.size} ${t('FRAMES', '帧')}` : t(`AT ${event.generated}`, `生成 ${event.generated}`)) : `+${row.size} ${t('FRAMES', '帧')}`}</text>
          {#if !phone}<text x="54" y={y + 40} class="tiny">{sent ? earlierWait ? t(`complete after ${earlierWait.waiting} waited at ${earlierWait.generated}`, `此前等待 ${earlierWait.waiting} 帧后凑满`) : t('complete window', '完整窗口') : t('incomplete window', '窗口未凑满')}</text>{/if}
          {#if sent}
            <text data-stream-delivery={row.size} x={phone ? x + 8 : 230} y={phone ? y + 34 : y + 32} class="result" fill={active ? 'var(--accent)' : 'var(--fg)'}>{phone ? earlierWait ? t(`${event.firstDelivered}–${event.streamed} · ${earlierWait.waiting} waited`, `${event.firstDelivered}–${event.streamed} · 等待 ${earlierWait.waiting} 帧`) : `${event.firstDelivered}–${event.streamed} → vocoder` : t(`frames ${event.firstDelivered}–${event.streamed} → vocoder · ${event.delivered} new frames`, `${event.firstDelivered}–${event.streamed} → vocoder · 新增 ${event.delivered} 帧`)}</text>
          {:else}
            <text data-stream-wait={row.size} x={phone ? x + 8 : 230} y={phone ? y + 34 : y + 32} class="result" fill="var(--accent)">{phone ? t(`${event.streamed} sent · ${event.waiting} wait`, `交付 ${event.streamed} · 等待 ${event.waiting}`) : t(`${event.generated} generated · ${event.streamed} sent · ${event.waiting} wait`, `已生成 ${event.generated} · 已交付 ${event.streamed} · 等待 ${event.waiting}`)}</text>
          {/if}
        </g>
      {/each}
      <text data-chapter-close x={W / 2} y={phone ? 292 : 466} text-anchor="middle" class="result" opacity={phase >= finalPhase ? 1 : 0} fill={phase === finalPhase ? 'var(--accent)' : 'var(--fg)'} style="transition: opacity 350ms">{t(phone ? 'CHAPTER CLOSES · first 4, then full windows' : 'CHAPTER CLOSES · first 4 separately, then full windows', phone ? '本章收尾 · 前 4 帧，后续完整窗口' : '本章收尾 · 前 4 帧逐条交付，后续窗口凑满再交付')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'handoff only · decode/final flush not drawn' : 'stream handoff only · vocoder decode and final flush are not drawn', phone ? '只画交付；解码与最终排空不展开' : '只画流式交付；vocoder 解码与最终排空不展开')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .tiny { font-size: 10px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
    :global(.viz > .controls .buttons) { max-width: calc(100% - 1px); }
  }
</style>
