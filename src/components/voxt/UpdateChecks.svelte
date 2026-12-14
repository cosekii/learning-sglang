<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_UPDATE_RUNNING,
    VOXT_UPDATE_FOUND,
    VOXT_UPDATE_BETA,
    VOXT_UPDATE_EVERY_HOURS,
    VOXT_UPDATE_TICK_MIN,
    VOXT_UPDATE_FIRST_MIN,
    VOXT_UPDATE_TIMEOUT_S,
    VOXT_UPDATE_LIST_MAX_MB,
    VOXT_UPDATE_NOTES_MAX_CHARS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'An update feed is the list of new versions, and this build has none. So it cannot install new versions itself; it tells you, and you download the dmg.',
    captionZh: '更新源是一份新版本清单，这个版本没有。所以它没法自己装；它告诉你有了新版本，由你下载 dmg。',
  }, {
    caption: "A tag is a release's name; Voxt keeps only voxt-v2.0.4-shaped names, not voxt-vjunk. Drafts drop, and betas while the Beta updates setting is off; the newest wins.",
    captionZh: 'tag 就是 Release 的名字；Voxt 只留形状像 voxt-v2.0.4 的名字，不要 voxt-vjunk。草稿丢掉，Beta 更新开关关着时 beta 也丢掉；号码最高的留下。',
  }, {
    caption: 'A version is three numbers, read left to right. A beta is older than the same three numbers without it.',
    captionZh: '版本号是三个数字，从左往右比。同一个号的 beta 比正式版旧。',
  }, {
    caption: "A timer wakes the app's own check; too soon, so it skips. An hour later it wakes again and looks at GitHub.",
    captionZh: '定时器叫醒 app 自己跑的检查；还不到一天，就先跳过。过一小时再叫醒，满一天了，才去看 GitHub。',
  }, {
    caption: 'One check goes from checking to a newer version with Download. A separate up-to-date check shows no update, and a failed recheck keeps the Update button.',
    captionZh: '一次检查从「正在检查」走到「有新版本」并带下载。有的检查显示「已是最新」，失败的重查仍留更新按钮。',
  }, {
    caption: 'Among the update reminders, only the old notice card closes. A successful check writes a newer version, or clears the saved one.',
    captionZh: '更新提醒里，只有旧的通知卡能关掉。成功的检查会写下新版本，没有就清掉存档。',
  }];

  const ariaLabels = [{
    en: 'A card for this build reads no update feed and cannot install itself, joined by one arrow to a GitHub releases card. To the right two check cards appear: you ask, through Check for Updates, and once a day in the background. A footer says a newer version means you download its dmg.',
    zh: '一张卡写着这个版本没有更新源、装不了自己，一支箭头把它连到 GitHub 的发布清单卡。右边出现两张检查卡：「你点」走检查更新，「每天一次」在后台。页脚说明有新版本时你自己下载它的 dmg。',
  }, {
    en: "A list of GitHub releases holds a draft, a beta and two stable versions. The draft is dimmed, then the beta, but the beta is skipped only while Beta updates is off; the stable with the highest number is selected, and the answer is capped at 8 MB. A tag needs voxt-v and three numbers: voxt-v2.0.4 counts, voxt-v2.0 does not.",
    zh: '一张 GitHub 发布清单里有草稿、beta 和两个正式版。草稿先被压暗，然后是 beta；但 beta 只在 Beta 更新关着时跳过。最后选出号码最高的正式版，并注明回答最多 8 MB。tag 要有 voxt-v 加三个数字：voxt-v2.0.4 算，voxt-v2.0 不算。',
  }, {
    en: `Two version pills, you run ${VOXT_UPDATE_RUNNING} and GitHub has ${VOXT_UPDATE_FOUND}, are compared number by number: major equal, minor equal, patch three below four, so the found one is newer. A side note puts ${VOXT_UPDATE_BETA} before ${VOXT_UPDATE_FOUND} because it is the same three numbers as an early build.`,
    zh: `两个版本胶囊，你跑 ${VOXT_UPDATE_RUNNING}，GitHub 上是 ${VOXT_UPDATE_FOUND}，逐个数比：大号相等，中号相等，小号三小于四，所以 GitHub 上那个更新。旁边注明 ${VOXT_UPDATE_BETA} 排在 ${VOXT_UPDATE_FOUND} 前面，因为它是同一组三个数字的提前版。`,
  }, {
    en: `An app's own check pill moves along a timeline and shows its state. At launch a timer wakes it; 23 hours have passed since the last good check, so the pill says skip and sends no request. An hour later it wakes again; now 24 hours have passed, so it says look: an arrow points to GitHub, which answers 304 Not Modified, the same list, and nothing is downloaded. A log keeps both wakes: first wake 23 hours skip, second wake 24 hours look then the same list. A note says a check you ask for, or a Beta change, looks at once and resets the day.`,
    zh: `一颗「app 自己跑的检查」胶囊沿时间线移动，并把状态写在自己身上。启动后定时器叫醒它；离上次成功只过了 23 小时，胶囊写「跳过」，不发请求。一小时后又叫醒一次；这次满 24 小时了，它写「去看」：一支箭头指向 GitHub，GitHub 回 304 没改、同一张清单，什么也不重新下载。下面一行日志留着两次叫醒：第一次 23 小时跳过，第二次 24 小时去看，回来还是同一张清单。页脚说你自己点检查、或切换 Beta 更新，会立刻看，成功也会重置这一天。`,
  }, {
    en: 'One check goes from checking to a newer version with notes and a Download button, and only then does a background card show the sidebar Update button and one menu-bar item. A separate up-to-date check shows no update. A third check is a recheck that fails while the 2.0.4 update saved by an earlier check stays in the sidebar.',
    zh: '一次检查从「正在检查」走到「有新版本」并带说明和下载按钮，只有这时候旁边一张后台卡才显示侧边栏的更新按钮和菜单栏里的一项。另一次检查显示「已是最新」，没有更新。第三次是一次重查，它失败，但上次检查存下的 2.0.4 更新仍留在侧边栏。',
  }, {
    en: 'Among the update reminders, only the legacy notice card has a close: it saves that version and clears the saved one only if it matches. The sidebar Update button has no close. A saved version is hidden when it is not newer, is a beta while Beta updates is off, or was dismissed. A successful check writes the newer version or clears it; keepReleaseCard on a stale restart, or dismissing that matching old card, clears it. Offline with Beta off, the beta hides at once while the saved value remains until a successful check. Turning Beta on runs another check, but a notice needs a newer eligible release.',
    zh: '更新提醒里，只有旧的通知卡有关闭：它记住那个版本，只有版本对得上才清掉存档。侧边栏的更新按钮没有关闭。存下的版本在不更新、beta 而 Beta 更新关着、或已被关掉时藏起来。一次成功的检查会写下新版本或清掉它；重启时 keepReleaseCard 清掉过时存档，关掉版本对得上的旧卡也会清。离线且 Beta 关着时，beta 立刻藏起来，存下的值要等一次成功的检查才清。打开 Beta 会再跑一次检查，但要有真正更新的合格版本才会出现提醒。',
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
  const H = $derived((phone ? [600, 560, 500, 250, 600, 700] : [400, 460, 400, 460, 500, 520])[step]);

  const PHASE_COUNTS = [4, 4, 4, 6, 4, 5];
  const PHASE_MS = 1150;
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

  // The saved available version each constructed check starts (or ends) with, independent of the
  // dialog state: check 3 is a failed recheck that keeps the 2.0.4 saved by an earlier check.
  const savedAvailable = $derived(['none', VOXT_UPDATE_FOUND, 'none', VOXT_UPDATE_FOUND][Math.min(phase, 3)]);
  // Step 4's one check carries its own state; a log keeps both wakes once the look decision is made.
  const schedSlot = $derived(phase === 0 ? 0 : phase <= 2 ? 1 : 2);
  const schedElapsed = $derived(phase >= 3 ? `${VOXT_UPDATE_EVERY_HOURS} h` : `${VOXT_UPDATE_EVERY_HOURS - 1} h`);
  const schedStateText = $derived(phase === 0 ? t('waiting', '等待')
    : phase === 1 ? t(`awake · +${VOXT_UPDATE_FIRST_MIN} min`, `叫醒 · +${VOXT_UPDATE_FIRST_MIN} 分钟`)
    : phase === 2 ? t('skip · no request', '跳过 · 不请求')
    : phase === 3 ? t(`awake · +${VOXT_UPDATE_TICK_MIN / 60} h`, `叫醒 · +${VOXT_UPDATE_TICK_MIN / 60} 小时`)
    : phase === 4 ? t('look · ask GitHub', '去看 · 问 GitHub')
    : t('same list', '同一张清单'));
  const schedLog1 = $derived(t(`first wake · ${VOXT_UPDATE_EVERY_HOURS - 1} h: skip, no request`, `第一次叫醒 · ${VOXT_UPDATE_EVERY_HOURS - 1} h：跳过，不请求`));
  const schedLog2 = $derived(t(`second wake · ${VOXT_UPDATE_EVERY_HOURS} h: look, then the same list`, `第二次叫醒 · ${VOXT_UPDATE_EVERY_HOURS} h：去看，回来还是同一张清单`));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-step0-cannot-install={step === 0 ? (phase >= 1 ? 'yes' : 'no') : 'n/a'}
  data-step1-winner={step === 1 ? (phase >= 3 ? VOXT_UPDATE_FOUND : 'none') : 'n/a'}
  data-step2-newer={step === 2 ? (phase >= 3 ? 'yes' : 'unknown') : 'n/a'}
  data-step4-dialog={step === 4 ? ['checking', 'newer', 'current', 'error'][Math.min(phase, 3)] : 'n/a'}
  data-step4-saved={step === 4 ? savedAvailable : 'n/a'}
  data-step4-background={step === 4 ? (savedAvailable !== 'none' ? 'update-available' : 'none') : 'n/a'}
  data-anim-state={step === 3 ? ['waiting', 'awake', 'skip', 'awake', 'look', 'result'][Math.min(phase, 5)] : 'n/a'}
  data-sched-slot={step === 3 ? schedSlot : 'n/a'}
  data-sched-elapsed={step === 3 ? (phase >= 3 ? '24h' : '23h') : 'n/a'}
  data-sched-request={step === 3 ? (phase >= 4 ? 'look' : 'none') : 'n/a'}
  data-sched-reply={step === 3 ? (phase >= 5 ? '304' : 'none') : 'n/a'}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="ucArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
        <marker id="ucArrowMuted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('TWO CHECKS, ONE CAN ONLY TELL', '两条检查，一个只会说')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t("no feed: it can't install itself; you get the dmg", '没有更新源：装不了自己；dmg 由你下载')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="96" rx="9" style="fill:var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="boxtitle">{t('THIS BUILD', '这个版本')}</text>
          <text x="24" y="110" class="mono strong">Voxt {VOXT_UPDATE_RUNNING}</text>
          <text x="24" y="132" class="detail" style={phase >= 1 ? 'fill:var(--eos)' : 'fill:var(--muted)'}>{t('no update feed', '没有更新源')}</text>
          <text x="24" y="152" class="detail" style={phase >= 1 ? 'fill:var(--eos)' : 'fill:var(--muted)'}>{t('cannot install itself', '装不了新版本')}</text>

          <line x1="150" y1="160" x2="150" y2="176" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ucArrow)" />

          <rect x="12" y="182" width="276" height="66" rx="9" style="fill:var(--bg)" stroke="var(--accent)" />
          <text x="24" y="204" class="boxtitle">{t('GITHUB RELEASES', 'GITHUB 的发布清单')}</text>
          <text x="24" y="228" class="detail">{t('the list of versions', '一页版本清单')}</text>

          {#if phase >= 2}
            <rect x="12" y="262" width="276" height="70" rx="9" style="fill:var(--bg)" stroke="var(--accent)" />
            <text x="24" y="284" class="boxtitle">{t('YOU ASK', '你点的时候')}</text>
            <text x="24" y="308" class="detail">{t('Check for Updates…', '检查更新…')}</text>
            <text x="24" y="326" class="detail" style="fill:var(--muted)">{t('opens a dialog', '打开对话框')}</text>

            <rect x="12" y="344" width="276" height="70" rx="9" style="fill:var(--bg)" stroke="var(--accent)" />
            <text x="24" y="366" class="boxtitle">{t('ONCE A DAY', '每天一次')}</text>
            <text x="24" y="390" class="detail">{t('quiet background', '安静的后台')}</text>
            <text x="24" y="408" class="detail" style="fill:var(--muted)">{t('no window', '不开窗口')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="12" y="426" width="276" height="64" rx="9" style="fill:var(--bg)" stroke="var(--line)" />
            <text x="24" y="448" class="detail">{t('newer version found', '发现有新版本')}</text>
            <text x="24" y="470" class="detail">{t('you download its dmg', '你自己下载它的 dmg')}</text>
          {/if}

          <text x="12" y="512" class="detail" style="fill:var(--muted)">{t('feed = the update list it reads to install', '更新源＝它读来装更新的清单')}</text>
          <rect x="12" y="528" width="9" height="9" rx="1" style="fill:var(--eos)" />
          <text x="26" y="536" class="legend">{t("what's missing", '缺的东西')}</text>
          <rect x="150" y="528" width="9" height="9" rx="1" style="fill:var(--accent)" />
          <text x="164" y="536" class="legend">{t('the update route', '更新路线')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('it can only tell you; installing is yours', '它只会告诉你；装不装、怎么装是你的事')}</text>
        {:else}
          <rect x="26" y="84" width="214" height="150" rx="9" style="fill:var(--bg)" stroke="var(--line)" />
          <text x="42" y="108" class="boxtitle">{t('THIS BUILD', '这个版本')}</text>
          <text x="42" y="140" class="mono strong">Voxt {VOXT_UPDATE_RUNNING}</text>
          <text x="42" y="166" class="detail" style={phase >= 1 ? 'fill:var(--eos)' : 'fill:var(--muted)'}>{t('no update feed', '没有更新源')}</text>
          <text x="42" y="186" class="detail" style={phase >= 1 ? 'fill:var(--eos)' : 'fill:var(--muted)'}>{t('cannot install itself', '装不了新版本')}</text>
          <text x="42" y="210" class="detail">{t('you download the dmg: yes', 'dmg 由你下载：可以')}</text>

          <line x1="240" y1="159" x2="292" y2="159" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ucArrow)" />

          <rect x="296" y="84" width="190" height="150" rx="9" style="fill:var(--bg)" stroke="var(--accent)" />
          <text x="312" y="108" class="boxtitle">{t('GITHUB RELEASES', 'GITHUB 的发布清单')}</text>
          <text x="312" y="138" class="detail">{t('the list of versions', '一页版本清单')}</text>
          <text x="312" y="160" class="detail" style="fill:var(--muted)">{t('newest first', '最新的排在前面')}</text>

          {#if phase >= 2}
            <rect x="512" y="84" width="182" height="70" rx="9" style="fill:var(--bg)" stroke="var(--accent)" />
            <text x="528" y="106" class="boxtitle">{t('YOU ASK', '你点的时候')}</text>
            <text x="528" y="130" class="detail">{t('Check for Updates…', '检查更新…')}</text>

            <rect x="512" y="166" width="182" height="68" rx="9" style="fill:var(--bg)" stroke="var(--accent)" />
            <text x="528" y="188" class="boxtitle">{t('ONCE A DAY', '每天一次')}</text>
            <text x="528" y="212" class="detail">{t('quiet background', '安静的后台')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="26" y="268" width="668" height="72" rx="9" style="fill:var(--bg)" stroke="var(--line)" />
            <text x="42" y="296" class="detail">{t('a newer version found: you download its dmg', '发现有新版本：你自己下载它的 dmg')}</text>
            <text x="42" y="320" class="detail" style="fill:var(--muted)">{t('Download opens the dmg, else the release page', '下载打开 dmg；没有就打开发布页')}</text>
          {/if}

          <text x="26" y="252" class="detail" style="fill:var(--muted)">{t('feed = the update list it reads to install', '更新源＝它读来装更新的清单')}</text>
          <rect x="26" y="364" width="9" height="9" rx="1" style="fill:var(--eos)" />
          <text x="40" y="372" class="legend">{t("what's missing", '缺的东西')}</text>
          <rect x="150" y="364" width="9" height="9" rx="1" style="fill:var(--accent)" />
          <text x="164" y="372" class="legend">{t('the update route', '更新路线')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a build without an update feed can only tell you; installing is yours', '没有更新源的版本只会告诉你；装不装、怎么装是你的事')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('READING THE LIST', '读这张清单')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('drafts drop; betas drop while Beta updates is off', '草稿丢掉；Beta 更新关着时 beta 也丢掉')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="196" rx="9" style="fill:var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="boxtitle">{t("GITHUB'S ANSWER", 'GITHUB 的回答')}</text>
          <text x="24" y="114" class="mono" style="fill:{phase >= 1 ? 'var(--eos)' : 'var(--fg)'}">{t('voxt-v2.0.5 · draft', 'voxt-v2.0.5 · 草稿')}</text>
          <text x="24" y="142" class="mono" style="fill:{phase >= 2 ? 'var(--eos)' : 'var(--fg)'}">{t('voxt-v2.0.4-beta.1 · beta', 'voxt-v2.0.4-beta.1 · beta')}</text>
          <text x="24" y="170" class="mono">{t('voxt-v2.0.4 · release', 'voxt-v2.0.4 · 正式')}</text>
          <text x="24" y="198" class="mono" style="fill:var(--muted)">{t('voxt-v1.16.3 · older', 'voxt-v1.16.3 · 更旧')}</text>
          <text x="24" y="230" class="detail" style="fill:var(--muted)">{t(`answer capped at ${VOXT_UPDATE_LIST_MAX_MB} MB`, `回答最多 ${VOXT_UPDATE_LIST_MAX_MB} MB`)}</text>

          <rect x="12" y="276" width="276" height="180" rx="9" style="fill:var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="298" class="boxtitle">{t('WHAT SURVIVES', '留下什么')}</text>
          <text x="24" y="326" class="detail" style="fill:{phase >= 1 ? 'var(--eos)' : 'var(--muted)'}">{phase >= 1 ? '✗ ' : '· '}{t('draft → dropped', '草稿 → 丢掉')}</text>
          <text x="24" y="354" class="detail" style="fill:{phase >= 2 ? 'var(--eos)' : 'var(--muted)'}">{phase >= 2 ? '✗ ' : '· '}{t('beta → dropped', 'beta → 丢掉')}</text>
          <text x="24" y="378" class="detail" style="fill:var(--muted)">{t('both: -beta.N · -beta.YYYYMMDD.N', '两种：-beta.N · -beta.YYYYMMDD.N')}</text>
          <text x="24" y="402" class="detail" style="fill:var(--muted)">{t('off drops; on, betas count', '关着丢；开着 beta 算')}</text>
          {#if phase >= 3}
            <text x="24" y="430" class="detail" style="fill:var(--accent)">{t(`highest wins: ${VOXT_UPDATE_FOUND}`, `最高者胜：${VOXT_UPDATE_FOUND}`)}</text>
          {/if}

          <text x="12" y="476" class="detail">{t('tag needs voxt-v + three numbers:', 'tag 要 voxt-v 加三个数字：')}</text>
          <text x="12" y="494" class="detail"><tspan>{t('three: voxt-v2.0.4 ✓', '三个：voxt-v2.0.4 ✓')}</tspan><tspan style="fill:var(--eos)">{t('   two: voxt-v2.0 ✗', '   两个：voxt-v2.0 ✗')}</tspan></text>

          <rect x="12" y="516" width="9" height="9" rx="1" style="fill:var(--accent)" />
          <text x="26" y="524" class="legend">{t('kept', '留下')}</text>
          <rect x="110" y="516" width="9" height="9" rx="1" style="fill:var(--eos)" />
          <text x="124" y="524" class="legend">{t('dropped', '丢掉')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a draft is unpublished; a beta is an early build', '草稿是还没发布的版本；beta 是提前的测试版')}</text>
        {:else}
          <rect x="26" y="84" width="300" height="250" rx="9" style="fill:var(--bg)" stroke="var(--line)" />
          <text x="42" y="108" class="boxtitle">{t("GITHUB'S ANSWER", 'GITHUB 的回答')}</text>
          <text x="42" y="142" class="mono" style="fill:{phase >= 1 ? 'var(--eos)' : 'var(--fg)'}">{t('voxt-v2.0.5 · draft', 'voxt-v2.0.5 · 草稿')}</text>
          <text x="42" y="174" class="mono" style="fill:{phase >= 2 ? 'var(--eos)' : 'var(--fg)'}">{t('voxt-v2.0.4-beta.1 · beta', 'voxt-v2.0.4-beta.1 · beta')}</text>
          <text x="42" y="206" class="mono">{t('voxt-v2.0.4 · release', 'voxt-v2.0.4 · 正式')}</text>
          <text x="42" y="238" class="mono" style="fill:var(--muted)">{t('voxt-v1.16.3 · older', 'voxt-v1.16.3 · 更旧')}</text>
          <text x="42" y="268" class="detail" style="fill:var(--muted)">{t('both beta forms count: -beta.N and -beta.YYYYMMDD.N', '两种 beta 写法都算：-beta.N 和 -beta.YYYYMMDD.N')}</text>
          <text x="42" y="292" class="detail" style="fill:var(--muted)">{t(`the answer is capped at ${VOXT_UPDATE_LIST_MAX_MB} MB`, `回答最多 ${VOXT_UPDATE_LIST_MAX_MB} MB`)}</text>
          <text x="42" y="314" class="detail" style="fill:var(--muted)">{t('an empty answer is still an answer', '空回答也算一个回答')}</text>

          <line x1="326" y1="205" x2="356" y2="205" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ucArrow)" />

          <rect x="360" y="84" width="334" height="250" rx="9" style="fill:var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="376" y="108" class="boxtitle">{t('WHAT SURVIVES', '留下什么')}</text>
          <text x="376" y="144" class="detail" style="fill:{phase >= 1 ? 'var(--eos)' : 'var(--muted)'}">{phase >= 1 ? '✗ ' : '· '}{t('draft → dropped', '草稿 → 丢掉')}</text>
          <text x="376" y="176" class="detail" style="fill:{phase >= 2 ? 'var(--eos)' : 'var(--muted)'}">{phase >= 2 ? '✗ ' : '· '}{t('beta → dropped', 'beta → 丢掉')}</text>
          <text x="376" y="200" class="detail" style="fill:var(--muted)">{t('both beta forms; off drops, on counts', '两种 beta 写法；关着丢，开着算')}</text>
          {#if phase >= 3}
            <text x="376" y="240" class="detail" style="fill:var(--accent)">{t(`the highest version wins: ${VOXT_UPDATE_FOUND}`, `版本号最高的留下：${VOXT_UPDATE_FOUND}`)}</text>
            <text x="376" y="266" class="detail" style="fill:var(--muted)">{t('older releases stay in the list, unused', '更旧的版本还留在清单里，不用')}</text>
          {/if}

          <text x="26" y="356" class="detail">{t('a tag needs voxt-v and three numbers:', 'tag 要有 voxt-v 加三个数字：')}</text>
          <text x="26" y="378" class="detail"><tspan>{t('three numbers: voxt-v2.0.4 ✓', '三个数字：voxt-v2.0.4 ✓')}</tspan><tspan style="fill:var(--eos)">{t('   two numbers: voxt-v2.0 ✗', '   两个数字：voxt-v2.0 ✗')}</tspan></text>

          <rect x="26" y="402" width="9" height="9" rx="1" style="fill:var(--accent)" />
          <text x="40" y="410" class="legend">{t('kept', '留下')}</text>
          <rect x="120" y="402" width="9" height="9" rx="1" style="fill:var(--eos)" />
          <text x="134" y="410" class="legend">{t('dropped', '丢掉')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a draft is not published yet; a beta is an early test build', '草稿是还没发布的版本；beta 是提前的测试版')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHICH IS NEWER', '哪个更新')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('three numbers, left to right', '三个数字，从左往右比')}</text>

        {#if phone}
          <text x="12" y="86" class="detail" fill="var(--muted)">{t('YOU RUN', '你跑的')}</text>
          <rect x="12" y="94" width="276" height="46" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="123" text-anchor="middle" class="mono strong">{VOXT_UPDATE_RUNNING}</text>

          <text x="12" y="170" class="detail" fill="var(--muted)">{t('FOUND ON GITHUB', 'GITHUB 上的')}</text>
          <rect x="12" y="178" width="276" height="46" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x={W / 2} y="207" text-anchor="middle" class="mono strong" fill={phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{VOXT_UPDATE_FOUND}</text>

          <text x="20" y="262" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('major: 2 = 2', '大号：2 = 2')}</text>
          <text x="20" y="292" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('minor: 0 = 0', '中号：0 = 0')}</text>
          <text x="20" y="322" class="detail" fill={phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 3 ? '✓ ' : '· '}{t('patch: 3 below 4 → newer', '小号：3 小于 4 → 更新')}</text>

          <rect x="12" y="348" width="276" height="76" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="24" y="372" class="detail">{VOXT_UPDATE_BETA} {t('sorts before', '排在前面')}</text>
          <text x="24" y="394" class="detail" fill="var(--muted)">{VOXT_UPDATE_FOUND} {t('same three numbers, early build', '同样三个数字，提前版')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a beta is an early build of the same three numbers', 'beta 是同一组三个数字的提前版')}</text>
        {:else}
          <text x="60" y="88" class="detail" fill="var(--muted)">{t('YOU RUN', '你跑的')}</text>
          <rect x="60" y="98" width="220" height="56" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="170" y="134" text-anchor="middle" class="mono strong">{VOXT_UPDATE_RUNNING}</text>

          <text x="440" y="88" class="detail" fill="var(--muted)">{t('FOUND ON GITHUB', 'GITHUB 上的')}</text>
          <rect x="440" y="98" width="220" height="56" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="550" y="134" text-anchor="middle" class="mono strong" fill={phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{VOXT_UPDATE_FOUND}</text>

          <text x="60" y="196" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('major: 2 = 2', '大号：2 = 2')}</text>
          <text x="60" y="226" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('minor: 0 = 0', '中号：0 = 0')}</text>
          <text x="60" y="256" class="detail" fill={phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 3 ? '✓ ' : '· '}{t('patch: 3 below 4 → the found one is newer', '小号：3 小于 4 → GitHub 上那个更新')}</text>

          <rect x="420" y="196" width="274" height="92" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="436" y="222" class="detail">{VOXT_UPDATE_BETA}</text>
          <text x="436" y="244" class="detail">{t('sorts before', '排在前面')} {VOXT_UPDATE_FOUND}</text>
          <text x="436" y="268" class="detail" fill="var(--muted)">{t('same numbers, early build', '同样三个数字，提前版')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('read the numbers left to right; a beta is an early build of the same three numbers', '数字从左往右读；beta 是同一组三个数字的提前版')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 16 : 30} text-anchor="middle" class="title">{t('WHEN IT LOOKS', '什么时候去看')}</text>
        <text x={W / 2} y={phone ? 31 : 52} text-anchor="middle" class="subtitle">{t('the check the app runs on its own', 'app 自己按时跑的检查')}</text>

        {#if phone}
          <g id="schedPill" style="transform: translate({[12, 50, 88][schedSlot]}px, 0); transition: transform 0.5s ease;">
            <rect y="34" width="200" height="40" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="14" y="49" class="boxtitle">{t("APP'S OWN CHECK", 'app 自己跑的检查')}</text>
            <text x="14" y="63" class="mono" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{schedStateText}</text>
          </g>

          <rect x="12" y="80" width="276" height="38" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="94" class="detail" fill="var(--muted)">{t('since last good check', '离上次成功')}</text>
          <text x="276" y="94" text-anchor="end" class="mono strong" fill={phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{schedElapsed}</text>
          <text x="24" y="112" class="detail" fill="var(--muted)">{t(`look only when ${VOXT_UPDATE_EVERY_HOURS} h have been reached`, `达到 ${VOXT_UPDATE_EVERY_HOURS} 小时才看`)}</text>

          <rect x="12" y="124" width="276" height="50" rx="9" fill="var(--bg)" stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="141" class="boxtitle">{t('GITHUB', 'GITHUB')}</text>
          {#if phase >= 5}
            <text x="24" y="159" class="detail" fill="var(--accent)">{t('same list', '同一张清单')}</text>
            <text x="24" y="173" class="detail" fill="var(--muted)">{t('nothing new', '没有新东西')}</text>
          {:else if phase >= 4}
            <text x="24" y="159" class="detail" fill="var(--accent)">{t('asks for the list', '去问清单')}</text>
          {:else}
            <text x="24" y="159" class="detail" fill="var(--muted)">{t('not asked yet', '还没去问')}</text>
          {/if}

          {#if phase >= 4}
            <rect x="12" y="180" width="276" height="48" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="24" y="194" class="boxtitle">{t('SO FAR', '到目前为止')}</text>
            <text x="24" y="210" class="mono" fill="var(--muted)">{schedLog1}</text>
            {#if phase >= 5}
              <text x="24" y="226" class="mono" fill="var(--accent)">{schedLog2}</text>
            {/if}
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('you ask, or switch Beta: looks now, resets the day', '自己点检查或换 Beta：立刻看，成功重置这一天')}</text>
        {:else}
          <text x="105" y="84" text-anchor="middle" class="detail" fill="var(--muted)">{t('LAUNCH', '启动')}</text>
          <text x="250" y="84" text-anchor="middle" class="detail" fill="var(--muted)">{t(`WAKE 1 · +${VOXT_UPDATE_FIRST_MIN} MIN`, `叫醒 1 · +${VOXT_UPDATE_FIRST_MIN} 分钟`)}</text>
          <text x="395" y="84" text-anchor="middle" class="detail" fill="var(--muted)">{t(`WAKE 2 · +${VOXT_UPDATE_TICK_MIN / 60} H`, `叫醒 2 · +${VOXT_UPDATE_TICK_MIN / 60} 小时`)}</text>
          <line x1="60" y1="102" x2="430" y2="102" stroke="var(--line)" stroke-width="1.5" />
          <circle cx="105" cy="102" r="3.5" fill="var(--accent)" />
          <circle cx="250" cy="102" r="3.5" fill={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <circle cx="395" cy="102" r="3.5" fill={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />

          <g id="schedPill" style="transform: translate({[20, 165, 310][schedSlot]}px, 0); transition: transform 0.5s ease;">
            <rect y="116" width="170" height="46" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="85" y="136" text-anchor="middle" class="boxtitle">{t("APP'S OWN CHECK", 'app 自己跑的检查')}</text>
            <text x="85" y="153" text-anchor="middle" class="mono" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{schedStateText}</text>
          </g>

          <rect x="26" y="190" width="450" height="100" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="216" class="detail" fill="var(--muted)">{t('since last good check', '离上次成功')}</text>
          <text x="460" y="216" text-anchor="end" class="mono strong" fill={phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{schedElapsed}</text>
          <text x="42" y="244" class="detail" fill="var(--muted)">{t(`look only when ${VOXT_UPDATE_EVERY_HOURS} h have been reached`, `达到 ${VOXT_UPDATE_EVERY_HOURS} 小时才看`)}</text>
          <line x1="42" y1="258" x2="460" y2="258" stroke="var(--line)" />

          <rect x="500" y="190" width="194" height="100" rx="9" fill="var(--bg)" stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} />
          <text x="516" y="216" class="boxtitle">{t('GITHUB', 'GITHUB')}</text>
          <text x="516" y="242" class="detail" fill="var(--muted)">{t('the list of versions', '一页版本清单')}</text>
          {#if phase >= 5}
            <text x="516" y="270" class="detail" fill="var(--accent)">{t('same list', '同一张清单')}</text>
            <text x="516" y="286" class="detail" fill="var(--muted)">{t('nothing new', '没有新东西')}</text>
          {:else if phase >= 4}
            <text x="516" y="270" class="detail" fill="var(--accent)">{t('asks for the list', '去问清单')}</text>
          {:else}
            <text x="516" y="270" class="detail" fill="var(--muted)">{t('not asked yet', '还没去问')}</text>
          {/if}

          {#if phase >= 4}
            <line x1="478" y1="263" x2="496" y2="263" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ucArrow)" />
          {/if}

          {#if phase >= 4}
            <rect x="26" y="306" width="668" height="84" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="42" y="330" class="boxtitle">{t('SO FAR', '到目前为止')}</text>
            <text x="42" y="356" class="mono" fill="var(--muted)">{schedLog1}</text>
            {#if phase >= 5}
              <text x="42" y="380" class="mono" fill="var(--accent)">{schedLog2}</text>
            {/if}
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('you ask, or switch Beta: looks now, resets the day', '自己点检查或换 Beta：立刻看，成功重置这一天')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('GitHub calls this 304 "not changed"', 'GitHub 把这个叫 304「没改」')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHAT YOU SEE', '你会看到什么')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('one flow, then two separate checks', '一次流程，再两次单独的检查')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="238" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="86" class="boxtitle">{t(
            phase <= 1 ? 'CHECK 1 · YOU ASK' : phase === 2 ? 'CHECK 2 · NO NEW VERSION' : 'CHECK 3 · RECHECK FAILED',
            phase <= 1 ? '检查 1 · 你点' : phase === 2 ? '检查 2 · 没有新版本' : '检查 3 · 重查失败')}</text>
          {#if phase === 0}
            <text x="24" y="122" class="detail" fill="var(--accent)">{t('Checking for updates…', '正在检查更新…')}</text>
            <text x="24" y="150" class="detail" fill="var(--muted)">{t('the same check; next it finds one', '还是这一次；下面它找到一个')}</text>
          {:else if phase === 1}
            <text x="24" y="122" class="detail" fill="var(--accent)">{t(`Voxt ${VOXT_UPDATE_FOUND} is available`, `有 Voxt ${VOXT_UPDATE_FOUND}`)}</text>
            <text x="24" y="150" class="detail" fill="var(--muted)">{t(`you have Voxt ${VOXT_UPDATE_RUNNING}`, `你现在是 Voxt ${VOXT_UPDATE_RUNNING}`)}</text>
            <text x="24" y="182" class="detail" fill="var(--muted)">{t(`its notes, ${VOXT_UPDATE_NOTES_MAX_CHARS} characters then …`, `说明裁到 ${VOXT_UPDATE_NOTES_MAX_CHARS} 字符再加 …`)}</text>
            <rect x="24" y="204" width="120" height="30" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="84" y="224" text-anchor="middle" class="detail">{t('Download', '下载')}</text>
          {:else if phase === 2}
            <text x="24" y="122" class="detail" fill="var(--accent)">{t("You're up to date", '已是最新')}</text>
            <text x="24" y="150" class="detail" fill="var(--muted)">{t(`Voxt ${VOXT_UPDATE_RUNNING} is the newest`, `Voxt ${VOXT_UPDATE_RUNNING} 就是最新`)}</text>
            <text x="24" y="182" class="detail" fill="var(--muted)">{t('a separate check; no update to show', '另一次检查；没有更新可显示')}</text>
          {:else}
            <text x="24" y="122" class="detail" fill="var(--accent)">{t("Couldn't check for updates", '没能检查更新')}</text>
            <text x="24" y="150" class="detail">{t('rate limit: wait an hour', '次数超限：等一小时')}</text>
            <text x="24" y="176" class="detail">{t(`or no answer in ${VOXT_UPDATE_TIMEOUT_S} s`, `或 ${VOXT_UPDATE_TIMEOUT_S} 秒没回应`)}</text>
            <text x="24" y="208" class="detail" fill="var(--muted)">{t('the saved 2.0.4 update stays', '存下的 2.0.4 更新还在')}</text>
          {/if}

          {#if savedAvailable !== 'none'}
            <rect x="12" y="318" width="276" height="150" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="24" y="340" class="boxtitle">{t('IN THE BACKGROUND', '在后台')}</text>
            <text x="24" y="368" class="detail">{t('sidebar button', '侧边栏按钮')}</text>
            <text x="24" y="390" class="mono">Update {VOXT_UPDATE_FOUND}</text>
            <text x="24" y="418" class="detail">{t('menu-bar item', '菜单栏一项')}</text>
            <text x="24" y="440" class="mono">Voxt {VOXT_UPDATE_FOUND}</text>
            <text x="24" y="462" class="detail" fill="var(--muted)">{phase === 3 ? t('saved from an earlier check', '上次检查留下的') : t('never a window', '从不弹窗口')}</text>
          {:else}
            <rect x="12" y="318" width="276" height="150" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="24" y="340" class="boxtitle">{t('IN THE BACKGROUND', '在后台')}</text>
            <text x="24" y="368" class="detail" fill="var(--muted)">{t('no update to show', '没有更新可显示')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Download opens the dmg, or the release page', '下载打开 dmg，没有就打开发布页')}</text>
        {:else}
          <rect x="26" y="84" width="340" height="300" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="42" y="108" class="boxtitle">{t(
            phase <= 1 ? 'CHECK 1 · YOU ASK' : phase === 2 ? 'CHECK 2 · NO NEW VERSION' : 'CHECK 3 · RECHECK FAILED',
            phase <= 1 ? '检查 1 · 你点' : phase === 2 ? '检查 2 · 没有新版本' : '检查 3 · 重查失败')}</text>
          {#if phase === 0}
            <text x="42" y="146" class="detail" fill="var(--accent)">{t('Checking for updates…', '正在检查更新…')}</text>
            <text x="42" y="176" class="detail" fill="var(--muted)">{t('the same check; next it finds one', '还是这一次；下面它找到一个')}</text>
          {:else if phase === 1}
            <text x="42" y="146" class="detail" fill="var(--accent)">{t(`Voxt ${VOXT_UPDATE_FOUND} is available`, `有 Voxt ${VOXT_UPDATE_FOUND}`)}</text>
            <text x="42" y="174" class="detail" fill="var(--muted)">{t(`You have Voxt ${VOXT_UPDATE_RUNNING}.`, `你现在是 Voxt ${VOXT_UPDATE_RUNNING}。`)}</text>
            <text x="42" y="206" class="detail" fill="var(--muted)">{t(`its notes, ${VOXT_UPDATE_NOTES_MAX_CHARS} characters then …`, `说明裁到 ${VOXT_UPDATE_NOTES_MAX_CHARS} 字符再加 …`)}</text>
            <rect x="42" y="228" width="130" height="34" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="107" y="250" text-anchor="middle" class="detail">{t('Download', '下载')}</text>
          {:else if phase === 2}
            <text x="42" y="146" class="detail" fill="var(--accent)">{t("You're up to date", '已是最新')}</text>
            <text x="42" y="176" class="detail" fill="var(--muted)">{t(`Voxt ${VOXT_UPDATE_RUNNING} is the newest version`, `Voxt ${VOXT_UPDATE_RUNNING} 就是最新版本`)}</text>
            <text x="42" y="208" class="detail" fill="var(--muted)">{t('a separate check; no update to show', '另一次检查；没有更新可显示')}</text>
          {:else}
            <text x="42" y="146" class="detail" fill="var(--accent)">{t("Couldn't check for updates", '没能检查更新')}</text>
            <text x="42" y="176" class="detail">{t('GitHub limits how often Voxt can check', 'GitHub 限制了检查的次数')}</text>
            <text x="42" y="200" class="detail">{t('try again in an hour', '一小时后再试')}</text>
            <text x="42" y="230" class="detail" fill="var(--muted)">{t(`or no answer in ${VOXT_UPDATE_TIMEOUT_S} seconds`, `或 ${VOXT_UPDATE_TIMEOUT_S} 秒没有回应`)}</text>
            <text x="42" y="260" class="detail" fill="var(--muted)">{t('the saved 2.0.4 update stays in the sidebar', '存下的 2.0.4 更新还在侧边栏')}</text>
          {/if}

          {#if savedAvailable !== 'none'}
            <rect x="390" y="84" width="304" height="180" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="406" y="108" class="boxtitle">{t('IN THE BACKGROUND', '在后台')}</text>
            <text x="406" y="138" class="detail">{t('a sidebar footer button', '侧边栏底部的按钮')}</text>
            <text x="406" y="160" class="mono">Update {VOXT_UPDATE_FOUND}</text>
            <text x="406" y="188" class="detail">{t('and one menu-bar item', '以及菜单栏的一项')}</text>
            <text x="406" y="210" class="mono">Voxt {VOXT_UPDATE_FOUND} {t('is available', '有新版')}</text>
            <text x="406" y="236" class="detail" fill="var(--muted)">{phase === 3 ? t('saved from an earlier check', '上次检查留下的') : t('never a window of its own', '它自己从不弹窗口')}</text>
          {:else}
            <rect x="390" y="84" width="304" height="180" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="406" y="108" class="boxtitle">{t('IN THE BACKGROUND', '在后台')}</text>
            <text x="406" y="140" class="detail" fill="var(--muted)">{t('no update to show', '没有更新可显示')}</text>
          {/if}

          <rect x="390" y="284" width="304" height="100" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="406" y="308" class="detail">{t('three checks, each with its own saved state', '三次检查，各自带存档状态')}</text>
          <text x="406" y="334" class="detail" fill="var(--muted)">{t('Check 1: none → newer 2.0.4', '检查 1：无 → 找到 2.0.4')}</text>
          <text x="406" y="358" class="detail" fill="var(--muted)">{t('Check 2: none · Check 3: 2.0.4 stays', '检查 2：无 · 检查 3：留 2.0.4')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Download opens the dmg, else the release page', '下载打开 dmg；没有就打开发布页')}</text>
        {/if}
      {/if}

      {#if step === 5}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('THE SAVED VERSION AND THE OLD CARD', '记下的版本和旧卡片')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('only the old card closes', '只有旧卡能关掉')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="118" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="86" class="boxtitle">{t('THE SIDEBAR BUTTON', '侧边栏按钮')}</text>
          <text x="24" y="114" class="mono">Update {VOXT_UPDATE_FOUND}</text>
          <text x="24" y="140" class="detail" fill="var(--muted)">{t('it has no close action', '它没有关闭动作')}</text>
          <text x="24" y="164" class="detail" fill="var(--muted)">{t('not the dismiss path', '不是关掉的那条路')}</text>

          <rect x="12" y="198" width="276" height="118" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="220" class="boxtitle">{t('THE OLD CARD (LEGACY)', '旧卡片（历史遗留）')}</text>
          {#if phase >= 1}
            <text x="24" y="248" class="detail">{t('you dismiss it', '你关掉它')}</text>
            <text x="24" y="272" class="detail" fill="var(--accent)">{t('that version is remembered', '那个版本被记住')}</text>
            <text x="24" y="296" class="detail" fill="var(--muted)">{t('it clears the saved one only if it matches', '只有版本对得上才清掉存档')}</text>
          {:else}
            <text x="24" y="248" class="detail" fill="var(--muted)">{t('the only thing you can dismiss', '唯一能关掉的东西')}</text>
          {/if}

          <rect x="12" y="332" width="276" height="118" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="354" class="boxtitle">{t('A SAVED VERSION', '存下的版本')}</text>
          {#if phase >= 2}
            <text x="24" y="382" class="detail">{t('hidden if not newer, Beta off, dismissed', '不更新／Beta 关／已关掉，就藏起来')}</text>
            <text x="24" y="406" class="detail" fill="var(--accent)">{t('the saved field is not erased', '但存下的字段没被清掉')}</text>
          {/if}

          <rect x="12" y="456" width="276" height="100" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="478" class="boxtitle">{t('WHAT ERASES IT', '什么才清掉它')}</text>
          {#if phase >= 3}
            <text x="24" y="504" class="detail">{t('a successful check writes or clears it', '一次成功的检查会写或清')}</text>
            <text x="24" y="528" class="detail" fill="var(--muted)">{t('a restart clears a stale saved one', '重启清掉过时的存档')}</text>
            <text x="24" y="552" class="detail" fill="var(--muted)">{t('the old card, if versions match', '关旧卡，版本对得上时')}</text>
          {/if}

          {#if phase >= 4}
            <rect x="12" y="574" width="276" height="92" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="24" y="596" class="boxtitle">{t('OFFLINE, BETA OFF', '离线、Beta 关着')}</text>
            <text x="24" y="622" class="detail">{t('the beta hides at once, saved stays', 'beta 立刻藏，存档还在')}</text>
            <text x="24" y="646" class="detail" fill="var(--muted)">{t('Beta on rechecks; needs a newer release', '开 Beta 会重查；要真有更新的版本')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('offline Beta-off: a check clears the saved value', '离线 Beta 关时：只有检查才清存档')}</text>
        {:else}
          <rect x="26" y="84" width="330" height="110" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="42" y="108" class="boxtitle">{t('THE SIDEBAR BUTTON', '侧边栏按钮')}</text>
          <text x="42" y="138" class="mono">Update {VOXT_UPDATE_FOUND}</text>
          <text x="42" y="164" class="detail" fill="var(--muted)">{t('no close action', '没有关闭动作')}</text>
          <text x="42" y="186" class="detail" fill="var(--muted)">{t('not the dismiss path', '不是关掉的那条路')}</text>

          <rect x="372" y="84" width="322" height="110" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="388" y="108" class="boxtitle">{t('THE OLD CARD (LEGACY)', '旧卡片（历史遗留）')}</text>
          {#if phase >= 1}
            <text x="388" y="138" class="detail">{t('you dismiss it', '你关掉它')}</text>
            <text x="388" y="162" class="detail" fill="var(--accent)">{t('that version is remembered', '那个版本被记住')}</text>
            <text x="388" y="186" class="detail" fill="var(--muted)">{t('it clears the saved version only if it matches', '只有版本对得上才清掉存档')}</text>
          {:else}
            <text x="388" y="138" class="detail" fill="var(--muted)">{t('the only thing you can dismiss', '唯一能关掉的东西')}</text>
          {/if}

          <rect x="26" y="212" width="668" height="110" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="42" y="236" class="boxtitle">{t('A SAVED VERSION', '存下的版本')}</text>
          {#if phase >= 2}
            <text x="42" y="266" class="detail">{t('hidden when it is not newer, a beta while Beta is off, or dismissed', '不更新、beta 而 Beta 关着、或已关掉时，藏起来')}</text>
            <text x="42" y="292" class="detail" fill="var(--accent)">{t('the saved field is not erased', '但存下的字段没被清掉')}</text>
          {/if}

          <rect x="26" y="340" width="330" height="120" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="42" y="364" class="boxtitle">{t('WHAT ERASES IT', '什么才清掉它')}</text>
          {#if phase >= 3}
            <text x="42" y="394" class="detail">{t('a successful check writes or clears it', '一次成功的检查会写或清')}</text>
            <text x="42" y="418" class="detail" fill="var(--muted)">{t('keepReleaseCard clears a stale one on restart', '重启时清掉过时的存档')}</text>
            <text x="42" y="442" class="detail" fill="var(--muted)">{t('dismissing the old card, if versions match', '关旧卡，版本对得上时')}</text>
          {/if}

          <rect x="372" y="340" width="322" height="120" rx="9" fill="var(--accent-soft)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="388" y="364" class="boxtitle">{t('OFFLINE, BETA OFF', '离线、Beta 关着')}</text>
          {#if phase >= 4}
            <text x="388" y="394" class="detail">{t('the beta hides at once; the saved value stays', 'beta 立刻藏；存下的值还在')}</text>
            <text x="388" y="418" class="detail" fill="var(--muted)">{t('only a successful check clears it', '只有成功的检查才清')}</text>
            <text x="388" y="442" class="detail" fill="var(--muted)">{t('Beta on rechecks; needs a newer release', '开 Beta 会重查；要真有更新的版本')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('offline Beta-off: a check clears the saved value', '离线 Beta 关时：只有检查才清存档')}</text>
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
  .subtitle { font-size: 12px; font-weight: 600; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .detail, .mono, .footnote { font-size: 11px; }
  }
</style>
