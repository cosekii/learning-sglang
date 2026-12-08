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
    caption: 'Some models think longer before answering. On a service that offers levels, the pill names the level your setting picked.',
    captionZh: '有些模型回答前会多想一会儿。服务支持强度时，浮窗写出设置里选的那一档。',
  }, {
    caption: `Tap the level and a menu opens beside the pill. Its first row is your service's setting; the other ${VOXT_THINK_DEMO_OFFERED} rows change one request only.`,
    captionZh: `点一下这档，浮窗旁边弹出菜单。第一行是服务自己的设置；另外 ${VOXT_THINK_DEMO_OFFERED} 行只改这一次请求。`,
  }, {
    caption: 'Pick a level and the running request stops. The draft clears, and the same whole text is asked again at that level.',
    captionZh: '选一档，正在跑的请求就停下。草稿清空，同样整段文字按这一档重问一次。',
  }, {
    caption: `Only the new answer lands: ${VOXT_THINK_PASTES} paste, ${VOXT_THINK_HISTORY} history record. The service's setting still says the old level.`,
    captionZh: `只有新的回答落地：插入 ${VOXT_THINK_PASTES} 次，历史记 ${VOXT_THINK_HISTORY} 条。服务的设置仍是原来那一档。`,
  }, {
    caption: 'Escape closes the menu first; picking the current level changes nothing. A service without levels has no button.',
    captionZh: '取消键先关菜单；选当前这一档什么都不改。服务不支持强度时没有这个按钮。',
  }];

  const ariaLabels = [{
    en: 'A language-model settings card says the service thinks at Medium by default. Below it, the composing pill shows cleaning up your words and, at the end of its row, a capsule reading Thinking level: Medium (default). A dashed line joins the capsule to the settings card, because the capsule reads that same setting.',
    zh: '一张语言模型设置卡写着这个服务默认用「中」思考。下面，整理中的浮窗写着正在整理你的文字，一行末尾多一个胶囊「思考强度：中（默认）」。一条虚线把胶囊连回设置卡，因为胶囊读的就是这个设置。',
  }, {
    en: 'The pill at the bottom of the screen carries a Thinking level: Medium (default) capsule. A click opens a menu above the pill, right-aligned with it. The first row is Medium (default), ticked; below it are Low, Medium and High. The cursor moves to Low and highlights it.',
    zh: '屏幕下方的浮窗上有一个「思考强度：中（默认）」胶囊。点一下，浮窗上面弹出一个和它右边对齐的菜单。第一行是打勾的「中（默认）」，下面是低、中、高。光标移到「低」并选中它。',
  }, {
    en: 'One whole dictation text waits on the left. Two request cards follow. Request one runs at the service default and its bar stops part way, greyed and crossed out. The pill clears its draft and its capsule now reads Thinking level: Low. Request two starts from the beginning with the same whole text, at Low.',
    zh: '左边是同一整段听写文字。右边跟着两张请求卡。请求 1 用服务默认在跑，进度条走到一半就变灰并被划掉。浮窗清空草稿，胶囊改写成「思考强度：低」。请求 2 带着同一整段文字和「低」，从头开始跑。',
  }, {
    en: 'The pill now shows the finished answer and the Low capsule. One arrow leads to the cursor box and is labelled one paste. A history card shows one successful record holding this answer. A settings card still reads Medium (default), marked unchanged.',
    zh: '浮窗显示整理好的回答和「低」胶囊。一支箭头指向光标处，标着插入一次。历史卡显示一条成功记录，内容就是这版回答。设置卡仍写着「中（默认）」，标着没变。',
  }, {
    en: 'A map of four cases. While tidying or writing, a service with levels shows the capsule; a service without levels shows none. Escape closes the menu first and only then does the key do its usual job. Picking the level already in force closes the menu and changes nothing.',
    zh: '一张四种情况的图。整理或写回答时，支持强度的服务才显示胶囊；不支持的服务没有。取消键先关菜单，关掉后再按才是它平常的动作。选当前正在用的那一档，菜单关上，什么都不改。',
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
  const H = $derived((phone ? [380, 420, 470, 520, 520] : [420, 460, 470, 470, 500])[step]);

  const PHASE_COUNTS = [4, 3, 4, 4, 4];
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
  const capsule = (level: 'setting' | 'low') => level === 'setting'
    ? t(`Thinking level: ${settingName()} (default)`, `思考强度：${settingName()}（默认）`)
    : t('Thinking level: Low', '思考强度：低');
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-step1-capsule={step === 0 ? (phase >= 2 ? 'shown' : 'absent') : 'n/a'}
  data-step2-menu={step === 1 ? (phase >= 1 ? 'open' : 'closed') : 'n/a'}
  data-step3-request1={step === 2 ? (phase >= 2 ? 'stopped' : 'running') : 'n/a'}
  data-step3-request2={step === 2 ? (phase >= 3 ? 'running' : 'waiting') : 'n/a'}
  data-step4-pastes={step === 3 ? (phase >= 1 ? '1' : '0') : 'n/a'}
  data-step4-history={step === 3 ? (phase >= 2 ? '1' : '0') : 'n/a'}
  data-step5-cases={step === 4 ? String(Math.min(phase, 3)) : 'n/a'}>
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
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHILE IT TIDIES · ONE MORE BUTTON', '整理中的浮窗 · 多一个按钮')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('a capsule names the thinking level', '一颗胶囊写出思考强度')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="96" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="label">{t('LANGUAGE MODELS · THINKING', '语言模型 · 思考')}</text>
          <text x="24" y="112" class="detail">{t('this service: ', '这个服务：')}{settingName()}{t(' (default)', '（默认）')}</text>
          <text x="24" y="136" class="detail" fill="var(--muted)">{t('used by every request', '每个请求默认都用它')}</text>

          <line x1="150" y1="160" x2="150" y2="196" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" stroke-dasharray="4 3" marker-end={phase >= 3 ? 'url(#tlArrow)' : 'url(#tlArrowMuted)'} />
          {#if phase >= 3}<text x="162" y="184" class="detail" fill="var(--accent)">{t('the menu reads this', '菜单读这里')}</text>{/if}

          <rect x="12" y="204" width="276" height="96" rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="24" y="226" width="18" height="30" rx="3" fill="var(--accent)" />
          <text x="52" y="240" class="detail">{t('tidying your words…', '正在整理你的文字…')}</text>
          <text x="52" y="260" class="detail" fill="var(--muted)">{t('the model is rephrasing', '模型正在改写')}</text>
          {#if phase >= 2}
            <rect x="64" y="276" width="212" height="26" rx="13" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="170" y="294" text-anchor="middle" class="detail">{capsule('setting')}</text>
          {:else}
            <text x="150" y="292" text-anchor="middle" class="detail" fill="var(--muted)">{t('no capsule without levels', '不支持强度就没有胶囊')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('thinking level = how long the model thinks first', '思考强度 = 模型先想多久')}</text>
        {:else}
          <rect x="60" y="78" width="270" height="112" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="76" y="102" class="label">{t('LANGUAGE MODELS · THINKING', '语言模型 · 思考')}</text>
          <text x="76" y="132" class="formula">{t('this service: ', '这个服务：')}{settingName()}{t(' (default)', '（默认）')}</text>
          <text x="76" y="160" class="detail" fill="var(--muted)">{t('used by every request', '每个请求默认都用它')}</text>

          <line x1="330" y1="150" x2="392" y2="312" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" stroke-dasharray="4 3" marker-end={phase >= 3 ? 'url(#tlArrow)' : 'url(#tlArrowMuted)'} />
          {#if phase >= 3}<text x="346" y="250" class="detail" fill="var(--accent)">{t('the menu reads this', '菜单读这里')}</text>{/if}

          <rect x="90" y="288" width="540" height="76" rx="14" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="106" y="310" width="20" height="32" rx="3" fill="var(--accent)" />
          <text x="140" y="322" class="detail">{t('tidying your words…', '正在整理你的文字…')}</text>
          <text x="140" y="342" class="detail" fill="var(--muted)">{t('the model is rephrasing what you said', '模型正在改写你说的话')}</text>
          {#if phase >= 2}
            <rect x="392" y="306" width="222" height="34" rx="17" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="503" y="328" text-anchor="middle" class="detail">{capsule('setting')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('no capsule when the service offers no levels', '服务没有强度可选时，浮窗不显示胶囊')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('OPEN THE LEVEL MENU', '打开强度菜单')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('first row = the service setting', '第一行 = 服务自己的设置')}</text>

        {#if phone}
          <rect x="12" y="62" width="276" height="196" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y="84" class="label">{t('THINKING LEVEL', '思考强度')}</text>
          {#if phase >= 1}
            {#each Array.from({ length: VOXT_THINK_DEMO_MENU_ROWS }, (_, n) => n) as i}
              {@const y = 96 + i * 38}
              {@const label = i === 0 ? t(`${settingName()} (default)`, `${settingName()}（默认）`) : t(LEVELS[i - 1].en, LEVELS[i - 1].zh)}
              <rect x="24" y={y} width="252" height="32" rx="6" fill={phase >= 2 && i === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 && i === 1 ? 'var(--accent)' : 'var(--line)'} />
              <text x="38" y={y + 21} class={i === 0 ? 'detail strong' : 'detail'}>{label}</text>
              {#if i === 0}<text x="262" y={y + 21} text-anchor="end" class="detail accent">✓</text>{/if}
            {/each}
          {/if}

          <rect x="12" y="278" width="276" height="76" rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="24" y="298" width="18" height="30" rx="3" fill="var(--accent)" />
          <text x="52" y="312" class="detail">{t('tidying your words…', '正在整理你的文字…')}</text>
          <rect x="64" y="318" width="212" height="26" rx="13" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="170" y="336" text-anchor="middle" class="detail">{capsule('setting')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('rows follow what the service offers', '有哪些行，看服务支持什么')}</text>
        {:else}
          <rect x="320" y="126" width="250" height="176" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="336" y="150" class="label">{t('THINKING LEVEL', '思考强度')}</text>
          {#if phase >= 1}
            {#each Array.from({ length: VOXT_THINK_DEMO_MENU_ROWS }, (_, n) => n) as i}
              {@const y = 160 + i * 32}
              {@const label = i === 0 ? t(`${settingName()} (default)`, `${settingName()}（默认）`) : t(LEVELS[i - 1].en, LEVELS[i - 1].zh)}
              <rect x="332" y={y} width="226" height="28" rx="6" fill={phase >= 2 && i === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 && i === 1 ? 'var(--accent)' : 'var(--line)'} />
              <text x="344" y={y + 19} class={i === 0 ? 'detail strong' : 'detail'}>{label}</text>
              {#if i === 0}<text x="546" y={y + 19} text-anchor="end" class="detail accent">✓</text>{/if}
            {/each}
          {/if}
          <text x="320" y="320" class="detail" fill="var(--muted)">{t('right edge lined up with the pill', '右边和浮窗对齐')}</text>

          <rect x="150" y="352" width="420" height="64" rx="14" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="166" y="368" width="18" height="32" rx="3" fill="var(--accent)" />
          <text x="198" y="384" class="detail">{t('tidying your words…', '正在整理你的文字…')}</text>
          <rect x="392" y="368" width="162" height="30" rx="15" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="473" y="388" text-anchor="middle" class="detail">{capsule('setting')}</text>
          {#if phase === 0}
            <circle cx="473" cy="383" r="12" fill="none" stroke="var(--accent)" stroke-width="2" />
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the menu opens above the pill at the bottom of the screen', '浮窗在屏幕下方时，菜单开在它上面')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ASK AGAIN FROM THE START', '从头再问一次')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('the old request stops; the same whole text is sent', '旧的请求停下，同一整段再发一次')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="88" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="label">{t('THE SAME WHOLE TEXT', '同样的整段文字')}</text>
          <text x="24" y="110" class="detail">{t('send the report to Priya', '把报告发给 Priya')}</text>
          <text x="24" y="130" class="detail">{t('on Thursday, and…', '周四，还有……')}</text>
          <text x="24" y="148" class="detail" fill="var(--muted)">{t('not just the tail', '不是只从半路接')}</text>

          <rect x="12" y="164" width="276" height="72" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--muted)' : 'var(--accent)'} />
          <text x="24" y="186" class="label">{t('REQUEST 1 · SERVICE DEFAULT', '请求 1 · 服务默认')}</text>
          <rect x="24" y="194" width="252" height="8" rx="4" fill="var(--accent-soft)" />
          <rect x="24" y="194" width={phase >= 2 ? 100 : 176} height="8" rx="4" fill={phase >= 2 ? 'var(--muted)' : 'var(--accent)'} />
          {#if phase >= 2}
            <text x="24" y="222" class="detail" fill="var(--muted)">{t('stopped · its answer is thrown away', '已停下 · 它的回答丢掉')}</text>
          {:else}
            <text x="24" y="222" class="detail" fill="var(--accent)">{t('running · no answer yet', '在跑 · 还没有回答')}</text>
          {/if}

          <rect x="12" y="248" width="276" height="72" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="270" class="label">{t('REQUEST 2 · LOW', '请求 2 · 低')}</text>
          <rect x="24" y="282" width="252" height="10" rx="5" fill="var(--accent-soft)" />
          {#if phase >= 3}<rect x="24" y="282" width="132" height="10" rx="5" fill="var(--accent)" />{/if}
          <text x="24" y="310" class="detail" fill="var(--muted)">{t('same text · chosen level', '同一段 · 选的这一档')}</text>

          <rect x="12" y="344" width="276" height="76" rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="24" y="364" width="18" height="30" rx="3" fill="var(--accent)" />
          <text x="52" y="378" class="detail">{phase >= 2 ? t('draft cleared', '草稿已清空') : t('tidying your words…', '正在整理你的文字…')}</text>
          <rect x="64" y="386" width="212" height="26" rx="13" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="170" y="404" text-anchor="middle" class="detail">{capsule(phase >= 1 ? 'low' : 'setting')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the stopped request is never shown or pasted', '停下的请求不会显示，也不会插入')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('segmented text starts again at the first piece', '分段的长文字也从第一段重来')}</text>
        {:else}
          <rect x="40" y="96" width="250" height="108" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="56" y="120" class="label">{t('THE SAME WHOLE TEXT', '同样的整段文字')}</text>
          <text x="56" y="146" class="detail">{t('send the report to Priya', '把报告发给 Priya')}</text>
          <text x="56" y="166" class="detail">{t('on Thursday, and the…', '周四，还有……')}</text>
          <text x="56" y="190" class="detail" fill="var(--muted)">{t('not just the tail', '不是只从半路接')}</text>

          <line x1="290" y1="130" x2="330" y2="130" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#tlArrowMuted)" />
          <line x1="290" y1="176" x2="330" y2="232" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#tlArrow)" />

          <rect x="330" y="92" width="350" height="82" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--muted)' : 'var(--accent)'} />
          <text x="346" y="116" class="label">{t('REQUEST 1 · SERVICE DEFAULT', '请求 1 · 服务默认')}</text>
          <rect x="346" y="130" width="318" height="12" rx="6" fill="var(--accent-soft)" />
          <rect x="346" y="130" width={phase >= 2 ? 132 : 212} height="12" rx="6" fill={phase >= 2 ? 'var(--muted)' : 'var(--accent)'} />
          {#if phase >= 2}
            <line x1="346" y1="137" x2="618" y2="137" stroke="var(--muted)" stroke-width="1.5" />
            <text x="346" y="164" class="detail" fill="var(--muted)">{t('stopped · answer thrown away', '已停下 · 回答丢掉')}</text>
          {:else}
            <text x="664" y="120" text-anchor="end" class="detail" fill="var(--accent)">{t('running', '在跑')}</text>
          {/if}

          <rect x="330" y="196" width="350" height="82" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="346" y="220" class="label">{t('REQUEST 2 · LOW', '请求 2 · 低')}</text>
          <rect x="346" y="234" width="318" height="12" rx="6" fill="var(--accent-soft)" />
          {#if phase >= 3}<rect x="346" y="234" width="166" height="12" rx="6" fill="var(--accent)" />{/if}
          <text x="664" y="220" text-anchor="end" class="detail" fill="var(--muted)">{t('same text · chosen level', '同一段 · 选的这一档')}</text>

          <rect x="150" y="368" width="420" height="64" rx="14" fill="var(--bg)" stroke="var(--fg)" />
          <rect x="166" y="384" width="18" height="32" rx="3" fill="var(--accent)" />
          <text x="198" y="400" class="detail">{phase >= 2 ? t('draft cleared', '草稿已清空') : t('tidying your words…', '正在整理你的文字…')}</text>
          <rect x="392" y="384" width="162" height="30" rx="15" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="473" y="404" text-anchor="middle" class="detail">{capsule(phase >= 1 ? 'low' : 'setting')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`${VOXT_THINK_REQUESTS} requests · only the second one counts`, `${VOXT_THINK_REQUESTS} 次请求 · 只算第二次`)}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONLY THE NEW ANSWER LANDS', '只留新的回答')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('once into the app, once into history', '插进 app 一次，历史一条')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="110" rx="12" fill="var(--bg)" stroke="var(--gen)" />
          <text x="24" y="84" class="detail">{t('tidied:', '整理好了：')}</text>
          {#if $lang === 'zh'}
            <text x="24" y="118" class="result">“把报告周四发给 Priya。”</text>
          {:else}
            <text x="24" y="110" class="result">“Send the report to Priya</text>
            <text x="24" y="130" class="result">on Thursday.”</text>
          {/if}
          <rect x="64" y="140" width="212" height="24" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="170" y="157" text-anchor="middle" class="detail">{capsule('low')}</text>

          <line x1="150" y1="174" x2="150" y2="204" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 1 ? 'url(#tlArrow)' : 'url(#tlArrowMuted)'} />
          {#if phase >= 1}<text x="162" y="194" class="detail" fill="var(--accent)">{t(`paste ${VOXT_THINK_PASTES} ×`, `插入 ${VOXT_THINK_PASTES} 次`)}</text>{/if}

          <rect x="12" y="212" width="276" height="70" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="236" class="label">{t('THE APP AT THE CURSOR', '光标处的 app')}</text>
          <text x="24" y="260" class="detail">{t('one result, inserted once', '一份结果，插入一次')}</text>

          <rect x="12" y="300" width="276" height="80" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="324" class="label">{t('HISTORY', '历史')}</text>
          <text x="24" y="348" class="detail">{`${VOXT_THINK_HISTORY} ${t('record · done', '条 · 成功')}`}</text>
          <text x="24" y="368" class="detail" fill="var(--muted)">{t('holds this answer', '记的是这版回答')}</text>

          <rect x="12" y="398" width="276" height="80" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="422" class="label">{t('LANGUAGE MODELS · THINKING', '语言模型 · 思考')}</text>
          <text x="24" y="446" class="detail">{settingName()}{t(' (default)', '（默认）')}</text>
          <text x="24" y="466" class="detail" fill="var(--muted)">{t('unchanged', '没变')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the chosen level is not saved back', '为这一次选的档不写回设置')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the app keeps only the second answer', 'app 只收到第二次的回答')}</text>
        {:else}
          <rect x="90" y="88" width="540" height="82" rx="14" fill="var(--bg)" stroke="var(--gen)" />
          <rect x="106" y="112" width="18" height="30" rx="3" fill="var(--accent)" />
          <text x="138" y="120" class="detail">{t('tidied:', '整理好了：')}</text>
          <text x="138" y="148" class="result">{t('“Send the report to Priya on Thursday.”', '“把报告周四发给 Priya。”')}</text>
          <rect x="392" y="96" width="222" height="28" rx="14" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="503" y="115" text-anchor="middle" class="detail">{capsule('low')}</text>

          <line x1="500" y1="170" x2="500" y2="214" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 1 ? 'url(#tlArrow)' : 'url(#tlArrowMuted)'} />
          {#if phase >= 1}<text x="512" y="198" class="detail" fill="var(--accent)">{t(`paste ${VOXT_THINK_PASTES} ×`, `插入 ${VOXT_THINK_PASTES} 次`)}</text>{/if}

          <rect x="400" y="222" width="230" height="86" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="416" y="246" class="label">{t('THE APP AT THE CURSOR', '光标处的 app')}</text>
          <text x="416" y="272" class="detail">{t('one result, inserted once', '一份结果，插入一次')}</text>
          <text x="416" y="294" class="detail" fill="var(--muted)">{t('the stopped answer never arrives', '停下的回答不会到这里')}</text>

          <rect x="60" y="222" width="300" height="86" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="76" y="246" class="label">{t('HISTORY', '历史')}</text>
          <text x="76" y="272" class="detail">{`${VOXT_THINK_HISTORY} ${t('record · done', '条 · 成功')}`}</text>
          <text x="76" y="294" class="detail" fill="var(--muted)">{t('holds this answer', '记的是这版回答')}</text>

          <rect x="60" y="330" width="300" height="80" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="76" y="354" class="label">{t('LANGUAGE MODELS · THINKING', '语言模型 · 思考')}</text>
          <text x="76" y="380" class="formula">{settingName()}{t(' (default)', '（默认）')}</text>
          <text x="344" y="380" text-anchor="end" class="detail" fill="var(--muted)">{t('unchanged', '没变')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a level chosen for one request is not saved back to the service', '为一次请求选的档，不写回服务设置')}</text>
        {/if}
      {:else}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHERE THE BUTTON APPEARS', '按钮在哪些时候出现')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('four cases, one control', '四种情况，同一个控件')}</text>

        {#if phone}
          {#each [
            [t('Tidying or writing, on a service with levels', '整理或写回答，服务有强度'), t('capsule shown', '显示胶囊')],
            [t('Escape while the menu is open', '菜单开着时按取消键'), t('closes the menu first', '先关菜单')],
            [t('Pick the level already in force', '选当前正在用的那一档'), t('nothing changes', '什么都不改')],
            [t('Service offers no levels', '服务没有强度'), t('no capsule', '没有胶囊')],
          ] as row, i}
            {@const y = 68 + i * 104}
            {#if phase >= i}
              <rect in:fade={{ duration: 250 }} x="12" y={y} width="276" height="88" rx="9" fill={i === 0 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={i === 0 ? 'var(--gen)' : 'var(--line)'} />
              <text x="24" y={y + 24} class="label">{`${i + 1} · ${row[0]}`}</text>
              <text x="24" y={y + 56} class={i === 0 ? 'detail amber' : 'detail'}>{row[1]}</text>
            {/if}
          {/each}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('answer cards have their own thinking button', '答案卡上另有一颗思考强度按钮')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Ch. 19 Step 1', '第 19 章第 1 步')}</text>
        {:else}
          {#each [
            [t('Tidying a dictation, or writing a translation or rewrite, on a service with levels', '在支持强度的服务上整理听写，或在写翻译、改写'), t('the pill shows the level capsule', '浮窗显示强度胶囊')],
            [t('Escape while the menu is open', '菜单开着时按取消键'), t('the menu closes first; the next press does the usual job', '先关菜单；再按才是原来的动作')],
            [t('Pick the level already in force', '选当前正在用的那一档'), t('the menu closes, nothing is re-asked', '菜单关上，不重问')],
            [t('A service with no levels, or a local model', '服务没有强度，或本机模型'), t('no capsule at all', '根本没有胶囊')],
          ] as row, i}
            {@const y = 82 + i * 78}
            {#if phase >= i}
              <rect in:fade={{ duration: 250 }} x="60" y={y} width="600" height="66" rx="9" fill={i === 0 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={i === 0 ? 'var(--gen)' : 'var(--line)'} />
              <text x="78" y={y + 26} class="label">{`${i + 1} · ${row[0]}`}</text>
              <text x="78" y={y + 50} class={i === 0 ? 'detail amber' : 'detail'}>{row[1]}</text>
            {/if}
          {/each}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('rewrite and translate answer cards have their own thinking button', '改写、翻译的答案卡上另有一颗思考强度按钮')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Ch. 19 Step 1 · this capsule lives on the pill', '第 19 章第 1 步 · 这颗胶囊在浮窗上')}</text>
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
