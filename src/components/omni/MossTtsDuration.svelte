<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { MOSS_DEFAULT_MAX_NEW_TOKENS, MOSS_R_FRAME_COUNT, MOSS_R_CAP_REMAINING, MOSS_STOP_TOKEN, MOSS_DURATION_TOKENS, MOSS_DURATION_PREFIX, MOSS_DURATION_TEXT, MOSS_DURATION_INLINE_INPUT, MOSS_DURATION_STATE_TEXT, MOSS_DURATION_INVALID_COUNT, MOSS_DURATION_RUN_A_FRAMES, MOSS_DURATION_RUN_B_FRAMES, MOSS_DURATION_SCALE_FRAMES, MOSS_DURATION_RUN_A_DELTA, MOSS_DURATION_RUN_B_DELTA, MOSS_RUNAWAY_CAP, MOSS_RUNAWAY_FRAMES, MOSS_RUNAWAY_NEXT_FRAME, MOSS_RUNAWAY_CELLS } from '../../omni/numbers';

  type Scene = 'map' | 'parse' | 'outcomes' | 'cap';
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
    scene: 'map',
    caption: 'R emitted 23 frames without a duration hint. Model stop ended it; the 4,096-frame cap did not.',
    captionZh: 'R 没有 duration 提示，生成 23 帧。模型自行 stop 结束，没碰到 4096 帧上限。',
    title: 'WHY R STOPPED · THREE DIFFERENT CONTROLS',
    titleZh: 'R 为何停止 · 三种不同控制',
    phoneTitle: '23 FRAMES · 3 CONTROLS',
    phoneTitleZh: 'R：23 帧 · 三种控制',
    phases: ['frames', 'stop', 'cap', 'hint-map', 'question'],
  }, {
    scene: 'parse',
    caption: '${token:50} leaves the text and becomes tokens=50. token_count: 50 reaches the same field.',
    captionZh: '${token:50} 从文本中去掉，变成 tokens=50。token_count: 50 也到达同一字段。',
    title: 'TWO REQUEST SPELLINGS → ONE PROCESSOR FIELD',
    titleZh: '两种请求写法 → 同一个 processor 字段',
    phoneTitle: '2 INPUTS → tokens=50',
    phoneTitleZh: '两种输入 → tokens=50',
    phases: ['input', 'strip', 'state', 'message', 'parameter', 'validation', 'question'],
  }, {
    scene: 'outcomes',
    caption: 'Two constructed runs both read tokens=50. One stops at 37 frames; another at 62, so 50 is guidance.',
    captionZh: '两个运行都读 tokens=50，却分别停于 37、62 帧。50 是提示，不是定额。',
    title: 'SAME HINT 50 · DIFFERENT MODEL STOPS',
    titleZh: '同样提示 50 · 模型停止位置不同',
    phoneTitle: '50 → 37 OR 62',
    phoneTitleZh: '50 → 37 或 62',
    phases: ['hint', 'run-a-12', 'run-a-37', 'run-b-50', 'run-b-62', 'compare', 'question'],
  }, {
    scene: 'cap',
    caption: 'U never chooses audio_end. max_new_tokens=30 ends generation at 30 frames; the cap is not a target.',
    captionZh: 'U 一直没选 audio_end。max_new_tokens=30 在 30 帧强制结束，上限不是目标。',
    title: 'NO MODEL STOP · THE HARD CAP ENDS U',
    titleZh: '没有模型 stop · 硬上限结束 U',
    phoneTitle: '30 EMITTED · 31 BLOCKED',
    phoneTitleZh: '输出 30 · 阻止 31',
    phases: ['request', 'first', '29', '30', 'capped', 'recap', 'question'],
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

  const PHASE_MS = 1400, REST_MS = 2200;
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
  const H = $derived(phone ? (cur.scene === 'parse' ? 370 : cur.scene === 'outcomes' ? 360 : cur.scene === 'cap' ? 390 : 310) : cur.scene === 'parse' ? 560 : cur.scene === 'cap' ? 540 : 500);
  const emittedFrames = $derived(phase === 0 ? 0 : MOSS_R_FRAME_COUNT);
  const stopReady = $derived(phase >= 1);
  const capReady = $derived(phase >= 2);
  const hintMapReady = $derived(phase >= 3);
  const questionReady = $derived(phase >= 4);
  const parseStripReady = $derived(cur.scene === 'parse' && phase >= 1);
  const parseStateReady = $derived(cur.scene === 'parse' && phase >= 2);
  const parseMessageReady = $derived(cur.scene === 'parse' && phase >= 3);
  const parseParameterReady = $derived(cur.scene === 'parse' && phase >= 4);
  const parseValidationReady = $derived(cur.scene === 'parse' && phase >= 5);
  const parseQuestionReady = $derived(cur.scene === 'parse' && phase >= 6);
  const outcomeAFrames = $derived(cur.scene !== 'outcomes' || phase === 0 ? 0 : phase === 1 ? 12 : MOSS_DURATION_RUN_A_FRAMES);
  const outcomeBFrames = $derived(cur.scene !== 'outcomes' || phase < 3 ? 0 : phase === 3 ? MOSS_DURATION_TOKENS : MOSS_DURATION_RUN_B_FRAMES);
  const outcomeAStop = $derived(cur.scene === 'outcomes' && phase >= 2);
  const outcomeBStop = $derived(cur.scene === 'outcomes' && phase >= 4);
  const outcomeCompareReady = $derived(cur.scene === 'outcomes' && phase >= 5);
  const outcomeQuestionReady = $derived(cur.scene === 'outcomes' && phase >= 6);
  const outcomeWidth = (frames: number) => frames * (phone ? 240 : 600) / MOSS_DURATION_SCALE_FRAMES;
  const outcomeX = (frames: number) => (phone ? 30 : 48) + outcomeWidth(frames);
  const capFrames = $derived(cur.scene !== 'cap' || phase === 0 ? 0 : phase === 1 ? 1 : phase === 2 ? 29 : MOSS_RUNAWAY_FRAMES);
  const capReached = $derived(cur.scene === 'cap' && phase >= 4);
  const capRecapReady = $derived(cur.scene === 'cap' && phase >= 5);
  const capQuestionReady = $derived(cur.scene === 'cap' && phase >= 6);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-r-frames={emittedFrames} data-model-stop={stopReady} data-cap-remaining={capReady ? MOSS_R_CAP_REMAINING : 'pending'} data-duration-map={hintMapReady} data-map-question={questionReady}
      data-parse-stage={cur.scene === 'parse' ? cur.phases[phase] : 'not-applicable'} data-inline-text={parseStateReady ? MOSS_DURATION_STATE_TEXT : 'pending'} data-inline-tokens={parseStateReady ? MOSS_DURATION_TOKENS : 'pending'} data-processor-tokens={parseMessageReady ? MOSS_DURATION_TOKENS : 'pending'} data-parameter-tokens={parseParameterReady ? MOSS_DURATION_TOKENS : 'pending'} data-duration-validation={parseValidationReady ? 'zero-rejected-omitted-none' : 'pending'} data-parse-question={parseQuestionReady}
      data-outcome-a-frames={outcomeAFrames} data-outcome-b-frames={outcomeBFrames} data-outcome-a-stop={outcomeAStop} data-outcome-b-stop={outcomeBStop} data-outcome-compare={outcomeCompareReady} data-outcome-question={outcomeQuestionReady}
      data-cap-frames={capFrames} data-cap-reached={capReached} data-cap-next-frame={capReached ? 'not-run-31' : 'pending'} data-cap-recap={capRecapReady} data-cap-question={capQuestionReady}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      {#if cur.scene === 'map'}
      {#if phone}
        <text x="18" y="36" class="small">{t('hint = guides · stop = audio_end · cap = maximum', '提示 = 引导 · stop = audio_end · 上限 = 最大值')}</text>
        <text x="18" y="52" class="small">{t('same R from Ch. 29 Step 3 · no duration field', '同一个 R 来自第 29 章第 3 步 · 无 duration 字段')}</text>
      {:else}
        <text x="30" y="56" class="small">{t('duration hint = guides length · model stop = audio_end · hard cap = maximum frames', 'duration 提示 = 引导长度 · 模型 stop = audio_end · 硬上限 = 最大帧数')}</text>
        <text x="30" y="78" class="small">{t('same constructed R from Ch. 29 Step 3 · duration field omitted', '同一个构造 R 来自第 29 章第 3 步 · 没有 duration 字段')}</text>
      {/if}

      <g data-request-r>
        <rect x={phone ? 18 : 30} y={phone ? 70 : 116} width={phone ? 264 : 200} height={phone ? 52 : 236} rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === 0 ? 3 : 1} />
        <text x={phone ? 30 : 48} y={phone ? 88 : 144} class="small strong">{t('R · NO DURATION HINT', 'R · 没有 duration 提示')}</text>
        <text x={phone ? 30 : 48} y={phone ? 108 : 182} class="result">{emittedFrames} / {MOSS_R_FRAME_COUNT} {t('frames', '帧')}</text>
        {#if !phone}
          <text x="48" y="214" class="tag">{t('continue rows emitted', 'continue 行陆续输出')}</text>
          <text x="48" y="262" class="code">{stopReady ? `audio_end=${MOSS_STOP_TOKEN}` : 'audio_end: not sampled yet'}</text>
          <text x="48" y="288" class="tag">{stopReady ? t('stop row discarded · +0 frames', 'stop 行被丢弃 · +0 帧') : t('generation is still running', '生成仍在进行')}</text>
          <text x="48" y="326" class="tag">{t('23 is the model’s choice', '23 是模型自己的选择')}</text>
        {/if}
      </g>

      <g data-stop-card opacity={stopReady ? 1 : 0.16}>
        <rect x={phone ? 18 : 260} y={phone ? 130 : 116} width={phone ? 264 : 200} height={phone ? 52 : 236} rx="9" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
        <text x={phone ? 30 : 278} y={phone ? 148 : 144} class="small strong">{t('MODEL STOP · ENDS R', '模型 STOP · 结束 R')}</text>
        <text x={phone ? 30 : 278} y={phone ? 168 : 182} class="result">{stopReady ? 'audio_end → +0' : 'waiting'}</text>
        {#if !phone}
          <text x="278" y="214" class="tag">{t('the sampled stop adds no frame', '采样到 stop，不增加帧')}</text>
          <text x="278" y="262" class="code">23 continue + stop</text>
          <text x="278" y="288" class="tag">{t('ends before the hard cap', '在硬上限之前结束')}</text>
          <text x="278" y="326" class="code">23 &lt; {MOSS_DEFAULT_MAX_NEW_TOKENS}</text>
        {/if}
      </g>

      <g data-cap-card opacity={capReady ? 1 : 0.16}>
        <rect x={phone ? 18 : 490} y={phone ? 190 : 116} width={phone ? 264 : 200} height={phone ? 52 : 236} rx="9" fill="var(--bg)" stroke={phase === 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
        <text x={phone ? 30 : 508} y={phone ? 208 : 144} class="small strong">{t('HARD CAP · NOT REACHED', '硬上限 · 没有触发')}</text>
        <text x={phone ? 30 : 508} y={phone ? 228 : 182} class="result">max={MOSS_DEFAULT_MAX_NEW_TOKENS}</text>
        {#if !phone}
          <text x="508" y="214" class="tag">{t('maximum, not a target', '最大值，不是目标')}</text>
          <text x="508" y="262" class="code">{MOSS_DEFAULT_MAX_NEW_TOKENS}−23={MOSS_R_CAP_REMAINING}</text>
          <text x="508" y="288" class="tag">{t('unused cap positions', '未使用的上限位置')}</text>
          <text x="508" y="326" class="tag">{t('not seconds or wall time', '不是秒数或实际耗时')}</text>
        {/if}
      </g>

      <g data-duration-map opacity={hintMapReady ? 1 : 0}>
        <text x={W / 2} y={phone ? 254 : 386} text-anchor="middle" class="small strong">{t('hint: omitted → model chooses · stop: sampled at 23 · cap: 4096 not reached', '提示：未提供，模型自己选择 · stop：23 帧采样到 · 上限：4096 未触发')}</text>
        <text x={W / 2} y={phone ? 270 : 414} text-anchor="middle" class="code">{t('23 emitted + 0 stop row · 4096 − 23 = 4073 positions left', '输出 23 + stop 0 · 4096 − 23 = 4073 个剩余位置')}</text>
      </g>
      <text x={W / 2} y={phone ? 286 : 452} text-anchor="middle" class="result" opacity={questionReady ? 1 : 0}>{t('How does a duration hint reach the model?', 'duration 提示怎样到达模型？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed continuation · no model run · cap positions are not seconds', '构造续例 · 未运行模型 · 上限位置不是秒数')}</text>
      {:else if cur.scene === 'parse'}
      {#if phone}
        <text x="18" y="36" class="small">{t('resolve_token_count = separates text and duration', 'resolve_token_count = 分开文本和 duration')}</text>
        <text x="18" y="52" class="small">{t('tokens = processor duration field · no frames yet', 'tokens = processor 的 duration 字段 · 尚未生成帧')}</text>
      {:else}
        <text x="30" y="56" class="small">{t('resolve_token_count = separates synthesis text from its duration count', 'resolve_token_count = 把合成文本和 duration 数量分开')}</text>
        <text x="30" y="78" class="small">{t('tokens = the processor’s duration field · no audio frame exists yet', 'tokens = processor 的 duration 字段 · 此时还没有声音帧')}</text>
      {/if}

      <g data-inline-input>
        <rect x={phone ? 18 : 30} y={phone ? 66 : 110} width={phone ? 264 : 660} height={phone ? 52 : 64} rx="8" fill="var(--gen-soft)" stroke={phase === 0 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 0 ? 3 : 1} />
        <text x={phone ? 30 : 48} y={phone ? 84 : 134} class="code">D · {MOSS_DURATION_INLINE_INPUT}</text>
        <text x={phone ? 30 : 48} y={phone ? 102 : 158} class="small" opacity={parseStripReady ? 1 : 0.35}>{parseStripReady ? t(`${MOSS_DURATION_PREFIX} → ${MOSS_DURATION_TOKENS} · remaining text → ${MOSS_DURATION_STATE_TEXT}`, `${MOSS_DURATION_PREFIX} → ${MOSS_DURATION_TOKENS} · 剩下文本 → ${MOSS_DURATION_STATE_TEXT}`) : t('waiting for resolve_token_count', '等待 resolve_token_count')}</text>
      </g>

      <g data-inline-state opacity={parseStateReady ? 1 : 0.14}>
        <rect x={phone ? 18 : 30} y={phone ? 140 : 206} width={phone ? 264 : 315} height={phone ? 48 : 108} rx="8" fill="var(--accent-soft)" stroke={phase === 2 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 2 ? 3 : 1} />
        <text x={phone ? 30 : 48} y={phone ? 156 : 230} class="small strong">{t('STATE AFTER PARSING', '解析后的状态')}</text>
        <text x={phone ? 30 : 48} y={phone ? 174 : 258} class="code">text="{MOSS_DURATION_STATE_TEXT}"</text>
        {#if !phone}<text x="48" y="284" class="code">token_count={MOSS_DURATION_TOKENS}</text>{:else}<text x="176" y="174" class="code">count={MOSS_DURATION_TOKENS}</text>{/if}
      </g>

      <g data-processor-message opacity={parseMessageReady ? 1 : 0.14}>
        <rect x={phone ? 18 : 375} y={phone ? 196 : 206} width={phone ? 264 : 315} height={phone ? 48 : 108} rx="8" fill="var(--accent-soft)" stroke={phase === 3 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 3 ? 3 : 1} />
        <text x={phone ? 30 : 393} y={phone ? 212 : 230} class="small strong">{t('PROCESSOR MESSAGE', 'PROCESSOR 消息')}</text>
        <text x={phone ? 30 : 393} y={phone ? 230 : 258} class="code">tokens={MOSS_DURATION_TOKENS}</text>
        {#if !phone}<text x="393" y="284" class="tag">build_user_message(text, tokens)</text>{:else}<text x="148" y="230" class="code">text + tokens</text>{/if}
      </g>

      <g data-parameter-input opacity={parseParameterReady ? 1 : 0.14}>
        <rect x={phone ? 18 : 30} y={phone ? 250 : 334} width={phone ? 264 : 660} height={phone ? 48 : 66} rx="8" fill="var(--bg)" stroke={phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 4 ? 3 : 1} />
        <text x={phone ? 30 : 48} y={phone ? 266 : 358} class="code">{phone ? `P · token_count=${MOSS_DURATION_TOKENS} · plain text` : `P · text="${MOSS_DURATION_TEXT}" · params.token_count=${MOSS_DURATION_TOKENS}`}</text>
        <text x={phone ? 30 : 48} y={phone ? 284 : 382} class="small">{t('same text + same tokens=50 · no inline prefix', '相同的文本和 tokens=50 · 没有行内前缀')}</text>
      </g>

      <g data-duration-validation opacity={parseValidationReady ? 1 : 0}>
        <text x={W / 2} y={phone ? 314 : 438} text-anchor="middle" class="small strong">{phone ? t(`0 → error · omitted → model chooses`, `0 → 报错 · 未提供 → 模型选择`) : t(`count ${MOSS_DURATION_INVALID_COUNT} → ValueError · omitted → None = model chooses`, `数量 ${MOSS_DURATION_INVALID_COUNT} → ValueError · 未提供 → None，由模型选择`)}</text>
      </g>
      <text x={W / 2} y={phone ? 338 : 496} text-anchor="middle" class="result" opacity={parseQuestionReady ? 1 : 0}>{t('Does tokens=50 require exactly 50 frames?', 'tokens=50 是否必须生成 50 帧？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('D uses the public test fixture · P is constructed · no model run', 'D 用公开测试 fixture · P 是构造例 · 未运行模型')}</text>
      {:else if cur.scene === 'outcomes'}
      {#if phone}
        <text x="18" y="36" class="small">{t('two independent runs · same tokens=50', '两个独立运行 · 同样 tokens=50')}</text>
        <text x="18" y="52" class="small">{t('audio_end adds 0 · bars count emitted frames', 'audio_end 加 0 · 横条只算输出帧')}</text>
      {:else}
        <text x="30" y="56" class="small">{t('two independent constructed runs · both receive tokens=50', '两个独立构造运行 · 都接收 tokens=50')}</text>
        <text x="30" y="78" class="small">{t('audio_end adds zero frames · bars count emitted frames on one shared scale', 'audio_end 增加 0 帧 · 两条横条用同一尺度计算输出帧')}</text>
      {/if}

      <g data-hint-ruler>
        <text x={phone ? 30 : 48} y={phone ? 72 : 100} class="small strong">{phone ? t('frames (f) → · 0–62 · hint=50', '帧(f) → · 0–62 · 提示=50') : t('frames → · shared 0–62 scale · hint marker = 50', '帧数 → · 共用 0–62 尺 · 提示线 = 50')}</text>
        <line x1={outcomeX(0)} y1={phone ? 86 : 116} x2={outcomeX(MOSS_DURATION_SCALE_FRAMES)} y2={phone ? 86 : 116} stroke="var(--line)" stroke-width="2" />
        <line x1={outcomeX(MOSS_DURATION_TOKENS)} y1={phone ? 78 : 106} x2={outcomeX(MOSS_DURATION_TOKENS)} y2={phone ? 96 : 126} stroke="var(--fg)" stroke-width="3" />
        <text x={outcomeX(0)} y={phone ? 104 : 136} class="tag">0</text>
        <text x={outcomeX(MOSS_DURATION_SCALE_FRAMES)} y={phone ? 104 : 136} text-anchor="end" class="tag">62</text>
      </g>

      <g data-outcome-a>
        <rect x={phone ? 18 : 30} y={phone ? 120 : 150} width={phone ? 264 : 660} height={phone ? 70 : 108} rx="8" fill="var(--bg)" stroke={phase === 1 || phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 || phase === 2 ? 3 : 1} />
        <rect x={phone ? 30 : 48} y={phone ? 130 : 160} width="10" height="10" rx="2" fill="var(--accent)" />
        <text x={phone ? 46 : 64} y={phone ? 140 : 172} class="small strong">D-A · tokens=50</text>
        <rect x={outcomeX(0)} y={phone ? 152 : 192} width={outcomeWidth(MOSS_DURATION_SCALE_FRAMES)} height={phone ? 14 : 22} rx="3" fill="var(--bg)" stroke="var(--line)" />
        <rect x={outcomeX(0)} y={phone ? 152 : 192} width={outcomeWidth(outcomeAFrames)} height={phone ? 14 : 22} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 30 : 48} y={phone ? 180 : 236} class="result">{phone ? `${outcomeAFrames}f · ${outcomeAStop ? 'stop +0 · Δ=-13' : 'running'}` : `${outcomeAFrames} frames · ${outcomeAStop ? 'audio_end +0' : 'running'} · 37−50=${MOSS_DURATION_RUN_A_DELTA}`}</text>
      </g>

      <g data-outcome-b>
        <rect x={phone ? 18 : 30} y={phone ? 202 : 278} width={phone ? 264 : 660} height={phone ? 70 : 108} rx="8" fill="var(--bg)" stroke={phase === 3 || phase === 4 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 3 || phase === 4 ? 3 : 1} />
        <rect x={phone ? 30 : 48} y={phone ? 212 : 288} width="10" height="10" rx="2" fill="var(--gen)" />
        <text x={phone ? 46 : 64} y={phone ? 222 : 300} class="small strong">D-B · tokens=50</text>
        <rect x={outcomeX(0)} y={phone ? 234 : 320} width={outcomeWidth(MOSS_DURATION_SCALE_FRAMES)} height={phone ? 14 : 22} rx="3" fill="var(--bg)" stroke="var(--line)" />
        <rect x={outcomeX(0)} y={phone ? 234 : 320} width={outcomeWidth(outcomeBFrames)} height={phone ? 14 : 22} rx="3" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 30 : 48} y={phone ? 262 : 364} class="result">{phone ? `${outcomeBFrames}f · ${outcomeBStop ? 'stop +0 · Δ=+12' : 'running'}` : `${outcomeBFrames} frames · ${outcomeBStop ? 'audio_end +0' : 'running'} · 62−50=+${MOSS_DURATION_RUN_B_DELTA}`}</text>
      </g>

      <text x={W / 2} y={phone ? 292 : 414} text-anchor="middle" class="small strong" opacity={outcomeCompareReady ? 1 : 0}>{t('same hint 50 · 37 ≠ 50 and 62 ≠ 50 · no equality check', '同样提示 50 · 37 ≠ 50，62 ≠ 50 · 没有相等检查')}</text>
      <text x={W / 2} y={phone ? 320 : 456} text-anchor="middle" class="result" opacity={outcomeQuestionReady ? 1 : 0}>{t('What ends generation if the model never chooses stop?', '如果模型一直不选 stop，什么会结束生成？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Two constructed outcomes · no model run · not a distribution', '两个构造结果 · 未运行模型 · 不表示分布')}</text>
      {:else}
      {#if phone}
        <text x="18" y="36" class="small">{t('U: tokens=50 · no audio_end in this example', 'U：tokens=50 · 本例没有 audio_end')}</text>
        <text x="18" y="52" class="small">{t('30 continue rows first · cap blocks 31 next', '先有 30 个 continue 行 · 上限再阻止 31')}</text>
      {:else}
        <text x="30" y="56" class="small">{t('U: tokens=50 · max_new_tokens=30 · no audio_end in this example', 'U：tokens=50 · max_new_tokens=30 · 本例没有 audio_end')}</text>
        <text x="30" y="78" class="small">{t('30 continue rows exist first · the cap blocks frame 31 afterward', '先有 30 个 continue 行 · 随后上限阻止第 31 帧')}</text>
      {/if}

      <g data-runaway-request>
        <rect x={phone ? 18 : 30} y={phone ? 66 : 110} width={phone ? 264 : 660} height={phone ? 52 : 70} rx="8" fill="var(--gen-soft)" stroke={phase === 0 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 0 ? 3 : 1} />
        <text x={phone ? 30 : 48} y={phone ? 84 : 134} class="code">U · tokens=50 · max_new_tokens={MOSS_RUNAWAY_CAP}</text>
        <text x={phone ? 30 : 48} y={phone ? 102 : 158} class="small">{t('hard cap = maximum generated frames, not a target', '硬上限 = 最大生成帧数，不是目标')}</text>
      </g>

      <g data-runaway-generation>
        <rect x={phone ? 18 : 30} y={phone ? 130 : 204} width={phone ? 264 : 660} height={phone ? 126 : 140} rx="8" fill="var(--bg)" stroke={phase >= 1 && phase <= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 && phase <= 3 ? 3 : 1} />
        <text x={phone ? 30 : 48} y={phone ? 148 : 228} class="small strong">{t('GENERATION · CONTINUE EVERY TIME', '生成 · 每次都 CONTINUE')}</text>
        <text x={phone ? 30 : 48} y={phone ? 172 : 258} class="result">{capFrames} / {MOSS_RUNAWAY_CAP} frames</text>
        {#each MOSS_RUNAWAY_CELLS as frame, index}
          <rect data-cap-cell={frame} x={phone ? 30 + (index % 15) * 16 : 48 + index * 20} y={phone ? 190 + Math.floor(index / 15) * 18 : 282} width={phone ? 14 : 18} height={phone ? 14 : 18} rx="2" fill={frame <= capFrames ? 'var(--accent-soft)' : 'var(--bg)'} stroke={frame <= capFrames ? 'var(--accent)' : 'var(--line)'} opacity={frame <= capFrames ? 1 : 0.25} />
        {/each}
        <text x={phone ? 30 : 48} y={phone ? 232 : 326} class="small">{capReached ? t('cap reached → next frame does not run', '已到上限 → 下一帧不再运行') : t(`${capFrames} continue rows · audio_end: not sampled`, `${capFrames} 个 continue 行 · audio_end：未采样`)}</text>
        {#if phone}<text x="30" y="250" class="small">{capReached ? '31: not run' : 'audio_end: none'}</text>{/if}
      </g>

      <g data-runaway-outcome opacity={capReached ? 1 : 0.14}>
        <rect x={phone ? 18 : 30} y={phone ? 266 : 366} width={phone ? 264 : 660} height={phone ? 58 : 70} rx="8" fill="var(--accent-soft)" stroke={phase === 4 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 4 ? 3 : 1} />
        <text x={phone ? 30 : 48} y={phone ? 288 : 392} class="result">completion_tokens={capReached ? MOSS_RUNAWAY_FRAMES : 'pending'}</text>
        <text x={phone ? 30 : 48} y={phone ? 310 : 418} class="small">{capReached ? t(`audio_end: none · frame ${MOSS_RUNAWAY_NEXT_FRAME}: not run`, `audio_end：无 · 第 ${MOSS_RUNAWAY_NEXT_FRAME} 帧：不运行`) : t('waiting for the cap event', '等待上限事件')}</text>
      </g>

      <text x={W / 2} y={phone ? 340 : 466} text-anchor="middle" class="small strong" opacity={capRecapReady ? 1 : 0}>{t('hint 50 ≠ required output · cap 30 → 30 emitted · no audio_end', '提示 50 ≠ 必须输出 · 上限 30 → 输出 30 · 无 audio_end')}</text>
      <text x={W / 2} y={phone ? 364 : 502} text-anchor="middle" class="result" opacity={capQuestionReady ? 1 : 0}>{t('How large is the default cap, and what changes for streaming?', '默认上限多大，streaming 又改变了什么？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed cap example · no model run · 30 is not a recommendation', '构造上限例 · 未运行模型 · 30 不是推荐值')}</text>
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
