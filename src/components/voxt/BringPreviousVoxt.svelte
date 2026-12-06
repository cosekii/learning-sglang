<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_LEGACY_BUNDLE_ID,
    VOXT_NEW_BUNDLE_ID,
    VOXT_LEGACY_LAST_VERSION,
    VOXT_DICT_MAX_TERM_CHARS,
    VOXT_DICT_MAX_ALIASES,
    VOXT_LEGACY_IMPORT_TIMEOUT_MIN,
    VOXT_LEGACY_DICT_EXPORT_VERSION,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Voxt 2 is a different app from 1.x. Replacing the app in Applications leaves the old data where it was.',
    captionZh: 'Voxt 2 是和 1.x 不同的 app。在「应用程序」里换掉 app，旧数据还留在原地。',
  }, {
    caption: 'A same-team build opens the old database without asking. Any other build gets one folder pick as consent; both read it read-only.',
    captionZh: '同签名的版本不用问，直接打开旧数据库。别的版本要点一次文件夹作为同意；两种都只读打开。',
  }, {
    caption: 'History and meetings get ids like legacy- plus the old id. A second import replaces history, merges dictionary terms by spelling, and leaves meetings alone.',
    captionZh: '历史和会议记录用 legacy- 加旧编号命名。再导一次：历史替换，词典按词条合并，会议不动。',
  }, {
    caption: 'A matching model file is hard-linked, or copied across volumes, not downloaded. A mismatch downloads it again.',
    captionZh: '对上的模型文件做硬链接，跨卷时复制，都不用下载。对不上就重新下载。',
  }, {
    caption: 'Keys and permissions are per app, so each stays with its app. The old data is never written; reinstalling 1.16.3 brings it back.',
    captionZh: '钥匙和权限都按 app 分开，各自留在自己的 app 里。旧数据从没被写过；重装 1.16.3 就能原样回来。',
  }, {
    caption: 'The library and an older Voxt’s data can travel too. What did all those sentences add up to?',
    captionZh: '资料库和上一版 Voxt 的数据都能搬了。这些话一共攒下了什么？',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: Voxt 2 is a different app from Voxt 1.x, so Applications holds two bundles with different ids. Each app has its own home. Voxt 1.x keeps its data in its own macOS container as voxt.sqlite; Voxt 2 has its own data folder, empty until an import. Replacing the app in Applications swaps only the app: the old container is not touched. That container is closed to other apps, but a same-team build reads it directly and other builds get one folder pick. The closing question asks whether Voxt 2 reads it directly or picks it once.',
    zh: '画面按顺序形成：Voxt 2 是和 Voxt 1.x 不同的 app，所以「应用程序」里有两个不同编号的程序。每个 app 有自己的家。Voxt 1.x 的数据在它自己的 macOS 容器里，是一个 voxt.sqlite；Voxt 2 有自己的数据文件夹，导入之前是空的。在「应用程序」里换掉 app，只换 app：旧容器不动。这个容器对别的 app 关着，但同签名的版本能直接读，别的版本要点一次文件夹。收尾问题问：Voxt 2 是直接读，还是选一次。',
  }, {
    en: 'The picture builds in order: the setup guide shows a card, The previous Voxt is on this Mac, with its Import from Voxt 1.x button. A same-team build opens the old database and reads a byte, so it needs no panel and opens it read-only. Any other build cannot read it, so macOS asks for one folder pick, already preset on the old container; that pick is the consent. Either way the database opens read-only with its -wal and -shm, so nothing in the old app changes. The closing question asks what comes over and under what names.',
    zh: '画面按顺序形成：设置引导显示一张卡片，「上一版 Voxt 在这台 Mac 上」，带「从 Voxt 1.x 导入」按钮。同签名的版本直接打开旧数据库读一个字节，所以不用面板，只读打开。别的版本读不到，macOS 就要选一次文件夹，面板已经停在旧容器上；这一次选择就是同意。两种都只读打开 voxt.sqlite，连同它的 -wal 和 -shm，旧 app 里什么都不变。收尾问题问：什么搬过来、用什么名字。',
  }, {
    en: 'The picture builds in order: three shelves are read. Dictionary: each term keeps its replacement terms as aliases, up to ten; a term over 80 characters or empty is left out. History: normal, translation and rewrite entries become Transcribe, Translate and Rewrite, and each id becomes legacy- plus the old id. Meetings: sessions get the same legacy- ids; a meeting audio copies only when its archive file is still there, and file-import transcripts stay. On a second import each shelf behaves differently: a history entry is replaced, a dictionary term is merged by its spelling, and a meeting with the same id is left unchanged. The closing question asks what is not in these three shelves.',
    zh: '画面按顺序形成：读三个架子。词典：每个词条把它原来的替换词当作别名，最多十个；超过 80 个字符或空白的词条不要。历史：normal、translation、rewrite 分别成为 Transcribe、Translate、Rewrite，每个编号变成 legacy- 加上旧编号。会议：会话用同样的 legacy- 编号；会议录音只在归档文件还在时复制，文件导入的转写留下。再导一次时三个架子各不一样：历史替换、词典按词条合并、同编号的会议不动。收尾问题问：这三个架子之外的东西呢。',
  }, {
    en: 'The picture builds in order: a speech model in the old model folder is checked file by file against the pinned size, and the large files also against their SHA-256. All match: the files are hard-linked into Voxt 2’s model library, one block with two names on the same volume, so nothing downloads and no space is used twice. When a hard link fails, as it does across volumes, the file is copied instead: still no download, but a second block. A mismatch leaves it alone and Voxt downloads the model again. The closing question asks about the keys, the permissions and the way back.',
    zh: '画面按顺序形成：旧模型文件夹里的一个语音模型逐文件对上固定的大小，大文件还对 SHA-256。全都对上：文件被硬链接进 Voxt 2 的模型库，同卷时一个数据块两个名字，不下载也不占两份空间。硬链接失败时（比如跨卷），就改为复制：还是不下载，但要多一个数据块。对不上就不动它，Voxt 重新下载这个模型。收尾问题问：钥匙、权限和回头路。',
  }, {
    en: 'The picture builds in order: API keys stay in Voxt 1.x’s Keychain, so each service that needs one asks to complete, and language-model addresses come over with fixes to check. Permissions are per app: the microphone and Accessibility are granted again. The old data was read only, so reinstalling 1.16.3 brings Voxt 1.x back as it was. On another Mac, Voxt 1.x’s Dictionary export is a JSON file Voxt 2 imports; Voxt 2.0.0 read it as plain text and added lines like a brace, so do not import it there.',
    zh: '画面按顺序形成：API key 留在 Voxt 1.x 的钥匙串，所以每个需要 key 的服务都提示补全，语言模型地址搬过来时带着要核对的修正。权限按 app 分开：麦克风和辅助功能要重新允许。旧数据只被读过，所以重装 1.16.3 就能让 Voxt 1.x 原样回来。在另一台 Mac 上，Voxt 1.x 的词典导出是一个 JSON 文件，Voxt 2 能导入；Voxt 2.0.0 把它当纯文本读，会加进大括号这样的行，所以别在那个版本里导入。',
  }, {
    en: 'The picture builds in order: a book map lists the four parts. Chapters one to six are one dictation, from hotkey to placed text. Seven to eleven are the desktop around it: delivery, dictionary, history, files and models. Twelve to sixteen are meetings and evidence. Seventeen to twenty-two are beyond dictation: rewrite, snippets, cards, the moves, and the next chapter’s counts. The closing lines recall that chapter one followed one sentence from a hotkey to finished text, and ask what all those sentences added up to.',
    zh: '画面按顺序形成：一张全书地图列出四个部分。一到六章是一次听写，从快捷键到落进 app 的文字。七到十一章是它周围的桌面：交付、词典、历史、文件和模型。十二到十六章是会议与证据。十七到二十二章是口述之外：改写、片段、卡片、几次搬家，还有下一章的数。收尾两行回顾第 1 章跟着一句话从快捷键走到文字，并问这些话一共攒下了什么。',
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
  const H = $derived((phone ? [760, 780, 820, 780, 820, 800] : [560, 560, 560, 560, 560, 560])[step]);
  const LP_PHONE: [number, number][] = [[236, 34], [236, 34], [236, 34], [236, 34], [236, 34], [236, 34]];

  const PHASE_COUNTS = [4, 6, 6, 5, 6, 4];
  const PHASE_MS = 900;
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
  const motionFrames = (isPhone: boolean, s: number): { x: number; y: number; w: number; h: number }[] => (isPhone ? [
    [{ x: 11, y: 58, w: 278, h: 88 }, { x: 11, y: 162, w: 278, h: 118 }, { x: 11, y: 162, w: 278, h: 226 }, { x: 11, y: 414, w: 278, h: 156 }],
    [{ x: 11, y: 54, w: 278, h: 92 }, { x: 11, y: 148, w: 278, h: 158 }, { x: 11, y: 148, w: 278, h: 158 }, { x: 11, y: 308, w: 278, h: 184 }, { x: 11, y: 308, w: 278, h: 184 }, { x: 11, y: 494, w: 278, h: 104 }],
    [{ x: 15, y: 60, w: 270, h: 38 }, { x: 15, y: 104, w: 270, h: 128 }, { x: 15, y: 242, w: 270, h: 120 }, { x: 15, y: 372, w: 270, h: 104 }, { x: 15, y: 486, w: 270, h: 112 }, { x: 15, y: 616, w: 270, h: 44 }],
    [{ x: 15, y: 58, w: 270, h: 94 }, { x: 11, y: 160, w: 278, h: 120 }, { x: 11, y: 290, w: 278, h: 110 }, { x: 11, y: 410, w: 278, h: 110 }, { x: 11, y: 530, w: 278, h: 130 }],
    [{ x: 15, y: 58, w: 270, h: 110 }, { x: 15, y: 58, w: 270, h: 110 }, { x: 15, y: 176, w: 270, h: 118 }, { x: 15, y: 298, w: 270, h: 104 }, { x: 15, y: 410, w: 270, h: 112 }, { x: 15, y: 530, w: 270, h: 152 }],
    [{ x: 15, y: 58, w: 270, h: 168 }, { x: 15, y: 58, w: 270, h: 168 }, { x: 15, y: 58, w: 270, h: 300 }, { x: 15, y: 398, w: 270, h: 84 }],
  ] : [
    [{ x: 16, y: 62, w: 688, h: 96 }, { x: 16, y: 172, w: 330, h: 180 }, { x: 16, y: 172, w: 688, h: 180 }, { x: 16, y: 368, w: 688, h: 70 }],
    [{ x: 16, y: 62, w: 688, h: 72 }, { x: 16, y: 136, w: 338, h: 214 }, { x: 16, y: 136, w: 338, h: 214 }, { x: 366, y: 136, w: 338, h: 214 }, { x: 366, y: 136, w: 338, h: 214 }, { x: 16, y: 356, w: 688, h: 78 }],
    [{ x: 16, y: 62, w: 688, h: 50 }, { x: 16, y: 120, w: 330, h: 160 }, { x: 366, y: 120, w: 330, h: 160 }, { x: 16, y: 288, w: 330, h: 160 }, { x: 366, y: 288, w: 330, h: 120 }, { x: 16, y: 476, w: 688, h: 44 }],
    [{ x: 16, y: 62, w: 688, h: 80 }, { x: 16, y: 152, w: 330, h: 150 }, { x: 366, y: 152, w: 330, h: 150 }, { x: 16, y: 312, w: 688, h: 110 }, { x: 16, y: 432, w: 688, h: 70 }],
    [{ x: 16, y: 62, w: 688, h: 158 }, { x: 16, y: 62, w: 330, h: 158 }, { x: 366, y: 62, w: 330, h: 158 }, { x: 16, y: 230, w: 688, h: 88 }, { x: 16, y: 318, w: 688, h: 78 }, { x: 16, y: 398, w: 688, h: 128 }],
    [{ x: 16, y: 62, w: 688, h: 60 }, { x: 16, y: 108, w: 688, h: 150 }, { x: 16, y: 108, w: 688, h: 150 }, { x: 16, y: 320, w: 688, h: 150 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('TWO APPS, TWO HOMES', '两个 app，两个家')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('replacing the app does not move the data', '换掉 app，不会搬动数据')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="96" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('IN APPLICATIONS', '「应用程序」里')}</text>
          <text x="40" y="114" class="mono">Voxt 1.x · {VOXT_LEGACY_BUNDLE_ID}</text>
          <text x="40" y="140" class="mono">Voxt 2 · {VOXT_NEW_BUNDLE_ID}</text>
          <text x="520" y="90" class="detail">{t('two apps', '两个 app')}</text>
          <text x="520" y="112" class="detail">{t('same maker', '同一个作者')}</text>
          <g transform={`translate(636, ${phase >= 2 ? 110 : 84})`}>
            <rect width="40" height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="20" y="13" text-anchor="middle" class="mono">{t('app', 'app')}</text>
          </g>
          <rect x="20" y="176" width="330" height="180" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="200" class="label">{t('VOXT 1.x · ITS OWN CONTAINER', 'VOXT 1.x · 它自己的容器')}</text>
          <text x="40" y="226" class="mono">…/Containers/{VOXT_LEGACY_BUNDLE_ID}</text>
          <text x="40" y="252" class="detail">{t('voxt.sqlite', 'voxt.sqlite')}</text>
          <text x="40" y="276" class="detail">{t('dictionary · history', '词典 · 历史')}</text>
          <text x="40" y="300" class="detail">{t('recordings beside it', '录音在旁边')}</text>
          {#if phase >= 2}
            <text x="40" y="332" class="detail blue">{t('stays untouched', '原样不动')}</text>
          {/if}
          <rect x="370" y="176" width="330" height="180" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
          <text x="390" y="200" class="label muted">{t('VOXT 2 · ITS OWN DATA FOLDER', 'VOXT 2 · 它自己的数据文件夹')}</text>
          <text x="390" y="226" class="detail">{t('empty until an import', '导入之前是空的')}</text>
          <text x="390" y="252" class="detail">{t('same team reads it · others pick once', '同签名能读 · 别的要点一次')}</text>
          {#if phase >= 2}
            <rect x="20" y="368" width="680" height="70" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="392" class="label">{t("WHAT REPLACE DOES", '「替换」做了什么')}</text>
            <text x="40" y="416" class="detail">{t('swaps the .app only — the old data is not moved, copied or written', '只换 .app —— 旧数据不搬、不复制、不写')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="478" text-anchor="middle" class="cut">{t('how does Voxt 2 get in: directly, or one pick?', 'Voxt 2 怎么进去：直接读，还是选一次？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: docs/voxt-migration.md; legacy_import.go.', '出处：docs/voxt-migration.md；legacy_import.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="88" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="80" class="label">{t('IN APPLICATIONS', '「应用程序」里')}</text>
          <text x="30" y="104" class="mono">Voxt 1.x · {VOXT_LEGACY_BUNDLE_ID}</text>
          <text x="30" y="128" class="mono">Voxt 2 · {VOXT_NEW_BUNDLE_ID}</text>
          <g transform={`translate(232, ${phase >= 2 ? 104 : 78})`}>
            <rect width="40" height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="20" y="13" text-anchor="middle" class="mono">{t('app', 'app')}</text>
          </g>
          <rect x="15" y="162" width="270" height="118" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="184" class="label">{t('VOXT 1.x · ITS CONTAINER', 'VOXT 1.x · 它的容器')}</text>
          <text x="30" y="208" class="mono">Containers/{VOXT_LEGACY_BUNDLE_ID}</text>
          <text x="30" y="232" class="detail">{t('voxt.sqlite · dictionary · history', 'voxt.sqlite · 词典 · 历史')}</text>
          {#if phase >= 2}<text x="30" y="258" class="detail blue">{t('stays untouched', '原样不动')}</text>{/if}
          <rect x="15" y="292" width="270" height="96" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
          <text x="30" y="314" class="label muted">{t('VOXT 2 · ITS DATA FOLDER', 'VOXT 2 · 它的数据文件夹')}</text>
          <text x="30" y="338" class="detail">{t('empty until an import', '导入之前是空的')}</text>
          <text x="30" y="362" class="detail">{t('same team reads it · others pick', '同签名能读 · 别的要选')}</text>
          {#if phase >= 2}
            <rect x="15" y="414" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="438" class="label">{t('WHAT REPLACE DOES', '「替换」做了什么')}</text>
            <text x="30" y="462" class="detail">{t('swaps the .app only —', '只换 .app ——')}</text>
            <text x="30" y="484" class="detail">{t('the old data is not moved,', '旧数据不搬、不复制、')}</text>
            <text x="30" y="504" class="detail">{t('copied or written', '也不写')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="552" text-anchor="middle" class="cut">{t('directly, or one pick?', '直接读，还是选一次？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: docs/voxt-migration.md.', '出处：docs/voxt-migration.md。')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('READ WITHOUT ASKING, ELSE ONE PICK', '能直接读就直接读，否则选一次')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the panel appears only when this build cannot read', '只有这个版本读不了时才弹面板')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="64" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('SETUP GUIDE · THE CARD', '设置引导 · 那张卡片')}</text>
          <text x="40" y="114" class="detail">{t('The previous Voxt is on this Mac · Import from Voxt 1.x', '上一版 Voxt 在这台 Mac 上 · 从 Voxt 1.x 导入')}</text>
          <rect x="20" y="140" width="330" height="206" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="164" class="label">{t('MAIN PATH · SAME TEAM', '主路径 · 同签名')}</text>
          {#if phase >= 1}
            <text x="40" y="188" class="detail">{t('legacyReadable: open voxt.sqlite, read 1 byte', 'legacyReadable：打开 voxt.sqlite，读 1 个字节')}</text>
          {/if}
          {#if phase >= 2}
            <text x="40" y="212" class="detail blue">{t('it reads without asking', '读得到，不用问')}</text>
            <text x="40" y="236" class="detail">{t('open read-only · no panel', '只读打开 · 不弹面板')}</text>
          {/if}
          <rect x="370" y="140" width="330" height="206" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
          <text x="390" y="164" class="label">{t('OTHER SIGNATURE / EPERM', '别的签名 / EPERM')}</text>
          {#if phase >= 3}
            <text x="390" y="188" class="detail">{t('legacyReadable: cannot read it', 'legacyReadable：读不到')}</text>
          {/if}
          {#if phase >= 4}
            <text x="390" y="212" class="detail">{t('open panel, preset on Data/Library', '打开面板，已经停在 Data/Library')}</text>
            <text x="390" y="236" class="detail">{t('that pick is the consent', '这次选择就是同意')}</text>
            <text x="390" y="260" class="detail">{t('then open read-only', '然后只读打开')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="360" width="680" height="70" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="384" class="label blue">{t('BOTH END THE SAME · READ-ONLY', '两种结果相同 · 只读')}</text>
            <text x="40" y="410" class="detail">{t('voxt.sqlite with its -wal and -shm · nothing in the old app changes', 'voxt.sqlite 连同 -wal、-shm · 旧 app 里什么都不变')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="470" text-anchor="middle" class="cut">{t('what comes over, and under what names?', '什么搬过来，用什么名字？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: legacy_import.go (legacyReadable, importLegacy); onboarding_steps.go.', '出处：legacy_import.go（legacyReadable、importLegacy）；onboarding_steps.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="84" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label">{t('SETUP GUIDE · THE CARD', '设置引导 · 卡片')}</text>
          <text x="30" y="106" class="detail">{t('The previous Voxt is on this Mac', '上一版 Voxt 在这台 Mac 上')}</text>
          <text x="30" y="130" class="detail">{t('button: Import from Voxt 1.x', '按钮：从 Voxt 1.x 导入')}</text>
          <rect x="15" y="152" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="176" class="label">{t('MAIN PATH · SAME TEAM', '主路径 · 同签名')}</text>
          {#if phase >= 1}
            <text x="30" y="200" class="detail">{t('legacyReadable: read 1 byte', 'legacyReadable：读 1 字节')}</text>
          {/if}
          {#if phase >= 2}
            <text x="30" y="224" class="detail blue">{t('reads → no panel', '读得到 → 不弹面板')}</text>
            <text x="30" y="248" class="detail">{t('open read-only', '只读打开')}</text>
          {/if}
          <rect x="15" y="312" width="270" height="176" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
          <text x="30" y="336" class="label">{t('OTHER SIGNATURE / EPERM', '别的签名 / EPERM')}</text>
          {#if phase >= 3}
            <text x="30" y="360" class="detail">{t('legacyReadable: cannot read', 'legacyReadable：读不到')}</text>
          {/if}
          {#if phase >= 4}
            <text x="30" y="384" class="detail">{t('panel preset on Data/Library', '面板停在 Data/Library')}</text>
            <text x="30" y="408" class="detail">{t('pick = consent', '选择 = 同意')}</text>
            <text x="30" y="432" class="detail">{t('then open read-only', '然后只读打开')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="498" width="270" height="96" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="522" class="label blue">{t('BOTH: READ-ONLY', '两种都只读')}</text>
            <text x="30" y="546" class="detail">{t('voxt.sqlite, -wal, -shm', 'voxt.sqlite、-wal、-shm')}</text>
            <text x="30" y="570" class="detail">{t('the old app is unchanged', '旧 app 不变')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="640" text-anchor="middle" class="cut">{t('what comes over, by name?', '什么搬过来，用什么名字？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: legacy_import.go; onboarding_steps.go.', '出处：legacy_import.go；onboarding_steps.go。')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('NAMES THAT DO NOT DOUBLE', '不会重复的名字')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('a second import treats each shelf its own way', '再导一次，三个架子各不一样')}</text>
        {#if !phone}
          <text x="40" y="96" class="label">{t('THREE SHELVES READ FROM THE OLD DATABASE', '从旧数据库读的三个架子')}</text>
          <rect x="20" y="112" width="330" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="136" class="label">{t('DICTIONARY', '词典')}</text>
          {#if phase >= 1}
            <text x="40" y="160" class="detail">{t('term + replacement terms → aliases', '词条 + 替换词 → 别名')}</text>
            <text x="40" y="184" class="detail">{t(`at most ${VOXT_DICT_MAX_ALIASES} aliases`, `最多 ${VOXT_DICT_MAX_ALIASES} 个别名`)}</text>
            <text x="40" y="208" class="detail">{t(`over ${VOXT_DICT_MAX_TERM_CHARS} chars or empty: left out`, `超过 ${VOXT_DICT_MAX_TERM_CHARS} 字或空白：不要`)}</text>
            <text x="40" y="232" class="detail">{t('active → enabled', 'active → 启用')}</text>
          {/if}
          <rect x="370" y="112" width="330" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="390" y="136" class="label">{t('HISTORY', '历史')}</text>
          {#if phase >= 2}
            <text x="390" y="160" class="detail">{t('normal → Transcribe', 'normal → Transcribe')}</text>
            <text x="390" y="184" class="detail">{t('translation → Translate · rewrite → Rewrite', 'translation → Translate · rewrite → Rewrite')}</text>
            <text x="390" y="208" class="mono">{phase === 2 ? t('id + legacy- prefix', 'id + legacy- 前缀') : 'id = legacy-<old id>'}</text>
            <text x="390" y="232" class="detail">{t('empty text: skipped', '空白文字：跳过')}</text>
          {/if}
          <rect x="20" y="288" width="330" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="312" class="label">{t('MEETINGS', '会议')}</text>
          {#if phase >= 3}
            <text x="40" y="336" class="detail">{t('sessions: the same legacy- ids', '会话：同样的 legacy- 编号')}</text>
            <text x="40" y="360" class="detail">{t('audio copies only if its archive file is there', '归档文件还在才复制录音')}</text>
            <text x="40" y="384" class="detail">{t('file-import transcripts stay', '文件导入的转写留下')}</text>
          {/if}
          <rect x="370" y="288" width="330" height="120" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="390" y="312" class="label blue">{t('THE SECOND IMPORT', '第二次导入')}</text>
          {#if phase >= 4}
            <text x="390" y="338" class="detail">{t('history: replaced', '历史：替换同一行')}</text>
            <text x="390" y="362" class="detail">{t('dictionary: merged by term', '词典：按词条合并')}</text>
            <text x="390" y="386" class="detail">{t('meeting: same id, left alone', '会议：同编号不动')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="500" text-anchor="middle" class="cut">{t('what is outside these three shelves?', '这三个架子之外呢？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: legacy_import.go (readLegacyTerms, readLegacyHistory); legacy_import_meetings.go; internal/dict/dict.go.', '出处：legacy_import.go（readLegacyTerms、readLegacyHistory）；legacy_import_meetings.go；internal/dict/dict.go。')}</text>
        {:else}
          <text x="30" y="94" class="label">{t('THREE SHELVES', '三个架子')}</text>
          <rect x="15" y="104" width="270" height="128" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="126" class="label">{t('DICTIONARY', '词典')}</text>
          {#if phase >= 1}
            <text x="30" y="148" class="detail">{t('term + replacements → aliases', '词条 + 替换词 → 别名')}</text>
            <text x="30" y="170" class="detail">{t(`at most ${VOXT_DICT_MAX_ALIASES} aliases`, `最多 ${VOXT_DICT_MAX_ALIASES} 个别名`)}</text>
            <text x="30" y="192" class="detail">{t(`over ${VOXT_DICT_MAX_TERM_CHARS} or empty: left out`, `超 ${VOXT_DICT_MAX_TERM_CHARS} 字或空白：不要`)}</text>
            <text x="30" y="214" class="detail">{t('active → enabled', 'active → 启用')}</text>
          {/if}
          <rect x="15" y="242" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="264" class="label">{t('HISTORY', '历史')}</text>
          {#if phase >= 2}
            <text x="30" y="286" class="detail">{t('normal → Transcribe', 'normal → Transcribe')}</text>
            <text x="30" y="308" class="detail">{t('translation · rewrite too', 'translation · rewrite 也一样')}</text>
            <text x="30" y="330" class="mono">{phase === 2 ? t('id + legacy-', 'id + legacy-') : 'id = legacy-<old id>'}</text>
            <text x="30" y="352" class="detail">{t('empty text: skipped', '空白文字：跳过')}</text>
          {/if}
          <rect x="15" y="372" width="270" height="104" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="394" class="label">{t('MEETINGS', '会议')}</text>
          {#if phase >= 3}
            <text x="30" y="416" class="detail">{t('sessions: same legacy- ids', '会话：同样的 legacy- 编号')}</text>
            <text x="30" y="438" class="detail">{t('audio only if archive is there', '归档还在才复制录音')}</text>
            <text x="30" y="460" class="detail">{t('file transcripts stay', '文件转写留下')}</text>
          {/if}
          <rect x="15" y="486" width="270" height="112" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="508" class="label blue">{t('THE SECOND IMPORT', '第二次导入')}</text>
          {#if phase >= 4}
            <text x="30" y="532" class="detail">{t('history: replaced', '历史：替换')}</text>
            <text x="30" y="554" class="detail">{t('dictionary: merged', '词典：合并')}</text>
            <text x="30" y="576" class="detail">{t('meeting: left alone', '会议：不动')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="640" text-anchor="middle" class="cut">{t('what is outside these shelves?', '架子之外呢？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: legacy_import.go; legacy_import_meetings.go.', '出处：legacy_import.go；legacy_import_meetings.go。')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('A LINK, OR A COPY ACROSS VOLUMES', '链接，或者跨卷复制')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('match the pinned files; skip the download', '对上固定的文件，就省掉下载')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="80" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('THE OLD MODEL FOLDER', '旧的模型文件夹')}</text>
          <text x="40" y="116" class="mono">model-storage/mlx-audio/&lt;owner&gt;_&lt;name&gt;</text>
          <text x="40" y="138" class="detail">{t('one speech model, several files', '一个语音模型，几个文件')}</text>
          <rect x="20" y="156" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="180" class="label">{t('CHECK EACH FILE', '逐个文件核对')}</text>
          {#if phase >= 1}
            <text x="40" y="204" class="detail">{t('size = the pinned size', '大小 = 固定的大小')}</text>
            <text x="40" y="228" class="detail">{t('large files: also SHA-256', '大文件：还对 SHA-256')}</text>
          {/if}
          {#if phase >= 2}
            <text x="40" y="262" class="detail blue">{t('all match', '全对上')}</text>
            <text x="40" y="286" class="detail">{t('hard link → Voxt 2 model library', '硬链接 → Voxt 2 模型库')}</text>
          {/if}
          <rect x="370" y="156" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="390" y="180" class="label">{t('THE LINK', '这个链接')}</text>
          {#if phase >= 2}
            <text x="390" y="204" class="detail">{t('same volume: one data block, two names', '同卷：一个数据块，两个名字')}</text>
            <text x="390" y="228" class="detail">{t('across volumes: the link fails, so it copies', '跨卷：链接失败，于是复制')}</text>
            <text x="390" y="252" class="detail">{t('either way: no download', '两种都不下载')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="316" width="680" height="110" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
            <text x="40" y="340" class="label muted">{t('A FILE THAT DOES NOT MATCH', '对不上的文件')}</text>
            <text x="40" y="364" class="detail">{t('anything differs: size, or a large file’s SHA-256', '差一点：大小，或大文件的 SHA-256')}</text>
            <text x="40" y="388" class="detail">{t('the model is left alone and downloaded again', '模型就不动它，重新下载')}</text>
            <text x="40" y="412" class="detail">{t('the old folder is not changed', '旧文件夹不变')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="478" text-anchor="middle" class="cut">{t('what about the keys, the permissions, and going back?', '钥匙、权限和回头路呢？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`Sources: legacy_models.go; legacy_import.go (${VOXT_LEGACY_IMPORT_TIMEOUT_MIN}-minute budget).`, `出处：legacy_models.go；legacy_import.go（最多 ${VOXT_LEGACY_IMPORT_TIMEOUT_MIN} 分钟）。`)}</text>
        {:else}
          <rect x="15" y="58" width="270" height="94" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="80" class="label">{t('THE OLD MODEL FOLDER', '旧的模型文件夹')}</text>
          <text x="30" y="104" class="mono">model-storage/mlx-audio/</text>
          <text x="30" y="126" class="mono">&lt;owner&gt;_&lt;name&gt;</text>
          <text x="30" y="146" class="detail">{t('one model, several files', '一个模型，几个文件')}</text>
          <rect x="15" y="164" width="270" height="118" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="186" class="label">{t('CHECK EACH FILE', '逐个文件核对')}</text>
          {#if phase >= 1}
            <text x="30" y="210" class="detail">{t('size = the pinned size', '大小 = 固定的大小')}</text>
            <text x="30" y="234" class="detail">{t('large files: also SHA-256', '大文件：还对 SHA-256')}</text>
          {/if}
          {#if phase >= 2}
            <text x="30" y="262" class="detail blue">{t('all match → hard link', '全对上 → 硬链接')}</text>
          {/if}
          <rect x="15" y="294" width="270" height="108" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="316" class="label">{t('THE LINK', '这个链接')}</text>
          {#if phase >= 2}
            <text x="30" y="340" class="detail">{t('same volume: one block, two names', '同卷：一个块，两个名字')}</text>
            <text x="30" y="362" class="detail">{t('across volumes: it copies', '跨卷：改复制')}</text>
            <text x="30" y="384" class="detail">{t('no download either way', '两种都不下载')}</text>
          {/if}
          <rect x="15" y="414" width="270" height="110" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
          <text x="30" y="436" class="label muted">{t('A FILE THAT DIFFERS', '对不上的文件')}</text>
          {#if phase >= 3}
            <text x="30" y="460" class="detail">{t('size, or a large SHA-256', '大小，或大文件的 SHA-256')}</text>
            <text x="30" y="482" class="detail">{t('left alone · downloaded again', '不动它 · 重新下载')}</text>
            <text x="30" y="504" class="detail">{t('the old folder is unchanged', '旧文件夹不变')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="566" text-anchor="middle" class="cut">{t('keys, permissions, going back?', '钥匙、权限、回头路？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: legacy_models.go.', '出处：legacy_models.go。')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('KEYS, PERMISSIONS, AND THE WAY BACK', '钥匙、权限和回头路')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('each app keeps its own; the old data is untouched', '各归各的 app；旧数据没动过')}</text>
        {#if !phone}
          <rect x="20" y="66" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('API KEYS', 'API KEY')}</text>
          {#if phase >= 1}
            <text x="40" y="114" class="detail">{t('stay in Voxt 1.x’s Keychain', '留在 Voxt 1.x 的钥匙串')}</text>
            <text x="40" y="138" class="detail">{t('each service asks to complete', '每个服务提示补全')}</text>
            <text x="40" y="162" class="detail">{t('model addresses: fixes to check', '模型地址：带着修正要核对')}</text>
          {/if}
          <rect x="370" y="66" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="390" y="90" class="label">{t('PERMISSIONS', '权限')}</text>
          {#if phase >= 2}
            <text x="390" y="114" class="detail">{t('macOS keeps them per app', 'macOS 按 app 记录')}</text>
            <text x="390" y="138" class="detail">{t('microphone: allow again', '麦克风：重新允许')}</text>
            <text x="390" y="162" class="detail">{t('Accessibility: allow again', '辅助功能：重新允许')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="234" width="680" height="80" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="258" class="label blue">{t('GOING BACK', '回头路')}</text>
            <text x="40" y="282" class="detail">{phase >= 4 ? t(`reinstall ${VOXT_LEGACY_LAST_VERSION} → it opens as it was`, `重装 ${VOXT_LEGACY_LAST_VERSION} → 原样打开`) : t('the old data was read only', '旧数据只被读过')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="322" width="680" height="70" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="346" class="label">{t('ANOTHER MAC · THE DICTIONARY FILE', '另一台 Mac · 词典文件')}</text>
            <text x="40" y="370" class="detail">{t(`Voxt 1.x Dictionary → Export = Voxt-Dictionary.json (version ${VOXT_LEGACY_DICT_EXPORT_VERSION}); Voxt 2 imports it`, `Voxt 1.x 词典 → 导出 = Voxt-Dictionary.json（版本 ${VOXT_LEGACY_DICT_EXPORT_VERSION}）；Voxt 2 能导入`)}</text>
          {/if}
          {#if phase >= 5}
            <rect x="20" y="402" width="680" height="80" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="40" y="426" class="label">{t('THE ONE-FILE TRAP', '一个文件的坑')}</text>
            <text x="40" y="450" class="detail">{t('Voxt 2.0.0 read it as plain text and added lines like a brace', 'Voxt 2.0.0 把它当纯文本读，加进大括号这样的行')}</text>
            <text x="40" y="472" class="detail">{t('do not import that JSON in 2.0.0', '别在 2.0.0 里导入那个 JSON')}</text>
            <text x={W / 2} y="514" text-anchor="middle" class="cut">{t('the result card lists imported · skipped · to do', '结果卡列出：已导入 · 跳过 · 待办')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: legacy_import.go; docs/voxt-migration.md; CHANGELOG.md.', '出处：legacy_import.go；docs/voxt-migration.md；CHANGELOG.md。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="80" class="label">{t('API KEYS', 'API KEY')}</text>
          {#if phase >= 1}
            <text x="30" y="104" class="detail">{t('stay in 1.x’s Keychain', '留在 1.x 的钥匙串')}</text>
            <text x="30" y="126" class="detail">{t('each service asks to complete', '每个服务提示补全')}</text>
            <text x="30" y="148" class="detail">{t('addresses: fixes to check', '地址：修正要核对')}</text>
          {/if}
          <rect x="15" y="180" width="270" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="202" class="label">{t('PERMISSIONS', '权限')}</text>
          {#if phase >= 2}
            <text x="30" y="226" class="detail">{t('macOS keeps them per app', 'macOS 按 app 记录')}</text>
            <text x="30" y="248" class="detail">{t('microphone: allow again', '麦克风：重新允许')}</text>
            <text x="30" y="270" class="detail">{t('Accessibility: allow again', '辅助功能：重新允许')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="302" width="270" height="96" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="326" class="label blue">{t('GOING BACK', '回头路')}</text>
            <text x="30" y="350" class="detail">{t('old data was read only', '旧数据只被读过')}</text>
            <text x="30" y="372" class="detail">{t(`reinstall ${VOXT_LEGACY_LAST_VERSION}: it opens`, `重装 ${VOXT_LEGACY_LAST_VERSION}：原样`)}</text>
            <text x="30" y="392" class="detail">{t('as it was', '打开')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="414" width="270" height="104" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="438" class="label">{t('ANOTHER MAC · DICTIONARY', '另一台 Mac · 词典')}</text>
            <text x="30" y="462" class="detail">{t('1.x Dictionary → Export =', '1.x 词典 → 导出 =')}</text>
            <text x="30" y="484" class="mono">Voxt-Dictionary.json</text>
            <text x="30" y="504" class="detail">{t(`version ${VOXT_LEGACY_DICT_EXPORT_VERSION} · Voxt 2 imports it`, `版本 ${VOXT_LEGACY_DICT_EXPORT_VERSION} · Voxt 2 能导入`)}</text>
          {/if}
          {#if phase >= 5}
            <rect x="15" y="534" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="30" y="558" class="label">{t('THE ONE-FILE TRAP', '一个文件的坑')}</text>
            <text x="30" y="582" class="detail">{t('2.0.0 read it as plain text', '2.0.0 当纯文本读')}</text>
            <text x="30" y="604" class="detail">{t('and added lines like a brace', '加进大括号这样的行')}</text>
            <text x="30" y="626" class="detail">{t('do not import it in 2.0.0', '别在 2.0.0 里导入')}</text>
            <text x={W / 2} y="678" text-anchor="middle" class="cut">{t('imported · skipped · to do', '已导入 · 跳过 · 待办')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: legacy_import.go; voxt-migration.md.', '出处：legacy_import.go；voxt-migration.md。')}</text>
        {/if}
      {/if}
      {#if step === 5}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('THE WHOLE BOOK', '整本书')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('one sentence, and everything kept around it', '一句话，和围着它保留的一切')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="300" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('FOUR PARTS', '四个部分')}</text>
          {#if phase >= 1}
            <text x="40" y="126" class="detail">{t('1–6 · one dictation: hotkey → sound → text → polished → placed', '1–6 · 一次听写：快捷键 → 声音 → 文字 → 整理好 → 落进 app')}</text>
            <text x="40" y="164" class="detail">{t('7–11 · the desktop: delivery, dictionary, history, files, models', '7–11 · 桌面上的文字：交付、词典、历史、文件、模型')}</text>
          {/if}
          {#if phase >= 2}
            <text x="40" y="202" class="detail">{t('12–16 · meetings and evidence: two tracks, then check the evidence', '12–16 · 会议与证据：两条音轨，再核对证据')}</text>
            <text x="40" y="240" class="detail">{t('17–22 · beyond dictation: rewrite, snippets, cards, the moves, the counts', '17–22 · 口述之外：改写、片段、卡片、几次搬家、计数')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="410" text-anchor="middle" class="cut">{t('Ch. 1 followed one sentence from a hotkey to finished text.', '第 1 章跟着一句话，从快捷键走到文字。')}</text>
            <text x={W / 2} y="438" text-anchor="middle" class="cut">{t('What did all those sentences add up to? (Ch. 22)', '这些话一共攒下了什么？（第 22 章）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: the four parts in src/voxt/chapters.ts.', '出处：四个部分见 src/voxt/chapters.ts。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="300" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label">{t('FOUR PARTS', '四个部分')}</text>
          {#if phase >= 1}
            <text x="30" y="116" class="detail">{t('1–6 · one dictation', '1–6 · 一次听写')}</text>
            <text x="30" y="138" class="detail">{t('hotkey → text → placed', '快捷键 → 文字 → 落进')}</text>
            <text x="30" y="170" class="detail">{t('7–11 · the desktop', '7–11 · 桌面上的文字')}</text>
            <text x="30" y="192" class="detail">{t('delivery · dictionary · history', '交付 · 词典 · 历史')}</text>
            <text x="30" y="214" class="detail">{t('files · models', '文件 · 模型')}</text>
          {/if}
          {#if phase >= 2}
            <text x="30" y="246" class="detail">{t('12–16 · meetings and evidence', '12–16 · 会议与证据')}</text>
            <text x="30" y="268" class="detail">{t('two tracks, then evidence', '两条音轨，再核对证据')}</text>
            <text x="30" y="300" class="detail">{t('17–22 · beyond dictation', '17–22 · 口述之外')}</text>
            <text x="30" y="322" class="detail">{t('rewrite · snippets · cards · moves · counts', '改写 · 片段 · 卡片 · 搬家 · 计数')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="410" text-anchor="middle" class="cut">{t('Ch. 1: one sentence, hotkey → text.', '第 1 章：一句话，快捷键 → 文字。')}</text>
            <text x={W / 2} y="450" text-anchor="middle" class="cut">{t('What did all those sentences', '这些话一共攒下了')}</text>
            <text x={W / 2} y="472" text-anchor="middle" class="cut">{t('add up to? (Ch. 22)', '什么？（第 22 章）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: src/voxt/chapters.ts.', '出处：src/voxt/chapters.ts。')}</text>
        {/if}
      {/if}
      {#if !reduced}
        {#if focus}
          <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="10" fill="none" stroke="var(--eos)" stroke-width="3" />
        {/if}
        <LoopProgress ms={lapMs} {lap} x={phone ? LP_PHONE[step][0] : 640} y={phone ? LP_PHONE[step][1] : 20} />
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .label.muted { fill: var(--muted); }
  .detail { font-size: 11px; fill: var(--fg); }
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .blue { fill: var(--accent); }
  .footnote { font-size: 11px; }
  .motion-focus { pointer-events: none; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
  }
</style>
