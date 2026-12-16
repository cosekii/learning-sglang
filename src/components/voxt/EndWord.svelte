<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_END_WORD_PAUSE_MS,
    VOXT_END_WORD_PRESETS,
    VOXT_END_WORD_DEMO,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Say the chosen word last, then pause. The recording stops as if you pressed Stop.',
    captionZh: '把选好的词放在最后说，然后停一下。录音就像按了停止键一样结束。',
  }, {
    caption: 'Only the last word counts, with a space or punctuation before it. Inside a longer word, it is not the end word.',
    captionZh: '只有最后单独出现的词才算，它前面要有空格或标点。夹在更长的词里就不算。',
  }, {
    caption: 'The word alone does not stop it. The live text must stay the same for one second.',
    captionZh: '只说一次还不够。实时文字要保持一秒不变，才会停。',
  }, {
    caption: 'Streaming drops the word from result and Retry; batch hides the setting and keeps it. What icon sits in the menu bar while a session runs?',
    captionZh: '实时结果和重试去掉结束词；停止后才读的模型藏设置、留着。录音时菜单栏上是什么图标？',
  }];
  const ariaLabels = [{
    en: 'The picture sets the Transcribe shortcut row End with a word from Off to over. The same recorded line hello world over has two endings: pressing Stop ends the recording, and saying over last then pausing one second also ends it. Both drop the end word, so both results are hello world; only the way you stop differs.',
    zh: '画面把转录快捷键里的「说结束词停止」从「关」设成 over。同一句 hello world over 有两种结束方式：按停止键结束录音；把 over 说在最后再停一秒，也会结束。两条路都会去掉结束词，结果都是 hello world，区别只在怎么停。',
  }, {
    en: 'Five example lines move to a verdict: hello world over and Hello world, Over. stop, while pushover, over and out, and the Chinese line wo zhun bei hao le do not, because the word is inside another word, not last, or not separated.',
    zh: '五行例子依次得到判定：hello world over 和 Hello world, Over. 会停；pushover、over and out 和「我准备好了」都不停，因为词夹在更长的词里、不在最后，或者前面没有分开。',
  }, {
    en: 'A live-text line changes over time: hello world over starts a one-second wait; the same text after half a second is still waiting; a new line hello world over there clears the wait; hello world over again restarts it; after a full second the recording stops.',
    zh: '一条实时文字按时间变化：hello world over 开始一秒等待；半秒后文字没变，还在等；新的一句 hello world over there 把等待清掉；再回到 hello world over 重新开始；满一秒后录音停止。',
  }, {
    en: 'The picture compares two models: a streaming one drops the end word and the punctuation before it from the result and from Retry; a model that reads only after the stop has no live text, so the setting is hidden and a real over at the end stays in the text.',
    zh: '画面比较两种模型：流式的会把结束词和它前面的标点从结果和重试里去掉；只在停止后才读的模型没有实时文字，所以设置不显示，结尾真实的 over 会留在文字里。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? (step === 3 ? 360 : 300) : 720);
  const H = $derived((phone ? [820, 800, 820, 330] : [560, 580, 540, 540])[step]);

  const PHASE_COUNTS = [5, 6, 7, 6];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    const count = PHASE_COUNTS[s];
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

  const presets = VOXT_END_WORD_PRESETS.join(' · ');
  const ruleRows = [
    { text: 'hello world over', verdict: 'stops', out: 'hello world', note: 'the word is last' },
    { text: 'Hello world, Over.', verdict: 'stops', out: 'Hello world', note: 'case ignored · the comma goes too' },
    { text: 'pushover', verdict: 'no', out: 'pushover', note: 'inside a longer word' },
    { text: 'over and out', verdict: 'no', out: 'over and out', note: 'not the last word' },
    { text: '我准备好了', verdict: 'no', out: '我准备好了', note: 'no space or punctuation before 好了' },
  ];
  const liveLines = [
    { text: 'hello world over', tag: 'armed' },
    { text: 'hello world over', tag: 'armed · 0.5 s' },
    { text: 'hello world over there', tag: 'cleared' },
    { text: 'hello world over', tag: 'armed again' },
    { text: 'hello world over', tag: '1 s → stop' },
    { text: '—', tag: 'stopped' },
  ];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('STOP BY SAYING A WORD', '说一句就停')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the chosen word, said last', '选好的词，说在最后')}</text>
        {#if !phone}
          <rect x="20" y="84" width="680" height="120" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="110" class="label">{t('TRANSCRIBE → SHORTCUTS', '转录 → 快捷键')}</text>
          <text x="36" y="140" class="detail">{t('End with a word', '说结束词停止')}</text>
          <rect x="210" y="120" width="150" height="30" rx="8" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="224" y="140" class="mono">{phase >= 1 ? VOXT_END_WORD_DEMO : t('Off', '关')}</text>
          <text x="380" y="140" class="detail muted">{presets} · {t('Custom…', '自定义…')}</text>
          <text x="36" y="176" class="detail muted">{t('works only with models that show text as you speak', '只对边说话边出字的模型有效')}</text>

          <rect x="20" y="224" width="330" height="230" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="250" class="label">{t('PRESS STOP', '按停止键')}</text>
          <text x="36" y="284" class="detail">{t('you say', '你说')}</text>
          <text x="36" y="306" class="mono">{phase >= 2 ? 'hello world over' : '—'}</text>
          <text x="36" y="342" class="detail">{t('the result', '结果')}</text>
          <text x="36" y="366" class="result">{phase >= 4 ? 'hello world' : '—'}</text>

          <rect x="370" y="224" width="330" height="230" rx="12" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.2} />
          <text x="386" y="250" class="label">{t('SAY over, PAUSE 1 s', '说 over，停 1 秒')}</text>
          <text x="386" y="284" class="detail">{t('you say', '你说')}</text>
          <text x="386" y="306" class="mono">{phase >= 2 ? 'hello world over' : '—'}</text>
          <text x="386" y="342" class="detail">{t('the result', '结果')}</text>
          <text x="386" y="366" class="result accentText">{phase >= 4 ? 'hello world' : '—'}</text>
          {#if phase >= 3}
            <rect x="386" y="386" width="200" height="8" rx="4" fill="var(--line)" />
            <rect x="386" y="386" width={phase >= 4 ? 200 : 100} height="8" rx="4" fill="var(--accent)" />
            <text x="596" y="394" class="detail muted">{VOXT_END_WORD_PAUSE_MS / 1000} s</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Both drop the word; one path uses a key, the other waits 1 s.', '两条路都去词；一条按一下键，另一条等 1 秒。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: feature_endword.go:25; settings/features.go:46-49.', '出处：feature_endword.go:25；settings/features.go:46-49。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="150" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="88" class="label">{t('TRANSCRIBE → SHORTCUTS', '转录 → 快捷键')}</text>
          <text x="30" y="114" class="detail">{t('End with a word', '说结束词停止')}</text>
          <rect x="30" y="124" width="130" height="28" rx="8" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="42" y="143" class="mono">{phase >= 1 ? VOXT_END_WORD_DEMO : t('Off', '关')}</text>
          <text x="30" y="174" class="detail muted">{presets}</text>
          <text x="30" y="198" class="detail muted">{t('live models only', '只对实时模型有效')}</text>

          <rect x="15" y="230" width="270" height="220" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="254" class="label">{t('PRESS STOP', '按停止键')}</text>
          <text x="30" y="284" class="mono">{phase >= 2 ? 'hello world over' : '—'}</text>
          <text x="30" y="312" class="detail">{t('result', '结果')}</text>
          <text x="30" y="338" class="result">{phase >= 4 ? 'hello world' : '—'}</text>
          <line x1="30" y1="356" x2="270" y2="356" stroke="var(--line)" />
          <text x="30" y="382" class="label accentText">{t('SAY over, PAUSE 1 s', '说 over，停 1 秒')}</text>
          <text x="30" y="408" class="detail">{t('result', '结果')}</text>
          <text x="30" y="432" class="result accentText">{phase >= 4 ? 'hello world' : '—'}</text>

          <rect x="15" y="466" width="270" height="180" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="490" class="label">{t('TWO WAYS TO STOP', '两种停法')}</text>
          <text x="30" y="516" class="detail">{t('press Stop: a key', '按停止键：要按键')}</text>
          <text x="30" y="540" class="detail">{t('say it last: no key', '说在最后：不用按键')}</text>
          <text x="30" y="572" class="detail muted">{t('same line, same result', '同一句，结果一样')}</text>
          <rect x="30" y="590" width="180" height="8" rx="4" fill="var(--line)" />
          <rect x="30" y="590" width={phase >= 4 ? 180 : 90} height="8" rx="4" fill="var(--accent)" />
          <text x="220" y="598" class="detail muted">{VOXT_END_WORD_PAUSE_MS / 1000} s</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Same line, same text.', '同一句，一样的文字。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: feature_endword.go:25.', '出处：feature_endword.go:25。')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ONLY AT THE VERY END', '只在最后才算')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('a space or punctuation before it · case ignored', '前面要有空格或标点 · 不分大小写')}</text>
        {#if !phone}
          {#each ruleRows as r, i}
            {@const done = phase >= i + 1}
            <rect x="20" y={84 + i * 74} width="680" height="64" rx="10" fill="var(--bg)" stroke={done && r.verdict === 'stops' ? 'var(--accent)' : 'var(--line)'} />
            <text x="36" y={108 + i * 74} class="mono">{done ? r.text : '—'}</text>
            <text x="36" y={130 + i * 74} class="detail muted">{done ? r.note : ''}</text>
            <rect x="430" y={102 + i * 74} width="86" height="26" rx="7" fill={done && r.verdict === 'stops' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={done && r.verdict === 'stops' ? 'var(--accent)' : 'var(--muted)'} />
            <text x="473" y={119 + i * 74} text-anchor="middle" class={done && r.verdict === 'stops' ? 'verdict accentText' : 'verdict'}>{done ? (r.verdict === 'stops' ? t('stops', '会停') : t('no', '不停')) : '…'}</text>
            <text x="534" y={119 + i * 74} class="detail">{done && r.verdict === 'stops' ? `→ ${r.out}` : ''}</text>
          {/each}
          <text x={W / 2} y={H - 32} text-anchor="middle" class="footnote">{t('The word must be the last thing, alone; trailing punctuation is dropped with it.', '词必须是最后单独的一个；后面的标点跟它一起丢掉。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: endword.go:48-63; endword_test.go:17-43.', '出处：endword.go:48-63；endword_test.go:17-43。')}</text>
        {:else}
          {#each ruleRows as r, i}
            {@const done = phase >= i + 1}
            <rect x="15" y={64 + i * 96} width="270" height="84" rx="10" fill="var(--bg)" stroke={done && r.verdict === 'stops' ? 'var(--accent)' : 'var(--line)'} />
            <text x="30" y={88 + i * 96} class="mono">{done ? r.text : '—'}</text>
            <text x="30" y={110 + i * 96} class="detail muted">{done ? r.note : ''}</text>
            <text x="30" y={134 + i * 96} class={done && r.verdict === 'stops' ? 'verdict accentText' : 'verdict'}>{done ? (r.verdict === 'stops' ? `${t('stops', '会停')} → ${r.out}` : t('no', '不停')) : '…'}</text>
          {/each}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Last and alone.', '最后单独出现。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: endword.go:48-63.', '出处：endword.go:48-63。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ONE SECOND UNCHANGED', '一秒不变才停')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('measured by live text, not by silence', '看实时文字，不看安静')}</text>
        {#if !phone}
          {@const cur2 = liveLines[Math.min(phase, liveLines.length - 1)]}
          <rect x="20" y="84" width="680" height="110" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="110" class="label">{t('LIVE TEXT SO FAR', '到目前为止的实时文字')}</text>
          <text x="36" y="146" class="result">{phase >= 5 ? '—' : cur2.text}</text>
          <text x="36" y="174" class="detail accentText">{cur2.tag}</text>

          <line x1="60" y1="270" x2="660" y2="270" stroke="var(--line)" stroke-width="2" />
          <line x1="60" y1="254" x2="60" y2="286" stroke="var(--muted)" stroke-width="2" />
          <line x1="235" y1="254" x2="235" y2="286" stroke="var(--muted)" stroke-width="2" />
          <line x1="410" y1="254" x2="410" y2="286" stroke="var(--muted)" stroke-width="2" />
          <line x1="660" y1="254" x2="660" y2="286" stroke="var(--muted)" stroke-width="2" />
          <text x="60" y="304" text-anchor="middle" class="detail muted">0 s</text>
          <text x="235" y="304" text-anchor="middle" class="detail muted">0.7 s</text>
          <text x="410" y="304" text-anchor="middle" class="detail muted">1.3 s</text>
          <text x="660" y="304" text-anchor="middle" class="detail muted">2.3 s</text>

          {#if phase >= 1}
            <rect x="60" y="320" width="175" height="28" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="147" y="339" text-anchor="middle" class="detail">hello world over</text>
          {/if}
          {#if phase >= 2}
            <rect x="235" y="320" width="175" height="28" rx="7" fill="var(--bg)" stroke="var(--eos)" />
            <text x="322" y="339" text-anchor="middle" class="detail">…over there</text>
            <text x="322" y="364" text-anchor="middle" class="detail muted">{t('wait cleared', '等待清掉')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="410" y="320" width="250" height="28" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="535" y="339" text-anchor="middle" class="detail">hello world over</text>
          {/if}
          {#if phase >= 4}
            <line x1="410" y1="392" x2="660" y2="392" stroke="var(--accent)" stroke-width="2" />
            <line x1="410" y1="384" x2="410" y2="400" stroke="var(--accent)" stroke-width="2" />
            <line x1="660" y1="384" x2="660" y2="400" stroke="var(--accent)" stroke-width="2" />
            <text x="535" y="412" text-anchor="middle" class="detail accentText">{VOXT_END_WORD_PAUSE_MS / 1000} s unchanged</text>
          {/if}
          {#if phase >= 5}
            <line x1="660" y1="240" x2="660" y2="240" stroke="var(--accent)" />
            <text x="690" y="266" text-anchor="middle" class="verdict accentText">STOP</text>
          {/if}
          <text x="36" y="446" class="detail muted">{t('A new word any time before the second ends clears the wait.', '一秒结束前只要又说了新词，等待就清掉。')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('The timer follows live text, so background noise cannot keep it running.', '计时跟着实时文字，背景噪音不会让它一直等。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: run_listen.go:275-308; session.go:381; endword_test.go:117-152.', '出处：run_listen.go:275-308；session.go:381；endword_test.go:117-152。')}</text>
        {:else}
          {@const cur2 = liveLines[Math.min(phase, liveLines.length - 1)]}
          <rect x="15" y="64" width="270" height="110" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="88" class="label">{t('LIVE TEXT SO FAR', '实时文字')}</text>
          <text x="30" y="122" class="result">{phase >= 5 ? '—' : cur2.text}</text>
          <text x="30" y="150" class="detail accentText">{cur2.tag}</text>

          <line x1="36" y1="250" x2="264" y2="250" stroke="var(--line)" stroke-width="2" />
          <line x1="36" y1="238" x2="36" y2="262" stroke="var(--muted)" stroke-width="2" />
          <line x1="112" y1="238" x2="112" y2="262" stroke="var(--muted)" stroke-width="2" />
          <line x1="188" y1="238" x2="188" y2="262" stroke="var(--muted)" stroke-width="2" />
          <line x1="264" y1="238" x2="264" y2="262" stroke="var(--muted)" stroke-width="2" />
          <text x="36" y="280" text-anchor="middle" class="detail muted">0</text>
          <text x="112" y="280" text-anchor="middle" class="detail muted">0.7</text>
          <text x="188" y="280" text-anchor="middle" class="detail muted">1.3</text>
          <text x="264" y="280" text-anchor="middle" class="detail muted">2.3 s</text>

          {#if phase >= 1}
            <rect x="36" y="296" width="76" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="74" y="314" text-anchor="middle" class="detail">{VOXT_END_WORD_DEMO}</text>
          {/if}
          {#if phase >= 2}
            <rect x="112" y="296" width="76" height="26" rx="6" fill="var(--bg)" stroke="var(--eos)" />
            <text x="150" y="314" text-anchor="middle" class="detail">{t('cleared', '清掉')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="188" y="296" width="76" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="226" y="314" text-anchor="middle" class="detail">{VOXT_END_WORD_DEMO}</text>
          {/if}
          {#if phase >= 4}
            <line x1="188" y1="344" x2="264" y2="344" stroke="var(--accent)" stroke-width="2" />
            <line x1="188" y1="336" x2="188" y2="352" stroke="var(--accent)" stroke-width="2" />
            <line x1="264" y1="336" x2="264" y2="352" stroke="var(--accent)" stroke-width="2" />
            <text x="226" y="368" text-anchor="middle" class="detail accentText">{VOXT_END_WORD_PAUSE_MS / 1000} s</text>
          {/if}
          {#if phase >= 5}
            <text x="226" y="404" text-anchor="middle" class="verdict accentText">STOP</text>
          {/if}
          <text x="30" y="470" class="detail muted">{t('a new word clears the wait', '又说了新词就清掉等待')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('By live text.', '看文字，不看安静。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: run_listen.go:275-308.', '出处：run_listen.go:275-308。')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('OUT OF THE TEXT · LIVE MODELS ONLY', '从文字里去掉 · 只限实时模型')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('What icon sits in the menu bar?', '录音时菜单栏上是什么图标？')}</text>
        {#if !phone}
          <rect x="20" y="84" width="330" height="300" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="110" class="label">{t('STREAMING MODEL', '流式模型')}</text>
          <text x="36" y="136" class="detail muted">{t('shows text while you speak', '说话时就出文字')}</text>
          <text x="36" y="176" class="detail">{t('you say', '你说')}</text>
          <text x="36" y="198" class="mono">{'hello world, over.'}</text>
          <text x="36" y="238" class="detail">{t('result', '结果')}</text>
          <text x="36" y="260" class="result accentText">{phase >= 1 ? 'hello world' : '—'}</text>
          <text x="36" y="300" class="detail">{t('Retry', '重试')}</text>
          <text x="36" y="322" class="result accentText">{phase >= 2 ? 'hello world' : '—'}</text>
          <text x="36" y="360" class="detail muted">{t('word and the comma both go', '词和前面的逗号一起去掉')}</text>

          <rect x="370" y="84" width="330" height="300" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="386" y="110" class="label">{t('BATCH MODEL', '上传型模型')}</text>
          <text x="386" y="136" class="detail muted">{t('reads only after the stop', '停止后才读整段')}</text>
          <text x="386" y="176" class="detail">{t('End with a word', '说结束词停止')}</text>
          <text x="386" y="198" class="detail muted">{phase >= 3 ? t('hidden: no live text', '不显示：没有实时文字') : '—'}</text>
          <text x="386" y="238" class="detail">{t('you say', '你说')}</text>
          <text x="386" y="260" class="mono">{'hello world, over.'}</text>
          <text x="386" y="300" class="detail">{t('result keeps it', '结果会留下')}</text>
          <text x="386" y="322" class="mono">{phase >= 4 ? 'hello world, over.' : '—'}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Next: the icon that lights in the menu bar while you record (Ch. 29).', '接下来：录音时菜单栏里亮起的那个图标（第 29 章）。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: endword.go:14-21; run_listen.go:542; retry.go:184; feature_view_state.go:246-276.', '出处：endword.go:14-21；run_listen.go:542；retry.go:184；feature_view_state.go:246-276。')}</text>
        {:else}
          <rect x="12" y="54" width="164" height="216" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="74" class="label">{t('STREAMING MODEL', '流式模型')}</text>
          <text x="24" y="92" class="detail muted">{t('shows text while you speak', '说话时就出文字')}</text>
          <text x="24" y="114" class="mono">{'hello world, over.'}</text>
          <text x="24" y="138" class="detail">{t('result', '结果')}</text>
          <text x="70" y="138" class="result accentText">{phase >= 1 ? 'hello world' : '—'}</text>
          <text x="24" y="162" class="detail">{t('Retry', '重试')}</text>
          <text x="70" y="162" class="result accentText">{phase >= 2 ? 'hello world' : '—'}</text>
          <text x="24" y="190" class="detail muted">{t('word + comma go', '词和逗号去掉')}</text>

          <rect x="184" y="54" width="164" height="216" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="196" y="74" class="label">{t('BATCH MODEL', '上传型模型')}</text>
          <text x="196" y="92" class="detail muted">{t('reads only after the stop', '停止后才读整段')}</text>
          <text x="196" y="114" class="detail">{t('End with a word', '说结束词停止')}</text>
          <text x="196" y="132" class="detail muted">{phase >= 3 ? t('hidden: no live text', '不显示：没有实时文字') : '—'}</text>
          <text x="196" y="156" class="mono">{'hello world, over.'}</text>
          <text x="196" y="180" class="detail">{t('result keeps it', '结果会留下')}</text>
          <text x="196" y="204" class="mono">{phase >= 4 ? 'hello world, over.' : '—'}</text>
          <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('Next: the menu-bar icon (Ch. 29).', '接下来：菜单栏图标（第 29 章）。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: endword.go:14-21; retry.go:184.', '出处：endword.go:14-21；retry.go:184。')}</text>
        {/if}
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? (step === 3 ? 290 : 236) : 640} y={phone ? (step === 3 ? H - 54 : H - 44) : 20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .result { font-size: 13px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .verdict { font-size: 11px; font-weight: 700; fill: var(--muted); }
  .accentText { fill: var(--accent); }
  .muted { fill: var(--muted); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .result, .mono, .verdict, .footnote { font-size: 11px; }
    figure[data-animation-step="3"] .subtitle,
    figure[data-animation-step="3"] .label,
    figure[data-animation-step="3"] .detail,
    figure[data-animation-step="3"] .mono,
    figure[data-animation-step="3"] .verdict,
    figure[data-animation-step="3"] .footnote { font-size: 12px; }
    figure[data-animation-step="3"] .result { font-size: 13px; }
  }
  @media (min-width: 601px) {
    figure[data-animation-step="1"] .detail,
    figure[data-animation-step="1"] .mono,
    figure[data-animation-step="1"] .verdict,
    figure[data-animation-step="1"] .footnote { font-size: 12px; }
  }
</style>
