<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MOSS_STREAM_REAL_CODEBOOKS,
    MOSS_STREAM_MINI_CODEBOOKS,
    MOSS_STREAM_FIRST_FRAME_ROWS,
    MOSS_STREAM_MINI_FIRST_FRAME_ROWS,
    MOSS_STREAM_PAD,
    MOSS_STREAM_MINI_FIRST_CODES,
    MOSS_STREAM_MINI_SECOND_CODES,
    MOSS_STREAM_MINI_CONTROL_ROWS,
    MOSS_STREAM_MINI_DELAYED_CODES,
    MOSS_STREAM_RESTORED_CODES,
    MOSS_STREAM_TEST_CHUNK_FRAMES,
    MOSS_STREAM_FAKE_SAMPLES_PER_FRAME,
    MOSS_STREAM_FIRST_PCM_VALUES,
    MOSS_STREAM_FIRST_SAMPLE_COUNT,
    MOSS_STREAM_FIRST_PCM,
    MOSS_STREAM_OFFSET_AFTER_FIRST,
    MOSS_STREAM_SEGMENTED_TIME_FRAMES,
    MOSS_STREAM_SEGMENT_A_PCM,
    MOSS_STREAM_SEGMENT_B_PCM,
  } from '../../omni/numbers';

  type Scene = 'cost' | 'controls' | 'sequence' | 'restore' | 'stream' | 'segments';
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
    scene: 'cost',
    caption: 'Ch. 32 Step 5 leaves 32 codebooks in staggered rows. One complete time frame needs all 32 rows.',
    captionZh: '第 32 章第 5 步留下 32 个码本的错行。凑齐一个完整时间帧，需要全部 32 行。',
    title: '32 DELAYED ROWS BEFORE ONE COMPLETE FRAME',
    titleZh: '凑齐一帧，先读 32 个错峰行',
    phoneTitle: '32 ROWS → ONE FRAME',
    phoneTitleZh: '32 行 → 一帧',
    phases: ['input', 'first', 'almost', 'complete', 'mini', 'question'],
  }, {
    scene: 'controls',
    caption: 'Three control tokens continue audio, start its tail, or close it. The Delay record tracks the countdown.',
    captionZh: '三个控制 token 分别继续声音、开始收尾、结束声音。Delay 记录跟踪倒计时。',
    title: 'THREE CONTROL TOKENS · ONE DELAY RECORD',
    titleZh: '三个控制 token · 一份 Delay 记录',
    phoneTitle: 'CONTROL TOKENS + STATE',
    phoneTitleZh: '控制 token + 状态',
    phases: ['record', 'gen', 'delay', 'end', 'edges', 'question'],
  }, {
    scene: 'sequence',
    caption: 'Two codebooks need one tail row after the first delay. The next call writes audio_end.',
    captionZh: '两个码本在首个 delay 后再收尾一行。下一次调用写出 audio_end。',
    title: 'GEN → DELAY → ONE TAIL ROW → AUDIO_END',
    titleZh: 'gen → delay → 一行收尾 → audio_end',
    phoneTitle: 'G → D → D → E',
    phoneTitleZh: 'G → D → D → E',
    phases: ['initial', 'gen', 'delay', 'tail', 'end', 'question'],
  }, {
    scene: 'restore',
    caption: 'Drop the control-only E row, then read each diagonal. Three delayed rows restore two time frames.',
    captionZh: '去掉只有控制信息的 E 行，再沿斜线读取。三个错峰行还原成两个时间帧。',
    title: 'REVERSE DELAY · THREE ROWS → TWO FRAMES',
    titleZh: 'reverse-delay · 三行 → 两帧',
    phoneTitle: '3 ROWS → 2 FRAMES',
    phoneTitleZh: '3 行 → 2 帧',
    phases: ['handoff', 'first-diagonal', 'second-diagonal', 'count', 'question'],
  }, {
    scene: 'stream',
    caption: 'Two restored frames meet the threshold on row two. Their eight fake samples emit before done.',
    captionZh: '第 2 行凑齐两个还原帧，达到门槛。8 个构造采样先于 done 发出。',
    title: 'FIRST DECODE BEFORE DONE · 2 FRAMES → 8 SAMPLES',
    titleZh: 'done 前首次解码 · 2 帧 → 8 个采样',
    phoneTitle: '2 FRAMES → 8 SAMPLES',
    phoneTitleZh: '2 帧 → 8 个采样',
    phases: ['row-zero', 'row-one', 'row-two', 'decode', 'emit', 'question'],
  }, {
    scene: 'segments',
    caption: "Pad closes A and emits A's waiting frame before done. B resets the slot offset to zero.",
    captionZh: 'pad 关闭 A 段，在 done 前发出 A 的等待帧。B 段把 slot offset 归零。',
    title: 'PAD DRAINS A · B RESTARTS AT OFFSET 0',
    titleZh: 'pad 排空 A 段 · B 段从 offset 0 重来',
    phoneTitle: 'PAD → OFFSET 0',
    phoneTitleZh: 'pad → offset 0',
    phases: ['a-pending', 'pad-drains', 'a-emits', 'b-resets', 'done-drains', 'summary'],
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

  const PHASE_MS = 1400, REST_MS = 2400;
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
  const H = $derived(phone ? (cur.scene === 'segments' ? 336 : cur.scene === 'sequence' || cur.scene === 'stream' ? 400 : cur.scene === 'restore' ? 390 : cur.scene === 'controls' ? 350 : 330) : 500);
  const segmentAEmitted = $derived(cur.scene === 'segments' && phase >= 2);
  const segmentBEmitted = $derived(cur.scene === 'segments' && phase >= 4);
  const segmentDone = $derived(cur.scene === 'segments' && phase >= 4);
  const segmentSummaryReady = $derived(cur.scene === 'segments' && phase >= 5);
  const segmentOffsetText = $derived(phase >= 4 ? '—' : phase === 3 ? '1 → 0' : phase >= 1 ? '1' : '0');
  const segmentPendingText = $derived(phase === 0 ? '1 frame (A0)' : phase === 3 ? '1 frame (B0)' : '0 frames');
  const segmentCurrentText = $derived(phase === 0 ? 'A open' : phase === 1 ? 'A closed · 4 samples ready' : phase === 2 ? 'A closed' : phase === 3 ? 'B open' : 'state released');
  const segmentReadyText = $derived(phase === 1 ? 'A: 4 samples' : 'none');
  const streamPending = $derived(cur.scene === 'stream' && phase === 1 ? 1 : cur.scene === 'stream' && phase === 2 ? 2 : 0);
  const streamOffset = $derived(cur.scene === 'stream' && phase >= 3 ? MOSS_STREAM_OFFSET_AFTER_FIRST : 0);
  const streamSampleCount = $derived(cur.scene === 'stream' && phase >= 3 ? MOSS_STREAM_FIRST_SAMPLE_COUNT : 0);
  const streamEmitted = $derived(cur.scene === 'stream' && phase >= 4);
  const streamQuestionReady = $derived(cur.scene === 'stream' && phase >= 5);
  const restoredFrameCount = $derived(cur.scene === 'restore' ? Math.min(phase, MOSS_STREAM_RESTORED_CODES.length) : 0);
  const restoreCountReady = $derived(cur.scene === 'restore' && phase >= 3);
  const restoreQuestionReady = $derived(cur.scene === 'restore' && phase >= 4);
  const sequenceCalls = $derived(cur.scene === 'sequence' ? Math.min(phase, 4) : 0);
  const sequenceState = $derived(sequenceCalls === 0 ? { a: 1, d: '∞', active: 1 } : MOSS_STREAM_MINI_CONTROL_ROWS[sequenceCalls - 1]);
  const sequenceRule = $derived(sequenceCalls === 0 || sequenceCalls === 1 ? 'next: G or D' : sequenceCalls === 2 ? 'd=1<2 → D forced' : sequenceCalls === 3 ? 'd=2=N → E forced' : 'next: text outside audio');
  const sequenceQuestionReady = $derived(cur.scene === 'sequence' && phase >= 5);
  const controlPreview = $derived(phase === 1 ? 'G' : phase === 2 ? 'D' : phase >= 3 ? 'E' : '?');
  const controlState = $derived(phase >= 3 ? '[a=0,d=∞,active=0]' : '[a=1,d=∞,active=1]');
  const controlEdgesReady = $derived(cur.scene === 'controls' && phase >= 4);
  const controlQuestionReady = $derived(cur.scene === 'controls' && phase >= 5);
  const readyRows = $derived(phase === 0 ? 0 : phase === 1 ? 1 : phase === 2 ? 31 : MOSS_STREAM_FIRST_FRAME_ROWS);
  const frameReady = $derived(readyRows === MOSS_STREAM_FIRST_FRAME_ROWS);
  const miniReadyRows = $derived(phase >= 4 ? MOSS_STREAM_MINI_FIRST_FRAME_ROWS : phase >= 3 ? 1 : 0);
  const questionReady = $derived(phase >= 5);
  const realRows = [
    { label: 'r0', need: 1, cell: 'c0 at [0,0]' },
    { label: 'r1', need: 2, cell: 'c1 at [1,1]' },
    { label: '…', need: 31, cell: '…' },
    { label: 'r31', need: 32, cell: 'c31 at [31,31]' },
  ] as const;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-ready-rows={readyRows} data-frame-ready={frameReady} data-mini-ready-rows={miniReadyRows}
      data-control-preview={controlPreview} data-control-state={controlState} data-control-edges={controlEdgesReady}
      data-sequence-calls={sequenceCalls} data-sequence-a={sequenceState.a} data-sequence-d={sequenceState.d} data-sequence-active={sequenceState.active}
      data-restored-frame-count={restoredFrameCount} data-restore-count-ready={restoreCountReady}
      data-stream-pending={streamPending} data-stream-offset={streamOffset} data-stream-sample-count={streamSampleCount} data-stream-emitted={streamEmitted}
      data-segment-current={segmentCurrentText} data-segment-pending={segmentPendingText} data-segment-offset={segmentOffsetText}
      data-segment-ready={segmentReadyText} data-segment-a-emitted={segmentAEmitted} data-segment-b-emitted={segmentBEmitted}
      data-segment-done={segmentDone} data-segment-slot={segmentDone ? 'released' : '0'}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'controls'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 40 : 58} class="small">{t(phone ? 'delay_state = [a,d,active] · 3 fields' : 'delay_state = [a,d,active] · the runner’s three-field record', 'delay_state = [a,d,active] · runner 的三字段记录')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 58 : 80} class="small">{t(phone ? 'a = audio positions · d = tail counter · ∞ = no tail' : 'a = audio positions written · d = tail countdown · ∞ = no countdown', phone ? 'a = 声音位置数 · d = 收尾计数 · ∞ = 未收尾' : 'a = 已写声音位置数 · d = 收尾倒计时 · ∞ = 未开始倒计时')}</text>
        <text x={phone ? 18 : 30} y={phone ? 76 : 102} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 76 : 102} class="small">{t(phone ? `active=1 while audio writes · P=${MOSS_STREAM_PAD} = pad, not sound` : `active=1 while audio is being written · P=${MOSS_STREAM_PAD} = audio_pad_code, not a sound code`, phone ? `active=1 表示正在写声音 · P=${MOSS_STREAM_PAD} 是 pad，不是声音码` : `active=1 表示正在写声音 · P=${MOSS_STREAM_PAD} 是 audio_pad_code，不是声音码`)}</text>

        <g data-control-record>
          <rect x={phone ? 18 : 30} y={phone ? 90 : 122} width={phone ? 264 : 660} height={phone ? 54 : 60} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 28 : 48} y={phone ? 111 : 146} class="code strong">{t(phone ? 'CONTINUATION · INSIDE AUDIO' : 'CONSTRUCTED CONTINUATION · ALREADY INSIDE AUDIO', '构造的续写 · 已经在声音段内')}</text>
          <text x={phone ? 28 : 48} y={phone ? 132 : 169} class="result">delay_state = {controlState}</text>
        </g>

        {#each [
          { key: 'G', name: 'gen_slot', rule: 'continue writing audio', ruleZh: '继续写声音', row: `[G,${MOSS_STREAM_MINI_FIRST_CODES[0]},P]`, at: 1 },
          { key: 'D', name: 'delay_slot', rule: 'start the delayed tail', ruleZh: '开始错峰收尾', row: `[D,${MOSS_STREAM_MINI_SECOND_CODES[0]},${MOSS_STREAM_MINI_FIRST_CODES[1]}]`, at: 2 },
          { key: 'E', name: 'audio_end', rule: 'close this audio segment', ruleZh: '结束这个声音段', row: '[E,P,P]', at: 3 },
        ] as card, i}
          <g data-control-token={card.key} opacity={phase >= card.at ? 1 : 0.3} style="transition: opacity 300ms">
            <rect x={phone ? 18 : 30} y={phone ? 154 + i * 47 : 198 + i * 66} width={phone ? 264 : 660} height={phone ? 40 : 56} rx="7" fill={phase >= card.at ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= card.at ? 'var(--accent)' : 'var(--line)'} />
            <text x={phone ? 28 : 48} y={phone ? 170 + i * 47 : 220 + i * 66} class="small strong">{card.key} · {card.name} = {t(card.rule, card.ruleZh)}</text>
            <text x={phone ? 28 : 48} y={phone ? 186 + i * 47 : 242 + i * 66} class="code">{phase >= card.at ? `example row: ${card.row}` : 'example row: ?'}</text>
          </g>
        {/each}

        <g data-control-edges opacity={controlEdgesReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 305 : 414} text-anchor="middle" class="code">{t(phone ? 'd=N ⇒ E forced · after E: a=0,d=∞,active=0' : 'when d reaches N, E is forced · after E: a=0, d=∞, active=0', phone ? 'd=N ⇒ 强制 E · E 后：a=0,d=∞,active=0' : 'd 到 N 时强制写 E · E 后：a=0，d=∞，active=0')}</text>
        </g>
        <text x={W / 2} y={phone ? 328 : 452} text-anchor="middle" class="result" opacity={controlQuestionReady ? 1 : 0}>{t('How do these rules write two codebooks?', '这些规则怎样写出两个码本？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'G/D/E names abbreviated · constructed rows' : 'G/D/E abbreviate the control-token names · constructed rows, no model run', phone ? 'G/D/E 是控制 token 缩写 · 构造行' : 'G/D/E 是控制 token 名缩写 · 构造行，未运行模型')}</text>
      {:else if cur.scene === 'sequence'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 40 : 58} class="small">{t('Start inside audio: [a=1,d=∞,active=1] · N=2', '从声音段内开始：[a=1,d=∞,active=1] · N=2')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 58 : 80} class="small">{t(phone ? 'first D: d=0→1 · next D when d<N' : 'The first D sets d=0, then increments it to 1 · while d<N, the next D is forced', phone ? '首个 D：d=0→1 · d<N 时下一个 D 被强制' : '首个 D 先把 d 设为 0，再增到 1 · d<N 时强制写下一个 D')}</text>
        <text x={phone ? 18 : 30} y={phone ? 76 : 102} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 76 : 102} class="small">{t('Rows stay visible after each call · P=99 is pad', '每次调用的行都保留 · P=99 是 pad')}</text>

        {#each MOSS_STREAM_MINI_CONTROL_ROWS as row, i}
          <g data-sequence-row={i} opacity={sequenceCalls > i ? 1 : 0.16} style="transition: opacity 300ms">
            <rect x={phone ? 18 : 30} y={phone ? 100 + i * 47 : 130 + i * 62} width={phone ? 264 : 440} height={phone ? 40 : 52} rx="7" fill={sequenceCalls > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={sequenceCalls > i ? 'var(--accent)' : 'var(--line)'} />
            <text x={phone ? 28 : 48} y={phone ? 115 + i * 47 : 151 + i * 62} class="small strong">call {i + 1} · {row.token} · [{row.token},{row.codes.join(',')}]</text>
            <text x={phone ? 28 : 48} y={phone ? 131 + i * 47 : 173 + i * 62} class="code">a={i === 0 ? 1 : MOSS_STREAM_MINI_CONTROL_ROWS[i - 1].a}→{row.a} · d={row.d} · active={row.active}</text>
          </g>
        {/each}

        <g data-sequence-state>
          <rect x={phone ? 18 : 495} y={phone ? 294 : 130} width={phone ? 264 : 195} height={phone ? 50 : 246} rx="8" fill="var(--bg)" stroke="var(--gen)" />
          <text x={phone ? 28 : 513} y={phone ? 312 : 158} class="small strong">{t('CURRENT RECORD', '当前记录')}</text>
          {#if phone}
            <text x="28" y="332" class="code">a={sequenceState.a} · d={sequenceState.d} · active={sequenceState.active}</text>
          {:else}
            <text x="513" y="192" class="result">a = {sequenceState.a}</text>
            <text x="513" y="226" class="result">d = {sequenceState.d}</text>
            <text x="513" y="260" class="result">active = {sequenceState.active}</text>
            <text x="513" y="306" class="code">{sequenceRule}</text>
            <text x="513" y="342" class="small">{t('d counts the delayed tail', 'd 记录错峰收尾进度')}</text>
          {/if}
        </g>
        {#if phone}<text x="28" y="359" class="code">{sequenceRule}</text>{/if}
        <text x={W / 2} y={phone ? 374 : 438} text-anchor="middle" class="result" opacity={sequenceQuestionReady ? 1 : 0}>{t(phone ? 'Three rows → two time frames?' : 'How do three delayed rows become two time frames?', phone ? '三行怎样还原成两个时间帧？' : '三个错峰行怎样变成两个时间帧？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed sequence · E row is control only' : 'constructed sequence · the E row carries control only, not a sound frame', phone ? '构造序列 · E 行只有控制信息' : '构造序列 · E 行只有控制信息，不是声音帧')}</text>
      {:else if cur.scene === 'restore'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 40 : 58} class="small">{t('Audio payload = Step 3 rows 0…2 · E is excluded', '声音 payload = 第 3 步的 0…2 行 · 去掉 E')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 58 : 80} class="small">{t(phone ? 'restored[t,c]=delayed[t+c,c] · Ch. 28 Step 6' : 'restored[t,c] = delayed[t+c,c] · Ch. 28 Step 6 has the general rule', phone ? 'restored[t,c]=delayed[t+c,c] · 第 28 章第 6 步' : 'restored[t,c] = delayed[t+c,c] · 通用规则见第 28 章第 6 步')}</text>
        <text x={phone ? 18 : 30} y={phone ? 76 : 102} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 76 : 102} class="small">{t('P=99 is pad · every restored code here is valid', 'P=99 是 pad · 这里还原出的码都有效')}</text>

        <text x={phone ? 28 : 50} y={phone ? 116 : 142} class="small strong">{t('DELAYED PAYLOAD · L=3,N=2', '错峰 payload · L=3,N=2')}</text>
        {#each MOSS_STREAM_MINI_DELAYED_CODES as row, r}
          {#each row as value, c}
            {@const highlighted = (r === 0 && c === 0 && restoredFrameCount >= 1) || (r === 1 && c === 1 && restoredFrameCount >= 1) || (r === 1 && c === 0 && restoredFrameCount >= 2) || (r === 2 && c === 1 && restoredFrameCount >= 2)}
            <g data-restore-cell={`${r}-${c}`} opacity={restoredFrameCount === 0 || highlighted ? 1 : 0.28} style="transition: opacity 300ms">
              <rect x={phone ? 28 + c * 120 : 50 + c * 120} y={phone ? 126 + r * 42 : 158 + r * 58} width={phone ? 108 : 100} height={phone ? 32 : 42} rx="5" fill={highlighted ? 'var(--accent-soft)' : 'var(--bg)'} stroke={highlighted ? 'var(--accent)' : 'var(--line)'} />
              <text x={phone ? 38 + c * 120 : 60 + c * 120} y={phone ? 147 + r * 42 : 184 + r * 58} class="code">r{r}c{c} = {value === MOSS_STREAM_PAD ? 'P' : value}</text>
            </g>
          {/each}
        {/each}

        {#each MOSS_STREAM_RESTORED_CODES as frame, time}
          <g data-restored-frame={time} opacity={restoredFrameCount > time ? 1 : 0.12} style="transition: opacity 300ms">
            <rect x={phone ? 18 : 405} y={phone ? 260 + time * 42 : 174 + time * 88} width={phone ? 264 : 285} height={phone ? 34 : 66} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={phone ? 28 : 423} y={phone ? 281 + time * 42 : 198 + time * 88} class="small strong">frame {time} = [{frame.join(',')}]</text>
            {#if !phone}<text x="423" y={222 + time * 88} class="code">r{time}c0 + r{time + 1}c1 → same time row</text>{/if}
          </g>
        {/each}
        {#if phone}
          <text x="28" y="239" class="code">f0: r0c0+r1c1 · f1: r1c0+r2c1</text>
        {:else}
          <text x="405" y="142" class="small strong">{t('RESTORED TIME FRAMES', '还原的时间帧')}</text>
        {/if}
        <g opacity={restoreCountReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 326 : 382} text-anchor="middle" class="result">T = L−(N−1) = 3−(2−1) = 2</text>
          <text x={W / 2} y={phone ? 346 : 410} text-anchor="middle" class="code">{t('pending = [[2,4],[3,5]] · two complete frames', 'pending = [[2,4],[3,5]] · 两个完整时间帧')}</text>
        </g>
        <text x={W / 2} y={phone ? 370 : 452} text-anchor="middle" class="result" opacity={restoreQuestionReady ? 1 : 0}>{t('When can those frames become sound?', '这些时间帧何时能变成声音？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'blue = source diagonal · orange = restored frame' : 'blue = source diagonal · orange = restored frame · index transform only', phone ? '蓝 = 源斜线 · 橙 = 还原帧' : '蓝 = 源斜线 · 橙 = 还原帧 · 只做索引变换')}</text>
      {:else if cur.scene === 'segments'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 40 : 58} class="small">{t(phone ? 'new constructed stream · restored time rows' : 'new constructed stream · restored time rows after reverse-delay', phone ? '新构造流 · 已还原的时间帧' : '新构造流 · reverse-delay 之后的时间帧')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 58 : 80} class="small">{t(phone ? 'A0 [2,4] → pad [P,P] → B0 [3,5]' : `A0=[2,4] → pad=[P,P] → B0=[3,5] · one valid frame per segment · threshold=${MOSS_STREAM_TEST_CHUNK_FRAMES}`, phone ? 'A0 [2,4] → pad [P,P] → B0 [3,5]' : `A0 [2,4] → pad [P,P] → B0 [3,5] · 每段一个有效帧 · 门槛 ${MOSS_STREAM_TEST_CHUNK_FRAMES}`)}</text>
        <text x={phone ? 18 : 30} y={phone ? 76 : 102} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 76 : 102} class="small">{t(phone ? `P=${MOSS_STREAM_PAD} · threshold ${MOSS_STREAM_TEST_CHUNK_FRAMES} · 4 samples/frame` : 'all-pad frame = P in every codebook · fake codec = 4 samples per frame', phone ? `P=${MOSS_STREAM_PAD} · 门槛 ${MOSS_STREAM_TEST_CHUNK_FRAMES} · 每帧 4 采样` : '全 pad 帧 = 每个码本都是 P · fake codec 每帧 4 个采样')}</text>

        <rect x={phone ? 18 : 30} y={phone ? 90 : 122} width={phone ? 264 : 400} height={phone ? 86 : 282} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 108 : 148} class="small strong">{t('RESTORED TIME ROWS', '还原的时间帧')}</text>
        {#each MOSS_STREAM_SEGMENTED_TIME_FRAMES as frame, i}
          {@const arrived = i === 0 || (i === 1 ? phase >= 1 : phase >= 3)}
          {@const emitted = i === 0 ? segmentAEmitted : i === 2 ? segmentBEmitted : false}
          {@const active = (i === 0 && phase === 0) || (i === 1 && phase === 1) || (i === 2 && phase === 3)}
          <g data-segment-frame={i} opacity={arrived ? 1 : 0.18} style="transition: opacity 300ms">
            <rect x={phone ? 28 + i * 84 : 48} y={phone ? 116 : 162 + i * 78} width={phone ? 76 : 364} height={phone ? 50 : i === 1 ? 54 : 64} rx="6"
              fill={emitted ? 'var(--gen-soft)' : active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={emitted ? 'var(--gen)' : active ? 'var(--accent)' : 'var(--line)'} />
            <text x={phone ? 36 + i * 84 : 60} y={phone ? 136 : 184 + i * 78} class="code strong">{i === 0 ? 'A0' : i === 1 ? 'pad' : 'B0'}{phone ? ' ' : ' = '}[{frame.map((v) => v === MOSS_STREAM_PAD ? 'P' : v).join(',')}]</text>
            {#if phone}
              <text x={36 + i * 84} y="158" class="small">{i === 0 ? (phase === 0 ? 'wait 1<2' : '6 × 4') : i === 1 ? 'close A' : (phase < 3 ? 'wait' : phase === 3 ? 'reset 1→0' : '8 × 4')}</text>
            {:else}
              <text x="60" y={210 + i * 78} class="small">
                {i === 0
                  ? t(phase === 0 ? 'pending 1 < 2 · waiting' : 'pad drains 1 → 6 × 4', phase === 0 ? 'pending 1 < 2 · 等待' : 'pad 排空 1 帧 → 6 × 4')
                  : i === 1
                    ? t('close A · drain A0 · pad has no sound code', '关闭 A · 排空 A0 · pad 本身无声音码')
                    : t(phase < 3 ? 'waiting' : phase === 3 ? 'pending 1 < 2 · reset 1→0' : 'fresh offset 0 → 8 × 4', phase < 3 ? '等待' : phase === 3 ? 'pending 1 < 2 · 重置 1→0' : '新 offset 0 → 8 × 4')}
              </text>
            {/if}
          </g>
        {/each}

        <g data-segment-state>
          <rect x={phone ? 18 : 455} y={phone ? 184 : 122} width={phone ? 264 : 235} height={phone ? 94 : 282} rx="9" fill="var(--bg)" stroke="var(--gen)" />
          <text x={phone ? 28 : 473} y={phone ? 202 : 150} class="small strong">{t(phone ? 'STATE + OUTPUT' : 'CODEC + OUTBOX HISTORY', phone ? '状态 + 输出' : 'codec + outbox 输出记录')}</text>
          {#if phone}
            <text x="28" y="220" class="code">{segmentCurrentText} · pending {segmentPendingText}</text>
            <text x="28" y="238" class="code">offset {segmentOffsetText} · done={segmentDone} · slot {segmentDone ? 'released' : '0'}</text>
          {:else}
            <text x="473" y="180" class="code">segment = {segmentCurrentText}</text>
            <text x="473" y="208" class="code">pending = {segmentPendingText}</text>
            <text x="473" y="236" class="code">slot offset = {segmentOffsetText}</text>
          {/if}
          <text x={phone ? 28 : 473} y={phone ? 256 : 264} class="code" opacity={segmentAEmitted ? 1 : 0} style="transition: opacity 300ms">A → player: [{MOSS_STREAM_SEGMENT_A_PCM.join(',')}]</text>
          <text x={phone ? 28 : 473} y={phone ? 274 : 292} class="code" opacity={segmentBEmitted ? 1 : 0} style="transition: opacity 300ms">B → player: [{MOSS_STREAM_SEGMENT_B_PCM.join(',')}]</text>
          {#if !phone}<text x="473" y="320" class="code">done = {segmentDone ? 'true' : 'false'} · slot {segmentDone ? 'released' : '0'}</text>{/if}
        </g>
        <text x={W / 2} y={phone ? 292 : 432} text-anchor="middle" class="code" opacity={segmentBEmitted ? 1 : 0} style="transition: opacity 300ms">{t(phone ? 'A: 2+4=6 · B: 3+5=8' : 'A: 2+4+1000×0=6 · B: 3+5+1000×0=8', phone ? 'A：2+4=6 · B：3+5=8' : 'A：2+4+1000×0=6 · B：3+5+1000×0=8')}</text>
        <text x={W / 2} y={phone ? 312 : 460} text-anchor="middle" class="result" opacity={segmentSummaryReady ? 1 : 0} style="transition: opacity 300ms">{t(phone ? 'A before done · B at done · slot released' : 'A emitted before done · B emitted at done · slot released', phone ? 'A 在 done 前发出 · B 在 done 发出 · slot 释放' : 'A 在 done 前发出 · B 在 done 发出 · slot 最后释放')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'new stream · blue input · orange output' : 'new constructed stream · blue = input · orange = output · no model run', phone ? '新构造流 · 蓝 = 输入 · 橙 = 输出' : '新构造流 · 蓝 = 输入 · 橙 = 输出 · 未运行模型')}</text>
      {:else if cur.scene === 'stream'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 40 : 58} class="small">{t(phone ? 'delay_window = rows for the next diagonal' : 'delay_window = recent delayed rows used by the next diagonal read', phone ? 'delay_window = 下一次斜线读取的行' : 'delay_window = 给下一条斜线读取使用的近期错峰行')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 58 : 80} class="small">{t(phone ? 'pending = frames awaiting decode · threshold 2' : 'pending = restored frames waiting for decode · threshold = 2', phone ? 'pending = 等待解码的帧 · 门槛 2' : 'pending = 等待解码的还原帧 · 门槛 = 2')}</text>
        <text x={phone ? 18 : 30} y={phone ? 76 : 102} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 76 : 102} class="small">{t(phone ? 'fake codec: 4/frame · offset = decoded frames' : 'fake codec = 4 samples per frame · slot offset counts decoded frames', phone ? '每帧 4 采样 · offset = 已解码帧数' : 'fake codec = 每帧 4 个采样 · slot offset 记录已解码帧数')}</text>

        {#each MOSS_STREAM_MINI_DELAYED_CODES as row, i}
          <g data-stream-row={i} opacity={phase >= i ? 1 : 0.16} style="transition: opacity 300ms">
            <rect x={phone ? 18 : 30} y={phone ? 108 + i * 48 : 142 + i * 68} width={phone ? 264 : 405} height={phone ? 40 : 56} rx="7" fill={phase >= i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= i ? 'var(--accent)' : 'var(--line)'} />
            <text x={phone ? 28 : 48} y={phone ? 124 + i * 48 : 165 + i * 68} class="code">r{i} = [{row.map((v) => v === MOSS_STREAM_PAD ? 'P' : v).join(',')}] · {i === 0 ? 'window 1<2' : 'window 2'}</text>
            <text x={phone ? 28 : 48} y={phone ? 140 + i * 48 : 187 + i * 68} class="small">{i === 0 ? t('no frame yet · at arrival: pending 0', '尚未成帧 · 到达时 pending 0') : i === 1 ? t('restore f0 [2,4] · at arrival: pending 1', '还原 f0 [2,4] · 到达时 pending 1') : t('restore f1 [3,5] · at arrival: pending 2', '还原 f1 [3,5] · 到达时 pending 2')}</text>
          </g>
        {/each}

        <g data-stream-state>
          <rect x={phone ? 18 : 465} y={phone ? 258 : 142} width={phone ? 264 : 225} height={phone ? 96 : 250} rx="8" fill="var(--bg)" stroke="var(--gen)" />
          <text x={phone ? 28 : 483} y={phone ? 276 : 168} class="small strong">{t('DECODE STATE', '解码状态')}</text>
          <text x={phone ? 28 : 483} y={phone ? 294 : 196} class="code">pending = {streamPending}</text>
          <text x={phone ? 28 : 483} y={phone ? 312 : 222} class="code">slot offset = {streamOffset}</text>
          <text x={phone ? 28 : 483} y={phone ? 330 : 248} class="code">samples = {streamSampleCount}</text>
          {#if phone}
            <text x="28" y="348" class="code">{streamEmitted ? 'outbox: 8 samples · done=false' : 'outbox: waiting'}</text>
          {:else}
            <text x="483" y="284" class="code">{MOSS_STREAM_FIRST_PCM_VALUES[0]} × 4 = [{MOSS_STREAM_FIRST_PCM.slice(0, 4).join(',')}]</text>
            <text x="483" y="310" class="code">{MOSS_STREAM_FIRST_PCM_VALUES[1]} × 4</text>
            <text x="483" y="336" class="code">[{MOSS_STREAM_FIRST_PCM.slice(4).join(',')}]</text>
            <text x="483" y="372" class="result">{streamEmitted ? 'outbox: 8 samples' : 'outbox: waiting'}</text>
            <text x="483" y="392" class="small">{t('done = false', 'done = false')}</text>
          {/if}
        </g>
        <text x={W / 2} y={phone ? 374 : 438} text-anchor="middle" class="result" opacity={streamQuestionReady ? 1 : 0}>{t(phone ? 'What if a pad splits the next segment?' : 'What happens when a pad splits the next segment?', phone ? 'pad 分隔下一段时会发生什么？' : 'pad 分隔下一个声音段时会发生什么？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'blue = arrived rows · orange = decoded output' : 'blue = arrived rows · orange = decoded output · constructed fake-codec arithmetic', phone ? '蓝 = 到达行 · 橙 = 解码输出' : '蓝 = 到达行 · 橙 = 解码输出 · 构造 fake-codec 算式')}</text>
      {:else}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="pt">·</text>
        <text x={phone ? 28 : 42} y={phone ? 40 : 58} class="small">{t('codebook = one audio-choice table · Ch. 32 Step 1', '码本 = 一张声音选择表 · 第 32 章第 1 步')}</text>
      <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="pt">·</text>
      <text x={phone ? 28 : 42} y={phone ? 58 : 80} class="small">{t(phone ? 'frame = one code from every codebook at one time' : 'time frame = one code from every codebook at the same time', phone ? '时间帧 = 同一时刻从每个码本各取一码' : '时间帧 = 同一时刻从每个码本各取一码')}</text>
      <text x={phone ? 18 : 30} y={phone ? 76 : 102} class="pt">·</text>
      <text x={phone ? 28 : 42} y={phone ? 76 : 102} class="small">{t(phone ? 'delayed row = staggered input, not a frame' : 'delayed row = a staggered input row, not a time frame', '错峰行 = 错开排列的一行输入，不是一个时间帧')}</text>

      <g data-real-example>
        <rect x={phone ? 18 : 30} y={phone ? 90 : 122} width={phone ? 264 : 400} height={phone ? 122 : 282} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 107 : 148} class="small strong">{t(`REAL MODEL · ${MOSS_STREAM_REAL_CODEBOOKS} codebooks`, `真实模型 · ${MOSS_STREAM_REAL_CODEBOOKS} 个码本`)}</text>
        <text x={phone ? 28 : 48} y={phone ? 127 : 174} class="code">arrived: {readyRows} / {MOSS_STREAM_FIRST_FRAME_ROWS} rows</text>
        {#if phone}
          <text x="28" y="151" class="code">r0 → r1 → … → r31</text>
          <text x="28" y="171" class="small">{t('frame 0[c] = delayed[c,c]', 'frame 0[c] = 错峰行[c,c]')}</text>
          <rect x="28" y="184" width="244" height="18" rx="5" fill={frameReady ? 'var(--gen-soft)' : 'var(--bg)'} stroke={frameReady ? 'var(--gen)' : 'var(--line)'} />
          <text x="36" y="197" class="code">{frameReady ? t('frame 0 complete: c0…c31', 'frame 0 完整：c0…c31') : t('frame 0: waiting for r31', 'frame 0：等待 r31')}</text>
        {:else}
          {#each realRows as row, i}
            <g opacity={readyRows >= row.need ? 1 : 0.16} style="transition: opacity 300ms">
              <rect x="48" y={190 + i * 34} width="364" height="26" rx="5" fill={readyRows >= row.need ? 'var(--accent-soft)' : 'var(--bg)'} stroke={readyRows >= row.need ? 'var(--accent)' : 'var(--line)'} />
              <text x="58" y={208 + i * 34} class="code">{row.label}</text>
              <text x="106" y={208 + i * 34} class="code">{row.cell}</text>
            </g>
          {/each}
          <rect x="48" y="334" width="364" height="30" rx="6" fill={frameReady ? 'var(--gen-soft)' : 'var(--bg)'} stroke={frameReady ? 'var(--gen)' : 'var(--line)'} />
          <text x="58" y="354" class="code">{frameReady ? 'frame 0 = [c0,c1,…,c31] ✓' : 'frame 0 = [c0,c1,…,?] · r31 missing'}</text>
          <text x="48" y="388" class="code">last needed cell: frame 0[31] = delayed[31,31]</text>
        {/if}
      </g>

      <g data-mini-example opacity={phase >= 3 ? 1 : 0.2} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 455} y={phone ? 220 : 122} width={phone ? 264 : 235} height={phone ? 72 : 282} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 473} y={phone ? 237 : 148} class="small strong">{t(`TEACHING · N=${MOSS_STREAM_MINI_CODEBOOKS}`, `教学小例 · N=${MOSS_STREAM_MINI_CODEBOOKS}`)}</text>
        {#if phone}
          <text x="28" y="257" class="code">r0[c0] + r1[c1] → frame 0</text>
          <text x="28" y="278" class="code">arrived: {miniReadyRows} / {MOSS_STREAM_MINI_FIRST_FRAME_ROWS} rows</text>
        {:else}
          <text x="473" y="180" class="small">{t('Same diagonal rule', '同一条斜线规则')}</text>
          <rect x="473" y="202" width="199" height="34" rx="6" fill={miniReadyRows >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={miniReadyRows >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="483" y="224" class="code">r0 · c0 at [0,0]</text>
          <rect x="473" y="248" width="199" height="34" rx="6" fill={miniReadyRows >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={miniReadyRows >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="483" y="270" class="code">r1 · c1 at [1,1]</text>
          <text x="473" y="312" class="code">arrived: {miniReadyRows} / {MOSS_STREAM_MINI_FIRST_FRAME_ROWS}</text>
          <rect x="473" y="334" width="199" height="30" rx="6" fill={miniReadyRows >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={miniReadyRows >= 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="483" y="354" class="code">{miniReadyRows >= 2 ? 'frame 0 = [c0,c1] ✓' : 'frame 0 = [c0,?]'}</text>
        {/if}
      </g>

      <g opacity={questionReady ? 1 : 0} style="transition: opacity 300ms">
        <text x={W / 2} y={phone ? 314 : 438} text-anchor="middle" class="result">{t('Which control tokens write those delayed rows?', '哪些控制 token 写出这些错峰行？')}</text>
      </g>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'blue = arrived rows · orange = complete frame' : 'blue = arrived rows · orange = complete frame · constructed index example, no model run', phone ? '蓝 = 已到行 · 橙 = 完整帧' : '蓝 = 已到行 · 橙 = 完整帧 · 构造索引例，未运行模型')}</text>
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
  .pt { font-size: 13px; fill: var(--fg); }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small, .pt { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
  }
</style>
