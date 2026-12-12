<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_RELEASE_APP_MB,
    VOXT_RELEASE_DMG_MB,
    VOXT_RELEASE_MIN_MACOS,
    VOXT_RELEASE_KEEP_PRERELEASES,
    VOXT_RELEASE_NIGHTLY_UTC,
    VOXT_RELEASE_NIGHTLY_BEIJING,
    VOXT_RELEASE_API_PER_HOUR,
    VOXT_RELEASE_DAYS_KEPT,
    VOXT_RELEASE_DEMO_VERSION,
    VOXT_RELEASE_DEMO_BETA,
    VOXT_RELEASE_DEMO_STUCK,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'A new build goes to many Macs. One wrong update address can leave every installed app unable to find the next release.',
    captionZh: '一个新版本会同时到达很多 Mac。更新地址写错一次，装好的 app 就再也找不到下一个版本。',
  }, {
    caption: `A tag named voxt-v${VOXT_RELEASE_DEMO_VERSION} starts the build. Its version must be newer than every stable X.Y.Z tag.`,
    captionZh: `一个叫 voxt-v${VOXT_RELEASE_DEMO_VERSION} 的 tag 启动构建。它的版本号要比所有稳定的 X.Y.Z tag 都新。`,
  }, {
    caption: 'The app is one folder holding the Go app, the helper and the speech runtime. The model weights arrive later.',
    captionZh: 'app 是一个文件夹，装着 Go 应用、helper 和语音运行时。模型权重之后再下载。',
  }, {
    caption: 'Every program inside the app gets a seal naming its maker. A timestamp records when, and a locked runtime refuses swapped code.',
    captionZh: 'app 里每个程序都盖一个写明制作者的章。时间戳记下何时，锁住的运行时拒绝被换过的代码。',
  }, {
    caption: "Apple scans the sealed app and attaches a ticket. macOS's gate checks that ticket before opening it.",
    captionZh: 'Apple 先检查封好的 app，再附上一张凭据。macOS 的门看过这张凭据才打开。',
  }, {
    caption: 'Files wait in a private draft. Publish makes them public; the check runs after, and withdrawing returns the previous stable.',
    captionZh: '文件先在私有草稿里等着。发布让它公开；之后才跑检查，撤回则退回上一个正式版。',
  }, {
    caption: 'Stable and beta update in place; nightly is a download you install yourself. Automatic updates only move to a higher version.',
    captionZh: '正式版和 beta 原地更新；nightly 要你自己下载安装。自动更新只往更高的版本走。',
  }];

  const ariaLabels = [{
    en: 'A new build card appears, then an update address card shared by many Macs, then a wrong address leaves the installed apps unable to find the next release, and a footer names 2.1.1 and 2.1.2, which shipped with an old address and had to be replaced by hand.',
    zh: '先出现一张新构建卡，再出现一张很多 Mac 共用的更新地址卡，然后地址写错让装好的 app 找不到下一个版本，最后页脚点名 2.1.1 和 2.1.2，它们带着旧地址发出去，只能手动换掉。',
  }, {
    en: 'A tag pill voxt-v2.1.3 appears with the note that a tag is a name on one commit, then two checks light: exactly X.Y.Z, and newer than every stable X.Y.Z voxt-v tag including the 1.x tags; last the GitHub macOS runner writes the version into the app files.',
    zh: '先出现 tag `voxt-v2.1.3`，并注明 tag 是钉在一个提交上的名字；然后亮起两项检查：正好是 X.Y.Z，并且比所有稳定的 X.Y.Z tag（包括 1.x）都新；最后由 GitHub 的 macOS runner 把版本写进应用的文件。',
  }, {
    en: 'An app folder builds in three rows: the Go app, the helper, and the speech runtime with its two servers, libraries and Metal file; a separate card shows the model weights staying outside, downloaded to the model library, with the 280 MB app and 45 MB dmg sizes.',
    zh: '一个 app 文件夹按三行形成：Go 应用、helper，以及带两个服务器、库和 Metal 文件的语音运行时；另起一张卡说明模型权重不在里面、之后下到模型库，并给出 280 MB 的 app 和 45 MB 的 dmg。',
  }, {
    en: 'The app shows its three programs, then each gets a seal naming its maker, then a timestamp, and last a locked runtime note; a footer defines the seal as a Developer ID, the lock as refusing swapped code, and the timestamp as when it was signed.',
    zh: 'app 先列出三个程序，然后每个盖上一个写明制作者的章，再记下时间戳，最后写清锁住的运行时；页脚把章解释为 Developer ID、把锁解释为拒绝换过的代码、把时间戳解释为签名的时间。',
  }, {
    en: 'The sealed app goes to Apple for a scan, a ticket comes back, the ticket is stapled onto the app, the macOS gate checks that ticket before opening it, and a script re-checks the app before release; a footer shows a test build with no ticket opening only through Open Anyway.',
    zh: '封好的 app 先交给 Apple 检查，然后回来一张凭据，凭据被 staple 到 app 上，macOS 的门看过这张凭据才打开，发布前脚本还会把 app 再核对一遍；页脚则画没有凭据的测试构建只能在「仍要打开」里打开。',
  }, {
    en: 'One Release object changes state in order: private draft, public after Publish, checked after the post-publish update check, and withdrawn; withdrawal returns the feed to the previous stable while an installed 2.1.3 stays, and the note limits who sees it to apps running this update address.',
    zh: '同一个 Release 对象按顺序换状态：私有草稿、点发布后公开、发布后的更新检查跑完、最后撤回；撤回让更新源退回上一个正式版，已装的 2.1.3 留着，并注明只有带着这个更新地址的 app 才看得到。',
  }, {
    en: 'Two automatic rows and one manual row build: stable updates everyone with this address in place, an automatic beta starts on a push to main in two ways: the push changes Voxt or its speech-runtime files other than filenames ending in .md, a Markdown text file, or it changes one of the listed workflow files, .github/workflows/voxt*.yaml or .github/workflows/mac-ci.yaml (the runtime is built on MLX, Apple’s machine-learning library); beta updates only people with Beta updates on, and nightly is a dmg you download and install yourself; a footer gives the ordering rule, the request limit and what returning to stable takes.',
    zh: '两行自动更新和一行手动下载依次形成：正式版给所有带这个地址的人原地更新，自动 beta 由推到 main 的改动启动，有两种：改动 Voxt 或它的语音运行时文件（文件名不以 .md 结尾，.md 是 Markdown 文本文件），或改动列出的工作流文件 .github/workflows/voxt*.yaml 或 .github/workflows/mac-ci.yaml（运行时建在 MLX 上，MLX 是 Apple 的机器学习库）；beta 只给打开 Beta 更新的人，nightly 是你要自己下载安装的 dmg；页脚给出排序规则、请求上限，以及回到正式版要怎么做。',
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
  const H = $derived((phone ? [560, 560, 620, 600, 620, 650, 690] : [480, 400, 430, 420, 430, 450, 460])[step]);

  const PHASE_COUNTS = [4, 4, 4, 4, 4, 4, 4];
  const PHASE_MS = 1200;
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

  const releaseState = $derived((['draft', 'public', 'checked', 'withdrawn'] as const)[Math.min(phase, 3)]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-release-state={step === 5 ? releaseState : 'n/a'}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}
      data-step0-address={step === 0 ? (phase >= 1 ? 'shared' : 'none') : 'n/a'}
      data-step0-stuck={step === 0 && phase >= 2 ? 'yes' : 'n/a'}
      data-step1-format={step === 1 && phase >= 1 ? 'stable-xyz' : 'n/a'}
      data-step1-newer={step === 1 && phase >= 2 ? 'yes' : 'n/a'}
      data-step1-build={step === 1 && phase >= 3 ? 'running' : 'n/a'}
      data-step2-part={step === 2 ? ['app', 'helper', 'runtime', 'outside'][Math.min(phase, 3)] : 'n/a'}
      data-step3-sealed={step === 3 && phase >= 1 ? 'all' : 'n/a'}
      data-step4-ticket={step === 4 ? ['scan', 'ticket', 'stapled', 'gate'][Math.min(phase, 3)] : 'n/a'}
      data-step6-channel={step === 6 ? ['stable', 'beta', 'nightly', 'rules'][Math.min(phase, 3)] : 'n/a'}>
      <defs>
        <marker id="rpArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
        <marker id="rpArrowMuted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 20 : 30} text-anchor="middle" class="title">{t('ONE BUILD, MANY MACS', '一个构建，很多 MAC')}</text>
        <text x={W / 2} y={phone ? 36 : 52} text-anchor="middle" class="subtitle">{t('a mistake is hard to take back', '出了错很难收回')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="80" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="86" class="boxtitle">{t('THE NEW BUILD', '新构建')}</text>
          <text x="24" y="110" class="mono">Voxt {VOXT_RELEASE_DEMO_VERSION}</text>
          <text x="24" y="130" class="detail">{t('built and sealed once', '只构建、封好一次')}</text>

          <rect x="12" y="158" width="276" height="96" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="180" class="boxtitle">{t('THE UPDATE ADDRESS', '更新地址')}</text>
          <text x="24" y="204" class="detail">{t('where each app looks', '每个 app 看的地方')}</text>
          <text x="24" y="226" class="detail">{t('the same for every Mac', '每台 Mac 都一样')}</text>
          <text x="24" y="246" class="detail" fill="var(--muted)">{t('no second place to look', '没有第二个地方可看')}</text>

          <rect x="12" y="268" width="276" height="120" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="290" class="boxtitle">{t('IF THAT ADDRESS IS WRONG', '万一地址写错')}</text>
          {#if phase >= 2}
            <text x="24" y="316" class="detail" fill="var(--accent)">{t('every Mac asks the wrong place', '每台 Mac 都问错地方')}</text>
            <text x="24" y="338" class="detail">{t('no next release comes', '下一个版本不会来')}</text>
            <text x="24" y="360" class="detail" fill="var(--muted)">{t('an installed app cannot be pulled back', '装好的 app 收不回来')}</text>
          {:else}
            <text x="24" y="316" class="detail" fill="var(--muted)">{t('the update path is the risk', '风险就在更新这条路')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="12" y="404" width="276" height="86" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="24" y="428" class="detail">{VOXT_RELEASE_DEMO_STUCK} {t('shipped with', '带着旧地址发出去')}</text>
            <text x="24" y="450" class="detail">{t('an old address; users reinstalled', '只能手动重装新版')}</text>
            <text x="24" y="474" class="detail">{t('this chapter: how one tag becomes a safe version', '本章：一个 tag 怎样变成安全的版本')}</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the update address is where an app reads', '更新地址就是 app 找新版本时读的地方')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('for a newer version; it is fixed in the app', '它写死在 app 里，服务端改不了')}</text>
        {:else}
          <rect x="26" y="90" width="210" height="150" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="42" y="114" class="boxtitle">{t('THE NEW BUILD', '新构建')}</text>
          <text x="42" y="144" class="mono">Voxt {VOXT_RELEASE_DEMO_VERSION}</text>
          <text x="42" y="170" class="detail">{t('built and sealed once', '只构建、封好一次')}</text>
          <text x="42" y="194" class="detail" fill="var(--muted)">{t('then copied to every Mac', '再送到每台 Mac')}</text>

          <line x1="236" y1="165" x2="280" y2="165" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#rpArrow)" />

          <rect x="280" y="90" width="180" height="150" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="296" y="114" class="boxtitle">{t('MANY MACS', '很多 MAC')}</text>
          <text x="296" y="142" class="detail">{t('the same app runs', '跑着同一个 app')}</text>
          <text x="296" y="166" class="detail">{t('each looks for updates', '每台都找更新')}</text>
          <text x="296" y="190" class="detail">{t('nobody can go back', '谁都不能退回')}</text>

          <line x1="460" y1="165" x2="504" y2="165" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 1 ? 'url(#rpArrow)' : 'url(#rpArrowMuted)'} />

          <rect x="504" y="90" width="190" height="150" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="520" y="114" class="boxtitle">{t('THE UPDATE ADDRESS', '更新地址')}</text>
          <text x="520" y="142" class="detail">{t('where an app looks', 'app 找新版本的地方')}</text>
          <text x="520" y="166" class="detail">{t('one place for all', '所有 Mac 同一个地方')}</text>
          <text x="520" y="190" class="detail" fill="var(--muted)">{t('no second place', '没有第二个地方')}</text>

          <rect x="26" y="270" width="668" height="92" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="42" y="294" class="boxtitle">{t('IF THAT ADDRESS IS WRONG', '万一地址写错')}</text>
          {#if phase >= 2}
            <text x="42" y="322" class="detail" fill="var(--accent)">{t('every installed app asks the wrong place and no next release comes', '每台装好的 app 都问错地方，下一个版本不会来')}</text>
            <text x="42" y="346" class="detail">{t('an installed app cannot be pulled back; the fix is a new download', '装好的 app 收不回来；只能让用户重新下载')}</text>
          {:else}
            <text x="42" y="322" class="detail" fill="var(--muted)">{t('the whole update path depends on this one address', '整条更新路都靠这一个地址')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="26" y="376" width="668" height="62" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="42" y="400" class="detail">{VOXT_RELEASE_DEMO_STUCK} {t('shipped with an old address; users had to install a new version by hand.', '带着旧地址发出去；用户只能手动装一个新版本。')}</text>
            <text x="42" y="424" class="detail">{t('So: how does one tag become a safe new version on other Macs?', '所以：一个 tag 怎样变成别人 Mac 上的安全新版本？')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the update address is where an app reads for a newer version; it is fixed in the app', '更新地址就是 app 找新版本时读的地方；它写死在 app 里')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 20 : 30} text-anchor="middle" class="title">{t('ONE TAG STARTS THE BUILD', '一个 TAG 启动构建')}</text>
        <text x={W / 2} y={phone ? 36 : 52} text-anchor="middle" class="subtitle">{t('a tag names one commit · X.Y.Z = three numbers', 'tag 给一个提交起名字 · X.Y.Z = 三个数字')}</text>

        {#if phone}
          <rect x="60" y="64" width="180" height="40" rx="20" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={W / 2} y="89" text-anchor="middle" class="mono strong">voxt-v{VOXT_RELEASE_DEMO_VERSION}</text>

          <text x="20" y="136" class="boxtitle">{t('TWO CHECKS', '两项检查')}</text>
          <text x="20" y="164" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('exactly X.Y.Z', '正好是 X.Y.Z')}</text>
          <text x="20" y="190" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('newer than every stable tag', '比所有稳定 tag 都新')}</text>
          <text x="20" y="212" class="detail" fill="var(--muted)">{t('beta tags do not count', 'beta tag 不参与')}</text>
          <text x="20" y="234" class="detail" fill="var(--muted)">{t('the 1.x tags do', '1.x 的 tag 要算')}</text>

          <rect x="12" y="254" width="276" height="130" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="276" class="boxtitle">{t('GITHUB MACOS RUNNER', 'GITHUB 的 MACOS RUNNER')}</text>
          <text x="24" y="302" class="detail">{t('one command builds', '一条命令构建')}</text>
          <text x="24" y="324" class="detail">{t(`macOS ${VOXT_RELEASE_MIN_MACOS} or later`, `macOS ${VOXT_RELEASE_MIN_MACOS} 起`)}</text>
          {#if phase >= 3}
            <text x="24" y="350" class="detail" fill="var(--accent)">{t('version written into', '版本号写进')}</text>
            <text x="24" y="372" class="mono">mygo.json · Info.plist ×2</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('a stable tag is X.Y.Z only', '正式 tag 只有 X.Y.Z')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a failed tag may be deleted and pushed again', '失败的 tag 可以删掉再推')}</text>
        {:else}
          <rect x="250" y="76" width="220" height="48" rx="24" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="360" y="106" text-anchor="middle" class="mono strong">voxt-v{VOXT_RELEASE_DEMO_VERSION}</text>

          <rect x="40" y="150" width="300" height="170" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="56" y="174" class="boxtitle">{t('TWO CHECKS', '两项检查')}</text>
          <text x="56" y="204" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('exactly X.Y.Z, no -beta', '正好是 X.Y.Z，没有 -beta')}</text>
          <text x="56" y="234" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('newer than every stable X.Y.Z tag', '比所有稳定的 X.Y.Z tag 都新')}</text>
          <text x="56" y="260" class="detail" fill="var(--muted)">{t('beta tags are not compared', 'beta tag 不参与比较')}</text>
          <text x="56" y="286" class="detail" fill="var(--muted)">{t('the 1.x tags are compared', '1.x 的 tag 要比较')}</text>

          <line x1="340" y1="230" x2="400" y2="230" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 3 ? 'url(#rpArrow)' : 'url(#rpArrowMuted)'} />

          <rect x="400" y="150" width="280" height="170" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="416" y="174" class="boxtitle">{t('GITHUB MACOS RUNNER', 'GITHUB 的 MACOS RUNNER')}</text>
          <text x="416" y="202" class="detail">{t('one command builds the app', '一条命令构建 app')}</text>
          <text x="416" y="226" class="detail">{t(`macOS ${VOXT_RELEASE_MIN_MACOS} or later`, `macOS ${VOXT_RELEASE_MIN_MACOS} 起`)}</text>
          {#if phase >= 3}
            <text x="416" y="256" class="detail" fill="var(--accent)">{t('version written into', '版本号写进')}</text>
            <text x="416" y="280" class="mono">mygo.json · Info.plist ×2</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a tag names one commit; a stable tag is only X.Y.Z, and a failed one may be deleted and pushed again', 'tag 给一个提交起名字；正式 tag 只有 X.Y.Z，失败的可以删掉再推')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 20 : 30} text-anchor="middle" class="title">{t('WHAT THE APP CARRIES', 'APP 里装着什么')}</text>
        <text x={W / 2} y={phone ? 36 : 52} text-anchor="middle" class="subtitle">{t('code here, weights later', '这里是代码，权重之后下')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="250" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="boxtitle">{t('THE APP FOLDER', 'APP 文件夹')}</text>
          <text x="24" y="116" class="mono" fill={phase >= 0 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 0 ? '✓ ' : '· '}{t('the Go app', 'Go 应用')}</text>
          <text x="24" y="146" class="mono" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('the helper', 'helper')}</text>
          <text x="24" y="176" class="mono" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('the speech runtime (runs the model)', '语音运行时（跑模型）')}</text>
          {#if phase >= 2}
            <text x="24" y="202" class="detail">{t('two speech servers', '两个语音服务器')}</text>
            <text x="24" y="224" class="detail">{t('their libraries + Metal file', '它们的库 + Metal 文件')}</text>
          {/if}
          <text x="24" y="258" class="detail" fill="var(--muted)">{t('sealed as one folder', '作为一个文件夹封好')}</text>
          <text x="24" y="286" class="detail" fill="var(--muted)">{t(`app ${VOXT_RELEASE_APP_MB} MB · dmg ${VOXT_RELEASE_DMG_MB} MB`, `app ${VOXT_RELEASE_APP_MB} MB · dmg ${VOXT_RELEASE_DMG_MB} MB`)}</text>

          <rect x="12" y="334" width="276" height="150" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="356" class="boxtitle">{t('NOT INSIDE', '不在里面')}</text>
          <text x="24" y="382" class="detail">{t('the model weights', '模型权重')}</text>
          <text x="24" y="404" class="detail">{t('downloaded on first use', '第一次用时才下载')}</text>
          <text x="24" y="426" class="detail">{t('into the model library', '放进模型库')}</text>
          <text x="24" y="452" class="detail" fill="var(--muted)">{t('shared with other apps', '和别的应用共用')}</text>
          <text x="24" y="474" class="detail" fill="var(--muted)">{t('Ch. 11 Step 1', '第 11 章第 1 步')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t("sizes are that 0.1.0-beta.1 build's", '大小只属于 0.1.0-beta.1 那次构建')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('models are downloaded, never shipped', '模型是下载的，从不装进包')}</text>
        {:else}
          <rect x="24" y="78" width="420" height="220" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="102" class="boxtitle">{t('THE APP FOLDER', 'APP 文件夹')}</text>
          <text x="40" y="136" class="mono" fill={phase >= 0 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 0 ? '✓ ' : '· '}{t('the Go app', 'Go 应用')}</text>
          <text x="40" y="166" class="mono" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('the helper', 'helper')}</text>
          <text x="40" y="196" class="mono" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('the speech runtime (runs the model)', '语音运行时（跑模型）')}</text>
          {#if phase >= 2}
            <text x="56" y="220" class="detail">{t('two speech servers', '两个语音服务器')}</text>
            <text x="56" y="242" class="detail">{t('their libraries and the Metal file', '它们的库和 Metal 文件')}</text>
          {/if}
          <text x="40" y="276" class="detail" fill="var(--muted)">{t('all sealed as one folder', '全部作为一个文件夹封好')}</text>

          <rect x="468" y="78" width="228" height="150" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="484" y="102" class="boxtitle">{t('NOT INSIDE', '不在里面')}</text>
          <text x="484" y="130" class="detail">{t('the model weights', '模型权重')}</text>
          <text x="484" y="154" class="detail">{t('downloaded on first use', '第一次用时才下载')}</text>
          <text x="484" y="178" class="detail">{t('into the shared library', '放进共用的模型库')}</text>
          <text x="484" y="204" class="detail" fill="var(--muted)">{t('Ch. 11 Step 1', '第 11 章第 1 步')}</text>

          <rect x="468" y="246" width="228" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="484" y="268" class="detail">{t('documented 0.1.0-beta.1:', '文档里的 0.1.0-beta.1：')}</text>
          <text x="484" y="288" class="mono">{t(`app ${VOXT_RELEASE_APP_MB} MB · dmg ${VOXT_RELEASE_DMG_MB} MB`, `app ${VOXT_RELEASE_APP_MB} MB · dmg ${VOXT_RELEASE_DMG_MB} MB`)}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the sizes belong to the documented 0.1.0-beta.1 build, not every release; the models are downloaded, never shipped', '大小只属于文档里 0.1.0-beta.1 那次构建，不是每个版本；模型是下载的，从不装进包')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 20 : 30} text-anchor="middle" class="title">{t('SEALING THE APP', '把 APP 封好')}</text>
        <text x={W / 2} y={phone ? 36 : 52} text-anchor="middle" class="subtitle">{t('one seal per program', '每个程序一个章')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="270" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="boxtitle">{t('INSIDE THE APP', 'APP 里面')}</text>
          <text x="24" y="116" class="mono">{t('the Go app', 'Go 应用')}</text>
          <text x="24" y="146" class="mono">{t('the helper', 'helper')}</text>
          <text x="24" y="176" class="mono">{t('the runtime + libraries', '运行时 + 库')}</text>
          {#if phase >= 1}
            <text x="24" y="210" class="detail" fill="var(--accent)">{t('each gets a seal:', '每个都有一个章：')}</text>
            <text x="24" y="232" class="detail">{t('a Developer ID naming the maker', '写明制作者的 Developer ID')}</text>
          {/if}
          {#if phase >= 2}
            <text x="24" y="260" class="detail" fill="var(--accent)">{t('a timestamp: when it was signed', '时间戳：什么时候签的')}</text>
          {/if}
          {#if phase >= 3}
            <text x="24" y="288" class="detail" fill="var(--accent)">{t('a locked runtime: swapped code refuses to load', '锁住的运行时：换过的代码装不进来')}</text>
          {/if}
          <text x="24" y="318" class="detail" fill="var(--muted)">{t('seal, lock and time travel with the app', '章、锁和时间跟着 app 走')}</text>

          <rect x="12" y="354" width="276" height="150" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="376" class="boxtitle">{t('PLAIN WORDS', '白话')}</text>
          <text x="24" y="402" class="detail">{t('seal = Developer ID', '章 = Developer ID')}</text>
          <text x="24" y="424" class="detail">{t('a name Apple issued', 'Apple 发给你的名字')}</text>
          <text x="24" y="450" class="detail">{t('lock = hardened runtime', '锁 = hardened runtime')}</text>
          <text x="24" y="472" class="detail">{t('a timestamp = the signing time', '时间戳 = 签名的时间')}</text>
          <text x="24" y="494" class="detail" fill="var(--muted)">{t('none of them is a permission', '它们都不是权限')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('seal = maker · lock = no swapped code', '章 = 制作者 · 锁 = 拒绝换过的代码')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('time = when it was signed', '时间 = 签名的时间')}</text>
        {:else}
          <rect x="24" y="86" width="330" height="220" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="110" class="boxtitle">{t('INSIDE THE APP', 'APP 里面')}</text>
          <text x="40" y="142" class="mono">{t('the Go app', 'Go 应用')}</text>
          <text x="40" y="170" class="mono">{t('the helper', 'helper')}</text>
          <text x="40" y="198" class="mono">{t('the runtime + libraries', '运行时 + 库')}</text>
          {#if phase >= 1}
            <text x="40" y="232" class="detail" fill="var(--accent)">{t('each gets a seal: a Developer ID naming the maker', '每个都有一个章：写明制作者的 Developer ID')}</text>
          {/if}
          {#if phase >= 2}
            <text x="40" y="258" class="detail" fill="var(--accent)">{t('a timestamp: when it was signed', '时间戳：什么时候签的')}</text>
          {/if}
          {#if phase >= 3}
            <text x="40" y="284" class="detail" fill="var(--accent)">{t('a locked runtime: a swapped file will not load', '锁住的运行时：换过的文件装不进来')}</text>
          {/if}
          <text x="40" y="310" class="detail" fill="var(--muted)">{t('all of it travels with the app', '这些全都跟着 app 走')}</text>

          <rect x="386" y="86" width="310" height="220" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="402" y="110" class="boxtitle">{t('PLAIN WORDS', '白话')}</text>
          <text x="402" y="140" class="detail">{t('seal = Developer ID', '章 = Developer ID')}</text>
          <text x="402" y="162" class="detail">{t('a name Apple issued', 'Apple 发给你的名字')}</text>
          <text x="402" y="190" class="detail">{t('lock = hardened runtime', '锁 = hardened runtime')}</text>
          <text x="402" y="212" class="detail">{t('refuses swapped code', '拒绝换过的代码')}</text>
          <text x="402" y="240" class="detail">{t('time = a timestamp', '时间 = 时间戳')}</text>
          <text x="402" y="262" class="detail">{t('when it was signed', '签名的时间')}</text>
          <text x="402" y="292" class="detail" fill="var(--muted)">{t('none of them is a permission', '它们都不是权限')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the seal names the developer, the lock stops an unsigned file from loading, and the timestamp says when it was signed', '章写的是制作者，锁挡住没签名的文件，时间戳说明什么时候签的')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 20 : 30} text-anchor="middle" class="title">{t('A TICKET FROM APPLE', 'APPLE 的凭据')}</text>
        <text x={W / 2} y={phone ? 36 : 52} text-anchor="middle" class="subtitle">{t('scan → ticket → staple → gate', '检查 → 凭据 → 贴回 → 放行')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="92" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="86" class="boxtitle">{t('1 · APPLE SCANS', '1 · APPLE 检查')}</text>
          <text x="24" y="112" class="detail">{t('the sealed app goes out', '封好的 app 送出去')}</text>
          <text x="24" y="134" class="detail" fill="var(--muted)">{t('it is not public yet', '这时还没公开')}</text>

          <rect x="12" y="172" width="276" height="92" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="194" class="boxtitle">{t('2 · A TICKET COMES BACK', '2 · 回来一张凭据')}</text>
          {#if phase >= 1}
            <text x="24" y="220" class="detail">{t('the scan found nothing wrong', '检查没发现问题')}</text>
            <text x="24" y="242" class="detail" fill="var(--muted)">{t('this is notarization', '这一步叫公证')}</text>
          {/if}

          <rect x="12" y="280" width="276" height="92" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="302" class="boxtitle">{t('3 · STAPLE IT', '3 · 贴回 APP')}</text>
          {#if phase >= 2}
            <text x="24" y="328" class="detail">{t('the ticket travels with the app', '凭据跟着 app 走')}</text>
            <text x="24" y="350" class="detail" fill="var(--muted)">{t('even offline it is there', '离线时也还在')}</text>
          {/if}

          <rect x="12" y="388" width="276" height="120" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="410" class="boxtitle">{t('4 · THE GATE OPENS', '4 · 门打开')}</text>
          {#if phase >= 3}
            <text x="24" y="436" class="detail">{t('Gatekeeper = the macOS gate', 'Gatekeeper = macOS 的门')}</text>
            <text x="24" y="458" class="detail">{t('it checks the ticket', '它检查凭据')}</text>
            <text x="24" y="480" class="detail">{t('a script re-checks the app before release', '发布前脚本会把 app 再核对一遍')}</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('a test build has no ticket', '测试构建没有凭据')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('open it with Open Anyway', '只能在「仍要打开」里打开')}</text>
        {:else}
          <rect x="22" y="90" width="200" height="120" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="38" y="114" class="boxtitle">{t('1 · APPLE SCANS', '1 · APPLE 检查')}</text>
          <text x="38" y="142" class="detail">{t('the sealed app', '封好的 app')}</text>
          <text x="38" y="166" class="detail">{t('goes out for a scan', '送去检查')}</text>
          <text x="38" y="190" class="detail" fill="var(--muted)">{t('not public yet', '还没公开')}</text>

          <rect x="248" y="90" width="200" height="120" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="264" y="114" class="boxtitle">{t('2 · TICKET', '2 · 凭据')}</text>
          {#if phase >= 1}
            <text x="264" y="142" class="detail">{t('the scan comes back', '检查通过')}</text>
            <text x="264" y="166" class="detail">{t('with a ticket', '回来一张凭据')}</text>
            <text x="264" y="190" class="detail" fill="var(--muted)">{t('this is notarization', '这一步叫公证')}</text>
          {/if}

          <rect x="474" y="90" width="224" height="120" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="490" y="114" class="boxtitle">{t('3 · STAPLED', '3 · 贴回')}</text>
          {#if phase >= 2}
            <text x="490" y="142" class="detail">{t('the ticket is attached', '凭据贴到 app 上')}</text>
            <text x="490" y="166" class="detail">{t('and travels with it', '跟着 app 走')}</text>
            <text x="490" y="190" class="detail" fill="var(--muted)">{t('even offline', '离线也在')}</text>
          {/if}

          <rect x="120" y="238" width="480" height="140" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="136" y="262" class="boxtitle">{t('4 · THE GATE OPENS', '4 · 门打开')}</text>
          {#if phase >= 3}
          <text x="136" y="290" class="detail">{t('Gatekeeper is the macOS gate: it reads the ticket before the app opens', 'Gatekeeper 是 macOS 的门：app 打开前它先看凭据')}</text>
          <text x="136" y="316" class="detail">{t('a script re-checks the app before release', '发布前脚本会把 app 再核对一遍')}</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('a test build has no ticket: it opens only through Open Anyway', '测试构建没有凭据：只能在「仍要打开」里打开')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('notarize = Apple scans the sealed app and issues a ticket; staple = attach that ticket; Gatekeeper = the macOS gate that checks it', '公证 = Apple 检查封好的 app 并发一张凭据；staple = 把凭据贴上去；Gatekeeper = 检查凭据的 macOS 门')}</text>
        {/if}
      {/if}

      {#if step === 5}
        <text x={W / 2} y={phone ? 20 : 30} text-anchor="middle" class="title">{t('DRAFT → PUBLIC → CHECK → WITHDRAW', '草稿 → 公开 → 检查 → 撤回')}</text>
        <text x={W / 2} y={phone ? 36 : 52} text-anchor="middle" class="subtitle">{t('one Release object changes state', '同一个 RELEASE 换状态')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="300" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="88" class="boxtitle">{t('THE RELEASE', '这个 RELEASE')}</text>
          <text x="24" y="118" class="mono strong" fill="var(--accent)">{t(
            releaseState === 'draft' ? 'DRAFT · private' : releaseState === 'public' ? 'PUBLIC' : releaseState === 'checked' ? 'PUBLIC · checked' : 'WITHDRAWN · draft again',
            releaseState === 'draft' ? '草稿 · 私有' : releaseState === 'public' ? '公开' : releaseState === 'checked' ? '公开 · 已检查' : '已撤回 · 回到草稿')}</text>
          <text x="24" y="146" class="detail">{t('the dmg', 'dmg')}</text>
          <text x="24" y="168" class="detail">{t('the app zip', 'app 的 zip')}</text>
          <text x="24" y="190" class="detail">{t('signed tar.gz + deltas', '签名的 tar.gz + 增量')}</text>
          <text x="24" y="212" class="detail">{t('update manifest + sha256', '更新清单 + sha256')}</text>
          {#if phase === 0}
            <text x="24" y="244" class="detail" fill="var(--muted)">{t('nothing is public yet', '还没公开')}</text>
          {:else if phase === 1}
            <text x="24" y="244" class="detail" fill="var(--accent)">{t('apps with this address see it', '带这个地址的 app 看得到')}</text>
            <text x="24" y="266" class="detail" fill="var(--muted)">{t('on their next update check', '下次检查更新时')}</text>
          {:else if phase === 2}
            <text x="24" y="244" class="detail" fill="var(--accent)">{t('the update check ran after publish', '更新检查在发布后才跑')}</text>
            <text x="24" y="266" class="detail">{t('same version, signed manifest', '版本和签名清单都对上')}</text>
          {:else}
            <text x="24" y="244" class="detail" fill="var(--accent)">{t('feed back to the previous stable', '更新源退回上一个正式版')}</text>
            <text x="24" y="266" class="detail">{t('an installed 2.1.3 stays', '已装的 2.1.3 留着')}</text>
            <text x="24" y="288" class="detail" fill="var(--muted)">{t('a fix is a higher version', '要修就发更高的版本')}</text>
          {/if}
          <text x="24" y="330" class="detail" fill="var(--muted)">{t('2.1.1 / 2.1.2 use the old address', '2.1.1 / 2.1.2 用旧地址')}</text>
          <text x="24" y="350" class="detail" fill="var(--muted)">{t('so they do not see this Release', '所以看不到这个 Release')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the update check is triggered by publishing', '更新检查由发布触发')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('withdrawing never downgrades an installed app', '撤回不会让已装的 app 降级')}</text>
        {:else}
          <rect x="40" y="84" width="640" height="180" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="56" y="108" class="boxtitle">{t('THE RELEASE', '这个 RELEASE')}</text>
          <text x="56" y="140" class="mono strong" fill="var(--accent)">{t(
            releaseState === 'draft' ? 'DRAFT · private' : releaseState === 'public' ? 'PUBLIC' : releaseState === 'checked' ? 'PUBLIC · checked' : 'WITHDRAWN · draft again',
            releaseState === 'draft' ? '草稿 · 私有' : releaseState === 'public' ? '公开' : releaseState === 'checked' ? '公开 · 已检查' : '已撤回 · 回到草稿')}</text>
          <text x="56" y="170" class="mono">{t('the dmg · the app zip · signed tar.gz + deltas · update manifest · sha256', 'dmg · app 的 zip · 签名的 tar.gz + 增量 · 更新清单 · sha256')}</text>
          {#if phase === 0}
            <text x="56" y="202" class="detail" fill="var(--muted)">{t('nothing is public; no app can see it', '还没公开；没有 app 看得到')}</text>
          {:else if phase === 1}
            <text x="56" y="202" class="detail" fill="var(--accent)">{t('publishing makes it public: apps with this update address see it on their next check', '发布让它公开：带这个更新地址的 app 下次检查就看得到')}</text>
            <text x="56" y="226" class="detail" fill="var(--muted)">{t('2.1.1 / 2.1.2 carry the old address, so they do not', '2.1.1 / 2.1.2 带的是旧地址，所以看不到')}</text>
          {:else if phase === 2}
            <text x="56" y="202" class="detail" fill="var(--accent)">{t('the update check runs after publish, triggered by the published release', '更新检查在发布之后跑，由已发布的 Release 触发')}</text>
            <text x="56" y="226" class="detail">{t('it reads the same version and the signed manifest', '它读到同一个版本和签名清单')}</text>
          {:else}
            <text x="56" y="202" class="detail" fill="var(--accent)">{t('withdrawing makes it a draft again: the feed returns to the previous stable', '撤回就是改回草稿：更新源退回上一个正式版')}</text>
            <text x="56" y="226" class="detail">{t('an app already installed on 2.1.3 stays there; a fix is a higher version', '已装 2.1.3 的 app 留在这个版本；要修就发更高的版本')}</text>
          {/if}
          <text x="56" y="252" class="detail" fill="var(--muted)">{t('draft → public → checked → withdrawn: the same object, not four copies', '草稿 → 公开 → 已检查 → 已撤回：同一个对象，不是四份')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the update check is triggered by publishing; withdrawing never downgrades an installed app, and a fix ships as a higher version', '更新检查由发布触发；撤回不会让已装的 app 降级，要修就发更高的版本')}</text>
        {/if}
      {/if}

      {#if step === 6}
        <text x={W / 2} y={phone ? 20 : 30} text-anchor="middle" class="title">{t('TWO AUTOMATIC, ONE MANUAL', '两个自动，一个手动')}</text>
        <text x={W / 2} y={phone ? 36 : 52} text-anchor="middle" class="subtitle">{t('stable + beta update; nightly is a download', '正式版 + beta 自动更新；nightly 要下载')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="104" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="86" class="boxtitle">{t('STABLE · AUTOMATIC', '正式版 · 自动')}</text>
          <text x="24" y="112" class="mono">{VOXT_RELEASE_DEMO_VERSION}</text>
          <text x="24" y="134" class="detail">{t('everyone with this address', '所有带这个地址的人')}</text>
          <text x="24" y="156" class="detail" fill="var(--muted)">{t('publishing moves it', '点发布就推送')}</text>

          <rect x="12" y="182" width="276" height="154" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="204" class="boxtitle">{t('BETA · AUTOMATIC', 'BETA · 自动')}</text>
          {#if phase >= 1}
            <text x="24" y="230" class="mono">{VOXT_RELEASE_DEMO_BETA}</text>
            <text x="24" y="250" class="detail">{t('when a push to main changes:', '推到 main 的改动碰到：')}</text>
            <text x="24" y="270" class="detail">{t('· Voxt or runtime files,', '· Voxt 或运行时文件，')}</text>
            <text x="24" y="290" class="detail">{t('  except names ending .md', '  名字不以 .md 结尾')}</text>
            <text x="24" y="310" class="detail">{t('· voxt*.yaml or mac-ci.yaml', '· voxt*.yaml 或 mac-ci.yaml')}</text>
            <text x="24" y="330" class="detail" fill="var(--muted)">{t('only people with Beta updates on', '只给打开 Beta 更新的人')}</text>
          {/if}

          <rect x="12" y="346" width="276" height="130" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="368" class="boxtitle">{t('NIGHTLY · MANUAL', 'NIGHTLY · 手动')}</text>
          {#if phase >= 2}
            <text x="24" y="394" class="mono">{VOXT_RELEASE_DEMO_VERSION}-nightly...</text>
            <text x="24" y="416" class="detail">{t('no in-app update', '没有应用内更新')}</text>
            <text x="24" y="438" class="detail">{t('download it yourself daily; 12:34 UTC = 20:34 Beijing', '每天自己下载；12:34 UTC = 北京 20:34')}</text>
            <text x="24" y="460" class="detail" fill="var(--muted)">{t('back to stable: install its dmg', '回到正式版：装正式版 dmg')}</text>
          {/if}

          <rect x="12" y="492" width="276" height="150" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="514" class="boxtitle">{t('THE AUTOMATIC RULE', '自动更新的规则')}</text>
          {#if phase >= 3}
            <text x="24" y="540" class="detail">{t('take the highest version', '取版本号最高')}</text>
            <text x="24" y="562" class="detail">{t('not the newest by time', '不看发布时间')}</text>
            <text x="24" y="584" class="detail">{t('never go down', '绝不往下')}</text>
            <text x="24" y="612" class="detail" fill="var(--muted)">{t(`≤ ${VOXT_RELEASE_API_PER_HOUR} GitHub calls/IP/hour`, `每 IP 每小时 ≤ ${VOXT_RELEASE_API_PER_HOUR} 次请求`)}</text>
            <text x="24" y="632" class="detail" fill="var(--muted)">{t(`nightly ${VOXT_RELEASE_DAYS_KEPT} days · beta ${VOXT_RELEASE_KEEP_PRERELEASES}`, `nightly 留 ${VOXT_RELEASE_DAYS_KEPT} 天 · beta ${VOXT_RELEASE_KEEP_PRERELEASES} 个`)}</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('main = shared code · .md = Markdown file', 'main = 共用的代码 · .md = Markdown 文件')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('workflow = a GitHub build recipe', '工作流 = GitHub 上的构建配方')}</text>
        {:else}
          <rect x="24" y="80" width="210" height="180" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="40" y="104" class="boxtitle">{t('STABLE · AUTO', '正式版 · 自动')}</text>
          <text x="40" y="134" class="mono strong">{VOXT_RELEASE_DEMO_VERSION}</text>
          <text x="40" y="160" class="detail">{t('everyone with this address', '所有带这个地址的人')}</text>
          <text x="40" y="184" class="detail">{t('publishing moves it', '点发布就推送')}</text>
          <text x="40" y="216" class="detail" fill="var(--muted)">{t('from a tag', '来自 tag')}</text>

          <rect x="256" y="80" width="210" height="180" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="272" y="104" class="boxtitle">{t('BETA · AUTO', 'BETA · 自动')}</text>
          {#if phase >= 1}
            <text x="272" y="134" class="mono strong">{VOXT_RELEASE_DEMO_BETA}</text>
            <text x="272" y="154" class="detail">{t('when a push to main changes:', '推到 main 的改动碰到：')}</text>
            <text x="272" y="174" class="detail">{t('· Voxt or its runtime files,', '· Voxt 或它的运行时文件，')}</text>
            <text x="272" y="194" class="detail">{t('  except names ending .md', '  名字不以 .md 结尾')}</text>
            <text x="272" y="214" class="detail">{t('· voxt*.yaml or mac-ci.yaml', '· voxt*.yaml 或 mac-ci.yaml')}</text>
            <text x="272" y="234" class="detail">{t('  (workflow files)', '  （工作流文件）')}</text>
            <text x="272" y="254" class="detail" fill="var(--muted)">{t('only people with Beta updates on', '只给打开 Beta 更新的人')}</text>
          {/if}

          <rect x="490" y="80" width="208" height="180" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="506" y="104" class="boxtitle">{t('NIGHTLY · MANUAL', 'NIGHTLY · 手动')}</text>
          {#if phase >= 2}
            <text x="506" y="134" class="mono">{VOXT_RELEASE_DEMO_VERSION}-nightly...</text>
            <text x="506" y="160" class="detail">{t('no in-app update', '没有应用内更新')}</text>
            <text x="506" y="184" class="detail">{t('download the dmg (installable file)', '自己下 dmg（可安装的文件）')}</text>
            <text x="506" y="216" class="detail" fill="var(--muted)">{t('stable: install its dmg', '回正式版：装 dmg')}</text>
          {/if}

          <rect x="120" y="292" width="480" height="110" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="136" y="316" class="boxtitle">{t('THE AUTOMATIC RULE', '自动更新的规则')}</text>
          {#if phase >= 3}
            <text x="136" y="344" class="detail">{t('take the highest version, not the newest by time; never go down', '取版本号最高，不看发布时间；绝不往下')}</text>
            <text x="136" y="368" class="detail" fill="var(--muted)">{t(`≤ ${VOXT_RELEASE_API_PER_HOUR} GitHub calls per IP per hour; nightly keeps ${VOXT_RELEASE_DAYS_KEPT} days`, `每 IP 每小时 ≤ ${VOXT_RELEASE_API_PER_HOUR} 次 GitHub 请求；nightly 留 ${VOXT_RELEASE_DAYS_KEPT} 天`)}</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('main = shared copy · .md = Markdown file · workflow = build recipe', 'main = 共用的代码 · .md = Markdown 文件 · 工作流 = 构建配方')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`nightly runs daily at ${VOXT_RELEASE_NIGHTLY_UTC} UTC = ${VOXT_RELEASE_NIGHTLY_BEIJING} Beijing; beta is signed and notarized like stable`, `nightly 每天 ${VOXT_RELEASE_NIGHTLY_UTC} UTC（北京 ${VOXT_RELEASE_NIGHTLY_BEIJING}）跑；beta 和正式版一样签名、公证`)}</text>
        {/if}
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? W - 80 : 640} y={phone ? 50 : 20} minPx={10} />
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
