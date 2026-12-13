<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_THINK_DEMO_MENU_ROWS,
    VOXT_THINK_DEMO_OFFERED,
    VOXT_THINK_HISTORY,
    VOXT_THINK_PASTES,
    VOXT_THINK_REQUESTS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: `Some models think longer before answering. Changing a running request’s level costs ${VOXT_THINK_REQUESTS} requests and throws ${VOXT_THINK_REQUESTS - VOXT_THINK_PASTES} answer away.`,
    captionZh: `有些模型回答前会多想一会儿。把正在跑的请求换一档，要发 ${VOXT_THINK_REQUESTS} 次请求，丢掉 ${VOXT_THINK_REQUESTS - VOXT_THINK_PASTES} 个回答。`,
  }, {
    caption: 'Tap the level and a menu opens beside the pill. Its first row uses the service default for this request; the other rows override it.',
    captionZh: '点一下这档，浮窗旁弹出菜单。第一行让这次请求用服务默认；其余几行换成别的档。',
  }, {
    caption: 'Pick a level: the half-written answer is dropped and the request stops. The whole text is asked again at the new level.',
    captionZh: '选一档：写了一半的回答丢掉，正在跑的请求停下。整段文字按新档重问一次。',
  }, {
    caption: `Only the new answer lands: ${VOXT_THINK_PASTES} paste, ${VOXT_THINK_HISTORY} history record. The service's setting still says the old level.`,
    captionZh: `只有新的回答落地：插入 ${VOXT_THINK_PASTES} 次，历史记 ${VOXT_THINK_HISTORY} 条。服务的设置仍是原来那一档。`,
  }, {
    caption: 'Escape closes the menu first; picking the current level sends no new request. A service without levels has no button.',
    captionZh: '取消键先关菜单；选当前这一档不发新请求。服务不支持强度时没有这个按钮。',
  }];

  const ariaLabels = [{
    en: 'A language-model settings card says the service thinks at Medium by default, used unless a request picks another level. Below it, the pill has a small label at the end of its row reading Thinking level: Medium (default). A dashed line joins the small label to the settings card, because the small label shows that same setting. At the bottom, a level chip and a dashed line sample are the legend: accent marks the level and the line that shows the same setting.',
    zh: '一张语言模型设置卡写着这个服务默认用「中」思考。下面，整理中的浮窗一行末尾多一个小牌子「思考强度：中（默认）」。一条虚线把小牌子连回设置卡，因为小牌子显示的就是这个设置。',
  }, {
    en: 'The pill at the bottom of the screen carries a small label reading Thinking level: Medium (default). A click opens a menu above the pill, right-aligned with it. The first row is Medium (default), marked current, and the line under it reads use the service default. A divider separates it from Low, Medium and High, which override it for this request; the line under them reads another level for this request.',
    zh: '屏幕下方的浮窗上有一个「思考强度：中（默认）」小牌子。点一下，浮窗上面弹出一个和它右边对齐的菜单。第一行是「中（默认）」，标着「当前」，下面一行写「这次请求用服务默认」。一条分隔线把它和低、中、高分开，这几行是给这次请求换的档；它们下面一行写「这些是给这次请求换的档」。',
  }, {
    en: 'One whole dictation text waits on the left. Two request cards follow. Request one runs at the service default; the pill is writing a partial answer. Picking Low drops that partial answer and stops request one: its bar keeps its width, turns grey and is crossed out. The pill line now reads pill: “Send the report to” dropped, and its small label reads Thinking level: Low. Request two starts from the beginning with the same whole text, at Low.',
    zh: '左边是同一整段听写文字。右边跟着两张请求卡。请求 1 用服务默认在跑，浮窗正在写一半的回答。选「低」以后，半截回答丢掉，请求 1 停下：进度条保持原长度，变灰并被划掉。浮窗那一行改成「把报告发给」丢掉，小牌子是「思考强度：低」。请求 2 带着同一整段文字和「低」，从头开始跑。',
  }, {
    en: 'The pill starts by writing the answer and still holds the small label reading Low. When the answer finishes, one arrow leads to the cursor box and the same answer appears there, labelled one paste. Then the history card gets one successful record holding that answer, and the settings card is marked unchanged at Medium (default).',
    zh: '浮窗先在写回答，上面仍是「低」小牌子。回答写完后，一支箭头指向光标处，同样的回答出现在那里，标着插入一次。然后历史卡多出一条成功记录，内容就是这份回答，设置卡标着仍是「中（默认）」没变。',
  }, {
    en: 'One open menu above a composing pill whose request is running at Medium, with a bar filled to 40 percent of its track. Escape closes the menu and the same request keeps running. The menu opens again; picking the level already in force, Medium, closes it and sends no new request. Then a separately labelled new constructed example appears: its own request runs on a local model, which offers no levels, so its pill has no small label.',
    zh: '浮窗上的菜单开着，同一张请求卡正用「中」在跑，请求条填到它轨道的 40%。按取消键把菜单关上，同一张请求继续跑。再次打开菜单，选当前已经在用的「中」，菜单关上，没有新请求。然后出现一个单独标注的新构造例子：它自己的请求跑在本机模型上，本机模型没有强度，所以它的浮窗没有小牌子。',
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
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [380, 420, 470, 520, 680] : [420, 460, 470, 470, 640])[step]);

  const PHASE_COUNTS = [3, 3, 5, 3, 5];
  const PHASE_MS = 1100;
  const REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { phase = PHASE_COUNTS[s] - 1; return; }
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

  // Constructed example: a service offering Low / Medium / High, set to
  // Medium. The menu's first row repeats the setting (the code reads it).
  const LEVELS = [
    { en: 'Low', zh: '低' },
    { en: 'Medium', zh: '中' },
    { en: 'High', zh: '高' },
  ];
  const settingName = () => t('Medium', '中');
  const ANSWER_LINES = () => $lang === 'zh'
    ? ['“把报告周四发给 Priya。”']
    : ['“Send the report to Priya', 'on Thursday.”'];
  const ANSWER = () => ANSWER_LINES().join(' ');
  const barTrack = $derived(phone ? 252 : 228);
  const barFill = $derived(barTrack * 0.4);
  const capsule = (level: 'setting' | 'low') => level === 'setting'
    ? t(`Thinking level: ${settingName()} (default)`, `思考强度：${settingName()}（默认）`)
    : t('Thinking level: Low', '思考强度：低');

  // One state per step-4 phase: 0 writing, 1 the paste, 2 the history record.
  const s4 = $derived(step === 3 ? Math.min(phase, 2) : 0);
  // One state per step-5 phase, in the order the caption narrates.
  const s5 = $derived(step === 4 ? Math.min(phase, 4) : 0);
  const S5_STATES = ['menu-open', 'esc-closed', 'same-level-open', 'same-level-closed', 'no-levels'];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-step1-capsule={step === 0 ? (phase >= 1 ? 'shown' : 'absent') : 'n/a'}
  data-step2-menu={step === 1 ? (phase >= 1 ? 'open' : 'closed') : 'n/a'}
  data-step3-request1={step === 2 ? (phase >= 3 ? 'stopped' : 'running') : 'n/a'}
  data-step3-request2={step === 2 ? (phase >= 4 ? 'running' : 'waiting') : 'n/a'}
  data-step4-answer={step === 3 ? (s4 >= 1 ? 'complete' : 'writing') : 'n/a'}
  data-step4-pastes={step === 3 ? (s4 >= 1 ? '1' : '0') : 'n/a'}
  data-step4-history={step === 3 ? (s4 >= 2 ? '1' : '0') : 'n/a'}
  data-step5-state={step === 4 ? S5_STATES[s5] : 'n/a'}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="tlArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
        <marker id="tlArrowMuted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHILE IT TIDIES · THE THINKING LEVEL', '整理中的浮窗 · 思考强度')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('how long the model thinks; Medium is the default', '模型先想多久；默认是中')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="96" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="label">{t('LANGUAGE MODELS · THINKING', '语言模型 · 思考')}</text>
          <text x="24" y="112" class="detail">{t('this service: ', '这个服务：')}{settingName()}{t(' (default)', '（默认）')}</text>
          <text x="24" y="136" class="detail" fill="var(--muted)">{t('used unless a request picks another level', '除非某次请求另选一档')}</text>

          {#if phase >= 2}
            <line data-connector x1="284" y1="160" x2="266" y2="289" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#tlArrow)" />
            <circle cx="284" cy="160" r="3" fill="var(--accent)" /><circle cx="266" cy="289" r="3" fill="var(--accent)" />
          {/if}

          <rect x="12" y="204" width="276" height="96" rx="12" fill="var(--bg)" stroke="var(--fg)" />
          {#if phase >= 1}
            <rect data-think-label x="64" y="276" width="212" height="26" rx="13" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="170" y="294" text-anchor="middle" class="detail strong">{capsule('setting')}</text>
          {:else}
            <rect x="64" y="276" width="212" height="26" rx="13" fill="none" stroke="var(--line)" stroke-dasharray="4 3" />
            <text x="170" y="294" text-anchor="middle" class="detail" fill="var(--muted)">{t('the small label appears here', '小牌子在这里出现')}</text>
          {/if}

        {:else}
          <rect x="60" y="78" width="270" height="112" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="76" y="102" class="label">{t('LANGUAGE MODELS · THINKING', '语言模型 · 思考')}</text>
          <text x="76" y="132" class="formula">{t('this service: ', '这个服务：')}{settingName()}{t(' (default)', '（默认）')}</text>
          <text x="76" y="160" class="detail" fill="var(--muted)">{t('used unless a request picks another level', '除非某次请求另选一档')}</text>

          {#if phase >= 2}
            <line data-connector x1="195" y1="190" x2="392" y2="312" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#tlArrow)" />
            <circle cx="195" cy="190" r="3" fill="var(--accent)" /><circle cx="392" cy="312" r="3" fill="var(--accent)" />
          {/if}

          <rect x="90" y="288" width="540" height="76" rx="14" fill="var(--bg)" stroke="var(--fg)" />
          {#if phase >= 1}
            <rect data-think-label x="392" y="306" width="222" height="34" rx="17" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="503" y="328" text-anchor="middle" class="detail strong">{capsule('setting')}</text>
          {/if}
        {/if}
        <line x1={phone ? 14 : 300} y1={H - 26} x2={phone ? 286 : 540} y2={H - 26} stroke="var(--line)" />
        <text x={phone ? 14 : 300} y={H - 10} class="detail">{t('key:', '图例：')}</text>
        <rect x={phone ? 54 : 340} y={H - 20} width="16" height="8" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 76 : 362} y={H - 10} class="detail">{t('the level', '这一档')}</text>
        <line x1={phone ? 134 : 420} y1={H - 16} x2={phone ? 150 : 436} y2={H - 16} stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="3 2" />
        <text x={phone ? 156 : 442} y={H - 10} class="detail">{t('same setting', '同一个设置')}</text>
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('OPEN THE LEVEL MENU', '打开强度菜单')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('first row = service default; the rest = override', '第一行 = 用服务默认；其余 = 换一档')}</text>

        {#if phone}
          {#if phase >= 1}
            <rect x="12" y="62" width="276" height="224" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="26" y="82" class="label">{t('THINKING LEVEL', '思考强度')}</text>
            <rect x="24" y="90" width="252" height="40" rx="6" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 2 ? 2 : 1} />
            <text x="38" y="108" class="detail strong">{t(`${settingName()} (default)`, `${settingName()}（默认）`)}</text>
            <text x="38" y="122" class="detail">{t('use the service default', '这次请求用服务默认')}</text>
            <text data-step2-current={phase >= 2 ? 'outlined' : 'plain'} x="262" y="108" text-anchor="end" class="detail accent">{t('current', '当前')}</text>
            <line x1="26" y1="136" x2="274" y2="136" stroke="var(--line)" />
            {#each LEVELS as level, n}
              {@const y = 142 + n * 32}
              <rect x="24" y={y} width="252" height="28" rx="6" fill="var(--bg)" stroke="var(--line)" />
              <text x="38" y={y + 19} class="detail">{t(level.en, level.zh)}</text>
            {/each}
            <text x="26" y="252" class="detail">{t('another level for this request', '这些是给这次请求换的档')}</text>
          {/if}

          <rect x="12" y="296" width="276" height="76" rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="24" y="316" width="18" height="30" rx="3" fill="var(--accent)" />
          <text x="52" y="330" class="detail">{t('tidying your words…', '正在整理你的文字…')}</text>
          <rect x="64" y="336" width="212" height="26" rx="13" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="170" y="354" text-anchor="middle" class="detail">{capsule('setting')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('rows follow what the service offers', '有哪些行，看服务支持什么')}</text>
        {:else}
          {#if phase >= 1}
            <rect x="320" y="104" width="250" height="214" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="336" y="126" class="label">{t('THINKING LEVEL', '思考强度')}</text>
            <rect x="332" y="134" width="226" height="38" rx="6" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 2 ? 2 : 1} />
            <text x="344" y="151" class="detail strong">{t(`${settingName()} (default)`, `${settingName()}（默认）`)}</text>
            <text x="344" y="164" class="detail">{t('use the service default', '这次请求用服务默认')}</text>
            <text data-step2-current={phase >= 2 ? 'outlined' : 'plain'} x="546" y="151" text-anchor="end" class="detail accent">{t('current', '当前')}</text>
            <line x1="334" y1="178" x2="556" y2="178" stroke="var(--line)" />
            {#each LEVELS as level, n}
              {@const y = 184 + n * 30}
              <rect x="332" y={y} width="226" height="28" rx="6" fill="var(--bg)" stroke="var(--line)" />
              <text x="344" y={y + 19} class="detail">{t(level.en, level.zh)}</text>
            {/each}
            <text x="336" y="290" class="detail">{t('another level for this request', '这些是给这次请求换的档')}</text>
          {/if}

          <rect x="150" y="352" width="420" height="64" rx="14" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="166" y="368" width="18" height="32" rx="3" fill="var(--accent)" />
          <text x="198" y="384" class="detail">{t('tidying your words…', '正在整理你的文字…')}</text>
          <rect x="392" y="368" width="162" height="30" rx="15" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="473" y="388" text-anchor="middle" class="detail">{capsule('setting')}</text>
          {#if phase === 0}
            <circle cx="473" cy="383" r="12" fill="none" stroke="var(--accent)" stroke-width="2" />
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the menu opens above the pill at the bottom; right edges line up', '浮窗在屏幕下方时，菜单开在它上面，右边对齐')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ASK AGAIN FROM THE START', '从头再问一次')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('the old request stops; the same whole text is sent', '旧的请求停下，同一整段再发一次')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="88" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="label">{t('THE SAME WHOLE TEXT', '同样的整段文字')}</text>
          <text x="24" y="110" class="detail">{t('send the report to Priya', '把报告发给 Priya')}</text>
          <text x="24" y="130" class="detail">{t('on Thursday, and…', '周四，还有……')}</text>
          <text x="24" y="148" class="detail" fill="var(--muted)">{t('the whole text · not just the rest', '整段，不是只从半路接')}</text>

          <rect x="12" y="164" width="276" height="72" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--muted)' : 'var(--accent)'} />
          <text x="24" y="186" class="label">{t('REQUEST 1 · SERVICE DEFAULT', '请求 1 · 服务默认')}</text>
          <rect x="24" y="194" width="252" height="8" rx="4" fill="var(--accent-soft)" />
          <rect data-s3-bar1 x="24" y="194" width="176" height="8" rx="4" fill={phase >= 3 ? 'var(--muted)' : 'var(--accent)'} />
          {#if phase >= 3}<line data-s3-strike x1="24" y1="198" x2="276" y2="198" stroke="var(--muted)" stroke-width="1.5" />{/if}
          {#if phase >= 3}
            <text x="24" y="222" class="detail" fill="var(--muted)">{t('stopped · its answer is thrown away', '已停下 · 它的回答丢掉')}</text>
          {:else}
            <text x="24" y="222" class="detail" fill="var(--accent)">{t('running · no finished answer yet', '在跑 · 还没写完')}</text>
          {/if}

          <rect x="12" y="248" width="276" height="72" rx="9" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="270" class="label">{t('REQUEST 2 · LOW', '请求 2 · 低')}</text>
          <rect x="24" y="282" width="252" height="10" rx="5" fill="var(--accent-soft)" />
          {#if phase >= 4}<rect x="24" y="282" width="132" height="10" rx="5" fill="var(--accent)" />{/if}
          <text x="24" y="310" class="detail" fill="var(--muted)">{t('whole text again · chosen level', '整段再发 · 选的这一档')}</text>

          <rect x="12" y="344" width="276" height="76" rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="24" y="364" width="18" height="30" rx="3" fill="var(--accent)" />
          <text x="52" y="378" class="detail">{phase >= 2 ? t('pill: “Send the report to” dropped', '浮窗：「把报告发给」丢掉') : t('pill: writing “Send the report to”', '浮窗：正在写「把报告发给」')}</text>
          <rect x="64" y="386" width="212" height="26" rx="13" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="170" y="404" text-anchor="middle" class="detail">{capsule(phase >= 1 ? 'low' : 'setting')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the stopped answer is cleared and never pasted or kept', '停下的回答已清空，不会再插入或保留')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('segmented text starts again at the first piece', '分段的长文字也从第一段重来')}</text>
        {:else}
          <rect x="40" y="96" width="250" height="108" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="56" y="120" class="label">{t('THE SAME WHOLE TEXT', '同样的整段文字')}</text>
          <text x="56" y="146" class="detail">{t('send the report to Priya', '把报告发给 Priya')}</text>
          <text x="56" y="166" class="detail">{t('on Thursday, and the…', '周四，还有……')}</text>
          <text x="56" y="190" class="detail" fill="var(--muted)">{t('the whole text · not just the rest', '整段，不是只从半路接')}</text>

          <line x1="290" y1="130" x2="330" y2="130" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#tlArrowMuted)" />
          <line x1="290" y1="176" x2="330" y2="232" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#tlArrow)" />

          <rect x="330" y="92" width="350" height="82" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--muted)' : 'var(--accent)'} />
          <text x="346" y="116" class="label">{t('REQUEST 1 · SERVICE DEFAULT', '请求 1 · 服务默认')}</text>
          <rect x="346" y="130" width="318" height="12" rx="6" fill="var(--accent-soft)" />
          <rect data-s3-bar1 x="346" y="130" width="212" height="12" rx="6" fill={phase >= 3 ? 'var(--muted)' : 'var(--accent)'} />
          {#if phase >= 3}
            <line data-s3-strike x1="346" y1="137" x2="618" y2="137" stroke="var(--muted)" stroke-width="1.5" />
            <text x="346" y="164" class="detail" fill="var(--muted)">{t('stopped · answer thrown away', '已停下 · 回答丢掉')}</text>
          {:else}
            <text x="664" y="120" text-anchor="end" class="detail" fill="var(--accent)">{t('running', '在跑')}</text>
          {/if}

          <rect x="330" y="196" width="350" height="82" rx="9" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="346" y="220" class="label">{t('REQUEST 2 · LOW', '请求 2 · 低')}</text>
          <rect x="346" y="234" width="318" height="12" rx="6" fill="var(--accent-soft)" />
          {#if phase >= 4}<rect x="346" y="234" width="166" height="12" rx="6" fill="var(--accent)" />{/if}
          <text x="664" y="220" text-anchor="end" class="detail" fill="var(--muted)">{t('whole text again · chosen level', '整段再发 · 选的这一档')}</text>

          <rect x="150" y="368" width="420" height="64" rx="14" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="166" y="384" width="18" height="32" rx="3" fill="var(--accent)" />
          <text x="198" y="400" class="detail">{phase >= 2 ? t('pill: “Send the report to” dropped', '浮窗：「把报告发给」丢掉') : t('pill: writing “Send the report to”', '浮窗：正在写「把报告发给」')}</text>
          <rect x="392" y="384" width="162" height="30" rx="15" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="473" y="404" text-anchor="middle" class="detail">{capsule(phase >= 1 ? 'low' : 'setting')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the stopped answer is cleared and never pasted or kept', '停下的回答已清空，不会再插入或保留')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`${VOXT_THINK_REQUESTS} requests · only the second one counts`, `${VOXT_THINK_REQUESTS} 次请求 · 只算第二次`)}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONLY THE NEW ANSWER LANDS', '只留新的回答')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('once into the app, once into history', '插进 app 一次，历史一条')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="110" rx="12" fill="var(--bg)" stroke="var(--gen)" />
          <text x="24" y="84" class="detail">{s4 >= 1 ? t('tidied:', '整理好了：') : t('tidying…', '正在整理…')}</text>
          {#if s4 === 0}
            <text data-s4-answer-text="writing" x="24" y="118" class="detail" fill="var(--muted)">{t('writing the answer…', '正在写回答…')}</text>
          {:else}
            {#each ANSWER_LINES() as line, i}
              <text data-s4-answer-text="complete" x="24" y={110 + i * 20} class="result">{line}</text>
            {/each}
          {/if}
          <rect x="64" y="140" width="212" height="24" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="170" y="157" text-anchor="middle" class="detail">{capsule('low')}</text>

          <line x1="150" y1="174" x2="150" y2="204" stroke={s4 >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={s4 >= 1 ? 'url(#tlArrow)' : 'url(#tlArrowMuted)'} />
          {#if s4 >= 1}<text x="162" y="194" class="detail" fill="var(--accent)">{t(`paste ${VOXT_THINK_PASTES} ×`, `插入 ${VOXT_THINK_PASTES} 次`)}</text>{/if}

          <rect x="12" y="212" width="276" height="70" rx="9" fill="var(--bg)" stroke={s4 >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="236" class="label">{t('THE APP AT THE CURSOR', '光标处的 app')}</text>
          {#if s4 === 0}
            <text data-s4-app="waiting" x="24" y="260" class="detail" fill="var(--muted)">{t('waiting for the answer', '正在等回答')}</text>
          {:else}
            {#each ANSWER_LINES() as line, i}
              <text data-s4-app="pasted" data-s4-app-answer x="24" y={252 + i * 18} class="detail">{line}</text>
            {/each}
          {/if}

          <rect x="12" y="300" width="276" height="80" rx="9" fill="var(--bg)" stroke={s4 >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={s4 >= 2 ? '' : '4 3'} />
          <text x="24" y="324" class="label">{t('HISTORY', '历史')}</text>
          {#if s4 >= 2}
            <text data-s4-history="done" x="24" y="348" class="detail">{`${VOXT_THINK_HISTORY} ${t('record · done', '条 · 成功')}`}</text>
            <text x="24" y="368" class="detail" fill="var(--muted)">{t('holds this answer', '记的是这版回答')}</text>
          {:else}
            <text data-s4-history="none" x="24" y="348" class="detail" fill="var(--muted)">{t('no record yet', '还没有记录')}</text>
          {/if}

          <rect x="12" y="398" width="276" height="80" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="422" class="label">{t('LANGUAGE MODELS · THINKING', '语言模型 · 思考')}</text>
          <text x="24" y="446" class="detail">{settingName()}{t(' (default)', '（默认）')}</text>
          {#if s4 >= 2}
            <text x="24" y="466" class="detail" fill="var(--muted)">{t('unchanged', '没变')}</text>
          {:else}
            <text x="24" y="466" class="detail" fill="var(--muted)">{t('used by the next request too', '下一次请求也用它')}</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the chosen level is not saved back', '为这一次选的档不写回设置')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the app keeps only the second answer', 'app 只收到第二次的回答')}</text>
        {:else}
          <rect x="90" y="88" width="540" height="82" rx="14" fill="var(--bg)" stroke="var(--gen)" />
          <rect x="106" y="112" width="18" height="30" rx="3" fill="var(--accent)" />
          <text x="138" y="116" class="detail">{s4 >= 1 ? t('tidied:', '整理好了：') : t('tidying…', '正在整理…')}</text>
          {#if s4 === 0}
            <text data-s4-answer-text="writing" x="138" y="148" class="detail" fill="var(--muted)">{t('writing the answer…', '正在写回答…')}</text>
          {:else}
            {#each ANSWER_LINES() as line, i}
              <text data-s4-answer-text="complete" x="138" y={$lang === 'zh' ? 148 : 140 + i * 22} class="result">{line}</text>
            {/each}
          {/if}
          <rect x="392" y="96" width="222" height="28" rx="14" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="503" y="115" text-anchor="middle" class="detail">{capsule('low')}</text>

          <line x1="500" y1="170" x2="500" y2="214" stroke={s4 >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={s4 >= 1 ? 'url(#tlArrow)' : 'url(#tlArrowMuted)'} />
          {#if s4 >= 1}<text x="512" y="198" class="detail" fill="var(--accent)">{t(`paste ${VOXT_THINK_PASTES} ×`, `插入 ${VOXT_THINK_PASTES} 次`)}</text>{/if}

          <rect x="400" y="222" width="230" height="86" rx="9" fill="var(--bg)" stroke={s4 >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="416" y="246" class="label">{t('THE APP AT THE CURSOR', '光标处的 app')}</text>
          {#if s4 === 0}
            <text data-s4-app="waiting" x="416" y="272" class="detail" fill="var(--muted)">{t('waiting for the answer', '正在等回答')}</text>
          {:else}
            {#each ANSWER_LINES() as line, i}
              <text data-s4-app="pasted" data-s4-app-answer x="416" y={266 + i * 18} class="detail">{line}</text>
            {/each}
          {/if}

          <rect x="60" y="222" width="300" height="86" rx="9" fill="var(--bg)" stroke={s4 >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={s4 >= 2 ? '' : '4 3'} />
          <text x="76" y="246" class="label">{t('HISTORY', '历史')}</text>
          {#if s4 >= 2}
            <text data-s4-history="done" x="76" y="272" class="detail">{`${VOXT_THINK_HISTORY} ${t('record · done', '条 · 成功')}`}</text>
            <text x="76" y="294" class="detail" fill="var(--muted)">{t('holds this answer', '记的是这版回答')}</text>
          {:else}
            <text data-s4-history="none" x="76" y="272" class="detail" fill="var(--muted)">{t('no record yet', '还没有记录')}</text>
          {/if}

          <rect x="60" y="330" width="300" height="80" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="76" y="354" class="label">{t('LANGUAGE MODELS · THINKING', '语言模型 · 思考')}</text>
          <text x="76" y="380" class="formula">{settingName()}{t(' (default)', '（默认）')}</text>
          {#if s4 >= 2}
            <text x="344" y="380" text-anchor="end" class="detail" fill="var(--muted)">{t('unchanged', '没变')}</text>
          {:else}
            <text x="344" y="380" text-anchor="end" class="detail" fill="var(--muted)">{t('next request too', '下次仍用它')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a level chosen for one request is not saved back to the service', '为一次请求选的档，不写回服务设置')}</text>
        {/if}
      {:else}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHERE THE BUTTON APPEARS', '按钮在哪些时候出现')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('one menu, one request · then a second example', '一个菜单、一张请求 · 再看第二个例子')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="92" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="88" class="label">{t('FIRST EXAMPLE · MEDIUM', '第一个例子 · 中')}</text>
          <rect data-request-track x="24" y="102" width={barTrack} height="10" rx="5" fill="var(--accent-soft)" />
          <rect data-request-bar="0.4" data-request-fill x="24" y="102" width={barFill} height="10" rx="5" fill="var(--accent)" />
          <text x="24" y="138" class="detail" fill={s5 === 1 || s5 === 3 ? 'var(--gen)' : 'var(--muted)'}>{s5 === 3
            ? t('0 new requests · same level', '0 次新请求 · 还是这一档')
            : s5 === 1
              ? t('still running · unchanged', '还在跑 · 没有变')
              : t('running · same request', '在跑 · 同一张请求')}</text>

          {#if s5 === 0 || s5 === 2}
            <rect data-tl-menu="open" x="36" y="166" width="228" height="184" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="50" y="190" class="label">{t('THINKING LEVEL', '思考强度')}</text>
            {#each Array.from({ length: VOXT_THINK_DEMO_MENU_ROWS }, (_, n) => n) as i}
              {@const y = 200 + i * 34}
              {@const label = i === 0 ? t(`${settingName()} (default)`, `${settingName()}（默认）`) : t(LEVELS[i - 1].en, LEVELS[i - 1].zh)}
              <rect x="48" y={y} width="204" height="28" rx="6" fill="var(--bg)" stroke={s5 === 2 && i === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={s5 === 2 && i === 0 ? 2 : 1} />
              <text x="60" y={y + 19} class={i === 0 ? 'detail strong' : 'detail'}>{label}</text>
              {#if i === 0}<text x="240" y={y + 19} text-anchor="end" class="detail accent">{s5 === 2 ? t('current', '当前') : '✓'}</text>{/if}
            {/each}
          {/if}

          <text data-tl-note={s5} x={W / 2} y="374" text-anchor="middle" class="detail" fill={s5 === 1 || s5 === 3 ? 'var(--gen)' : 'var(--muted)'}>{s5 === 0
            ? t('the menu is open', '菜单开着')
            : s5 === 1
              ? t('Esc closes the menu · request goes on', 'Esc 关菜单 · 请求继续')
              : s5 === 2
                ? t('open again · current level selected', '再次打开 · 选中当前档')
                : s5 === 3
                  ? t('picked Medium · no new request', '选了中 · 没有新请求')
                  : t('a new example below', '下面是一个新例子')}</text>

          <rect x="12" y="400" width="276" height="64" rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="24" y="416" width="18" height="30" rx="3" fill="var(--accent)" />
          <text x="52" y="430" class="detail">{t('tidying your words…', '正在整理你的文字…')}</text>
          <rect data-capsule="medium" x="64" y="434" width="212" height="24" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="170" y="451" text-anchor="middle" class="detail">{capsule('setting')}</text>

          {#if s5 === 4}
            <g data-tl-example="new">
              <rect x="12" y="480" width="276" height="120" rx="9" fill="var(--bg)" stroke="var(--gen)" stroke-dasharray="4 3" />
              <text x="24" y="504" class="label amber">{t('NEW CONSTRUCTED EXAMPLE', '新的构造例子')}</text>
              <text x="24" y="528" class="detail">{t('its own request · a local model', '它自己的请求 · 本机模型')}</text>
              <text x="24" y="552" class="detail" fill="var(--muted)">{t('that model has no levels', '这个模型没有强度')}</text>
              <text x="24" y="576" class="detail" fill="var(--muted)">{t('so its pill has no small label', '所以它的浮窗没有小牌子')}</text>
            </g>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Esc = the cancel shortcut', 'Esc = 取消快捷键')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('answer cards have their own thinking button', '答案卡上另有一个思考强度按钮')}</text>
        {:else}
          <rect x="60" y="80" width="260" height="110" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="76" y="104" class="label">{t('FIRST EXAMPLE · MEDIUM', '第一个例子 · 中')}</text>
          <rect data-request-track x="76" y="118" width={barTrack} height="12" rx="6" fill="var(--accent-soft)" />
          <rect data-request-bar="0.4" data-request-fill x="76" y="118" width={barFill} height="12" rx="6" fill="var(--accent)" />
          <text x="76" y="152" class="detail" fill={s5 === 1 || s5 === 3 ? 'var(--gen)' : 'var(--muted)'}>{s5 === 3
            ? t('0 new requests · same level', '0 次新请求 · 还是这一档')
            : s5 === 1
              ? t('still running · unchanged', '还在跑 · 没有变')
              : t('running · same request', '在跑 · 同一张请求')}</text>
          <text x="76" y="174" class="detail" fill="var(--muted)">{t('the bar stays at 40% of its track', '进度条停在轨道的 40%')}</text>

          {#if s5 === 0 || s5 === 2}
            <rect data-tl-menu="open" x="340" y="100" width="250" height="176" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="356" y="124" class="label">{t('THINKING LEVEL', '思考强度')}</text>
            {#each Array.from({ length: VOXT_THINK_DEMO_MENU_ROWS }, (_, n) => n) as i}
              {@const y = 134 + i * 32}
              {@const label = i === 0 ? t(`${settingName()} (default)`, `${settingName()}（默认）`) : t(LEVELS[i - 1].en, LEVELS[i - 1].zh)}
              <rect x="352" y={y} width="226" height="28" rx="6" fill="var(--bg)" stroke={s5 === 2 && i === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={s5 === 2 && i === 0 ? 2 : 1} />
              <text x="364" y={y + 19} class={i === 0 ? 'detail strong' : 'detail'}>{label}</text>
              {#if i === 0}<text x="566" y={y + 19} text-anchor="end" class="detail accent">{s5 === 2 ? t('current', '当前') : '✓'}</text>{/if}
            {/each}
          {/if}

          {#if s5 === 1}
            <rect x="340" y="292" width="48" height="26" rx="6" fill="var(--bg)" stroke="var(--fg)" />
            <text x="364" y="310" text-anchor="middle" class="detail">{t('Esc', 'Esc')}</text>
          {/if}
          <text data-tl-note={s5} x="400" y="310" class="detail" fill={s5 === 1 || s5 === 3 ? 'var(--gen)' : 'var(--muted)'}>{s5 === 0
            ? t('the menu is open', '菜单开着')
            : s5 === 1
              ? t('closes the menu · the request goes on', '关掉菜单 · 请求继续')
              : s5 === 2
                ? t('opened again · the current level is selected', '再次打开 · 选中当前档')
                : s5 === 3
                  ? t('picked Medium · no new request', '选了中 · 没有新请求')
                  : t('a new example below', '下面是一个新例子')}</text>

          <rect x="150" y="400" width="420" height="64" rx="14" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="166" y="416" width="18" height="32" rx="3" fill="var(--accent)" />
          <text x="198" y="432" class="detail">{t('tidying your words…', '正在整理你的文字…')}</text>
          <rect data-capsule="medium" x="392" y="416" width="162" height="30" rx="15" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="473" y="436" text-anchor="middle" class="detail">{capsule('setting')}</text>

          {#if s5 === 4}
            <g data-tl-example="new">
              <rect x="60" y="470" width="600" height="112" rx="9" fill="var(--bg)" stroke="var(--gen)" stroke-dasharray="4 3" />
              <text x="76" y="494" class="label amber">{t('NEW CONSTRUCTED EXAMPLE · LOCAL MODEL', '新的构造例子 · 本机模型')}</text>
              <text x="76" y="520" class="detail">{t('it has its own request, separate from the first example', '它有自己的请求，和第一个例子分开')}</text>
              <text x="76" y="544" class="detail" fill="var(--muted)">{t('that model offers no levels, so its pill has no small label', '这个模型没有强度，所以它的浮窗没有小牌子')}</text>
            </g>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Esc = the cancel shortcut', 'Esc = 取消快捷键')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('answer cards have their own thinking button', '答案卡上另有一个思考强度按钮')}</text>
        {/if}
      {/if}

      {#if !reduced}
        <LoopProgress ms={lapMs} {lap} x={phone ? W - 76 : 640} y={phone ? 54 : 20} />
      {/if}
    </svg>
  </div>

  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .viz { position: relative; }
  .title { font-size: 15px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 12px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 700; }
  .formula { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .result { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .amber { fill: var(--gen); }
  .accent { fill: var(--accent); }
  .footnote { font-size: 10.5px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .formula, .footnote { font-size: 11px; }
    .result { font-size: 15px; }
  }
</style>
