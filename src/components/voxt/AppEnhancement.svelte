<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_SCENE_URL_TIMEOUT_MS,
    VOXT_SCENE_DOC_VERSION,
    VOXT_SCENE_GROUP_FIELDS,
    VOXT_SCENE_DEMO_RAW_URL,
    VOXT_SCENE_DEMO_HOST_PATH,
    VOXT_SCENE_DEMO_PATTERN_LONG,
    VOXT_SCENE_DEMO_PATTERN_SHORT,
    VOXT_SCENE_DEMO_LONG_FIXED,
    VOXT_SCENE_DEMO_SHORT_FIXED,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'One dictation lands in different apps. Voxt picks a group from the app in front, its browser tab and the feature.',
    captionZh: '同一次听写会落进不同应用。Voxt 用前台应用、它的浏览器标签和当前功能来挑一个分组。',
  }, {
    caption: 'One document on disk holds every group; Voxt reads it once into a running copy. An edit swaps that copy first, and a save later writes the whole document.',
    captionZh: '所有分组都在磁盘上一份文档里；Voxt 启动时读一次，存成副本。改一下先换副本，稍后再把整份文档写回磁盘。',
  }, {
    caption: "A browser tab's address is cut to a host and path. Only rules for that host compete; the rule with the most fixed characters wins.",
    captionZh: '浏览器标签的地址只留主机和路径。只有管这台主机的规则才参与比较，固定字符最多的胜出。',
  }, {
    caption: 'Four separate examples: a URL rule wins first, then the front app\'s group, then none.',
    captionZh: '四个独立的例子。先看网址规则，再看前台应用的分组，最后可能没有。',
  }, {
    caption: 'A matched group changes three things. It adds a scene, overrides the Transcribe clean-up, and sets the features and key.',
    captionZh: '命中的分组改三件事。它加一层场景、覆盖听写清理，并定下功能和插入按键。',
  }];

  const ariaLabels = [{
    en: 'A dictation starts in Chrome on a mail tab, for the Transcribe feature. The tab address is read in the background and arrives; the session then resolves to the mail group. A session waits at most 800 milliseconds for that address; if it never comes, the browser is matched as an app.',
    zh: '一次听写从 Chrome 的邮件标签开始，功能是听写整理。标签地址在后台读取并到达，会话随后匹配到邮件分组。一次会话最多等这个地址 800 毫秒；一直读不到，就把浏览器当成普通应用来匹配。',
  }, {
    en: 'The rules are one document on disk named appctx:rules, version 1. Each group carries an id, its unique key: a group with no id cannot be told apart, so parsing drops it. The app reads the document once at startup into a running copy that sessions read. An edit swaps that running copy at once; after a short pause a save writes the newest whole document to disk.',
    zh: '规则是磁盘上一份叫 appctx:rules 的文档，版本 1。每个分组都有一个 id，是它在文档里的唯一编号；没有 id 就没法区分，解析时会整组丢掉。应用在启动时读一次，放进一个会话要读的运行副本。改一下立刻换运行副本；停一下之后，保存再把最新的整份文档写回磁盘。',
  }, {
    en: 'The tab address is canonicalized: the scheme, www., port, query and fragment are dropped and the rest is lower-cased, leaving mail.google.com/mail/u/0. Every group rule is a candidate, but only the rules for this host can match: mail.google.com/mail/* has 21 fixed characters and mail.google.com/* has 16. A rule for another host, *.notion.so, cannot match mail.google.com. The longer rule wins, and a rule without a path means the whole site.',
    zh: '标签地址先规范化：去掉协议、www.、端口、问号和片段，其余转小写，得到 mail.google.com/mail/u/0。所有分组的规则都是候选，但只有管这台主机的规则能命中：mail.google.com/mail/* 有 21 个固定字符，mail.google.com/* 有 16 个。另一台主机的规则 *.notion.so 不可能命中 mail.google.com。长的胜出，不带路径的规则等于整个站点。',
  }, {
    en: 'Four separate examples of one decision. First a URL rule matching the tab wins. With none, the group the front app belongs to is used; when the front app is a browser, that browser group is the same lookup as any app group. With no group, the feature uses its global rules only. Disabled groups and groups not enabled for this feature are skipped as if they were absent.',
    zh: '同一个决定的四个独立例子。先看命中标签的网址规则。没有规则，就用前台应用所在的分组；当前台应用是浏览器时，它的浏览器分组和其他应用分组是同一次查找。都没有，功能只用全局规则。停用的分组和不作用于当前功能的分组，当作不存在。',
  }, {
    en: 'The matched group changes three things without deleting the base prompt. First it adds a scene layer after the task and dictionary: the app name and the group prompt. Second it can override the Transcribe clean-up as on, off, or default to the global setting. Third it picks which features it applies to, T for Transcribe, Tr for Translate and Rw for Rewrite, and an optional key pressed after inserting.',
    zh: '命中的分组改三件事，但不删掉基础提示词。第一，在任务和词典之后加一层场景：应用名和分组提示词。第二，可以覆盖听写整理的清理，选开、关或跟随全局。第三，选择作用于哪些功能：T 是听写、Tr 是翻译、Rw 是改写；还能选插入后按的一个键。',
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
  const H = $derived((phone ? [560, 620, 600, 620, 640] : [380, 440, 430, 440, 440])[step]);

  const PHASE_COUNTS = [4, 4, 4, 4, 4];
  const PHASE_MS = 1300;
  const REST_MS = 2600;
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

  const fields = ['id', 'name', 'enabled', 'prompt', 'apps', 'urls', 'autoKey', 'features', 'transcribeCleanup'];

  const example = $derived(step === 3
    ? [
        { app: 'Chrome · mail.google.com', group: 'G-Mail', stop: 1, src: 'URL rule wins' },
        { app: 'Chrome · github.com', group: 'G-Browse', stop: 2, src: 'browser group' },
        { app: 'Terminal', group: 'G-Code', stop: 2, src: 'front app' },
        { app: 'Notes', group: 'none', stop: 3, src: 'global rules' },
      ][Math.min(phase, 3)]
    : null);

  const layerState = $derived(step === 4
    ? { scene: phase >= 1, cleanupOff: phase >= 2, scope: phase >= 3 }
    : null);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}
      data-step0-addr={step === 0 ? (phase >= 1 ? 'in' : 'wait') : 'n/a'}
      data-step0-group={step === 0 && phase >= 2 ? 'mail' : 'n/a'}
      data-step1-fields={step === 1 ? (phase >= 1 ? 'open' : 'closed') : 'n/a'}
      data-step1-id={step === 1 ? (phase >= 2 ? 'shown' : 'n/a') : 'n/a'}
      data-step1-swap={step === 1 && phase >= 3 ? 'yes' : 'n/a'}
      data-step2-canon={step === 2 ? (phase >= 1 ? 'yes' : 'raw') : 'n/a'}
      data-step2-winner={step === 2 && phase >= 3 ? 'long' : 'n/a'}
      data-step3-example={example ? String(Math.min(phase, 3) + 1) : 'n/a'}
      data-step3-row={example ? String(example.stop) : 'n/a'}
      data-step3-group={example ? example.group : 'n/a'}
      data-step4-scene={layerState ? (layerState.scene ? 'on' : 'off') : 'n/a'}
      data-step4-cleanup={layerState ? (layerState.cleanupOff ? 'off' : 'global') : 'n/a'}>
      <defs>
        <marker id="aeArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHERE DOES THIS DICTATION GO?', '这次听写去哪里？')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('app + tab + feature → one group', '应用 + 标签 + 功能 → 一个分组')}</text>

        <rect x={phone ? 12 : 30} y="76" width={phone ? 276 : 300} height={phone ? 168 : 148} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 24 : 44} y={phone ? 96 : 100} class="boxtitle">{t('THIS SESSION', '这次会话')}</text>
        <text x={phone ? 24 : 44} y={phone ? 122 : 126} class="mono">{t('app: Chrome', '应用：Chrome')}</text>
        <text x={phone ? 24 : 44} y={phone ? 144 : 148} class="mono">{t('feature: Transcribe', '功能：听写整理')}</text>
        <text x={phone ? 24 : 44} y={phone ? 166 : 170} class="mono" fill={phase >= 1 ? 'var(--fg)' : 'var(--muted)'}>{t('tab: ', '标签：')}{phase >= 1 ? 'mail.google.com/mail/u/0' : '…'}</text>
        {#if phase === 0}
          <text x={phone ? 24 : 44} y={phone ? 188 : 192} class="detail" fill="var(--muted)">{t(`reading the address (≤ ${VOXT_SCENE_URL_TIMEOUT_MS} ms)`, `正在读地址（≤ ${VOXT_SCENE_URL_TIMEOUT_MS} 毫秒）`)}</text>
        {:else}
          <text x={phone ? 24 : 44} y={phone ? 188 : 192} class="detail" fill="var(--accent)">{t('address in', '地址到了')}</text>
        {/if}

        <line x1={phone ? 150 : 338} y1="150" x2={phone ? 150 : 396} y2="150" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end="url(#aeArrow)" />

        <rect x={phone ? 12 : 404} y={phone ? 268 : 90} width={phone ? 276 : 286} height={phone ? 110 : 120} rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 24 : 420} y={phone ? 290 : 112} class="boxtitle">{t('RESOLVED GROUP', '匹配到的分组')}</text>
        {#if phase >= 2}
          <text x={phone ? 24 : 420} y={phone ? 318 : 140} class="slab strong">{t('G-Mail', '邮件组')}</text>
          <text x={phone ? 24 : 420} y={phone ? 342 : 162} class="detail">{t('matched by a URL rule', '由网址规则命中')}</text>
        {:else}
          <text x={phone ? 24 : 420} y={phone ? 318 : 140} class="detail" fill="var(--muted)">{t('checking the address first', '先看地址')}</text>
        {/if}
        {#if phase >= 3}
          <text x={phone ? 24 : 420} y={phone ? 366 : 188} class="detail" fill="var(--accent)">{t('the scene layer waits for this group', '场景层等这个分组')}</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`no address in ${VOXT_SCENE_URL_TIMEOUT_MS} ms:`, `${VOXT_SCENE_URL_TIMEOUT_MS} 毫秒没地址：`)}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the browser is matched as an app', '把浏览器当普通应用')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`no address in ${VOXT_SCENE_URL_TIMEOUT_MS} ms: the browser is matched as an app`, `${VOXT_SCENE_URL_TIMEOUT_MS} 毫秒没地址：把浏览器当普通应用`)}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE DOCUMENT, MANY GROUPS', '一份文档，很多分组')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t(`appctx:rules · version ${VOXT_SCENE_DOC_VERSION}`, `appctx:rules · 版本 ${VOXT_SCENE_DOC_VERSION}`)}</text>

        {#if phase < 3}
          {#if phone}
            <rect x="12" y="76" width="276" height="200" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="24" y="98" class="boxtitle">{t('ON DISK: appctx:rules', '磁盘上：appctx:rules')}</text>
            <text x="24" y="122" class="mono">{t('G-Mail', '邮件组')}</text>
            <text x="24" y="144" class="mono">{t('G-Code (disabled)', '代码组（停用）')}</text>
            <text x="24" y="166" class="mono" fill={phase >= 2 ? 'var(--muted)' : 'var(--fg)'}>{t('no-id group', '没有 id 的分组')}</text>
            {#if phase >= 2}
              <line x1="24" y1="162" x2="150" y2="162" stroke="var(--muted)" stroke-width="1" />
              <text x="24" y="190" class="detail" fill="var(--muted)">{t("id = the group's unique key", 'id 是这一组唯一的编号')}</text>
              <text x="24" y="210" class="detail" fill="var(--muted)">{t('no id → cannot tell it apart', '没有 id → 分不清是哪一组')}</text>
              <text x="24" y="230" class="detail" fill="var(--muted)">{t('so it is dropped; duplicates removed', '所以丢掉；重复的也去掉')}</text>
            {/if}

            {#if phase >= 1}
              <rect x="12" y="288" width="276" height="160" rx="9" fill="var(--bg)" stroke="var(--accent)" />
              <text x="24" y="310" class="boxtitle">{t('G-MAIL · FIELDS', '邮件组 · 字段')}</text>
              {#each fields as f, i}
                <text x={24 + (i % 2) * 140} y={334 + Math.floor(i / 2) * 20} class="mono">{f}</text>
              {/each}
              <text x="24" y="436" class="detail">{VOXT_SCENE_GROUP_FIELDS} {t('fields', '个字段')}</text>
            {/if}
          {:else}
            <rect x="26" y="76" width="270" height="200" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="42" y="100" class="boxtitle">{t('ON DISK: appctx:rules', '磁盘上：appctx:rules')}</text>
            <text x="42" y="128" class="mono">{t('G-Mail', '邮件组')}</text>
            <text x="42" y="152" class="mono">{t('G-Code (disabled)', '代码组（停用）')}</text>
            <text x="42" y="176" class="mono" fill={phase >= 2 ? 'var(--muted)' : 'var(--fg)'}>{t('no-id group', '没有 id 的分组')}</text>
            {#if phase >= 2}
              <line x1="42" y1="172" x2="170" y2="172" stroke="var(--muted)" stroke-width="1" />
              <text x="42" y="200" class="detail" fill="var(--muted)">{t("id = the group's unique key", 'id 是这一组唯一的编号')}</text>
              <text x="42" y="220" class="detail" fill="var(--muted)">{t('no id → cannot tell it apart', '没有 id → 分不清是哪一组')}</text>
              <text x="42" y="240" class="detail" fill="var(--muted)">{t('so it is dropped; duplicates removed', '所以丢掉；重复的也去掉')}</text>
            {/if}

            {#if phase >= 1}
              <rect x="320" y="76" width="210" height="176" rx="9" fill="var(--bg)" stroke="var(--accent)" />
              <text x="336" y="100" class="boxtitle">{t('G-MAIL · FIELDS', '邮件组 · 字段')}</text>
              {#each fields as f, i}
                <text x={336 + (i % 2) * 104} y={124 + Math.floor(i / 2) * 18} class="mono">{f}</text>
              {/each}
              <text x="336" y="222" class="detail">{VOXT_SCENE_GROUP_FIELDS} {t('fields', '个字段')}</text>
            {/if}
          {/if}
        {:else if phone}
          <rect x="12" y="76" width="276" height="86" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="98" class="boxtitle">{t('ON DISK', '磁盘上')}</text>
          <text x="24" y="122" class="mono">appctx:rules</text>
          <text x="24" y="144" class="detail">{t('one whole document', '一整份文档')}</text>

          <rect x="12" y="198" width="276" height="100" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="220" class="boxtitle">{t('RUNNING COPY', '运行副本')}</text>
          <text x="24" y="244" class="detail">{t("in the app's memory", '在应用的内存里')}</text>
          <text x="24" y="266" class="detail">{t('sessions read this copy', '会话读这份副本')}</text>
          <text x="24" y="288" class="detail">{t('an edit swaps it whole', '改一下整份换掉')}</text>

          <rect x="12" y="334" width="276" height="64" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="356" class="boxtitle">{t('SESSION', '会话')}</text>
          <text x="24" y="380" class="detail">{t('asks for one group', '来要一个分组')}</text>

          <line x1="150" y1="162" x2="150" y2="198" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#aeArrow)" />
          <text x="158" y="184" class="detail" fill="var(--accent)">{t('startup: read once', '启动：读一次')}</text>
          <line x1="120" y1="198" x2="120" y2="162" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#aeArrow)" />
          <text x="112" y="184" text-anchor="end" class="detail" fill="var(--accent)">{t('save: whole doc', '保存：整份写回')}</text>
          <line x1="150" y1="298" x2="150" y2="334" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#aeArrow)" />
          <text x="158" y="320" class="detail" fill="var(--accent)">{t('reads the copy', '读这份副本')}</text>
        {:else}
          <rect x="26" y="110" width="196" height="118" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="134" class="boxtitle">{t('ON DISK', '磁盘上')}</text>
          <text x="42" y="160" class="mono">appctx:rules</text>
          <text x="42" y="184" class="detail">{t('one whole document', '一整份文档')}</text>
          <text x="42" y="206" class="detail" fill="var(--muted)">{t('no id → group dropped', '没有 id → 整组丢掉')}</text>

          <rect x="300" y="110" width="196" height="118" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="316" y="134" class="boxtitle">{t('RUNNING COPY', '运行副本')}</text>
          <text x="316" y="160" class="detail">{t("in the app's memory", '在应用的内存里')}</text>
          <text x="316" y="184" class="detail">{t('sessions read this', '会话读这份')}</text>
          <text x="316" y="206" class="detail">{t('an edit swaps it whole', '改一下整份换掉')}</text>

          <rect x="574" y="110" width="120" height="118" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="590" y="134" class="boxtitle">{t('SESSION', '会话')}</text>
          <text x="590" y="160" class="detail">{t('asks for', '来要')}</text>
          <text x="590" y="184" class="detail">{t('one group', '一个分组')}</text>

          <line x1="222" y1="150" x2="300" y2="150" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#aeArrow)" />
          <text x="261" y="142" text-anchor="middle" class="detail" fill="var(--accent)">{t('read once', '读一次')}</text>
          <line x1="300" y1="196" x2="222" y2="196" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#aeArrow)" />
          <text x="261" y="214" text-anchor="middle" class="detail" fill="var(--accent)">{t('save: whole doc', '保存：整份')}</text>
          <line x1="496" y1="150" x2="574" y2="150" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#aeArrow)" />
          <text x="535" y="142" text-anchor="middle" class="detail" fill="var(--accent)">{t('reads', '读')}</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('read once at startup', '启动时读一次')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('an edit swaps the copy; a save writes it', '改一下换副本，稍后整份写回')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('read once at startup; an edit swaps the running copy, a save writes the whole document', '启动时读一次；改一下换运行副本，稍后保存把整份文档写回')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('A TAB ADDRESS → HOST + PATH', '标签地址 → 主机 + 路径')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('lower-case, no scheme, no query', '转小写，去协议，去问号')}</text>

        <text x={phone ? 16 : 30} y={phone ? 78 : 92} class="boxtitle">{t('RAW URL', '原始地址')}</text>
        <text x={phone ? 16 : 30} y={phone ? 100 : 116} class="mono" fill={phase >= 1 ? 'var(--muted)' : 'var(--fg)'}>
          {phone ? 'www.mail.google.com/mail/u/0' : VOXT_SCENE_DEMO_RAW_URL}
        </text>

        {#if phase >= 1}
          <text x={phone ? 16 : 30} y={phone ? 136 : 150} class="boxtitle">{t('CANONICAL ADDRESS', '规范化地址')}</text>
          <text x={phone ? 16 : 30} y={phone ? 158 : 174} class="mono strong" fill="var(--accent)">{VOXT_SCENE_DEMO_HOST_PATH}</text>
          <text x={phone ? 16 : 30} y={phone ? 180 : 196} class="detail">{t('scheme, www., port, ?query and #fragment dropped', '去掉协议、www.、端口、问号和片段')}</text>
        {/if}

        {#if phase >= 2}
          <rect x={phone ? 12 : 30} y={phone ? 200 : 222} width={phone ? 276 : 330} height={phone ? 190 : 150} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 24 : 46} y={phone ? 222 : 246} class="boxtitle">{t('CANDIDATE RULES (ALL GROUPS)', '全部候选规则（所有分组）')}</text>
          <text x={phone ? 24 : 46} y={phone ? 244 : 268} class="detail">{t('for mail.google.com:', '管 mail.google.com 的：')}</text>
          <text x={phone ? 24 : 46} y={phone ? 266 : 290} class="mono">{VOXT_SCENE_DEMO_PATTERN_SHORT} · {VOXT_SCENE_DEMO_SHORT_FIXED} {t('fixed', '个固定')}</text>
          <text x={phone ? 24 : 46} y={phone ? 288 : 312} class="mono">{VOXT_SCENE_DEMO_PATTERN_LONG} · {VOXT_SCENE_DEMO_LONG_FIXED} {t('fixed', '个固定')}</text>
          <text x={phone ? 24 : 46} y={phone ? 312 : 336} class="detail" fill="var(--muted)">{t('other host, no match:', '别的机器，不命中：')}</text>
          <text x={phone ? 24 : 46} y={phone ? 332 : 358} class="mono" fill="var(--muted)">*.notion.so</text>
        {/if}

        {#if phase >= 3}
          <rect x={phone ? 12 : 390} y={phone ? 398 : 222} width={phone ? 276 : 300} height={phone ? 110 : 150} rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 24 : 406} y={phone ? 420 : 246} class="boxtitle">{t('WINNER: MOST FIXED', '胜出：固定字符最多')}</text>
          <text x={phone ? 24 : 406} y={phone ? 446 : 274} class="mono strong" fill="var(--accent)">{VOXT_SCENE_DEMO_PATTERN_LONG}</text>
          <text x={phone ? 24 : 406} y={phone ? 470 : 298} class="detail">{VOXT_SCENE_DEMO_LONG_FIXED} &gt; {VOXT_SCENE_DEMO_SHORT_FIXED}</text>
          <text x={phone ? 24 : 406} y={phone ? 492 : 320} class="detail">{t('a tie goes to the earlier group', '一样长就取更早的分组')}</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('a rule without a path means the whole site', '不带路径的规则等于整个站点')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('*.notion.so matches notion.so, not this host', '*.notion.so 匹配 notion.so，不匹配这台主机')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a rule without a path means the whole site; *.notion.so matches notion.so, not this host', '不带路径的规则等于整个站点；*.notion.so 匹配 notion.so，不匹配这台主机')}</text>
        {/if}
      {/if}

      {#if step === 3 && example}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHICH GROUP WINS?', '哪个分组胜出？')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('four separate examples · first hit wins', '四个独立的例子 · 先命中先用')}</text>

        <rect x={phone ? 12 : 26} y="72" width={phone ? 276 : 388} height={phone ? 180 : 170} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 24 : 42} y={phone ? 94 : 96} class="boxtitle">{t('MATCH ORDER', '匹配顺序')}</text>

        <text x={phone ? 24 : 42} y={phone ? 120 : 124} class="mono" fill={example.stop === 1 ? 'var(--accent)' : 'var(--fg)'}>1 {t('a URL rule matches the tab', '网址规则命中标签')}</text>
        <text x={phone ? 24 : 42} y={phone ? 148 : 152} class="mono" fill={example.stop === 2 ? 'var(--accent)' : 'var(--fg)'}>2 {t('the group the front app is in', '前台应用所在的分组')}</text>
        <text x={phone ? 24 : 42} y={phone ? 176 : 180} class="mono" fill={example.stop === 3 ? 'var(--accent)' : 'var(--muted)'}>3 {t('no group: global rules', '没有分组：全局规则')}</text>

        {#if phone}
          <text x="24" y="206" class="detail" fill="var(--muted)">{t("a browser's own group is this same", '浏览器的分组就是这一次')}</text>
          <text x="24" y="224" class="detail" fill="var(--muted)">{t('lookup, not a second row', '查找，不是另一行')}</text>
        {:else}
          <text x="42" y="208" class="detail" fill="var(--muted)">{t("a browser's own group is this same lookup, not a second row", '浏览器的分组就是这一次查找，不是另一行')}</text>
        {/if}

        <rect x="12" y={phone ? 266 : 258} width={phone ? 276 : 388} height={phone ? 120 : 120} rx="9" fill="var(--bg)" stroke="var(--accent)" />
        <text x={phone ? 24 : 42} y={phone ? 290 : 282} class="boxtitle">{t(`EXAMPLE ${Math.min(phase, 3) + 1} OF 4`, `第 ${Math.min(phase, 3) + 1} 个例子（共 4 个）`)}</text>
        <text x={phone ? 24 : 42} y={phone ? 316 : 308} class="mono">{t('front: ', '前台：')}{example.app}</text>
        <text x={phone ? 24 : 42} y={phone ? 342 : 332} class="mono">{t('group: ', '分组：')}{example.group}</text>
        <text x={phone ? 24 : 42} y={phone ? 368 : 356} class="detail" fill="var(--accent)">{t('hit by: ', '命中依据：')}{example.src}</text>

        {#if phone}
          <rect x="12" y="398" width="276" height="130" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="422" class="boxtitle">{t('GROUPS', '分组')}</text>
          <text x="24" y="448" class="mono">G-Mail = mail rule</text>
          <text x="24" y="470" class="mono">G-Browse = Chrome</text>
          <text x="24" y="492" class="mono">G-Code = Terminal</text>
          <text x="24" y="514" class="mono">Notes = no group</text>
        {:else}
          <rect x="430" y="72" width="264" height="170" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="448" y="96" class="boxtitle">{t('GROUPS', '分组')}</text>
          <text x="448" y="124" class="mono">G-Mail = mail rule</text>
          <text x="448" y="148" class="mono">G-Browse = Chrome</text>
          <text x="448" y="172" class="mono">G-Code = Terminal</text>
          <text x="448" y="196" class="mono">Notes = no group</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('disabled groups are skipped', '停用的分组跳过')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('groups for other features too', '不作用于当前功能的也跳过')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('disabled groups and groups not enabled for this feature are skipped', '停用的分组和不作用于当前功能的分组都跳过')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHAT A GROUP CHANGES', '分组改了什么')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('three changes; the base prompt stays', '改三件事；基础提示词留着')}</text>

        <rect x={phone ? 12 : 30} y="72" width={phone ? 276 : 320} height={phone ? 200 : 300} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 24 : 46} y={phone ? 94 : 96} class="boxtitle">{t('SYSTEM PROMPT', '系统提示词')}</text>
        <text x={phone ? 24 : 46} y={phone ? 122 : 126} class="mono">Role · Input</text>
        <text x={phone ? 24 : 46} y={phone ? 148 : 156} class="mono" fill={layerState?.cleanupOff ? 'var(--muted)' : 'var(--fg)'}>{t('Cleanup', '基础清理')}{layerState?.cleanupOff ? t(' · off here', ' · 这组关掉') : ''}</text>
        <text x={phone ? 24 : 46} y={phone ? 174 : 186} class="mono">Task · Dictionary</text>
        {#if layerState?.scene}
          <text x={phone ? 24 : 46} y={phone ? 200 : 216} class="mono strong" fill="var(--accent)">{t('Scene: Slack', '场景：Slack')}</text>
          <text x={phone ? 24 : 46} y={phone ? 222 : 240} class="detail" fill="var(--accent)">{t('“rules for this app”', '「这个应用的规则」')}</text>
        {/if}
        <text x={phone ? 24 : 46} y={phone ? 256 : 300} class="mono">{t('Output contract', '输出约定')}</text>

        {#if layerState?.scene}
          <rect x={phone ? 12 : 376} y={phone ? 280 : 72} width={phone ? 276 : 316} height={phone ? 90 : 108} rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 24 : 392} y={phone ? 302 : 96} class="boxtitle">{t('1 · SCENE LAYER', '1 · 场景这一层')}</text>
          <text x={phone ? 24 : 392} y={phone ? 326 : 122} class="detail">{t('app name + the group prompt', '应用名 + 分组提示词')}</text>
          <text x={phone ? 24 : 392} y={phone ? 348 : 146} class="detail">{t('added; the base stays', '加上去，基础留着')}</text>
        {/if}

        {#if layerState?.cleanupOff}
          <rect x={phone ? 12 : 376} y={phone ? 382 : 192} width={phone ? 276 : 316} height={phone ? 80 : 96} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 24 : 392} y={phone ? 404 : 216} class="boxtitle">{t('2 · TRANSCRIBE CLEAN-UP', '2 · 听写整理的清理')}</text>
          <text x={phone ? 24 : 392} y={phone ? 428 : 240} class="mono">{t('off here  (on / default)', '这里关（或开 / 跟随全局）')}</text>
        {/if}

        {#if layerState?.scope}
          <rect x={phone ? 12 : 376} y={phone ? 474 : 300} width={phone ? 276 : 316} height={phone ? 120 : 120} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 24 : 392} y={phone ? 496 : 324} class="boxtitle">{t('3 · FEATURES AND KEY', '3 · 功能和按键')}</text>
          <text x={phone ? 24 : 392} y={phone ? 520 : 348} class="detail">{t('T=Transcribe  Tr=Translate  Rw=Rewrite', 'T=听写  Tr=翻译  Rw=改写')}</text>
          <text x={phone ? 24 : 392} y={phone ? 542 : 372} class="mono">{t('T on · Tr off · Rw on', '听写开 · 翻译关 · 改写开')}</text>
          <text x={phone ? 24 : 392} y={phone ? 566 : 396} class="detail">{t('after insert: Return', '插入后按：Return')}</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('scene template: “The text goes into', '场景模板：「文字要进')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('{{APP_NAME}}. The user\'s rules: …”', '{{APP_NAME}}。用户的规则：……」')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('template: “The text goes into {{APP_NAME}}. The user\'s rules: …”', '模板：「文字要进 {{APP_NAME}}。用户的规则：……」')}</text>
        {/if}
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? W - 80 : 640} y={phone ? 56 : 20} minPx={10} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .viz { position: relative; }
  .title { font-size: 15px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 12px; font-weight: 600; fill: var(--accent); }
  .detail { font-size: 11px; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .detail, .mono, .footnote { font-size: 11px; }
  }
</style>
