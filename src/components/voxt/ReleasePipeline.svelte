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
    VOXT_RELEASE_DEMO_PREVIOUS,
    VOXT_RELEASE_DEMO_BETA,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'One tag starts a release. Its version must be X.Y.Z and newer than every voxt-v tag.',
    captionZh: '一个 tag 启动一次发布。版本号必须是 X.Y.Z，而且比所有 voxt-v tag 都新。',
  }, {
    caption: 'The app carries the Go app, the Swift helper and the speech runtime. The model weights are downloaded later, not shipped.',
    captionZh: 'app 里装着 Go 应用、Swift helper 和语音运行时。模型权重不在里面，之后才下载。',
  }, {
    caption: 'Every executable is signed, the app is notarized, and a script checks the result. Untagged builds skip signing.',
    captionZh: '每段可执行文件都签名，app 再拿去公证，最后有脚本检查。不带 tag 的构建不签名。',
  }, {
    caption: 'The files go into a draft Release. Publishing is the push, because the update source is the Release itself.',
    captionZh: '文件先放进草稿 Release。点发布就是推送，因为更新源就是这个 Release。',
  }, {
    caption: 'Stable, beta and nightly share one rule: take the highest version, never go down. Only beta users get beta.',
    captionZh: '正式版、beta 和 nightly 守同一条：取版本号最高的，绝不往下。只有打开 beta 的人收到 beta。',
  }];

  const ariaLabels = [{
    en: 'A tag pill voxt-v2.1.0 appears, then two checks light: the version is X.Y.Z, and it is newer than every voxt-v tag; then a GitHub macOS runner box starts and the version is written into the app files.',
    zh: '先出现 tag `voxt-v2.1.0`，然后亮起两项检查：版本号是 X.Y.Z，并且比所有 voxt-v tag 都新；接着 GitHub 的 macOS runner 开始构建，版本号被写进应用的文件。',
  }, {
    en: 'An app bundle box builds in three rows: the Go app, the Swift helper, and the speech runtime with its two servers, libraries and Metal file; then a separate card shows the model weights staying outside, downloaded to the model library, and the 280 MB app and 45 MB dmg sizes.',
    zh: '一个 app 包按三行形成：Go 应用、Swift helper，以及带两个服务器、库和 Metal 文件的语音运行时；随后另起一张卡，说明模型权重不在包里、之后下到模型库，并给出 280 MB 的 app 和 45 MB 的 dmg。',
  }, {
    en: 'Three boxes light in order: signing every executable with a Developer ID, hardened runtime and a timestamp; notarizing and stapling the app; verifying signatures, entitlements, the runtime start, Gatekeeper, the staple and the manifest. A footer shows the untagged build going ad-hoc instead.',
    zh: '三个框依次亮起：用 Developer ID、hardened runtime 和时间戳签每一段可执行文件；把 app 拿去公证并 staple；再核对签名、entitlement、运行时能否启动、Gatekeeper、staple 和清单。页脚另画不带 tag 的构建走 ad-hoc。',
  }, {
    en: 'A draft Release lists its assets: the dmg, the app zip, the signed tar.gz, deltas, the update manifest and the sha256 files; the feed check passes; clicking Publish pushes to every app; withdrawal returns the feed to the previous stable and installed users do not downgrade.',
    zh: '草稿 Release 列出文件：dmg、app 的 zip、签名的 tar.gz、增量、更新清单和各个 sha256；feed check 通过；点发布就推给每个 app；撤回则让更新源退回上一个正式版，已安装的用户不会降级。',
  }, {
    en: 'Three channel rows build: stable from a tag for everyone, beta from each merge with a version like 2.0.4-beta.1 for beta users only, nightly from a daily run with a date version and no Release; a footer gives the shared rules: highest version, no downgrade, 60 requests per IP per hour, and up-to-date before the first stable.',
    zh: '三行频道依次形成：正式版来自 tag，给所有人；beta 来自每次合入，版本像 2.0.4-beta.1，只给打开 beta 的人；nightly 来自每天的运行，版本带日期，不建 Release；页脚给出共同规则：取最高版本、不降级、每个 IP 每小时 60 次请求，以及第一个正式版之前显示已是最新。',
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
  const H = $derived((phone ? [560, 620, 640, 650, 660] : [400, 430, 440, 450, 460])[step]);

  const PHASE_COUNTS = [4, 4, 4, 4, 4];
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}
      data-step0-format={step === 0 && phase >= 1 ? 'xyz' : 'n/a'}
      data-step0-newer={step === 0 && phase >= 2 ? 'yes' : 'n/a'}
      data-step0-build={step === 0 && phase >= 3 ? 'running' : 'n/a'}
      data-step1-part={step === 1 ? ['app', 'helper', 'runtime', 'outside'][Math.min(phase, 3)] : 'n/a'}
      data-step2-stage={step === 2 ? ['sign', 'notarize', 'verify', 'adhoc'][Math.min(phase, 3)] : 'n/a'}
      data-step3-stage={step === 3 ? ['draft', 'feed', 'publish', 'withdraw'][Math.min(phase, 3)] : 'n/a'}
      data-step4-channel={step === 4 ? ['stable', 'beta', 'nightly', 'rules'][Math.min(phase, 3)] : 'n/a'}>
      <defs>
        <marker id="rpArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
        <marker id="rpArrowMuted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE TAG STARTS A RELEASE', '一个 tag 启动一次发布')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('voxt-vX.Y.Z · no beta in the tag', 'voxt-vX.Y.Z · tag 里不带 beta')}</text>

        {#if phone}
          <rect x="60" y="66" width="180" height="42" rx="21" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={W / 2} y="92" text-anchor="middle" class="mono strong">voxt-v{VOXT_RELEASE_DEMO_VERSION}</text>

          <text x="20" y="140" class="boxtitle">{t('TWO CHECKS', '两项检查')}</text>
          <text x="20" y="168" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('exactly X.Y.Z', '正好是 X.Y.Z')}</text>
          <text x="20" y="194" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('newer than every voxt-v tag', '比所有 voxt-v tag 都新')}</text>
          <text x="20" y="220" class="detail" fill="var(--muted)">{t('including the 1.x tags', '包括 1.x 的 tag')}</text>

          <line x1="150" y1="238" x2="150" y2="278" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 3 ? 'url(#rpArrow)' : 'url(#rpArrowMuted)'} />

          <rect x="12" y="288" width="276" height="150" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="310" class="boxtitle">{t('GITHUB MACOS RUNNER', 'GITHUB 的 MACOS RUNNER')}</text>
          <text x="24" y="336" class="detail">{t('one command builds', '一条命令构建')}</text>
          <text x="24" y="358" class="detail">{t('macOS 15 or later', 'macOS 15 起')}</text>
          {#if phase >= 3}
            <text x="24" y="386" class="detail" fill="var(--accent)">{t('version written into', '版本号写进')}</text>
            <text x="24" y="408" class="mono">mygo.json · Info.plist ×2</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('a failed tag can be deleted', '失败的 tag 可以删掉')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('and the same one pushed again', '再推一次同一个')}</text>
        {:else}
          <rect x="250" y="74" width="220" height="52" rx="26" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="360" y="106" text-anchor="middle" class="mono strong">voxt-v{VOXT_RELEASE_DEMO_VERSION}</text>

          <rect x="40" y="156" width="300" height="150" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="56" y="180" class="boxtitle">{t('TWO CHECKS', '两项检查')}</text>
          <text x="56" y="210" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('exactly X.Y.Z, no -beta', '正好是 X.Y.Z，没有 -beta')}</text>
          <text x="56" y="240" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('newer than every voxt-v tag', '比所有 voxt-v tag 都新')}</text>
          <text x="56" y="266" class="detail" fill="var(--muted)">{t('including the Swift 1.x tags', '包括 Swift 1.x 的 tag')}</text>
          <text x="56" y="292" class="detail" fill="var(--muted)">{t('so a version only goes up', '所以版本号只往上走')}</text>

          <line x1="340" y1="230" x2="400" y2="230" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 3 ? 'url(#rpArrow)' : 'url(#rpArrowMuted)'} />

          <rect x="400" y="156" width="280" height="150" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="416" y="180" class="boxtitle">{t('GITHUB MACOS RUNNER', 'GITHUB 的 MACOS RUNNER')}</text>
          <text x="416" y="208" class="detail">{t('one command builds the app', '一条命令构建 app')}</text>
          <text x="416" y="232" class="detail">{t(`macOS ${VOXT_RELEASE_MIN_MACOS} or later`, `macOS ${VOXT_RELEASE_MIN_MACOS} 起`)}</text>
          {#if phase >= 3}
            <text x="416" y="262" class="detail" fill="var(--accent)">{t('version written into', '版本号写进')}</text>
            <text x="416" y="286" class="mono">mygo.json · Info.plist ×2</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a failed tag may be deleted and the same version pushed again; no -beta in a stable tag', '失败的 tag 可以删掉再推同一个版本；正式 tag 里没有 -beta')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHAT GOES INSIDE', '包里装了什么')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('code here, weights later', '这里是代码，权重之后下')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="250" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="boxtitle">{t('VOXT.APP', 'VOXT.APP')}</text>
          <text x="24" y="116" class="mono" fill={phase >= 0 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 0 ? '✓ ' : '· '}{t('the Go + MyGo app', 'Go + MyGo 的应用')}</text>
          <text x="24" y="146" class="mono" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('the Swift helper', 'Swift helper')}</text>
          <text x="24" y="176" class="mono" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('the speech runtime', '语音运行时')}</text>
          {#if phase >= 2}
            <text x="24" y="202" class="detail">{t('ASR server + VAD server', 'ASR 服务器 + VAD 服务器')}</text>
            <text x="24" y="224" class="detail">{t('libraries + Metal file', '库 + Metal 文件')}</text>
          {/if}
          <text x="24" y="258" class="detail" fill="var(--muted)">{t('signed as one bundle', '作为一整个包装签名')}</text>
          <text x="24" y="286" class="detail" fill="var(--muted)">{t(`app ${VOXT_RELEASE_APP_MB} MB · dmg ${VOXT_RELEASE_DMG_MB} MB`, `app ${VOXT_RELEASE_APP_MB} MB · dmg ${VOXT_RELEASE_DMG_MB} MB`)}</text>

          <rect x="12" y="334" width="276" height="150" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="356" class="boxtitle">{t('NOT INSIDE', '不在包里')}</text>
          <text x="24" y="382" class="detail">{t('the model weights', '模型权重')}</text>
          <text x="24" y="404" class="detail">{t('downloaded on first use', '第一次用时才下载')}</text>
          <text x="24" y="426" class="detail">{t('into the model library', '放进模型库')}</text>
          <text x="24" y="452" class="detail" fill="var(--muted)">{t('shared with other apps', '和别的应用共用')}</text>
          <text x="24" y="474" class="detail" fill="var(--muted)">{t('Ch. 11 Step 1', '第 11 章第 1 步')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t("sizes are that 0.1.0-beta.1 build's", '大小只属于 0.1.0-beta.1 那次构建')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('models are downloaded, never shipped', '模型是下载的，从不装进包')}</text>
        {:else}
          <rect x="24" y="78" width="420" height="220" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="102" class="boxtitle">{t('VOXT.APP · ONE BUNDLE', 'VOXT.APP · 一个包')}</text>
          <text x="40" y="136" class="mono" fill={phase >= 0 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 0 ? '✓ ' : '· '}{t('the Go + MyGo app', 'Go + MyGo 的应用')}</text>
          <text x="40" y="166" class="mono" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '✓ ' : '· '}{t('the Swift helper', 'Swift helper')}</text>
          <text x="40" y="196" class="mono" fill={phase >= 2 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 2 ? '✓ ' : '· '}{t('the speech runtime', '语音运行时')}</text>
          {#if phase >= 2}
            <text x="56" y="220" class="detail">{t('ASR server and VAD server', 'ASR 服务器和 VAD 服务器')}</text>
            <text x="56" y="242" class="detail">{t('its libraries and the Metal file', '它的库和 Metal 文件')}</text>
          {/if}
          <text x="40" y="276" class="detail" fill="var(--muted)">{t('all signed and sealed as one app', '全部作为一个 app 签名、封好')}</text>

          <rect x="468" y="78" width="228" height="150" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="484" y="102" class="boxtitle">{t('NOT INSIDE', '不在包里')}</text>
          <text x="484" y="130" class="detail">{t('the model weights', '模型权重')}</text>
          <text x="484" y="154" class="detail">{t('downloaded on first use', '第一次用时才下载')}</text>
          <text x="484" y="178" class="detail">{t('into the shared library', '放进共用的模型库')}</text>
          <text x="484" y="204" class="detail" fill="var(--muted)">{t('Ch. 11 Step 1', '第 11 章第 1 步')}</text>

          <rect x="468" y="246" width="228" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="484" y="268" class="detail">{t('documented 0.1.0-beta.1:', '文档里的 0.1.0-beta.1：')}</text>
          <text x="484" y="288" class="mono">{t(`app ${VOXT_RELEASE_APP_MB} MB · dmg ${VOXT_RELEASE_DMG_MB} MB`, `app ${VOXT_RELEASE_APP_MB} MB · dmg ${VOXT_RELEASE_DMG_MB} MB`)}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the sizes belong to the documented 0.1.0-beta.1 build, not to every release; the models are downloaded, never shipped', '大小只属于文档里 0.1.0-beta.1 那次构建，不是每个版本；模型是下载的，从不装进包')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('SIGN, NOTARIZE, CHECK', '签名、公证、检查')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('a tagged build must pass all three', '带 tag 的构建要三样都过')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="120" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="86" class="boxtitle">{t('1 · SIGN', '1 · 签名')}</text>
          <text x="24" y="112" class="detail">{t('every executable', '每一段可执行文件')}</text>
          <text x="24" y="134" class="detail">{t('Developer ID', 'Developer ID')}</text>
          <text x="24" y="156" class="detail">{t('hardened runtime + time', 'hardened runtime + 时间戳')}</text>

          <rect x="12" y="198" width="276" height="120" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="220" class="boxtitle">{t('2 · NOTARIZE', '2 · 公证')}</text>
          {#if phase >= 1}
            <text x="24" y="246" class="detail">{t('send the app to Apple', '把 app 交给 Apple 公证')}</text>
            <text x="24" y="268" class="detail">{t('staple the ticket', '把凭据 staple 回去')}</text>
            <text x="24" y="290" class="detail" fill="var(--muted)">{t('Gatekeeper then accepts it', '之后 Gatekeeper 才放行')}</text>
          {/if}

          <rect x="12" y="332" width="276" height="150" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="354" class="boxtitle">{t('3 · VERIFY', '3 · 检查')}</text>
          {#if phase >= 2}
            <text x="24" y="378" class="detail">{t('signatures and entitlements', '签名和 entitlement')}</text>
            <text x="24" y="400" class="detail">{t('the runtime can start', '运行时能启动')}</text>
            <text x="24" y="422" class="detail">{t('hardened runtime and Team', 'hardened runtime 和 Team')}</text>
            <text x="24" y="444" class="detail">{t('Gatekeeper, staple, manifest', 'Gatekeeper、staple、清单')}</text>
            <text x="24" y="470" class="detail" fill="var(--muted)">{t('fail here, publish nothing', '这里失败就不发布')}</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('untagged builds are ad-hoc', '不带 tag 的构建走 ad-hoc')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('open them with 仍要打开', '打开时要点「仍要打开」')}</text>
        {:else}
          <rect x="22" y="92" width="210" height="180" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="38" y="116" class="boxtitle">{t('1 · SIGN', '1 · 签名')}</text>
          <text x="38" y="146" class="detail">{t('every executable', '每一段可执行文件')}</text>
          <text x="38" y="170" class="detail">{t('Developer ID', 'Developer ID')}</text>
          <text x="38" y="194" class="detail">{t('hardened runtime', 'hardened runtime')}</text>
          <text x="38" y="218" class="detail">{t('a timestamp', '一个时间戳')}</text>

          <rect x="256" y="92" width="210" height="180" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="272" y="116" class="boxtitle">{t('2 · NOTARIZE', '2 · 公证')}</text>
          {#if phase >= 1}
            <text x="272" y="146" class="detail">{t('send the app to Apple', '把 app 交给 Apple 公证')}</text>
            <text x="272" y="170" class="detail">{t('staple the ticket', '把凭据 staple 回去')}</text>
            <text x="272" y="194" class="detail" fill="var(--muted)">{t('Gatekeeper accepts it', 'Gatekeeper 才放行')}</text>
          {/if}

          <rect x="490" y="92" width="208" height="180" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="506" y="116" class="boxtitle">{t('3 · VERIFY', '3 · 检查')}</text>
          {#if phase >= 2}
            <text x="506" y="146" class="detail">{t('signatures, entitlements', '签名、entitlement')}</text>
            <text x="506" y="170" class="detail">{t('the runtime starts', '运行时能启动')}</text>
            <text x="506" y="194" class="detail">{t('Gatekeeper, staple', 'Gatekeeper、staple')}</text>
            <text x="506" y="218" class="detail">{t('the update manifest', '更新清单')}</text>
            <text x="506" y="242" class="detail" fill="var(--muted)">{t('fail → publish nothing', '失败就不发布')}</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('a tag runs all three; an untagged build runs the same build ad-hoc, unsigned and un-notarized', '带 tag 的跑这三步；不带 tag 的构建照样编，但不签名、不公证')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('an ad-hoc dmg opens only through 系统设置 → 隐私与安全性 → 仍要打开', 'ad-hoc 的 dmg 要在 系统设置 → 隐私与安全性 → 仍要打开 才打得开')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('DRAFT, THEN PUBLISH', '先草稿，再发布')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('publishing is the push', '点发布就是推送')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="180" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="86" class="boxtitle">{t('DRAFT RELEASE', '草稿 RELEASE')}</text>
          <text x="24" y="112" class="mono">{t('the dmg', 'dmg')}</text>
          <text x="24" y="132" class="mono">{t('the app zip', 'app 的 zip')}</text>
          <text x="24" y="152" class="mono">{t('signed tar.gz', '签名的 tar.gz')}</text>
          <text x="24" y="172" class="mono">{t('deltas', '增量')}</text>
          <text x="24" y="192" class="mono">{t('update manifest', '更新清单')}</text>
          <text x="24" y="212" class="mono">{t('sha256 files', 'sha256 文件')}</text>
          <text x="24" y="234" class="detail" fill="var(--muted)">{t('nothing is public yet', '这时还没公开')}</text>

          <rect x="12" y="258" width="276" height="90" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="280" class="boxtitle">{t('FEED CHECK', 'FEED CHECK')}</text>
          <text x="24" y="304" class="detail">{t('reads the feed like the app', '按 app 的规则读更新源')}</text>
          <text x="24" y="326" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? t('same version, same manifest', '版本和清单都对上') : t('not checked yet', '还没查')}</text>

          <rect x="12" y="362" width="276" height="110" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="384" class="boxtitle">{t('PUBLISH', '发布')}</text>
          <text x="24" y="408" class="detail">{t('the update source is the Release', '更新源就是这个 Release')}</text>
          <text x="24" y="430" class="detail">{t('so every app sees it next check', '所以每个 app 下次检查就看到')}</text>
          <text x="24" y="454" class="detail" fill="var(--muted)">{t('no second push', '没有第二步推送')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('withdraw: back to draft or delete', '撤回：改回草稿或删掉')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('installed users never go down', '已安装的用户不会降级')}</text>
        {:else}
          <rect x="24" y="86" width="330" height="200" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="110" class="boxtitle">{t('DRAFT RELEASE', '草稿 RELEASE')}</text>
          <text x="40" y="140" class="mono">{t('the dmg', 'dmg')}</text>
          <text x="40" y="162" class="mono">{t('the app zip (1.x and Homebrew)', 'app 的 zip（1.x 和 Homebrew）')}</text>
          <text x="40" y="184" class="mono">{t('signed tar.gz + deltas', '签名的 tar.gz + 增量')}</text>
          <text x="40" y="206" class="mono">{t('update manifest', '更新清单')}</text>
          <text x="40" y="228" class="mono">{t('sha256 files', 'sha256 文件')}</text>
          <text x="40" y="260" class="detail" fill="var(--muted)">{t('nothing is public yet', '这时还没公开')}</text>

          <rect x="386" y="86" width="310" height="90" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="402" y="110" class="boxtitle">{t('FEED CHECK', 'FEED CHECK')}</text>
          <text x="402" y="136" class="detail">{t('reads the feed like the app', '按 app 的规则读更新源')}</text>
          <text x="402" y="158" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? t('same version, signed manifest', '版本和签名清单都对上') : t('not checked yet', '还没查')}</text>

          <rect x="386" y="190" width="310" height="96" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="402" y="214" class="boxtitle">{t('PUBLISH', '发布')}</text>
          <text x="402" y="240" class="detail">{t('the update source is this Release', '更新源就是这个 Release')}</text>
          <text x="402" y="262" class="detail">{t('every app sees it next check', '每个 app 下次检查就看到')}</text>
          <text x="402" y="282" class="detail" fill="var(--muted)">{t('there is no second push', '没有第二步推送')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('withdraw by making it a draft again or deleting it; the feed falls back to the previous stable', '撤回就是改回草稿或删掉；更新源退回上一个正式版')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('an app already installed on the new version does not downgrade: ship a higher version to fix it', '已装上新版的 app 不会降级：要修就发一个版本号更高的')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('THREE CHANNELS', '三个频道')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('one rule for all: highest version wins', '共同规则：版本号最高的胜出')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="92" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="86" class="boxtitle">{t('STABLE', '正式版')}</text>
          <text x="24" y="110" class="mono">{VOXT_RELEASE_DEMO_VERSION}</text>
          <text x="24" y="132" class="detail">{t('from a tag · everyone', '来自 tag · 所有人')}</text>

          <rect x="12" y="168" width="276" height="92" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="190" class="boxtitle">{t('BETA', 'BETA')}</text>
          {#if phase >= 1}
            <text x="24" y="214" class="mono">{VOXT_RELEASE_DEMO_BETA}</text>
            <text x="24" y="236" class="detail">{t(`each merge · beta switch only`, `每次合入 · 只给开了 beta 的`)}</text>
          {/if}

          <rect x="12" y="272" width="276" height="92" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="294" class="boxtitle">{t('NIGHTLY', 'NIGHTLY')}</text>
          {#if phase >= 2}
            <text x="24" y="318" class="mono">{VOXT_RELEASE_DEMO_VERSION}-nightly...</text>
            <text x="24" y="340" class="detail">{t(`daily ${VOXT_RELEASE_NIGHTLY_UTC} UTC · no Release`, `每天 ${VOXT_RELEASE_NIGHTLY_UTC} UTC · 不建 Release`)}</text>
          {/if}

          <rect x="12" y="376" width="276" height="180" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="398" class="boxtitle">{t('THE SHARED RULES', '共同规则')}</text>
          <text x="24" y="424" class="detail">{t('highest version, not newest time', '取版本号最高，不看发布时间')}</text>
          <text x="24" y="448" class="detail">{t('never downgrade', '绝不降级')}</text>
          <text x="24" y="472" class="detail">{t(`≤ ${VOXT_RELEASE_API_PER_HOUR} GitHub calls/IP/hour`, `每 IP 每小时 ≤ ${VOXT_RELEASE_API_PER_HOUR} 次 GitHub 请求`)}</text>
          <text x="24" y="496" class="detail">{t('no stable yet → up to date', '还没正式版 → 已是最新')}</text>
          <text x="24" y="520" class="detail" fill="var(--muted)">{t(`nightly keeps ${VOXT_RELEASE_DAYS_KEPT} days, beta ${VOXT_RELEASE_KEEP_PRERELEASES}`, `nightly 留 ${VOXT_RELEASE_DAYS_KEPT} 天，beta 留 ${VOXT_RELEASE_KEEP_PRERELEASES} 个`)}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`beta version sits between releases`, `beta 版本落在两个正式版之间`)}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`${VOXT_RELEASE_DEMO_BETA} > ${VOXT_RELEASE_DEMO_PREVIOUS}`, `${VOXT_RELEASE_DEMO_BETA} > ${VOXT_RELEASE_DEMO_PREVIOUS}`)}</text>
        {:else}
          <rect x="24" y="80" width="210" height="180" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="40" y="104" class="boxtitle">{t('STABLE', '正式版')}</text>
          <text x="40" y="134" class="mono strong">{VOXT_RELEASE_DEMO_VERSION}</text>
          <text x="40" y="160" class="detail">{t('from a tag', '来自 tag')}</text>
          <text x="40" y="184" class="detail">{t('everyone', '所有人')}</text>
          <text x="40" y="216" class="detail" fill="var(--muted)">{t('click publish', '点发布')}</text>

          <rect x="256" y="80" width="210" height="180" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="272" y="104" class="boxtitle">{t('BETA', 'BETA')}</text>
          {#if phase >= 1}
            <text x="272" y="134" class="mono strong">{VOXT_RELEASE_DEMO_BETA}</text>
            <text x="272" y="160" class="detail">{t('each merge to main', '每次合入 main')}</text>
            <text x="272" y="184" class="detail">{t('beta switch only', '只给开了 beta 的')}</text>
            <text x="272" y="216" class="detail" fill="var(--muted)">{t(`keep latest ${VOXT_RELEASE_KEEP_PRERELEASES}`, `只留最新 ${VOXT_RELEASE_KEEP_PRERELEASES} 个`)}</text>
          {/if}

          <rect x="490" y="80" width="208" height="180" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="506" y="104" class="boxtitle">{t('NIGHTLY', 'NIGHTLY')}</text>
          {#if phase >= 2}
            <text x="506" y="134" class="mono">{VOXT_RELEASE_DEMO_VERSION}-nightly...</text>
            <text x="506" y="160" class="detail">{t(`daily ${VOXT_RELEASE_NIGHTLY_UTC} UTC`, `每天 ${VOXT_RELEASE_NIGHTLY_UTC} UTC`)}</text>
            <text x="506" y="184" class="detail">{t(`= ${VOXT_RELEASE_NIGHTLY_BEIJING} Beijing`, `= 北京 ${VOXT_RELEASE_NIGHTLY_BEIJING}`)}</text>
            <text x="506" y="216" class="detail" fill="var(--muted)">{t('no Release', '不建 Release')}</text>
          {/if}

          <rect x="120" y="288" width="480" height="120" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="136" y="312" class="boxtitle">{t('THE SHARED RULES', '共同规则')}</text>
          <text x="136" y="340" class="detail">{t('take the highest version, not the newest by time', '取版本号最高，不看发布时间')}</text>
          <text x="136" y="364" class="detail">{t(`never downgrade · ≤ ${VOXT_RELEASE_API_PER_HOUR} GitHub calls per IP per hour`, `绝不降级 · 每 IP 每小时 ≤ ${VOXT_RELEASE_API_PER_HOUR} 次 GitHub 请求`)}</text>
          <text x="136" y="388" class="detail">{t('before the first stable the feed is 404, so the app says up to date', '第一个正式版之前更新源是 404，所以 app 说已是最新')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`a beta sits between releases: ${VOXT_RELEASE_DEMO_BETA} is newer than ${VOXT_RELEASE_DEMO_PREVIOUS} and older than the next stable; nightly keeps ${VOXT_RELEASE_DAYS_KEPT} days`, `beta 落在两个正式版之间：${VOXT_RELEASE_DEMO_BETA} 比 ${VOXT_RELEASE_DEMO_PREVIOUS} 新、比下一个正式版旧；nightly 留 ${VOXT_RELEASE_DAYS_KEPT} 天`)}</text>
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
