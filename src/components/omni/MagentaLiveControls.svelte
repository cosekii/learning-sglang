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
    MRT3_CONTROL_SEQ5_ANSWERED_SAMPLE, MRT3_CONTROL_STYLE_TOKEN,
    MRT3_CONTROL_STYLE_TOKEN_COUNT, MRT3_CONTROL_DEFAULT_SEED, MRT3_CONTROL_SEED,
    MRT3_CONTROL_NEXT_FRAME_INDEX, MRT3_CONTROL_AFTER_FRAME_INDEX,
    MRT3_GUIDANCE_ANSWER_SEQ, MRT3_GUIDANCE_ANSWER_INPUT,
    MRT3_STYLE_GUIDANCE_SCALE, MRT3_AUDIO_GUIDANCE_SCALE, MRT3_ROLE_GUIDANCE_SCALE,
    MRT3_STYLE_GUIDANCE_MIN, MRT3_AUDIO_GUIDANCE_MIN, MRT3_ROLE_GUIDANCE_MIN,
    MRT3_STYLE_GUIDANCE_STEP, MRT3_AUDIO_GUIDANCE_STEP, MRT3_ROLE_GUIDANCE_STEP,
    MRT3_STYLE_GUIDANCE_TOKEN, MRT3_AUDIO_GUIDANCE_TOKEN, MRT3_ROLE_GUIDANCE_TOKEN,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: "The drums update waits for A3's answer. It takes effect on the next answer, A4.",
    captionZh: '鼓声更新先等 A3 的回答。它在下一次回答 A4 时生效。',
  }, {
    caption: `The update replaces the controls, not the stream's history. A4 uses new controls, A3's saved model values, and next frame number ${MRT3_CONTROL_NEXT_FRAME_INDEX}.`,
    captionZh: `更新替换控制，不清空流的历史。A4 用新控制、A3 保存的模型值和帧号 ${MRT3_CONTROL_NEXT_FRAME_INDEX}。`,
  }, {
    caption: `Three strength values set each input's influence on A${MRT3_GUIDANCE_ANSWER_INPUT}. They become guidance tokens ${MRT3_STYLE_GUIDANCE_TOKEN}, ${MRT3_AUDIO_GUIDANCE_TOKEN}, and ${MRT3_ROLE_GUIDANCE_TOKEN}; A4's history continues.`,
    captionZh: `三个强度值控制 A${MRT3_GUIDANCE_ANSWER_INPUT} 的输入。它们变成 ${MRT3_STYLE_GUIDANCE_TOKEN}、${MRT3_AUDIO_GUIDANCE_TOKEN}、${MRT3_ROLE_GUIDANCE_TOKEN}，A4 历史继续。`,
  }];
  const guidancePanels = [{
    kind: 'style', name: 'STYLE', nameZh: '风格', scale: MRT3_STYLE_GUIDANCE_SCALE,
    min: MRT3_STYLE_GUIDANCE_MIN, step: MRT3_STYLE_GUIDANCE_STEP,
    token: MRT3_STYLE_GUIDANCE_TOKEN, reveal: 1,
    source: `12 values, all ${MRT3_CONTROL_STYLE_TOKEN}`, sourceZh: `12 个值，都是 ${MRT3_CONTROL_STYLE_TOKEN}`,
  }, {
    kind: 'audio', name: 'INPUT AUDIO', nameZh: '输入音频', scale: MRT3_AUDIO_GUIDANCE_SCALE,
    min: MRT3_AUDIO_GUIDANCE_MIN, step: MRT3_AUDIO_GUIDANCE_STEP,
    token: MRT3_AUDIO_GUIDANCE_TOKEN, reveal: 2,
    source: `input A${MRT3_GUIDANCE_ANSWER_SEQ}`, sourceZh: `输入 A${MRT3_GUIDANCE_ANSWER_SEQ}`,
  }, {
    kind: 'drums', name: 'DRUMS', nameZh: '鼓声', scale: MRT3_ROLE_GUIDANCE_SCALE,
    min: MRT3_ROLE_GUIDANCE_MIN, step: MRT3_ROLE_GUIDANCE_STEP,
    token: MRT3_ROLE_GUIDANCE_TOKEN, reveal: 3,
    source: `role ${MRT3_CONTROL_ROLE}`, sourceZh: `role ${MRT3_CONTROL_ROLE}`,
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

  const PHASE_COUNTS = [4, 4, 5], PHASE_MS = 1800, REST_MS = 2400;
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
  const W = $derived(phone ? 320 : 720);
  const H = $derived(phone ? 330 : 480);
  const panelPhase = (seq: number) => seq - MRT3_CONTROL_UPDATE_SEQ + 1;
  const shown = (seq: number) => phase >= panelPhase(seq);
  const current = (seq: number) => phase === panelPhase(seq);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-update-sample={MRT3_CONTROL_UPDATE_SAMPLE} data-role={MRT3_CONTROL_ROLE}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 238 : 640} y={phone ? 14 : 16} label={t('loops', '循环')} />{/if}
      {#if step === 0}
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
      {:else if step === 1}
      <text x={phone ? 14 : 30} y={phone ? 18 : 28} class="title">{t(phone ? 'NEW CONTROLS' : 'NEW CONTROLS, SAME STREAM HISTORY', phone ? '新控制 · 历史不变' : '新控制，流的历史不变')}</text>
      <text x={phone ? 14 : 30} y={phone ? 42 : 58} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 42 : 58} class="small">{t('previous_tokens = saved model values · not sound', 'previous_tokens = 保存的模型值 · 不是声音')}</text>
      <text x={phone ? 14 : 30} y={phone ? 62 : 80} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 62 : 80} class="small">{t(phone ? 'frame_index = next frame # · from 0' : 'frame_index = next frame number · count from 0', phone ? 'frame_index = 下一帧编号 · 从 0 数' : 'frame_index = 下一帧的编号 · 从 0 开始数')}</text>

      {#if !phone}
        <g data-step2-controls data-applied={phase >= 1 ? 'yes' : 'no'}>
          <rect x="30" y="96" width="660" height="96" rx="10" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
          <text x="48" y="116" class="small strong">{t('STREAM A · CONTROLS', '流 A · 控制')}</text>
          <text x="672" y="116" text-anchor="end" class="tag">{t('configure = write controls into this stream', 'configure = 把控制写入这条流')}</text>
          <text x="48" y="140" class="code">{t('before', '前')}: role — · style — · seed {MRT3_CONTROL_DEFAULT_SEED}</text>
          {#if phase >= 1}
            <text x="48" y="164" class="code">{t('after', '后')}: role {MRT3_CONTROL_ROLE} · {t(`style = ${MRT3_CONTROL_STYLE_TOKEN_COUNT} values, all ${MRT3_CONTROL_STYLE_TOKEN}`, `style = ${MRT3_CONTROL_STYLE_TOKEN_COUNT} 个值，都是 ${MRT3_CONTROL_STYLE_TOKEN}`)} · seed {fmt(MRT3_CONTROL_SEED)}</text>
          {:else}
            <text x="48" y="164" class="code">{t('after', '后')}: {t('waiting for seq=5', '等待 seq=5')}</text>
          {/if}
          <text x="48" y="184" class="tag">{t('— = none · style = music-guiding numbers · seed = random-choice start', '— = 未选 · style = 引导音乐的数字 · seed = 随机选择的起点')}</text>
        </g>
        <g data-step2-history data-previous={phase >= 3 ? 'A4' : 'A3'} data-frame={phase >= 3 ? MRT3_CONTROL_AFTER_FRAME_INDEX : MRT3_CONTROL_NEXT_FRAME_INDEX}>
          <rect x="30" y="206" width="320" height="136" rx="10" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
          <text x="48" y="228" class="small strong">{t('HISTORY = earlier work the next answer reads', '历史 = 下一份回答读取的早前工作')}</text>
          <text x="48" y="252" class="code">after seq=4: previous_tokens = A3</text>
          <text x="48" y="276" class="code">frame_index = {MRT3_CONTROL_NEXT_FRAME_INDEX} · {t('configure keeps both', 'configure 保留两者')}</text>
          {#if phase >= 2}<text x="48" y="300" class="small strong">{t(`seq=5: A4 reads A3 + frame ${MRT3_CONTROL_NEXT_FRAME_INDEX}`, `seq=5：A4 读取 A3 和帧 ${MRT3_CONTROL_NEXT_FRAME_INDEX}`)}</text>{/if}
          {#if phase >= 3}<text x="48" y="324" class="code">after seq=5: tokens A4 · frame_index = {MRT3_CONTROL_AFTER_FRAME_INDEX}</text>{/if}
        </g>
        <g data-step2-sound data-delivery="sent">
          <rect x="370" y="206" width="320" height="136" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="388" y="228" class="small strong">{t('ALREADY SENT · A3 SOUND', 'A3 声音 · 已发出')}</text>
          <text x="388" y="252" class="small">{t('A3 answer audio = sound values with the app', 'A3 回答音频 = 已发给 app 的声音值')}</text>
          <text x="388" y="276" class="small">{t("not A3's saved model tokens", '不是 A3 保存的模型 tokens')}</text>
          <text x="388" y="300" class="tag">{t('sent before seq=5 · not rewritten', 'seq=5 前已发出 · 不会被改写')}</text>
        </g>
        {#if phase >= 2}
          <g data-step2-result="a4">
            <text x="360" y="370" text-anchor="middle" class="small strong">{t('seq=5 · INPUT A5 + new controls + A3 history → A4', 'seq=5 · 输入 A5 + 新控制 + A3 历史 → A4')}</text>
          </g>
        {/if}
        {#if phase >= 3}
          <text x="360" y="398" text-anchor="middle" class="small strong">{t('A4 becomes history · A3 sound stays sent', 'A4 成为历史 · A3 声音保持已发出')}</text>
          <text x="360" y="426" text-anchor="middle" class="small strong">{t('How much should role, style, and input audio change A5?', 'role、style 和输入音频对 A5 的影响各有多强？')}</text>
        {/if}
        <text x="360" y="454" text-anchor="middle" class="footnote">{t('Public control example · configure preserves A3 history before A4', '公开控制示例 · configure 在 A4 前保留 A3 历史')}</text>
        <text x="360" y="470" text-anchor="middle" class="footnote">{t('Source-derived state changes · no Python test, model or GPU run', '按源码推演状态变化 · 未运行 Python 测试、模型或 GPU')}</text>
      {:else}
        <g data-step2-controls data-applied={phase >= 1 ? 'yes' : 'no'}>
          <rect x="8" y="74" width="304" height="82" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
          <text x="16" y="91" class="tag strong">{t('STREAM A · configure = write controls', '流 A · configure = 写入控制')}</text>
          <text x="16" y="109" class="tag">{t('before', '前')}: role — · style — · seed {MRT3_CONTROL_DEFAULT_SEED}</text>
          {#if phase >= 1}
            <text x="16" y="127" class="tag">{t('after', '后')}: role {MRT3_CONTROL_ROLE} · {t(`style = ${MRT3_CONTROL_STYLE_TOKEN_COUNT} values, all ${MRT3_CONTROL_STYLE_TOKEN}`, `style = ${MRT3_CONTROL_STYLE_TOKEN_COUNT} 个值，都是 ${MRT3_CONTROL_STYLE_TOKEN}`)} · seed {fmt(MRT3_CONTROL_SEED)}</text>
          {:else}
            <text x="16" y="127" class="tag">{t('after', '后')}: {t('waiting for seq=5', '等待 seq=5')}</text>
          {/if}
          <text x="16" y="145" class="tag">{t('— = none · style = music data · seed = random start', '— = 未选 · style = 音乐数据 · seed = 随机起点')}</text>
        </g>
        <g data-step2-history data-previous={phase >= 3 ? 'A4' : 'A3'} data-frame={phase >= 3 ? MRT3_CONTROL_AFTER_FRAME_INDEX : MRT3_CONTROL_NEXT_FRAME_INDEX}>
          <rect x="8" y="164" width="148" height="88" rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
          <text x="16" y="181" class="tag strong">{t('HISTORY = old model work', '历史 = 早前模型工作')}</text>
          <text x="16" y="199" class="tag">after seq=4: tokens=A3</text>
          <text x="16" y="216" class="tag">frame_index={MRT3_CONTROL_NEXT_FRAME_INDEX} · {t('kept', '保留')}</text>
          {#if phase >= 2}<text x="16" y="233" class="tag strong">{t('seq=5: A4 reads both', 'seq=5：A4 读取两者')}</text>{/if}
          {#if phase >= 3}<text x="16" y="248" class="tag">after seq=5: A4 · {MRT3_CONTROL_AFTER_FRAME_INDEX}</text>{/if}
        </g>
        <g data-step2-sound data-delivery="sent">
          <rect x="164" y="164" width="148" height="88" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="172" y="181" class="tag strong">{t('A3 SOUND · SENT', 'A3 声音 · 已发出')}</text>
          <text x="172" y="199" class="tag">{t('sound values with app', '已发给 app 的声音值')}</text>
          <text x="172" y="216" class="tag">{t('not model tokens', '不是模型 tokens')}</text>
          <text x="172" y="233" class="tag">{t('sent · not rewritten', '已发出 · 不改写')}</text>
        </g>
        {#if phase >= 2}
          <g data-step2-result="a4">
            <text x="160" y="270" text-anchor="middle" class="small strong">{t('A5 + new controls + A3 history → A4', 'A5 + 新控制 + A3 历史 → A4')}</text>
          </g>
        {/if}
        {#if phase >= 3}
          <text x="160" y="288" text-anchor="middle" class="small strong">{t('A4 → history · A3 sound stays sent', 'A4 → 历史 · A3 声音保持已发出')}</text>
          <text x="160" y="306" text-anchor="middle" class="small strong">{t('How much should role, style + input change A5?', 'role、style 和输入对 A5 的影响有多强？')}</text>
        {/if}
        <text x="160" y="326" text-anchor="middle" class="footnote">{t('source-derived state changes · not run', '按源码推演状态变化 · 未运行')}</text>
      {/if}
      {:else}
      <text x={phone ? 14 : 30} y={phone ? 18 : 28} class="title">{t(phone ? 'GUIDANCE → TOKENS' : 'STRENGTH VALUES BECOME GUIDANCE TOKENS', phone ? '强度值 → 数字标签' : '三个强度值变成三个数字标签')}</text>
      <text x={phone ? 14 : 30} y={phone ? 42 : 58} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 42 : 58} class="small">{t(phone ? 'strength value = influence of one input' : 'strength value = how strongly one input guides the answer', phone ? '强度值 = 一个输入的影响强度' : '强度值 = 一个输入对回答的影响强度')}</text>
      <text x={phone ? 14 : 30} y={phone ? 62 : 80} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 62 : 80} class="small">{t(phone ? 'guidance token = whole-number strength level' : 'guidance token = whole-number label for one strength level', phone ? '数字标签 = 某一档强度的整数编号' : '数字标签 = 某一档强度的整数编号')}</text>

      {#if !phone}
        {#each guidancePanels as panel, i}
          {@const x = 30 + i * 225}
          {@const ready = phase >= panel.reveal}
          <g data-guidance-kind={panel.kind} data-guidance-token={ready ? panel.token : 'waiting'}>
            <rect x={x} y="104" width="210" height="170" rx="10" fill={ready ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === panel.reveal ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === panel.reveal ? 2 : 1} />
            <text x={x + 12} y="126" class="small strong">{t(panel.name, panel.nameZh)}</text>
            <text x={x + 12} y="152" class="tag">{t(panel.source, panel.sourceZh)}</text>
            <text x={x + 12} y="178" class="small">strength value = {panel.scale.toFixed(1)}</text>
            {#if ready}
              <text x={x + 12} y="204" class="code">({panel.scale.toFixed(1)} {panel.min < 0 ? '+' : '−'} {Math.abs(panel.min)}) ÷ {panel.step.toFixed(1)} = {panel.token}</text>
              <text x={x + 12} y="230" class="small strong">guidance token = {panel.token}</text>
            {:else}
              <text x={x + 12} y="204" class="code">level: waiting</text>
              <text x={x + 12} y="230" class="small strong">guidance token: ?</text>
            {/if}
            <text x={x + 12} y="254" class="tag">level start {panel.min} · level step {panel.step.toFixed(1)}</text>
          </g>
        {/each}
        {#if phase >= 4}
          <g data-step3-result="a5">
            <text x="360" y="302" text-anchor="middle" class="small strong">style values, role, A{MRT3_GUIDANCE_ANSWER_SEQ}, guidance tokens {MRT3_STYLE_GUIDANCE_TOKEN}, {MRT3_AUDIO_GUIDANCE_TOKEN}, {MRT3_ROLE_GUIDANCE_TOKEN} → model inputs</text>
            <text x="360" y="330" text-anchor="middle" class="small strong">seq={MRT3_GUIDANCE_ANSWER_SEQ} · INPUT A{MRT3_GUIDANCE_ANSWER_SEQ} → answers A{MRT3_GUIDANCE_ANSWER_INPUT} · those inputs + A4 history</text>
            <text x="360" y="360" text-anchor="middle" class="small strong">{t('New controls shape future answers.', '新控制影响未来的回答。')}</text>
            <text x="360" y="388" text-anchor="middle" class="small strong">{t("Sent sound and each stream's own history stay with that stream.", '已发出的声音和每条流自己的历史仍属于各自的流。')}</text>
          </g>
        {/if}
        <text x="360" y="454" text-anchor="middle" class="footnote">{t('Guidance tokens are not style values or audio codes · strength is not loudness or probability', 'guidance tokens 不是 style 值或 audio codes · 强度不是响度或概率')}</text>
        <text x="360" y="470" text-anchor="middle" class="footnote">{t('Public defaults · source-derived continuation · no A/B model or GPU run', '公开默认值 · 按源码推演续例 · 未做 A/B 模型或 GPU 运行')}</text>
      {:else}
        {#each guidancePanels as panel, i}
          {@const x = 8 + i * 105}
          {@const ready = phase >= panel.reveal}
          <g data-guidance-kind={panel.kind} data-guidance-token={ready ? panel.token : 'waiting'}>
            <rect x={x} y="100" width="94" height="156" rx="7" fill={ready ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === panel.reveal ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === panel.reveal ? 2 : 1} />
            <text x={x + 6} y="120" class="tag strong">{t(panel.name, panel.nameZh)}</text>
            {#if panel.kind === 'style'}
              <text x={x + 6} y="138" class="tag">{MRT3_CONTROL_STYLE_TOKEN_COUNT} values</text>
              <text x={x + 6} y="152" class="tag">all {MRT3_CONTROL_STYLE_TOKEN}</text>
            {:else}
              <text x={x + 6} y="138" class="tag">{t(panel.source, panel.sourceZh)}</text>
            {/if}
            <text x={x + 6} y="166" class="tag">strength={panel.scale.toFixed(1)}</text>
            {#if ready}
              <text x={x + 6} y="184" class="tag">({panel.scale.toFixed(1)}{panel.min < 0 ? '+' : '−'}{Math.abs(panel.min)})÷{panel.step.toFixed(1).replace('0.', '.')}={panel.token}</text>
              <text x={x + 6} y="202" class="tag strong">token={panel.token}</text>
            {:else}
              <text x={x + 6} y="184" class="tag">level: waiting</text>
              <text x={x + 6} y="202" class="tag strong">token: ?</text>
            {/if}
            <text x={x + 6} y="220" class="tag">start {panel.min}</text>
            <text x={x + 6} y="238" class="tag">level step {panel.step.toFixed(1).replace('0.', '.')}</text>
          </g>
        {/each}
        {#if phase >= 4}
          <g data-step3-result="a5">
            <text x="160" y="270" text-anchor="middle" class="small strong">tokens {MRT3_STYLE_GUIDANCE_TOKEN}, {MRT3_AUDIO_GUIDANCE_TOKEN}, {MRT3_ROLE_GUIDANCE_TOKEN} → model inputs</text>
            <text x="160" y="288" text-anchor="middle" class="small strong">seq={MRT3_GUIDANCE_ANSWER_SEQ} answers A{MRT3_GUIDANCE_ANSWER_INPUT} · A4 history continues</text>
            <text x="160" y="306" text-anchor="middle" class="small strong">{t('future answers change · old sound + own history stay', '未来回答改变 · 旧声音和各自历史保留')}</text>
          </g>
        {/if}
        <text x="160" y="326" text-anchor="middle" class="footnote">{t('guidance ≠ style/audio codes · not loudness · not run', 'guidance ≠ style/audio codes · 不是响度 · 未运行')}</text>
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
