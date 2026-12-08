<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_ANNOUNCE_EVERY_MIN, VOXT_ANNOUNCE_TIMEOUT_S, VOXT_ANNOUNCE_MAX_BODY_MB,
    VOXT_ANNOUNCE_RUNNING, VOXT_ANNOUNCE_OLDER, VOXT_ANNOUNCE_NEWER, VOXT_ANNOUNCE_PREV,
    VOXT_ANNOUNCE_REVISION, VOXT_ANNOUNCE_NOTE_TITLE,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: "After an update Voxt has no release notes of its own. It reads a short list from a server and pulls out your version's note.",
    captionZh: '更新之后，Voxt 自己不带更新说明。它从一台服务器读一份短清单，挑出你这个版本的那条。',
  }, {
    caption: 'It checks at startup and when you switch back to it. At most once every ten minutes; the request carries only a revision.',
    captionZh: '启动时查一次，切回它时也查。最多每十分钟一次；请求只带一个修订号。',
  }, {
    caption: "Before the list it reads a small manifest that names the list's revision. The same revision and same app version means no download.",
    captionZh: '读清单前先读一张小清单文件，它写着清单的修订号。修订号和 app 版本都没变，就不下载。',
  }, {
    caption: 'It drops notes for old Voxt 1 and, in English, mostly-Chinese notes. The note for 2.0.4 becomes one card.',
    captionZh: '它丢掉旧版 Voxt 1 的说明；英文界面还丢掉几乎全中文的说明。2.0.4 的那条变成一张卡。',
  }, {
    caption: 'It remembers only the version it last showed. The same version reopening shows no second card.',
    captionZh: '它只记住最后显示过的那个版本。同一个版本再打开，不会再弹第二张卡。',
  }, {
    caption: 'A failed check adds no new card and only writes a log line.',
    captionZh: '检查失败时不添新卡，只写一行日志。',
  }];

  const ariaLabels = [{
    en: 'After an update to version 2.0.4 the app holds no release notes. A short list on a server holds notes for 2.0.3, 2.0.4 and 2.0.5; the note for the running version 2.0.4 is the one that becomes a card, drawn below the server list.',
    zh: '更新到 2.0.4 之后，app 里没有更新说明。服务器上一份短清单里有 2.0.3、2.0.4 和 2.0.5 三条说明；正在运行的 2.0.4 那条才会变成一张卡，画在服务器清单下面。',
  }, {
    en: 'One timeline shows two checks: at startup and when Voxt comes back to the front, at most once every ten minutes. A card names the revision as a short identifier for the list and says the request carries only that, with no version, language or identity.',
    zh: '一条时间线显示两次检查：启动时，和 Voxt 回到前台时，最多每十分钟一次。一张卡把修订号说成清单的一小串记号，并说请求只带它，不带版本、语言或身份。',
  }, {
    en: 'The stored document holds revision r7. A manifest, a small card that names the list revision, arrives with shape schemaVersion 1 and the same revision r7, so the list is skipped. When the app version changes, the list is read anyway, with the manifest revision in the request. A footnote says a changed manifest revision reads the list, and a list whose own revision differs from the manifest is dropped and retried next check.',
    zh: '存下的文档带着修订号 r7。清单文件到达，它是一张小卡片、写着清单的修订号，格式 schemaVersion 是 1、修订号也是 r7，于是跳过清单。app 版本一变，清单照样读，请求里带上清单文件的修订号。页脚说：清单文件修订号变了就读清单；清单自己的修订号对不上就丢掉，下次再看。',
  }, {
    en: 'A server list holds five notes: 1.9.2, 2.0.3, 2.0.4, 2.0.5 and one mostly-Chinese 2.0.4 note. The 1.x note is dropped; in English the mostly-Chinese note is dropped; the 2.0.4 note for the running version becomes one card, and the other versions stay.',
    zh: '服务器清单有五条：1.9.2、2.0.3、2.0.4、2.0.5，还有一条几乎全中文的 2.0.4。1.x 那条被丢掉；英文界面里全中文那条也被丢掉；正在运行的 2.0.4 那条变成一张卡，其他版本留着。',
  }, {
    en: 'The card is shown. The announcements document saves revision r7 and the shown version 2.0.4. Reopening the same version shows no second card. A footnote says only the last shown version is kept, so going back to an earlier version can show its card again.',
    zh: '卡片弹出来了。通知文档存下修订号 r7 和已显示的版本 2.0.4。同一个版本再打开，不会再弹第二张卡。页脚说只记最后显示的版本，所以退回更早的版本，那张卡可能再弹一次。',
  }, {
    en: 'The existing card stays. The check fails; no new card is posted; the log writes one line. The announcements document is unchanged.',
    zh: '原来那张卡还在。检查失败；不添新卡；日志写一行。通知文档不变。',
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
  const H = $derived((phone ? [470, 500, 540, 560, 470, 500] : [430, 400, 440, 470, 420, 460])[step]);

  const PHASE_COUNTS = [3, 4, 4, 5, 3, 3];
  const PHASE_MS = 1150;
  const REST_MS = 2200;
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

  const noteRows = [
    { version: VOXT_ANNOUNCE_PREV, kind: 'old' },
    { version: VOXT_ANNOUNCE_OLDER, kind: 'other' },
    { version: VOXT_ANNOUNCE_RUNNING, kind: 'running' },
    { version: VOXT_ANNOUNCE_NEWER, kind: 'other' },
    { version: VOXT_ANNOUNCE_RUNNING, kind: 'chinese' },
  ];
  const dropped = (r: { kind: string }) =>
    (step === 3 && ((r.kind === 'old' && phase >= 1) || (r.kind === 'chinese' && $lang !== 'zh' && phase >= 2)));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-step0-card={step === 0 ? ['none', 'list', 'card'][Math.min(phase, 2)] : 'n/a'}
  data-step1-checks={step === 1 ? (phase >= 2 ? '2' : '1') : 'n/a'}
  data-step2-list={step === 2 ? (phase >= 3 ? 'read-again' : phase >= 2 ? 'skipped' : 'none') : 'n/a'}
  data-step3-picked={step === 3 ? (phase >= 3 ? '2.0.4' : 'none') : 'n/a'}
  data-step4-shown={step === 4 ? ['card', 'saved', 'same-no-card'][phase] : 'n/a'}
  data-step5-failed={step === 5 ? ['checking', 'failed', 'no-new-card'][phase] : 'n/a'}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="anArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('AFTER AN UPDATE', '更新之后')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('where the release notes come from', '更新说明从哪来')}</text>

        <rect x={phone ? 14 : 40} y={phone ? 62 : 82} width={phone ? 272 : 300} height="112" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 54} y={phone ? 86 : 106} class="boxtitle">{t('VOXT 2.0.4 · JUST INSTALLED', 'VOXT 2.0.4 · 刚装好')}</text>
        <text x={phone ? 28 : 54} y={phone ? 112 : 132} class="detail">{t('no update notes inside', 'app 里没有更新说明')}</text>
        <text x={phone ? 28 : 54} y={phone ? 140 : 160} class="detail">{t('the cards you already had', '你原本就有的那些卡')}</text>

        {#if phase >= 1}
          <rect x={phone ? 14 : 380} y={phone ? 190 : 82} width={phone ? 272 : 300} height="150" rx="9" fill="var(--bg)" stroke="var(--gen)" />
          <text x={phone ? 28 : 394} y={phone ? 214 : 106} class="boxtitle">{t('SERVER · A SHORT LIST', '服务器 · 一份短清单')}</text>
          {#each noteRows.slice(1, 4) as r, i}
            {@const isRunning = r.kind === 'running'}
            <text x={phone ? 28 : 394} y={(phone ? 242 : 136) + i * 26} class="mono" style={(isRunning && phase >= 2) ? 'fill: var(--accent)' : ''}>
              {r.version}{isRunning ? t('  · your version', '  · 你的版本') : ''}
            </text>
          {/each}
        {/if}

        {#if phase >= 2}
          {#if phone}
            <line x1="150" y1="340" x2="150" y2="358" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#anArrow)" />
          {:else}
            <line x1="530" y1="234" x2="530" y2="250" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#anArrow)" />
          {/if}
          <rect x={phone ? 14 : 380} y={phone ? 362 : 252} width={phone ? 272 : 300} height="56" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 28 : 394} y={phone ? 386 : 276} class="boxtitle">{t("WHAT'S NEW · 2.0.4", '新功能 · 2.0.4')}</text>
          <text x={phone ? 28 : 394} y={phone ? 408 : 298} class="detail">{t('one card, pulled from the list', '从清单里挑出的一张卡')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the list lives on a server, not inside the app', '清单在服务器上，不在 app 里')}</text>
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('WHEN IT CHECKS', '什么时候查')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{phone ? t('startup and coming to front', '启动和回到前台') : t('startup, coming to the front, ten minutes apart', '启动、回到前台，隔十分钟')}</text>

        <line x1={phone ? 40 : 80} y1={phone ? 130 : 140} x2={phone ? 260 : 640} y2={phone ? 130 : 140} stroke="var(--line)" stroke-width="2" />
        <circle cx={phone ? 60 : 120} cy={phone ? 130 : 140} r="7" fill="var(--accent)" />
        <text x={phone ? 60 : 120} y={phone ? 112 : 122} text-anchor="middle" class="detail">{t('start', '启动')}</text>
        {#if phase >= 2}
          <circle cx={phone ? 240 : 600} cy={phone ? 130 : 140} r="7" fill="var(--accent)" />
          <text x={phone ? 240 : 600} y={phone ? 112 : 122} text-anchor="middle" class="detail">{t('back to front', '回到前台')}</text>
        {/if}
        <text x={W / 2} y={phone ? 166 : 176} text-anchor="middle" class="detail">{t(`at most once every ${VOXT_ANNOUNCE_EVERY_MIN} minutes`, `最多每 ${VOXT_ANNOUNCE_EVERY_MIN} 分钟一次`)}</text>

        {#if phase >= 3}
          <rect x={phone ? 14 : 210} y={phone ? 200 : 210} width={phone ? 272 : 300} height={phone ? 168 : 136} rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 28 : 224} y={phone ? 224 : 234} class="boxtitle">{t('THE REQUEST', '这次请求')}</text>
          <text x={phone ? 28 : 224} y={phone ? 252 : 262} class="mono">{t('revision · r7', '修订号 · r7')}</text>
          <text x={phone ? 28 : 224} y={phone ? 278 : 288} class="detail">{t('revision: a short ID for the list', '修订号：清单的一小串记号')}</text>
          <text x={phone ? 28 : 224} y={phone ? 302 : 312} class="detail">{t('no version, language or identity', '不带版本、语言或身份')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t(`a ${VOXT_ANNOUNCE_TIMEOUT_S} s timeout; the same network path downloads use`, `${VOXT_ANNOUNCE_TIMEOUT_S} 秒超时；和下载走同一个网络`)}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('one check at a time; the next waits ten minutes', '同一时间只查一次；下一次等十分钟')}</text>
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('FIRST A MANIFEST, THEN THE LIST', '先读清单文件，再读清单')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{phone ? t('a revision decides the download', '一个修订号决定下载') : t('a revision decides whether the list is downloaded', '一个修订号决定要不要下载清单')}</text>

        <rect x={phone ? 14 : 40} y={phone ? 66 : 82} width={phone ? 272 : 300} height="76" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 54} y={phone ? 90 : 106} class="boxtitle">{t('STORED · LAST CHECK', '存下 · 上次检查')}</text>
        <text x={phone ? 28 : 54} y={phone ? 118 : 134} class="mono">revision · {VOXT_ANNOUNCE_REVISION}</text>

        {#if phase >= 1}
          <rect x={phone ? 14 : 380} y={phone ? 154 : 82} width={phone ? 272 : 300} height={phone ? 110 : 110} rx="9" fill="var(--bg)" stroke="var(--gen)" />
          <text x={phone ? 28 : 394} y={phone ? 178 : 106} class="boxtitle">{t('MANIFEST', '清单文件')}</text>
          <text x={phone ? 28 : 394} y={phone ? 202 : 130} class="detail">{t("a small card that names the list's revision", '一张小卡片，写着清单的修订号')}</text>
          <text x={phone ? 28 : 394} y={phone ? 228 : 156} class="mono">{t('schemaVersion · 1 (the shape)', 'schemaVersion · 1（格式）')}</text>
          <text x={phone ? 28 : 394} y={phone ? 252 : 180} class="mono">revision · {VOXT_ANNOUNCE_REVISION}</text>
        {/if}

        {#if phase >= 2 && phase < 3}
          <rect x={phone ? 14 : 214} y={phone ? 278 : 214} width={phone ? 272 : 292} height="76" rx="9" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="4 3" />
          <text x={phone ? 28 : 228} y={phone ? 302 : 240} class="boxtitle" style="fill: var(--accent)">{t('GET THE LIST · SKIPPED', '读清单 · 跳过')}</text>
          <text x={phone ? 28 : 228} y={phone ? 330 : 268} class="detail">{t('same revision and same version', '修订号和版本都没变')}</text>
        {/if}

        {#if phase >= 3}
          <rect x={phone ? 14 : 214} y={phone ? 278 : 210} width={phone ? 272 : 292} height="104" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 28 : 228} y={phone ? 302 : 234} class="boxtitle">{t('GET THE LIST · READ', '读清单 · 照读')}</text>
          <text x={phone ? 28 : 228} y={phone ? 328 : 260} class="mono">{'GET /notifications?revision=r7'}</text>
          <text x={phone ? 28 : 228} y={phone ? 354 : 286} class="detail">{t('the app version changed', 'app 版本变了')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('the manifest revision changed → read the list', '清单文件的修订号变了 → 读清单')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t("the list's own revision differs → dropped, retried next check", '清单自己的修订号不同 → 丢掉，下次再看')}</text>
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t("KEEP YOUR VERSION'S NOTE", '留下你这个版本的那条')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{phone ? t('drop 1.x and wrong language', '丢掉 1.x 和不对的语言') : t('drop 1.x, drop the wrong language, pick 2.0.4', '丢掉 1.x，丢掉不对的语言，挑 2.0.4')}</text>

        <rect x={phone ? 14 : 40} y={phone ? 64 : 80} width={phone ? 272 : 300} height={phone ? 250 : 260} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 54} y={phone ? 88 : 104} class="boxtitle">{t('SERVER LIST · NEWEST FIRST', '服务器清单 · 从新到旧')}</text>
        {#each noteRows as r, i}
          {@const isDropped = dropped(r)}
          {@const isPicked = r.kind === 'running' && phase >= 3}
          <text x={phone ? 28 : 54} y={(phone ? 118 : 138) + i * 30} class="mono"
            style={isDropped ? 'fill: var(--eos)' : isPicked ? 'fill: var(--accent)' : ''}
            text-decoration={isDropped ? 'line-through' : 'none'}>
            {r.version}{r.kind === 'old' ? t('  · old Voxt 1', '  · 旧 Voxt 1 的') : r.kind === 'chinese' ? t('  · mostly Chinese', '  · 几乎全中文') : r.kind === 'running' ? t('  · yours', '  · 你的') : ''}
          </text>
        {/each}

        {#if phase >= 4}
          <rect x={phone ? 14 : 380} y={phone ? 334 : 232} width={phone ? 272 : 300} height="76" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 28 : 394} y={phone ? 358 : 256} class="boxtitle">{t("WHAT'S NEW · 2.0.4", '新功能 · 2.0.4')}</text>
          <text x={phone ? 28 : 394} y={phone ? 386 : 284} class="detail">{t('one card for your version', '你这个版本的一张卡')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('a note for a version without a number is kept', '版本号读不出来的说明留着')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('other versions stay; only yours becomes the card', '别的版本留着；只有你的那条变成卡')}</text>
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('REMEMBERED', '记住了什么')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{phone ? t('same version, no second card', '同一个版本不弹第二张') : t('the same version does not show it again', '同一个版本不再弹')}</text>

        <rect x={phone ? 14 : 40} y={phone ? 66 : 82} width={phone ? 272 : 300} height="140" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 54} y={phone ? 90 : 106} class="boxtitle">{t('THE ANNOUNCEMENTS DOCUMENT', '通知文档')}</text>
        <text x={phone ? 28 : 54} y={phone ? 118 : 136} class="mono">revision · {VOXT_ANNOUNCE_REVISION}</text>
        <text x={phone ? 28 : 54} y={phone ? 144 : 162} class="mono" style={phase >= 1 ? 'fill: var(--accent)' : ''}>shownVersion · {phase >= 1 ? VOXT_ANNOUNCE_RUNNING : '—'}</text>
        <text x={phone ? 28 : 54} y={phone ? 170 : 188} class="mono">current · 2.0.4</text>

        {#if phase <= 1}
          <rect x={phone ? 14 : 380} y={phone ? 222 : 82} width={phone ? 272 : 300} height="56" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 28 : 394} y={phone ? 246 : 106} class="boxtitle">{t("THE CARD · WHAT'S NEW", '那张卡 · 新功能')}</text>
          <text x={phone ? 28 : 394} y={phone ? 268 : 128} class="detail">{t('shown after the update', '更新之后弹出来')}</text>
        {/if}
        {#if phase >= 1 && phase <= 1}
          <text x={W / 2} y={phone ? 300 : 250} text-anchor="middle" class="detail accent">{t('2.0.4 recorded as the shown version', '2.0.4 记成已显示版本')}</text>
        {/if}
        {#if phase >= 2}
          <rect x={phone ? 14 : 380} y={phone ? 222 : 82} width={phone ? 272 : 300} height="72" rx="9" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="4 3" />
          <text x={phone ? 28 : 394} y={phone ? 246 : 106} class="boxtitle">{t('SAME VERSION · NO CARD', '同一个版本 · 不弹')}</text>
          <text x={phone ? 28 : 394} y={phone ? 268 : 128} class="detail">{t('2.0.4 is the last shown version', '2.0.4 是最后显示的版本')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('only the last shown version is kept', '只记最后显示的版本')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('going back to an earlier version can show its card again', '退回更早的版本，那张卡可能再弹一次')}</text>
      {/if}

      {#if step === 5}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('FAILURES STAY QUIET', '失败不出声')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('a failed check adds no new card', '检查失败不添新卡')}</text>

        <rect x={phone ? 14 : 40} y={phone ? 66 : 82} width={phone ? 272 : 300} height="120" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 54} y={phone ? 90 : 106} class="boxtitle">{t('THE ANNOUNCEMENTS DOCUMENT', '通知文档')}</text>
        <text x={phone ? 28 : 54} y={phone ? 118 : 136} class="mono">revision · {VOXT_ANNOUNCE_REVISION}</text>
        <text x={phone ? 28 : 54} y={phone ? 144 : 162} class="mono">shownVersion · {VOXT_ANNOUNCE_RUNNING}</text>
        <text x={phone ? 28 : 54} y={phone ? 170 : 188} class="mono">current · 2.0.4</text>

        <rect x={phone ? 14 : 380} y={phone ? 200 : 82} width={phone ? 272 : 300} height="56" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 394} y={phone ? 224 : 106} class="boxtitle">{t('CARD ALREADY SHOWN · 2.0.4', '原来那张卡 · 2.0.4')}</text>
        <text x={phone ? 28 : 394} y={phone ? 246 : 128} class="detail">{t('it stays after a failed check', '失败之后它还在')}</text>

        {#if phase === 0}
          <rect x={phone ? 14 : 380} y={phone ? 270 : 154} width={phone ? 272 : 300} height={phone ? 116 : 96} rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 28 : 394} y={phone ? 298 : 178} class="boxtitle">{t('NEW CARD · THE CHECK STARTS', '新卡 · 开始检查')}</text>
          <text x={phone ? 28 : 394} y={phone ? 326 : 202} class="detail">{t('nothing arrives yet', '还没有新卡')}</text>
        {/if}
        {#if phase === 1}
          <rect x={phone ? 14 : 380} y={phone ? 270 : 154} width={phone ? 272 : 300} height={phone ? 116 : 96} rx="9" fill="var(--bg)" stroke="var(--eos)" />
          <text x={phone ? 28 : 394} y={phone ? 298 : 178} class="boxtitle">{t('CHECK FAILED', '检查失败')}</text>
          <text x={phone ? 28 : 394} y={phone ? 326 : 202} class="detail">{t('the server did not answer', '服务器没有回应')}</text>
        {/if}
        {#if phase >= 2}
          <rect x={phone ? 14 : 380} y={phone ? 270 : 154} width={phone ? 272 : 300} height={phone ? 116 : 96} rx="9" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="4 3" />
          <text x={phone ? 28 : 394} y={phone ? 298 : 178} class="boxtitle">{t('NO NEW CARD', '不添新卡')}</text>
          <text x={phone ? 28 : 394} y={phone ? 326 : 202} class="mono">log · announcements: …</text>
          <text x={phone ? 28 : 394} y={phone ? 352 : 226} class="detail">{t('the log keeps the line; the old card stays', '日志留一行；旧卡还在')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('full notes also stay in Settings → About → Updates', '完整说明也留在设置 → 关于 → 更新里')}</text>
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>
