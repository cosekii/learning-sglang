<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MRT3_SAMPLES_PER_CHANNEL, MRT3_CONTROL_UPDATE_SEQ, MRT3_CONTROL_EFFECT_SEQ,
    MRT3_CONTROL_ROLE, MRT3_CONTROL_UPDATE_SAMPLE, MRT3_CONTROL_SEQ4_ANSWERED_SAMPLE,
    MRT3_CONTROL_SEQ5_ANSWERED_SAMPLE,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: "The drums update waits for A3's answer. It takes effect on the next answer, A4.",
    captionZh: '鼓声更新先等 A3 的回答。它在下一次回答 A4 时生效。',
  }];
  const panels = [{
    seq: MRT3_CONTROL_UPDATE_SEQ,
    input: `A${MRT3_CONTROL_UPDATE_SEQ}`,
    answer: `A${MRT3_CONTROL_UPDATE_SEQ - 1}`,
    answered: MRT3_CONTROL_SEQ4_ANSWERED_SAMPLE,
    comparison: 'NO',
    state: 'wait',
    codes: 'equal',
  }, {
    seq: MRT3_CONTROL_EFFECT_SEQ,
    input: `A${MRT3_CONTROL_EFFECT_SEQ}`,
    answer: `A${MRT3_CONTROL_EFFECT_SEQ - 1}`,
    answered: MRT3_CONTROL_SEQ5_ANSWERED_SAMPLE,
    comparison: 'YES',
    state: 'apply',
    codes: 'different',
  }];
  const fmt = (n: number) => n.toLocaleString('en-US');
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
  onMount(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (reducedMotion = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_COUNT = 4, PHASE_MS = 1800, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    phase = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = PHASE_COUNT - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < PHASE_COUNT; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = PHASE_COUNT * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const W = $derived(phone ? 320 : 720);
  const H = $derived(phone ? 330 : 480);
  const panelPhase = (seq: number) => seq - MRT3_CONTROL_UPDATE_SEQ + 1;
  const shown = (seq: number) => phase >= panelPhase(seq);
  const current = (seq: number) => phase === panelPhase(seq);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNT - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-update-sample={MRT3_CONTROL_UPDATE_SAMPLE} data-role={MRT3_CONTROL_ROLE}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 238 : 640} y={phone ? 14 : 16} label={t('loops', '循环')} />{/if}
      <text x={phone ? 14 : 30} y={phone ? 18 : 28} class="title">{t(phone ? 'DRUMS WAIT FOR A3' : 'THE DRUMS UPDATE WAITS FOR A3', phone ? '鼓声更新先等 A3' : '鼓声更新先等 A3 的回答')}</text>
      <text x={phone ? 14 : 30} y={phone ? 42 : 58} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 42 : 58} class="small">{t(phone ? 'control update = new role setting · not audio' : 'control update = a new role setting, not an audio frame', phone ? '控制更新 = 新 role 设置 · 不是音频' : '控制更新 = 新的 role 设置，不是音频帧')}</text>
      <text x={phone ? 14 : 30} y={phone ? 62 : 80} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 62 : 80} class="small">{t('role: drums = ask for drum accompaniment', 'role: drums = 要求鼓声伴奏')}</text>

      <rect x={phone ? 8 : 30} y={phone ? 74 : 96} width={phone ? 304 : 660} height={phone ? 66 : 74} rx={phone ? 8 : 10} fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
      <text x={phone ? 16 : 48} y={phone ? 91 : 118} class="small strong">{t(`NEW PUBLIC CONTROL EXAMPLE · before seq=${MRT3_CONTROL_UPDATE_SEQ}`, `新的公开控制示例 · seq=${MRT3_CONTROL_UPDATE_SEQ} 前到达`)}</text>
      {#if !phone}
        <text x="48" y="140" class="tag">sglang.sampling.magenta_rt3.role = {MRT3_CONTROL_ROLE}</text>
        <text x="48" y="160" class="tag">{t(`update starts at frame ${MRT3_CONTROL_UPDATE_SEQ} = ${MRT3_CONTROL_UPDATE_SEQ}×${fmt(MRT3_SAMPLES_PER_CHANNEL)} = ${fmt(MRT3_CONTROL_UPDATE_SAMPLE)}`, `更新从帧 ${MRT3_CONTROL_UPDATE_SEQ} 开始 = ${MRT3_CONTROL_UPDATE_SEQ}×${fmt(MRT3_SAMPLES_PER_CHANNEL)} = ${fmt(MRT3_CONTROL_UPDATE_SAMPLE)}`)}</text>
      {:else}
        <text x="16" y="108" class="tag">magenta_rt3.role={MRT3_CONTROL_ROLE}</text>
        <text x="16" y="125" class="tag">{t(`update starts = ${MRT3_CONTROL_UPDATE_SEQ}×${fmt(MRT3_SAMPLES_PER_CHANNEL)} = ${fmt(MRT3_CONTROL_UPDATE_SAMPLE)}`, `更新起点 = ${MRT3_CONTROL_UPDATE_SEQ}×${fmt(MRT3_SAMPLES_PER_CHANNEL)} = ${fmt(MRT3_CONTROL_UPDATE_SAMPLE)}`)}</text>
      {/if}

      {#if !phone}
        {#each panels as panel}
          <g data-control-seq={panel.seq} data-control-state={shown(panel.seq) ? panel.state : 'waiting'} data-control-codes={shown(panel.seq) ? panel.codes : 'unknown'} data-answered-sample={panel.answered}>
            <rect x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 30 : 370} y="186" width="320" height="160" rx="10" fill={current(panel.seq) ? 'var(--accent-soft)' : 'var(--bg)'} stroke={current(panel.seq) ? 'var(--accent)' : 'var(--line)'} stroke-width={current(panel.seq) ? 2 : 1} />
            <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 48 : 388} y="208" class="small strong">seq={panel.seq} · INPUT {panel.input} → answers {panel.answer}</text>
            {#if shown(panel.seq)}
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 48 : 388} y="234" class="tag">{t("answer start = previous frame's start", '回答起点 = 被回答帧的起点')}</text>
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 48 : 388} y="256" class="code">{panel.seq} × {fmt(MRT3_SAMPLES_PER_CHANNEL)} − {fmt(MRT3_SAMPLES_PER_CHANNEL)} = {fmt(panel.answered)}</text>
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 48 : 388} y="282" class="code">{fmt(MRT3_CONTROL_UPDATE_SAMPLE)} ≤ {fmt(panel.answered)}? {panel.comparison}</text>
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 48 : 388} y="308" class="small strong">{t('output = values used to make sound', 'output = 用来变成声音的值')}</text>
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 48 : 388} y="332" class="small strong">{panel.state === 'wait' ? t('without update = with update · update waits', '无更新 = 有更新 · 更新等待') : t('without update ≠ with update · update applies', '无更新 ≠ 有更新 · 更新生效')}</text>
            {:else}
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 48 : 388} y="266" class="tag">{t('waiting for this call', '等待这次调用')}</text>
            {/if}
          </g>
        {/each}
        {#if phase >= 3}
          <g data-control-result="seq5">
            <text x="360" y="382" text-anchor="middle" class="small strong">{t('seq=4 answers A3 first · the update applies from seq=5 to A4', 'seq=4 先回答 A3 · 更新从 seq=5 开始对 A4 生效')}</text>
            <text x="360" y="410" text-anchor="middle" class="small strong">{t('The role changes. What else in the stream must stay unchanged?', 'role 改变了。流里的哪些旧状态必须保持不变？')}</text>
          </g>
        {/if}
        <text x="360" y="454" text-anchor="middle" class="footnote">{t('Public test: seq 1–4 same · seq 5 different · other settings change too', '公开测试：seq 1–4 相同 · seq 5 不同 · 其他设置也改变')}</text>
        <text x="360" y="470" text-anchor="middle" class="footnote">{t('No role-only claim · source-derived animation · no Python test, model or GPU run', '不归因于 role 单字段 · 按源码推演 · 未运行 Python 测试、模型或 GPU')}</text>
      {:else}
        {#each panels as panel}
          <g data-control-seq={panel.seq} data-control-state={shown(panel.seq) ? panel.state : 'waiting'} data-control-codes={shown(panel.seq) ? panel.codes : 'unknown'} data-answered-sample={panel.answered}>
            <rect x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 8 : 164} y="158" width="148" height="104" rx="8" fill={current(panel.seq) ? 'var(--accent-soft)' : 'var(--bg)'} stroke={current(panel.seq) ? 'var(--accent)' : 'var(--line)'} stroke-width={current(panel.seq) ? 2 : 1} />
            <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 16 : 172} y="174" class="tag strong">seq={panel.seq} · {panel.input}→{panel.answer}</text>
            {#if shown(panel.seq)}
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 16 : 172} y="191" class="tag">{panel.seq}×{fmt(MRT3_SAMPLES_PER_CHANNEL)}−{fmt(MRT3_SAMPLES_PER_CHANNEL)}={fmt(panel.answered)}</text>
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 16 : 172} y="207" class="tag">{fmt(MRT3_CONTROL_UPDATE_SAMPLE)}≤{fmt(panel.answered)}? {panel.comparison}</text>
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 16 : 172} y="224" class="tag strong">{t('output = values for sound', 'output = 变成声音的值')}</text>
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 16 : 172} y="240" class="tag strong">{panel.state === 'wait' ? t('no update = update', '无更新 = 有更新') : t('no update ≠ update', '无更新 ≠ 有更新')}</text>
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 16 : 172} y="253" class="tag strong">{panel.state === 'wait' ? t('update waits', '更新等待') : t('update applies', '更新生效')}</text>
            {:else}
              <text x={panel.seq === MRT3_CONTROL_UPDATE_SEQ ? 16 : 172} y="211" class="tag">{t('waiting', '等待')}</text>
            {/if}
          </g>
        {/each}
        {#if phase >= 3}
          <g data-control-result="seq5">
            <text x="160" y="278" text-anchor="middle" class="small strong">{t('seq=4 → A3 first · seq=5 → A4 with update', 'seq=4 先答 A3 · seq=5 用更新答 A4')}</text>
            <text x="160" y="296" text-anchor="middle" class="small strong">{t('Role changes. Which old stream state stays?', 'role 变了。哪些旧流状态不变？')}</text>
            <text x="160" y="313" text-anchor="middle" class="tag">{t('seq 1–4: = · seq 5: ≠ · other settings too', 'seq 1–4：= · seq 5：≠ · 其他设置也变')}</text>
          </g>
        {/if}
        <text x="160" y="326" text-anchor="middle" class="footnote">{t('public control test · source-derived · not run', '公开控制测试 · 按源码推演 · 未运行')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .tag { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .code { font-size: 10.5px; }
    .tag { font-size: 10.5px; }
    .footnote { font-size: 10.5px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
  }
</style>
