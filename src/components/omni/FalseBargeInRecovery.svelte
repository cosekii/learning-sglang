<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    BARGE_IN_REPLY_CHUNKS,
    BARGE_IN_REPLY_CHUNK_COUNT,
    BARGE_IN_HEARD_CHUNK_COUNT,
    BARGE_IN_MISSED_CHUNK_COUNT,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'One cough interrupts reply A. Two of its three audio chunks never reach the listener.',
    captionZh: '一声咳嗽打断回答 A。三段声音里，后两段再也播不到听者。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_COUNTS = [8];
  const PHASE_MS = 1400, REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = count - 1; return; }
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

  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 304 : 560);
  const events = [
    { at: 1, title: '1 · speech.started · “cough”', titleZh: '1 · speech.started ·「咳嗽」', detail: 'VAD detects a speech start', detailZh: 'VAD 检测到语音开始' },
    { at: 2, title: '2 · INTERRUPT → reply A', titleZh: '2 · INTERRUPT → 回答 A', detail: 'The old reply stops', detailZh: '旧回答停止' },
    { at: 6, title: '3 · ASR finished = “”', titleZh: '3 · ASR 完成 =「空」', detail: 'No words; the old reply stays stopped', detailZh: '没有话语，旧回答仍停止' },
  ];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 6 : 20} label={t('loops', '循环')} />
      {#if !phone}
        <text x="30" y="28" class="title">{t('A cough can throw away two sound chunks', '一声咳嗽会丢掉两段声音')}</text>
        <text x="30" y="53" class="small">{t('NEW CONSTRUCTED EXAMPLE · reply A has 3 audio chunks', '新构造例 · 回答 A 有三段声音')}</text>
        <text x="30" y="77" class="small">{t('false barge-in = VAD starts, but ASR finishes with no words', '误打断 = VAD 检测到开始，ASR 完成时没有话语')}</text>
        <text x="30" y="101" class="small">{t('blue = playing or heard · orange = stopped output or work', '蓝 = 播放中或已听 · 橙 = 停止的声音或工作')}</text>
        <rect x="30" y="125" width="400" height="58" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x="46" y="149" class="small strong">{t('VAD = detects speech starts · reply A is playing', 'VAD = 检测语音开始 · 回答 A 正在播放')}</text>
        <text x="46" y="172" class="small">{t('ASR = turns the sound into text', 'ASR = 把声音转成文字')}</text>
        {#each events as event, i}
          {@const y = 205 + i * 80}
          <g data-recovery-event={i + 1} opacity={phase >= event.at ? 1 : 0.14} style="transition: opacity 350ms">
            <rect x="30" y={y} width="400" height="62" rx="9" fill="var(--bg)" stroke={phase === event.at ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === event.at ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
            <text x="46" y={y + 23} class="small strong">{t(event.title, event.titleZh)}</text>
            <text x="46" y={y + 44} class="small">{t(event.detail, event.detailZh)}</text>
          </g>
        {/each}
        <rect x="470" y="125" width="220" height="305" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="488" y="153" class="small strong">REPLY A · {BARGE_IN_REPLY_CHUNK_COUNT} {t('CHUNKS', '段声音')}</text>
        {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
          {@const heard = i < BARGE_IN_HEARD_CHUNK_COUNT}
          {@const stopped = phase >= 4 && !heard}
          {@const y = 177 + i * 61}
          <g data-reply-chunk={chunk} data-state={heard ? (phase >= 5 ? 'heard' : 'playing') : (stopped ? 'not-heard' : 'queued')}>
            <rect x="490" y={y} width="180" height="48" rx="8" fill={stopped ? 'var(--gen-soft)' : heard ? 'var(--accent-soft)' : 'var(--bg)'} stroke={stopped ? 'var(--gen)' : heard ? 'var(--accent)' : 'var(--line)'} style="transition: fill 350ms, stroke 350ms" />
            <text x="580" y={y + 20} text-anchor="middle" class="code">{chunk}</text>
            <text x="580" y={y + 39} text-anchor="middle" class="small">{heard ? t(phase >= 5 ? 'heard' : 'playing', phase >= 5 ? '已听完' : '播放中') : t(stopped ? 'not heard' : 'queued', stopped ? '没听到' : '排队中')}</text>
          </g>
        {/each}
        <text data-model-work={phase >= 3 ? 'cancel-requested' : 'running'} x="488" y="375" class="small" style={phase >= 3 ? 'fill:var(--gen)' : ''}>{t('LLM/TTS work:', 'LLM/TTS 工作：')} {t(phase >= 3 ? 'cancel requested' : 'running', phase >= 3 ? '已请求取消' : '运行中')}</text>
        <text x="488" y="405" class="small">{t('A1 already reached the listener.', 'A1 已经播给听者。')}</text>
        <g data-cost-visible={phase >= 7} opacity={phase >= 7 ? 1 : 0.12} style="transition: opacity 350ms">
          <rect x="30" y="450" width="660" height="70" rx="10" fill="var(--gen-soft)" stroke={phase >= 7 ? 'var(--gen)' : 'var(--line)'} />
          <text x="360" y="477" text-anchor="middle" class="result">{BARGE_IN_REPLY_CHUNK_COUNT} − {BARGE_IN_HEARD_CHUNK_COUNT} = {BARGE_IN_MISSED_CHUNK_COUNT} {t('chunks not heard', '段声音没听到')}</text>
          <text x="360" y="502" text-anchor="middle" class="small">{t('Empty ASR text does not restart reply A.', '空转写不会让回答 A 重新播放。')}</text>
        </g>
        <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t('Constructed mechanism example · Ch. 12 Step 3 explains the ordinary fence', '构造机制例 · 原删除边界见第 12 章第 3 步')}</text>
      {:else}
        <text x="18" y="18" class="title">{t('Cough: 2 chunks lost', '咳嗽：丢掉两段声音')}</text>
        <text x="18" y="35" class="small">{t('NEW EXAMPLE · reply A: 3 chunks', '新构造例 · 三段声音')}</text>
        <text x="18" y="51" class="small">{t('VAD detects starts · ASR makes text', 'VAD 检测开始 · ASR 转成文字')}</text>
        <text x="18" y="68" class="small">{t('false barge-in = VAD starts,', '误打断 = VAD 检测到开始，')}</text>
        <text x="18" y="85" class="small">{t('but ASR finishes with no words', '但 ASR 完成时没有话语')}</text>
        <text x="18" y="101" class="small">{t('blue = playing or heard · orange = stopped', '蓝 = 播放或已听 · 橙 = 停止')}</text>
        {#each events as event, i}
          {@const x = 18 + i * 90}
          <g data-recovery-event={i + 1} opacity={phase >= event.at ? 1 : 0.14} style="transition: opacity 350ms">
            <rect x={x} y="110" width="84" height="56" rx="7" fill="var(--bg)" stroke={phase === event.at ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === event.at ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
            <text x={x + 6} y="128" class="small strong">{i === 0 ? t('1 · cough', '1 · 咳嗽') : i === 1 ? '2 · INTERRUPT' : t('3 · ASR done', '3 · ASR 完成')}</text>
            <text x={x + 6} y="153" class="small">{i === 0 ? 'speech.started' : i === 1 ? t('old stops', '旧回答停止') : t('no words', '没有话语')}</text>
          </g>
        {/each}
        <rect x="18" y="174" width="264" height="56" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text data-model-work={phase >= 3 ? 'cancel-requested' : 'running'} x="30" y="190" class="small strong" style={phase >= 3 ? 'fill:var(--gen)' : ''}>REPLY A · LLM/TTS: {t(phase >= 3 ? 'cancel' : 'running', phase >= 3 ? '取消' : '运行中')}</text>
        {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
          {@const heard = i < BARGE_IN_HEARD_CHUNK_COUNT}
          {@const stopped = phase >= 4 && !heard}
          {@const x = 34 + i * 83}
          <g data-reply-chunk={chunk} data-state={heard ? (phase >= 5 ? 'heard' : 'playing') : (stopped ? 'not-heard' : 'queued')}>
            <rect x={x} y="198" width="72" height="28" rx="6" fill={stopped ? 'var(--gen-soft)' : heard ? 'var(--accent-soft)' : 'var(--bg)'} stroke={stopped ? 'var(--gen)' : heard ? 'var(--accent)' : 'var(--line)'} style="transition: fill 350ms, stroke 350ms" />
            <text x={x + 36} y="207" text-anchor="middle" class="code">{chunk}</text>
            <text x={x + 36} y="223" text-anchor="middle" class="small">{heard ? t(phase >= 5 ? 'heard' : 'playing', phase >= 5 ? '已听完' : '播放中') : t(stopped ? 'not heard' : 'queued', stopped ? '没听到' : '排队中')}</text>
          </g>
        {/each}
        <g data-cost-visible={phase >= 7} opacity={phase >= 7 ? 1 : 0.12} style="transition: opacity 350ms">
          <rect x="18" y="238" width="264" height="48" rx="8" fill="var(--gen-soft)" stroke={phase >= 7 ? 'var(--gen)' : 'var(--line)'} />
          <text x="150" y="258" text-anchor="middle" class="result">{BARGE_IN_REPLY_CHUNK_COUNT} − {BARGE_IN_HEARD_CHUNK_COUNT} = {BARGE_IN_MISSED_CHUNK_COUNT} {t('chunks not heard', '段声音没听到')}</text>
          <text x="150" y="279" text-anchor="middle" class="small">{t('Empty ASR text does not restart A.', '空转写不会重播 A。')}</text>
        </g>
        <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('Constructed · Ch. 12 Step 3 fence', '构造例 · 删除边界见第 12 章第 3 步')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .footnote { font-size: 10px; }
    :global(.controls .buttons .chapter) { max-width: 60%; }
  }
</style>
