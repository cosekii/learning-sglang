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
    caption: 'All groups live in one document. Voxt reads it once at startup and swaps a whole copy into the running sessions.',
    captionZh: '所有分组存在同一份文档里。Voxt 启动时读一次，把整份副本换给正在运行的会话。',
  }, {
    caption: "A browser tab's address is cut to a host and path. The rule with the most fixed characters wins.",
    captionZh: '浏览器标签的地址只留主机和路径。固定字符最多的规则胜出。',
  }, {
    caption: 'With no address or no URL rule, the browser\'s own group comes first. Then the front app\'s group, then no group.',
    captionZh: '没有地址或没有网址规则时，先看浏览器自己的分组。再看前台应用的分组，最后是全局规则。',
  }, {
    caption: "A matched group adds a scene layer to the prompt. It does not replace the feature's own rules.",
    captionZh: '命中的分组在提示词上加一层场景。它不会替换功能自己的规则。',
  }];

  const ariaLabels = [{
    en: 'A dictation starts in Chrome on a mail tab, for the Transcribe feature. The tab address is read in the background and arrives; the session then resolves to the mail group. A session waits at most 800 milliseconds for that address; if it never comes, the browser is matched as an app.',
    zh: '一次听写从 Chrome 的邮件标签开始，功能是听写整理。标签地址在后台读取并到达，会话随后匹配到邮件分组。一次会话最多等这个地址 800 毫秒；一直读不到，就把浏览器当成普通应用来匹配。',
  }, {
    en: 'The rules are one document named appctx:rules, version 1, read once at startup. Each group has nine fields: id, name, enabled, prompt, apps, urls, autoKey, features and transcribeCleanup. Parsing drops a group with no id and removes duplicate apps and URL rules; each save writes the newest whole document, and sessions read a swapped whole copy.',
    zh: '规则是一份叫 appctx:rules 的文档，版本 1，启动时读一次。每个分组有九个字段：id、name、enabled、prompt、apps、urls、autoKey、features 和 transcribeCleanup。解析会丢掉没有 id 的分组，去掉重复的应用和网址规则；每次保存写回最新的整份文档，会话读的是整份换过的副本。',
  }, {
    en: 'The tab address is canonicalized: the scheme, www., port, query and fragment are dropped and the rest is lower-cased, leaving mail.google.com/mail/u/0. Two rules match this host: mail.google.com/mail/* has 21 fixed characters and mail.google.com/* has 16. The longer one wins. A rule without a path means the whole site, and *.notion.so also matches notion.so.',
    zh: '标签地址先规范化：去掉协议、www.、端口、问号和片段，其余转小写，得到 mail.google.com/mail/u/0。两条规则命中这台主机：mail.google.com/mail/* 有 21 个固定字符，mail.google.com/* 有 16 个，长的胜出。不带路径的规则等于整个站点，*.notion.so 也能匹配 notion.so。',
  }, {
    en: 'First a URL rule is tried. With none, or with no address read in 800 milliseconds, the group the browser itself belongs to is used. Next, the group the front app belongs to. With no group, the feature uses its global rules only. Disabled groups and groups not enabled for this feature are skipped as if they were absent.',
    zh: '先试网址规则。没有规则，或 800 毫秒内没读到地址，就用浏览器自己所在的分组。再没有，就用前台应用所在的分组。都没有，功能只用全局规则。停用的分组和不作用于当前功能的分组，当作不存在。',
  }, {
    en: 'The matched group adds a scene layer after the task and dictionary: the app name and the group prompt. The base layers stay, so basic clean-up is not lost. The group can also override Transcribe clean-up (on, off, or default to the global setting), choose which of the three features it applies to, and press a key after inserting.',
    zh: '命中的分组在任务和词典之后加一层场景：应用名和分组提示词。基础几层都留着，所以基本清理不会丢。分组还能覆盖听写整理的清理开关（开、关，或跟随全局），选择作用于三个功能中的哪些，并在插入后按一个键。',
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
  const H = $derived((phone ? [560, 590, 540, 600, 620] : [380, 400, 370, 410, 420])[step]);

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

  const scene = $derived(step === 3
    ? (phase === 0 ? { app: 'Chrome · github.com', group: '—', row: 0, src: 'no rule' }
      : phase === 1 ? { app: 'Chrome · github.com', group: 'G-Browse', row: 2, src: 'browser app' }
      : phase === 2 ? { app: 'Terminal', group: 'G-Code', row: 3, src: 'front app' }
      : { app: 'Notes', group: 'none', row: 4, src: 'global' })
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
      data-step1-swap={step === 1 && phase >= 3 ? 'yes' : 'n/a'}
      data-step2-canon={step === 2 ? (phase >= 1 ? 'yes' : 'raw') : 'n/a'}
      data-step2-winner={step === 2 && phase >= 3 ? 'long' : 'n/a'}
      data-step3-row={scene ? String(scene.row) : 'n/a'}
      data-step3-group={scene ? scene.group : 'n/a'}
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

        <rect x={phone ? 12 : 28} y="76" width={phone ? 130 : 220} height={phone ? 210 : 190} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 24 : 44} y={phone ? 98 : 100} class="boxtitle">{t('THE DOCUMENT', '整份文档')}</text>
        <text x={phone ? 24 : 44} y={phone ? 124 : 128} class="mono">{t('G-Mail', '邮件组')}</text>
        <text x={phone ? 24 : 44} y={phone ? 146 : 150} class="mono">{t('G-Code (disabled)', '代码组（停用）')}</text>
        <text x={phone ? 24 : 44} y={phone ? 168 : 172} class="mono" fill={phase >= 2 ? 'var(--muted)' : 'var(--fg)'}>{t('no-id group', '没有 id 的分组')}</text>
        {#if phase >= 2}
          <line x1={phone ? 24 : 44} y1={phone ? 164 : 168} x2={phone ? 116 : 170} y2={phone ? 164 : 168} stroke="var(--muted)" stroke-width="1" />
          <text x={phone ? 24 : 44} y={phone ? 192 : 196} class="detail" fill="var(--muted)">{t('dropped: no id', '丢掉：没有 id')}</text>
          <text x={phone ? 24 : 44} y={phone ? 214 : 218} class="detail" fill="var(--muted)">{t('duplicate app/URL removed', '重复的应用/网址去掉')}</text>
        {/if}

        {#if phase >= 1}
          <rect x={phone ? 150 : 268} y="76" width={phone ? 138 : 300} height={phone ? 210 : 150} rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 162 : 284} y={phone ? 98 : 100} class="boxtitle">{t('G-MAIL · FIELDS', '邮件组 · 字段')}</text>
          {#each fields as f, i}
            <text x={phone ? 162 : 284 + (i % 2) * 150} y={phone ? 116 + i * 18 : 124 + Math.floor(i / 2) * 18} class="mono">{f}</text>
          {/each}
          <text x={phone ? 162 : 284} y={phone ? 276 : 214} class="detail">{VOXT_SCENE_GROUP_FIELDS} {t('fields', '个字段')}</text>
        {/if}

        {#if phase >= 3}
          <line x1={phone ? 150 : 568} y1={phone ? 296 : 230} x2={phone ? 150 : 568} y2={phone ? 312 : 250} stroke="var(--accent)" stroke-width="1.5" marker-end="url(#aeArrow)" />
          <rect x={phone ? 12 : 468} y={phone ? 320 : 258} width={phone ? 276 : 224} height="60" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 24 : 484} y={phone ? 342 : 280} class="boxtitle">{t('SESSIONS READ A COPY', '会话读的是副本')}</text>
          <text x={phone ? 24 : 484} y={phone ? 366 : 304} class="detail">{t('swapped whole on every save', '每次保存整份换掉')}</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('read once at startup', '启动时读一次')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('each save writes the whole document', '每次保存写回整份文档')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('read once at startup; each save writes the newest whole document', '启动时读一次；每次保存写回最新的整份文档')}</text>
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
          <text x={phone ? 16 : 30} y={phone ? 136 : 152} class="boxtitle">{t('CANONICAL ADDRESS', '规范化地址')}</text>
          <text x={phone ? 16 : 30} y={phone ? 158 : 176} class="mono strong" fill="var(--accent)">{VOXT_SCENE_DEMO_HOST_PATH}</text>
          <text x={phone ? 16 : 30} y={phone ? 180 : 198} class="detail">{t('scheme, www., port, ?query and #fragment dropped', '去掉协议、www.、端口、问号和片段')}</text>
        {/if}

        {#if phase >= 2}
          <rect x={phone ? 12 : 30} y={phone ? 200 : 220} width={phone ? 276 : 300} height={phone ? 120 : 120} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 24 : 46} y={phone ? 222 : 244} class="boxtitle">{t('RULES THAT MATCH THE HOST', '命中这台主机的规则')}</text>
          <text x={phone ? 24 : 46} y={phone ? 246 : 268} class="mono">{t('notion rule: ', 'notion 规则：')}*.notion.so</text>
          <text x={phone ? 24 : 46} y={phone ? 268 : 292} class="mono">{VOXT_SCENE_DEMO_PATTERN_SHORT} · {VOXT_SCENE_DEMO_SHORT_FIXED} {t('fixed', '个固定')}</text>
          <text x={phone ? 24 : 46} y={phone ? 290 : 316} class="mono">{VOXT_SCENE_DEMO_PATTERN_LONG} · {VOXT_SCENE_DEMO_LONG_FIXED} {t('fixed', '个固定')}</text>
        {/if}

        {#if phase >= 3}
          <rect x={phone ? 12 : 350} y={phone ? 332 : 220} width={phone ? 276 : 340} height={phone ? 96 : 120} rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 24 : 366} y={phone ? 354 : 244} class="boxtitle">{t('WINNER: MOST FIXED CHARACTERS', '胜出：固定字符最多')}</text>
          <text x={phone ? 24 : 366} y={phone ? 380 : 272} class="mono strong" fill="var(--accent)">{VOXT_SCENE_DEMO_PATTERN_LONG}</text>
          <text x={phone ? 24 : 366} y={phone ? 404 : 296} class="detail">{VOXT_SCENE_DEMO_LONG_FIXED} &gt; {VOXT_SCENE_DEMO_SHORT_FIXED}</text>
          <text x={phone ? 24 : 366} y={phone ? 424 : 320} class="detail">{t('a tie goes to the earlier group', '一样长就取更早的分组')}</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('a rule without a path means the whole site', '不带路径的规则等于整个站点')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('*.notion.so also matches notion.so', '*.notion.so 也能匹配 notion.so')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a rule without a path means the whole site; *.notion.so also matches notion.so', '不带路径的规则等于整个站点；*.notion.so 也能匹配 notion.so')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHICH GROUP WINS?', '哪个分组胜出？')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('first hit wins; later rows are not tried', '先命中先用；后面的不再看')}</text>

        <rect x={phone ? 12 : 26} y="72" width={phone ? 276 : 388} height="188" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 24 : 42} y={phone ? 94 : 96} class="boxtitle">{t('MATCH ORDER', '匹配顺序')}</text>

        <text x={phone ? 24 : 42} y={phone ? 120 : 124} class="mono" fill={scene?.row === 1 ? 'var(--accent)' : 'var(--fg)'}>1 {t('URL rule matches the tab', '网址规则命中标签')}</text>
        <text x={phone ? 24 : 42} y={phone ? 144 : 152} class="mono" fill={scene?.row === 2 ? 'var(--accent)' : 'var(--fg)'}>2 {t("browser's own group", '浏览器自己的分组')}</text>
        <text x={phone ? 24 : 42} y={phone ? 168 : 180} class="mono" fill={scene?.row === 3 ? 'var(--accent)' : 'var(--fg)'}>3 {t("front app's group", '前台应用的分组')}</text>
        <text x={phone ? 24 : 42} y={phone ? 192 : 208} class="mono" fill={scene?.row === 4 ? 'var(--accent)' : 'var(--muted)'}>4 {t('no group: global rules', '没有分组：全局规则')}</text>

        {#if scene && scene.row > 0}
          <text x={phone ? 24 : 42} y={phone ? 222 : 240} class="detail" fill="var(--accent)">{t('hit by: ', '命中依据：')}{scene.src}</text>
        {:else}
          <text x={phone ? 24 : 42} y={phone ? 222 : 240} class="detail" fill="var(--muted)">{t('no URL rule matches github.com', 'github.com 没有网址规则')}</text>
        {/if}

        {#if phone}
          <rect x={12} y="276" width={276} height="112" rx="9" fill="var(--bg)" stroke={scene && scene.row > 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x={24} y="298" class="boxtitle">{t('SESSION', '这次会话')}</text>
          <text x={24} y="322" class="mono">{t('front: ', '前台：')}{scene?.app}</text>
          <text x={24} y="346" class="mono">{t('group: ', '分组：')}{scene?.group}</text>
          <text x={24} y="370" class="detail">{scene?.src}</text>
        {:else}
          <rect x="430" y="72" width="260" height="96" rx="9" fill="var(--bg)" stroke={scene && scene.row > 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="448" y="96" class="boxtitle">{t('SESSION', '这次会话')}</text>
          <text x="448" y="122" class="mono">{t('front: ', '前台：')}{scene?.app}</text>
          <text x="448" y="146" class="mono">{t('group: ', '分组：')}{scene?.group}</text>

          <rect x="430" y="184" width="260" height="76" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="448" y="208" class="boxtitle">{t('GROUPS', '分组')}</text>
          <text x="448" y="232" class="mono">G-Browse = Chrome</text>
          <text x="448" y="252" class="mono">G-Code = Terminal</text>
        {/if}

        {#if phase >= 3}
          <text x={phone ? 24 : 42} y={phone ? 274 : 300} class="detail">{t('unlisted app: the feature keeps its own rules', '没列出的应用：功能用自己的规则')}</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('disabled groups are skipped', '停用的分组跳过')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('groups for other features too', '不作用于当前功能的也跳过')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('disabled groups and groups not enabled for this feature are skipped', '停用的分组和不作用于当前功能的分组都跳过')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('A SCENE, NOT A REPLACEMENT', '加一层场景，不是替换')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('the base prompt stays; the scene is added', '基础提示词留着，场景加在上面')}</text>

        <rect x={phone ? 12 : 30} y="72" width={phone ? 276 : 320} height={phone ? 150 : 250} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 24 : 46} y={phone ? 94 : 96} class="boxtitle">{t('SYSTEM PROMPT', '系统提示词')}</text>
        <text x={phone ? 24 : 46} y={phone ? 120 : 126} class="mono">Role · Input</text>
        <text x={phone ? 24 : 46} y={phone ? 142 : 152} class="mono" fill={layerState?.cleanupOff ? 'var(--muted)' : 'var(--fg)'}>{t('Cleanup', '基础清理')}{layerState?.cleanupOff ? t(' · off here', ' · 这组关掉') : ''}</text>
        <text x={phone ? 24 : 46} y={phone ? 164 : 178} class="mono">Task · Dictionary</text>
        {#if layerState?.scene}
          <text x={phone ? 24 : 46} y={phone ? 190 : 208} class="mono strong" fill="var(--accent)">{t('Scene: Slack', '场景：Slack')}</text>
          <text x={phone ? 24 : 46} y={phone ? 212 : 232} class="detail" fill="var(--accent)">{t('“rules for this app”', '「这个应用的规则」')}</text>
        {/if}
        <text x={phone ? 24 : 46} y={phone ? 234 : 262} class="mono">{t('Output contract', '输出约定')}</text>

        {#if phase >= 1}
          <rect x={phone ? 12 : 376} y={phone ? 276 : 72} width={phone ? 276 : 314} height={phone ? 92 : 84} rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 24 : 392} y={phone ? 298 : 96} class="boxtitle">{t('THE SCENE LAYER', '场景这一层')}</text>
          <text x={phone ? 24 : 392} y={phone ? 322 : 120} class="detail">{t('app name + the group prompt', '应用名 + 分组提示词')}</text>
          <text x={phone ? 24 : 392} y={phone ? 344 : 142} class="detail">{t('added after Task and Dictionary', '加在任务和词典之后')}</text>
        {/if}

        {#if phase >= 2}
          <rect x={phone ? 12 : 376} y={phone ? 380 : 168} width={phone ? 276 : 314} height={phone ? 78 : 74} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 24 : 392} y={phone ? 402 : 192} class="boxtitle">{t('TRANSCRIBE CLEAN-UP', '听写整理的清理')}</text>
          <text x={phone ? 24 : 392} y={phone ? 426 : 216} class="mono">{t('group: off  (on / default)', '分组：关（或开 / 跟随全局）')}</text>
        {/if}

        {#if phase >= 3}
          <rect x={phone ? 12 : 376} y={phone ? 472 : 248} width={phone ? 276 : 314} height={phone ? 84 : 74} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 24 : 392} y={phone ? 494 : 272} class="boxtitle">{t('SCOPE AND KEY', '作用范围和按键')}</text>
          <text x={phone ? 24 : 392} y={phone ? 518 : 296} class="mono">{t('T: on  Tr: off  Rw: on', '听写：开  翻译：关  改写：开')}</text>
          <text x={phone ? 24 : 392} y={phone ? 540 : 318} class="mono">{t('after insert: Return', '插入后按：Return')}</text>
        {/if}

        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('scene template: “The text goes into', '场景模板：「文字要进')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('{{APP_NAME}}. The user\'s rules: …”', '{{APP_NAME}}。用户的规则：……」')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('template: “The text goes into {{APP_NAME}}. The user\'s rules: …”', '模板：「文字要进 {{APP_NAME}}。用户的规则：……」')}</text>
        {/if}
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? W - 80 : 640} y={phone ? 56 : 20} />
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
