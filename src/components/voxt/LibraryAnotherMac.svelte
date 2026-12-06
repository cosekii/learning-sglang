<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { VOXT_LIBRARY_EXPORT_TIMEOUT_MIN, VOXT_LIBRARY_SCHEMA_MAX } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Your library lives on the old Mac. Settings → Storage → Another Mac has the two doors, out and in.',
    captionZh: '你的资料库在旧 Mac 上。设置 → 存储 → 换到另一台 Mac 有出和进两扇门。',
  }, {
    caption: 'Export copies the database into one file while Voxt keeps writing. The copy is checked byte for byte.',
    captionZh: '导出把数据库装进一个文件，装的时候 Voxt 照常工作。复制逐字节核对。',
  }, {
    caption: 'The file is one database. Recordings, models and API keys are not in it, so they stay.',
    captionZh: '这个文件就是一个数据库。录音、模型和 API key 不在里面，所以留下。',
  }, {
    caption: 'Import copies the file in, checks it three ways, marks it, and restarts.',
    captionZh: '导入把文件复制进来，做三道检查，写上标记，然后重启。',
  }, {
    caption: 'At the next start, the closed databases swap places. The old one stays beside it.',
    captionZh: '下一次启动时，关闭着的数据库交换位置。原来的留在旁边。',
  }, {
    caption: "Mac B opens with your library, and keys and models are each Mac's own. One last move: an older Voxt's data.",
    captionZh: 'Mac B 打开就是你的资料库，钥匙和模型各机自备。最后一件事：上一版 Voxt 的数据。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: a question strip recalls chapter 19 — cards and sessions live on this Mac, so moving to another Mac, what travels and what stays. Two Macs appear: this Mac A holds your library, the new Mac B has nothing of yours yet. Inside A, one database voxtnew.db holds five things: settings, history, meetings, dictionary and snippets; cards and sessions ride inside it. A settings strip shows the two rows under Another Mac: Export library packs the five things into one file while recordings, models and API keys stay; Import library replaces this Mac\'s library with the file\'s, then restarts. A chapter map lists the five steps to come, and the first question asks how five things get into one file.',
    zh: '画面按顺序形成：一个问题条回顾第 19 章 —— 卡片和会话都在这台 Mac 上，换一台 Mac，什么跟着走、什么留下。两台 Mac 出现：这台 Mac A 装着你的资料库，新 Mac B 还没有你的东西。A 里面，一个数据库 voxtnew.db 装着五样东西：设置、历史、会议、词典和片段；卡片和会话也装在里面。一条设置带显示「换到另一台 Mac」下面的两行：导出资料库把五样装进一个文件，录音、模型和 API key 留下；导入资料库用文件里的替换这台 Mac 的，然后重启。一张本章地图列出后面五步，第一个问题问：五样东西怎么装进一个文件。',
  }, {
    en: 'The picture builds in order: on Mac A, Export opens a save panel suggesting the name Voxt-2026-11-28.voxtlibrary. Step one: macOS\'s own sqlite3 backup copies a consistent snapshot of the database while Voxt keeps writing, with a five-minute budget. Step two: the paths the database remembers are rewritten to a stand-in root, so the file works wherever it lands. Step three: the snapshot is opened and read for integrity, the copy to the chosen place is checked byte for byte, and a toast confirms the export. The result is one file holding settings, history, meetings, dictionary and snippets, and it shows 5 of 5 from the first snapshot; the later steps change only the same file\'s state: snapshot, paths rewritten, verified export. The closing question asks about everything beside the database.',
    zh: '画面按顺序形成：在 Mac A 上，导出打开保存面板，建议文件名 Voxt-2026-11-28.voxtlibrary。第一步：macOS 自带的 sqlite3 备份在 Voxt 照常工作时复制一份一致的数据库快照，最多五分钟。第二步：数据库记住的路径被改写成一个替身根目录，文件落在哪里都能用。第三步：快照被打开通读检查完整性，复制到所选位置逐字节核对，提示导出完成。结果是一个文件，装着设置、历史、会议、词典和片段，而且从第一次快照起就显示 5/5；后面的步骤只改变同一个文件的状态：快照、路径改写、已验证导出。收尾问题问：数据库旁边的东西呢。',
  }, {
    en: 'The picture builds in order: two panels side by side. Into the file: the database with settings, history, meetings, dictionary, snippets, and the cards and sessions riding inside. Stays on this Mac, one box at a time: recordings, audio files beside the database on two retention clocks; models in a separate folder, each Mac downloading its own; API keys in the Keychain, each Mac unlocking its own accounts. A rule strip explains the line: the file is one database, recordings and models are files, keys are in the Keychain. The closing question asks how the file gets swapped in on Mac B.',
    zh: '画面按顺序形成：左右两个面板。装进文件：数据库装着设置、历史、会议、词典、片段，卡片和会话也在里面。留在这台 Mac，一次出现一个框：录音，数据库旁边的音频文件，有两个保留时钟；模型在单独的文件夹，每台 Mac 自己下载；API key 在钥匙串里，每台 Mac 开自己的账户。一条规则说明分界：文件是一个数据库，录音和模型是文件，key 在钥匙串里。收尾问题问：文件到了 Mac B 怎么换进去。',
  }, {
    en: 'The picture builds in order: on Mac B, Import asks first — the file\'s library replaces this Mac\'s, Voxt restarts, and this Mac\'s library is kept as voxtnew.db.before-import; the buttons are Cancel and Choose file. Step one: the file is copied into B\'s data folder as import.voxtlibrary, checked byte for byte. Step two: three checks — it opens and reads clean, it is a Voxt library by its first tables, and its schema version is one this Voxt can read, one to thirteen. Step three: a marker import.json is written and Voxt restarts; a failed check deletes the staged copy and nothing changes. The closing question asks what happens while the database is closed.',
    zh: '画面按顺序形成：在 Mac B 上，导入先询问 —— 文件里的资料库替换这台 Mac 的，Voxt 重启，这台 Mac 的资料库留作 voxtnew.db.before-import；按钮是取消和选择文件。第一步：文件被复制进 B 的数据文件夹，叫 import.voxtlibrary，逐字节核对。第二步：三道检查 —— 能打开通读无误；按最初的表判断是 Voxt 资料库；结构版本是这个 Voxt 读得了的，一到十三。第三步：写上标记 import.json，Voxt 重启；检查不过就删掉放好的副本，什么都不变。收尾问题问：数据库关闭时发生了什么。',
  }, {
    en: 'The picture builds in order: Mac B\'s data folder before the start holds three files — voxtnew.db, B\'s library; import.voxtlibrary, A\'s, staged; and the marker import.json. Step one: the stand-in root inside the file is rewritten to B\'s own folder, so the file points at B\'s files. Step two: the same three checks run again. Step three: two renames — voxtnew.db becomes voxtnew.db.before-import, then import.voxtlibrary becomes voxtnew.db. A rule strip says any failure keeps the current library, and Voxt opens with A\'s library while B\'s old one stays beside it. The closing question asks what is still B\'s own to do.',
    zh: '画面按顺序形成：Mac B 启动前的数据文件夹里有三个文件 —— voxtnew.db，B 的资料库；import.voxtlibrary，A 的，放好了；还有标记 import.json。第一步：文件里的替身根目录被改写成 B 自己的文件夹，文件指向 B 的文件。第二步：同样的三道检查再跑一遍。第三步：两次改名 —— voxtnew.db 变成 voxtnew.db.before-import，然后 import.voxtlibrary 变成 voxtnew.db。一条规则说任何失败都保住现在的资料库；Voxt 打开的是 A 的资料库，B 原来的留在旁边。收尾问题问：还有什么要 B 自己来。',
  }, {
    en: 'The picture builds in order: Mac B opens with A\'s library — settings, history, meetings, dictionary, snippets, and the cards and sessions riding inside. B\'s own to-dos: paste the API keys into B\'s Keychain, download B\'s models; the recordings stay on A. Nothing is lost: A\'s library is untouched and B\'s old one is kept as voxtnew.db.before-import. A book map lists the four parts: chapters one to six, one dictation; seven to eleven, the desktop around it; twelve to sixteen, meetings and evidence; seventeen to twenty-two, beyond dictation. The closing lines recall that chapter one followed one sentence from a hotkey to finished text, and hand off to chapter twenty-one, bringing an older Voxt\'s data over.',
    zh: '画面按顺序形成：Mac B 打开的是 A 的资料库 —— 设置、历史、会议、词典、片段，卡片和会话也在里面。B 自己要做的：把 API key 贴进 B 的钥匙串，下载 B 的模型；录音留在 A 上。没有东西丢失：A 的资料库没动过，B 原来的留作 voxtnew.db.before-import。一张全书地图列出四个部分：一到六章一次听写；七到十一章桌面上的文字；十二到十六章会议与证据；十七到二十二章口述之外。收尾两行回顾：第一章跟着一句话从快捷键走到文字；然后交给第二十一章，把上一版 Voxt 的数据搬过来。',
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
  const exportState = $derived([
    t('live database', '正在使用的数据库'),
    t('snapshot', '快照'),
    t('paths rewritten', '路径已改写'),
    t('verified export', '已验证导出'),
    t('verified export', '已验证导出'),
  ][Math.min(phase, 4)]);
  const fileTitle = $derived(phase >= 1
    ? t(`THE FILE · 5 of 5 · ${exportState}`, `这个文件 · 5/5 · ${exportState}`)
    : t(`THE DATABASE · ${exportState}`, `数据库 · ${exportState}`));
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [806, 806, 820, 700, 780, 866] : [560, 560, 560, 560, 560, 560])[step]);
  const LP_PHONE: [number, number][] = [[236, 750], [236, 766], [236, 770], [96, 656], [236, 736], [236, 824]];

  const PHASE_COUNTS = [6, 5, 5, 7, 6, 7];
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
    [{ x: 11, y: 54, w: 278, h: 92 }, { x: 11, y: 154, w: 278, h: 208 }, { x: 11, y: 154, w: 278, h: 208 }, { x: 11, y: 154, w: 278, h: 208 }, { x: 11, y: 456, w: 278, h: 168 }, { x: 11, y: 636, w: 278, h: 82 }],
    [{ x: 11, y: 54, w: 278, h: 118 }, { x: 11, y: 638, w: 278, h: 110 }, { x: 11, y: 638, w: 278, h: 110 }, { x: 11, y: 638, w: 278, h: 110 }, { x: 11, y: 638, w: 278, h: 110 }],
    [{ x: 11, y: 54, w: 278, h: 166 }, { x: 11, y: 228, w: 278, h: 348 }, { x: 11, y: 228, w: 278, h: 348 }, { x: 11, y: 228, w: 278, h: 348 }, { x: 11, y: 584, w: 278, h: 118 }],
    [{ x: 11, y: 54, w: 278, h: 158 }, { x: 11, y: 220, w: 278, h: 228 }, { x: 11, y: 220, w: 278, h: 228 }, { x: 11, y: 220, w: 278, h: 228 }, { x: 11, y: 220, w: 278, h: 228 }, { x: 11, y: 436, w: 278, h: 108 }, { x: 11, y: 548, w: 278, h: 70 }],
    [{ x: 11, y: 54, w: 278, h: 168 }, { x: 11, y: 230, w: 278, h: 108 }, { x: 11, y: 346, w: 278, h: 98 }, { x: 11, y: 54, w: 278, h: 512 }, { x: 11, y: 54, w: 278, h: 512 }, { x: 11, y: 578, w: 278, h: 108 }],
    [{ x: 11, y: 54, w: 278, h: 198 }, { x: 11, y: 54, w: 278, h: 198 }, { x: 11, y: 54, w: 278, h: 198 }, { x: 11, y: 54, w: 278, h: 198 }, { x: 11, y: 260, w: 278, h: 158 }, { x: 11, y: 426, w: 278, h: 98 }, { x: 11, y: 532, w: 278, h: 170 }],
  ] : [
    [{ x: 16, y: 62, w: 688, h: 60 }, { x: 16, y: 132, w: 338, h: 208 }, { x: 16, y: 132, w: 338, h: 208 }, { x: 16, y: 132, w: 338, h: 208 }, { x: 16, y: 348, w: 688, h: 88 }, { x: 16, y: 440, w: 688, h: 60 }],
    [{ x: 16, y: 62, w: 688, h: 84 }, { x: 16, y: 408, w: 688, h: 102 }, { x: 16, y: 408, w: 688, h: 102 }, { x: 16, y: 408, w: 688, h: 102 }, { x: 16, y: 408, w: 688, h: 102 }],
    [{ x: 16, y: 62, w: 338, h: 338 }, { x: 366, y: 62, w: 338, h: 338 }, { x: 366, y: 62, w: 338, h: 338 }, { x: 366, y: 62, w: 338, h: 338 }, { x: 16, y: 408, w: 688, h: 72 }],
    [{ x: 16, y: 62, w: 688, h: 118 }, { x: 16, y: 188, w: 688, h: 168 }, { x: 16, y: 188, w: 688, h: 168 }, { x: 16, y: 188, w: 688, h: 168 }, { x: 16, y: 188, w: 688, h: 168 }, { x: 16, y: 362, w: 688, h: 98 }, { x: 16, y: 470, w: 688, h: 56 }],
    [{ x: 16, y: 62, w: 688, h: 118 }, { x: 16, y: 188, w: 338, h: 108 }, { x: 366, y: 188, w: 338, h: 108 }, { x: 16, y: 62, w: 688, h: 340 }, { x: 16, y: 62, w: 688, h: 340 }, { x: 16, y: 408, w: 688, h: 72 }],
    [{ x: 16, y: 62, w: 338, h: 178 }, { x: 16, y: 62, w: 338, h: 178 }, { x: 16, y: 62, w: 338, h: 178 }, { x: 16, y: 62, w: 338, h: 178 }, { x: 366, y: 62, w: 338, h: 178 }, { x: 16, y: 244, w: 688, h: 64 }, { x: 16, y: 312, w: 688, h: 146 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="la-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('TWO MACS, ONE LIBRARY', '两台 Mac，一份资料库')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('what you taught Voxt, and where it lives', '你教给 Voxt 的东西，放在哪里')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="54" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="88" class="label">{t('FROM CH. 19 · THE QUESTION', '从第 19 章来 · 那个问题')}</text>
          <text x="40" y="108" class="detail">{t('cards and sessions live on this Mac — a new Mac: what travels, what stays?', '卡片和会话都在这台 Mac 上 —— 换一台 Mac：什么跟着走，什么留下？')}</text>
          <rect x="20" y="136" width="330" height="200" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="162" class="label">{t('THIS MAC · A', '这台 Mac · A')}</text>
          <text x="40" y="186" class="detail">{t('your library lives here', '你的资料库在这里')}</text>
          {#if phase >= 1}
            <rect x="40" y="202" width="150" height="22" rx="6" fill="var(--accent-soft)" />
            <text x="52" y="218" class="mono">voxtnew.db</text>
            <text x="40" y="250" class="detail">{t('settings · history', '设置 · 历史')}</text>
          {/if}
          {#if phase >= 2}
            <text x="40" y="274" class="detail">{t('meetings · dictionary', '会议 · 词典')}</text>
          {/if}
          {#if phase >= 3}
            <text x="40" y="298" class="detail">{t('snippets', '片段')}</text>
            <text x="40" y="322" class="detail">{t('cards and sessions inside (Ch. 19)', '卡片和会话也装在里面（第 19 章）')}</text>
          {/if}
          <rect x="370" y="136" width="330" height="200" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
          <text x="390" y="162" class="label muted">{t('THE NEW MAC · B', '新 Mac · B')}</text>
          <text x="390" y="186" class="detail">{t('nothing of yours yet', '还没有你的东西')}</text>
          {#if phase >= 4}
            <rect x="20" y="352" width="680" height="80" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="376" class="label">{t('SETTINGS → STORAGE → ANOTHER MAC', '设置 → 存储 → 换到另一台 Mac')}</text>
            <text x="40" y="400" class="detail">{t('Export library · the five things in one file — recordings, models, API keys stay', '导出资料库 · 五样装进一个文件 —— 录音、模型、API key 留下')}</text>
            <text x="40" y="422" class="detail">{t("Import library · replaces this Mac's library with the file's, then restarts", '导入资料库 · 用文件里的替换这台 Mac 的，然后重启')}</text>
          {/if}
          {#if phase >= 5}
            <text x="28" y="462" class="pt">·</text>
            <text x="38" y="462" class="detail">{t('this chapter: one file out (2) · what stays, and why (3) · staged and checked (4)', '本章：装进一个文件（2）· 留下的与为什么（3）· 先放好再检查（4）')}</text>
            <text x="28" y="484" class="pt">·</text>
            <text x="38" y="484" class="detail">{t('the swap at the next start (5) · the new Mac, and the whole book (6)', '重启时的交换（5）· 新 Mac 和整本书（6）')}</text>
            <text x={W / 2} y="522" text-anchor="middle" class="cut">{t('first: five things, one file — how do they get in?', '先看：五样东西，怎么装进一个文件？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: settings_storage.go; CHANGELOG.md (#4651).', '出处：settings_storage.go；CHANGELOG.md（#4651）。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="84" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="80" class="label">{t('FROM CH. 19', '从第 19 章来')}</text>
          <text x="30" y="104" class="detail">{t('cards and sessions live on this Mac —', '卡片和会话都在这台 Mac 上')}</text>
          <text x="30" y="126" class="detail">{t('a new Mac: what travels, what stays?', '—— 换一台：什么跟着走，什么留下？')}</text>
          <rect x="15" y="158" width="270" height="200" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="182" class="label">{t('THIS MAC · A', '这台 Mac · A')}</text>
          <text x="30" y="206" class="detail">{t('your library lives here', '你的资料库在这里')}</text>
          {#if phase >= 1}
            <rect x="30" y="222" width="130" height="22" rx="6" fill="var(--accent-soft)" />
            <text x="42" y="238" class="mono">voxtnew.db</text>
            <text x="30" y="270" class="detail">{t('settings · history', '设置 · 历史')}</text>
          {/if}
          {#if phase >= 2}
            <text x="30" y="294" class="detail">{t('meetings · dictionary', '会议 · 词典')}</text>
          {/if}
          {#if phase >= 3}
            <text x="30" y="318" class="detail">{t('snippets', '片段')}</text>
            <text x="30" y="342" class="detail">{t('cards and sessions too (Ch. 19)', '卡片和会话也在（第 19 章）')}</text>
          {/if}
          <rect x="15" y="374" width="270" height="70" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
          <text x="30" y="398" class="label muted">{t('THE NEW MAC · B', '新 Mac · B')}</text>
          <text x="30" y="422" class="detail">{t('nothing of yours yet', '还没有你的东西')}</text>
          {#if phase >= 4}
            <rect x="15" y="460" width="270" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="484" class="label">{t('SETTINGS → ANOTHER MAC', '设置 → 换到另一台 Mac')}</text>
            <text x="30" y="508" class="detail">{t('Export library · the five things in', '导出资料库 · 五样装进')}</text>
            <text x="30" y="530" class="detail">{t('one file; recordings, models,', '一个文件；录音、模型、')}</text>
            <text x="30" y="552" class="detail">{t('API keys stay on this Mac', 'API key 留在这台 Mac')}</text>
            <text x="30" y="578" class="detail">{t("Import library · replaces this Mac's,", '导入资料库 · 用文件里的')}</text>
            <text x="30" y="600" class="detail">{t("with the file's, then restarts", '替换这台 Mac 的，然后重启')}</text>
          {/if}
          {#if phase >= 5}
            <text x="22" y="652" class="pt">·</text>
            <text x="32" y="652" class="detail">{t('one file out (2) · what stays (3)', '一个文件（2）· 留下的（3）')}</text>
            <text x="22" y="674" class="pt">·</text>
            <text x="32" y="674" class="detail">{t('staged and checked (4) · the swap (5)', '先放好再检查（4）· 交换（5）')}</text>
            <text x="22" y="696" class="pt">·</text>
            <text x="32" y="696" class="detail">{t('the new Mac, and the book (6)', '新 Mac 和整本书（6）')}</text>
            <text x={W / 2} y="738" text-anchor="middle" class="cut">{t('first: how do five things get in?', '先看：五样怎么装进一个文件？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: settings_storage.go; CHANGELOG.md.', '出处：settings_storage.go；CHANGELOG.md。')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('EXPORT · FIVE THINGS, ONE FILE', '导出 · 五样，一个文件')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('a snapshot, rewritten paths, a checked copy', '一份快照、改写的路径、逐字节核对的复制')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="76" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('MAC A · SETTINGS → ANOTHER MAC → EXPORT…', 'Mac A · 设置 → 换到另一台 Mac → 导出…')}</text>
          <text x="40" y="114" class="detail">{t("the save panel suggests a name, with today's date:", '保存面板会建议一个名字，带着今天的日期：')}</text>
          <text x="40" y="136" class="mono">Voxt-2026-11-28.voxtlibrary</text>
          {#if phase >= 1}
            <rect x="20" y="158" width="330" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="182" class="label">{t('1 · A CONSISTENT SNAPSHOT', '1 · 一份一致的快照')}</text>
            <text x="40" y="206" class="detail">{t("macOS's own sqlite3 .backup copies", 'macOS 自带的 sqlite3 .backup')}</text>
            <text x="40" y="228" class="detail">{t('the database while Voxt keeps writing', '在 Voxt 照常工作时复制数据库')}</text>
            <text x="40" y="262" class="detail">{t(`you can keep dictating · a ${VOXT_LIBRARY_EXPORT_TIMEOUT_MIN}-minute budget`, `你可以继续听写 · 最多 ${VOXT_LIBRARY_EXPORT_TIMEOUT_MIN} 分钟`)}</text>
          {/if}
          {#if phase >= 2}
            <rect x="370" y="158" width="330" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="390" y="182" class="label">{t('2 · PATHS REWRITTEN', '2 · 路径改写')}</text>
            <text x="390" y="206" class="detail">{t('the database remembers where its files live', '数据库记得它的文件放在哪里')}</text>
            <text x="390" y="228" class="detail">{t("A's folder → the stand-in /voxt-exported-library", 'A 的文件夹 → 替身 /voxt-exported-library')}</text>
            <text x="390" y="262" class="detail">{t('so the file works wherever it lands', '这样文件落在哪里都能用')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="304" width="680" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="328" class="label">{t('3 · CHECKED, THEN COPIED', '3 · 先检查，再复制')}</text>
            <text x="40" y="352" class="detail">{t('the snapshot is opened and read through: integrity ok', '快照被打开通读：完整性无误')}</text>
            <text x="40" y="374" class="detail">{t('the copy to your chosen place is checked byte for byte (SHA-256)', '复制到你选的位置，逐字节核对（SHA-256）')}</text>
            <text x="40" y="396" class="detail">{t('a note says: "Exported the library to Voxt-2026-11-28.voxtlibrary"', '提示：「资料库已导出到 Voxt-2026-11-28.voxtlibrary」')}</text>
          {/if}
          <rect x="20" y="408" width="680" height="102" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="40" y="428" class="label blue" data-la="file-title">{fileTitle}</text>
          <text x="40" y="446" class="detail">{t('settings · history · meetings', '设置 · 历史 · 会议')}</text>
          <text x="40" y="464" class="detail">{t('dictionary · snippets · cards & sessions', '词典 · 片段 · 卡片和会话')}</text>
          {#if phase >= 1}<text x="40" y="482" class="detail">{t('copied whole · all 5 are there', '整份复制 · 五样一开始都在')}</text>{/if}
          {#if phase >= 4}
            <text x={W / 2} y="534" text-anchor="middle" class="cut">{t('the file is the database — what about everything beside it?', '文件装的是数据库 —— 旁边的东西呢？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/datadir/library.go (ExportLibrary); settings_storage_library.go.', '出处：internal/datadir/library.go（ExportLibrary）；settings_storage_library.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="80" class="label">{t('MAC A · EXPORT…', 'Mac A · 导出…')}</text>
          <text x="30" y="104" class="detail">{t('the save panel suggests a name,', '保存面板建议的名字，')}</text>
          <text x="30" y="126" class="detail">{t("with today's date:", '带着今天的日期：')}</text>
          <text x="30" y="150" class="mono">Voxt-2026-11-28.voxtlibrary</text>
          {#if phase >= 1}
            <rect x="15" y="184" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="208" class="label">{t('1 · A CONSISTENT SNAPSHOT', '1 · 一致的快照')}</text>
            <text x="30" y="232" class="detail">{t("macOS's sqlite3 .backup copies", 'macOS 的 sqlite3 .backup')}</text>
            <text x="30" y="254" class="detail">{t('while Voxt keeps writing —', '在 Voxt 照常工作时复制 ——')}</text>
            <text x="30" y="276" class="detail">{t(`keep dictating · a ${VOXT_LIBRARY_EXPORT_TIMEOUT_MIN}-minute budget`, `可继续听写 · 最多 ${VOXT_LIBRARY_EXPORT_TIMEOUT_MIN} 分钟`)}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="330" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="354" class="label">{t('2 · PATHS REWRITTEN', '2 · 路径改写')}</text>
            <text x="30" y="378" class="detail">{t('the database remembers where', '数据库记得它的文件')}</text>
            <text x="30" y="400" class="detail">{t("its files live · A's folder →", '放在哪里 · A 的文件夹 →')}</text>
            <text x="30" y="424" class="mono">/voxt-exported-library</text>
            <text x="30" y="448" class="detail">{t('a stand-in · the file works anywhere', '一个替身 · 文件落哪都能用')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="476" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="500" class="label">{t('3 · CHECKED, THEN COPIED', '3 · 先检查，再复制')}</text>
            <text x="30" y="524" class="detail">{t('the snapshot is opened and read', '快照被打开通读，')}</text>
            <text x="30" y="546" class="detail">{t('through: integrity ok', '完整性无误')}</text>
            <text x="30" y="570" class="detail">{t('the copy is checked byte for byte', '复制逐字节核对')}</text>
            <text x="30" y="592" class="detail">{t('(SHA-256) → toast:', '（SHA-256）→ 提示：')}</text>
            <text x="30" y="614" class="detail">{t('"Exported the library"', '「资料库已导出」')}</text>
          {/if}
          <rect x="15" y="642" width="270" height="110" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="664" class="label blue" data-la="file-title">{fileTitle}</text>
          <text x="30" y="684" class="detail">{t('settings · history · meetings', '设置 · 历史 · 会议')}</text>
          <text x="30" y="702" class="detail">{t('dictionary · snippets · cards & sessions', '词典 · 片段 · 卡片和会话')}</text>
          {#if phase >= 1}<text x="30" y="720" class="detail">{t('copied whole · all 5 are there', '整份复制 · 五样一开始都在')}</text>{/if}
          {#if phase >= 4}
            <text x={W / 2} y="772" text-anchor="middle" class="cut">{t('what about everything beside it?', '旁边的东西呢？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/datadir/library.go.', '出处：internal/datadir/library.go。')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('WHAT STAYS ON THIS MAC', '留在这台 Mac 的')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the file is one database; these are not in it', '文件是一个数据库；这些不在里面')}</text>
        {#if !phone}
          <rect x="20" y="66" width="330" height="330" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="40" y="92" class="label blue">{t('INTO THE FILE', '装进文件')}</text>
          <text x="40" y="118" class="mono">voxtnew.db</text>
          <text x="40" y="148" class="detail">{t('settings · history', '设置 · 历史')}</text>
          <text x="40" y="172" class="detail">{t('meetings · dictionary', '会议 · 词典')}</text>
          <text x="40" y="196" class="detail">{t('snippets', '片段')}</text>
          <text x="40" y="232" class="detail">{t('cards and sessions ride inside (Ch. 19)', '卡片和会话也装在里面（第 19 章）')}</text>
          <text x="40" y="268" class="detail">{t('exported as one .voxtlibrary', '导出为一个 .voxtlibrary')}</text>
          {#if phase >= 1 && phase < 4}<text x="40" y="306" class="detail">{t(`not in the file · ${phase === 1 ? 'recordings' : phase === 2 ? 'models' : 'API keys'}`, `不在文件里 · ${phase === 1 ? '录音' : phase === 2 ? '模型' : 'API key'}`)}</text>{/if}
          {#if phase >= 4}<text x="40" y="306" class="detail">{t('the file is one database', '文件就是一个数据库')}</text>{/if}
          <rect x="370" y="66" width="330" height="330" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
          <text x="390" y="92" class="label muted">{t(`STAYS ON THIS MAC · ${Math.min(phase, 3)} of 3`, `留在这台 Mac · ${Math.min(phase, 3)}/3`)}</text>
          {#if phase >= 1}
            <rect x="386" y="106" width="298" height="76" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="402" y="130" class="label">{t('RECORDINGS', '录音')}</text>
            <text x="402" y="152" class="detail">{t('audio files beside the database', '数据库旁边的音频文件')}</text>
            <text x="402" y="172" class="detail">{t('two retention clocks (Ch. 9)', '两个保留时钟（第 9 章）')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="386" y="196" width="298" height="76" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="402" y="220" class="label">{t('MODELS', '模型')}</text>
            <text x="402" y="242" class="detail">{t('a separate model folder', '单独的模型文件夹')}</text>
            <text x="402" y="262" class="detail">{t('each Mac downloads its own (Ch. 11)', '每台 Mac 自己下载（第 11 章）')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="386" y="286" width="298" height="76" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="402" y="310" class="label">{t('API KEYS', 'API key')}</text>
            <text x="402" y="332" class="detail">{t('in the Keychain, not the database (Ch. 5)', '在钥匙串里，不在数据库里（第 5 章）')}</text>
            <text x="402" y="352" class="detail">{t('each Mac unlocks its own accounts', '每台 Mac 开自己的账户')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="412" width="680" height="64" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="436" class="label">{t('WHY THIS LINE', '为什么这样分界')}</text>
            <text x="40" y="458" class="detail">{t('the file is one database; recordings and models are files, keys are in the Keychain', '文件是一个数据库；录音和模型是文件，key 在钥匙串里')}</text>
            <text x={W / 2} y="522" text-anchor="middle" class="cut">{t('the file reaches Mac B — how does it get swapped in?', '文件到了 Mac B —— 怎么换进去？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: CHANGELOG.md (#4651); settings_storage.go.', '出处：CHANGELOG.md（#4651）；settings_storage.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="152" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="82" class="label blue">{t('INTO THE FILE', '装进文件')}</text>
          <text x="30" y="106" class="mono">voxtnew.db</text>
          <text x="30" y="130" class="detail">{t('settings · history · meetings', '设置 · 历史 · 会议')}</text>
          <text x="30" y="152" class="detail">{t('dictionary · snippets', '词典 · 片段')}</text>
          <text x="30" y="176" class="detail">{t('cards and sessions too (Ch. 19)', '卡片和会话也在（第 19 章）')}</text>
          {#if phase >= 1 && phase < 4}<text x="30" y="199" class="detail">{t(`not in the file · ${phase === 1 ? 'recordings' : phase === 2 ? 'models' : 'API keys'}`, `不在文件里 · ${phase === 1 ? '录音' : phase === 2 ? '模型' : 'API key'}`)}</text>{/if}
          {#if phase >= 4}<text x="30" y="199" class="detail">{t('the file is one database', '文件就是一个数据库')}</text>{/if}
          <rect x="15" y="232" width="270" height="340" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
          <text x="30" y="256" class="label muted">{t(`STAYS ON THIS MAC · ${Math.min(phase, 3)} of 3`, `留在这台 Mac · ${Math.min(phase, 3)}/3`)}</text>
          {#if phase >= 1}
            <rect x="30" y="268" width="240" height="84" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="45" y="292" class="label">{t('RECORDINGS', '录音')}</text>
            <text x="45" y="314" class="detail">{t('audio files beside the database', '数据库旁边的音频文件')}</text>
            <text x="45" y="336" class="detail">{t('two retention clocks (Ch. 9)', '两个保留时钟（第 9 章）')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="30" y="366" width="240" height="84" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="45" y="390" class="label">{t('MODELS', '模型')}</text>
            <text x="45" y="412" class="detail">{t('a separate model folder —', '单独的模型文件夹 ——')}</text>
            <text x="45" y="434" class="detail">{t('each Mac downloads its own (Ch. 11)', '每台 Mac 自己下载（第 11 章）')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="30" y="464" width="240" height="84" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="45" y="488" class="label">{t('API KEYS', 'API key')}</text>
            <text x="45" y="510" class="detail">{t('in the Keychain (Ch. 5) —', '在钥匙串里（第 5 章）——')}</text>
            <text x="45" y="532" class="detail">{t('each Mac unlocks its own', '每台 Mac 开自己的账户')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="580" width="270" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="604" class="label">{t('WHY THIS LINE', '为什么这样分界')}</text>
            <text x="30" y="628" class="detail">{t('the file is one database;', '文件是一个数据库；')}</text>
            <text x="30" y="650" class="detail">{t('recordings and models are files,', '录音和模型是文件，')}</text>
            <text x="30" y="672" class="detail">{t('keys are in the Keychain', 'key 在钥匙串里')}</text>
            <text x={W / 2} y="736" text-anchor="middle" class="cut">{t('how does it get swapped in?', '怎么换进去？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: CHANGELOG.md; settings_storage.go.', '出处：CHANGELOG.md；settings_storage.go。')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('IMPORT · STAGED, THEN CHECKED', '导入 · 先放好，再检查')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('nothing changes until the checks pass', '检查通过之前，什么都不变')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('MAC B · IMPORT… → "IMPORT A LIBRARY?"', 'Mac B · 导入… →「导入资料库？」')}</text>
          <text x="40" y="114" class="detail">{t("the file's library replaces this Mac's; Voxt then restarts", '文件里的资料库替换这台 Mac 的，然后 Voxt 重启')}</text>
          <text x="40" y="136" class="detail">{t("this Mac's library is kept as voxtnew.db.before-import", '这台 Mac 的资料库留作 voxtnew.db.before-import')}</text>
          <text x="40" y="160" class="detail">{t('buttons: Cancel · Choose file…', '按钮：取消 · 选择文件…')}</text>
          {#if phase >= 1}
            <rect x="20" y="192" width="680" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="216" class="label">{t('1 · STAGED, THEN CHECKED', '1 · 放好，再检查')}</text>
            <text x="40" y="240" class="mono">import.voxtlibrary</text>
            <text x="40" y="264" class="detail">{t('copied · checked byte for byte (SHA-256)', '复制 · 逐字节核对（SHA-256）')}</text>
            {#if phase >= 2}<text x="40" y="288" class="detail">{t('✓ integrity · opens and reads clean', '✓ 完整性 · 能打开、通读无误')}</text>{/if}
            {#if phase >= 3}<text x="40" y="312" class="detail">{t('✓ first tables · it is a Voxt library', '✓ 最初的表 · 它是 Voxt 资料库')}</text>{/if}
            {#if phase >= 4}<text x="40" y="336" class="detail">{t(`✓ schema (layout) this Voxt reads: 1–${VOXT_LIBRARY_SCHEMA_MAX}`, `✓ 这个 Voxt 读得了的版本：1–${VOXT_LIBRARY_SCHEMA_MAX}`)}</text>{/if}
          {/if}
          {#if phase >= 5}
            <rect x="20" y="366" width="680" height="90" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="390" class="label">{t('2 · MARKED, THEN RESTART', '2 · 写上标记，然后重启')}</text>
            <text x="40" y="414" class="mono">import.json</text>
            <text x="40" y="438" class="detail">{t('asks the next start to swap → Voxt restarts · a failed check deletes the copy', '请下次启动换入 → 重启 · 检查不过就删掉副本')}</text>
          {/if}
          {#if phase >= 6}
            <text x={W / 2} y="490" text-anchor="middle" class="cut">{t('the restart comes — what happens while the database is closed?', '重启之后 —— 数据库关闭时发生了什么？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/datadir/library.go (StageImport); settings_storage.go.', '出处：internal/datadir/library.go（StageImport）；settings_storage.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="80" class="label">{t('MAC B · "IMPORT A LIBRARY?"', 'Mac B ·「导入资料库？」')}</text>
          <text x="30" y="104" class="detail">{t("the file's library replaces this", '文件里的资料库替换')}</text>
          <text x="30" y="126" class="detail">{t("Mac's, then Voxt restarts", '这台 Mac 的，然后重启')}</text>
          <text x="30" y="150" class="detail">{t('kept as voxtnew.db.before-import', '原来的留作 voxtnew.db.before-import')}</text>
          <text x="30" y="178" class="detail">{t('buttons: Cancel · Choose file…', '按钮：取消 · 选择文件…')}</text>
          {#if phase >= 1}
            <rect x="15" y="224" width="270" height="200" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="248" class="label">{t('1 · STAGED, THEN CHECKED', '1 · 放好，再检查')}</text>
            <text x="30" y="272" class="mono">import.voxtlibrary</text>
            <text x="30" y="296" class="detail">{t('copied · checked byte for byte', '复制 · 逐字节核对')}</text>
            {#if phase >= 2}<text x="30" y="320" class="detail">{t('✓ integrity · reads clean', '✓ 完整性 · 通读无误')}</text>{/if}
            {#if phase >= 3}<text x="30" y="344" class="detail">{t('✓ first tables · a Voxt library', '✓ 最初的表 · 是 Voxt 资料库')}</text>{/if}
            {#if phase >= 4}<text x="30" y="368" class="detail">{t(`✓ schema this Voxt reads: 1–${VOXT_LIBRARY_SCHEMA_MAX}`, `✓ 这个 Voxt 读得了：1–${VOXT_LIBRARY_SCHEMA_MAX}`)}</text>{/if}
            {#if phase >= 4}<text x="30" y="392" class="detail">{t('a failed check deletes the copy', '检查不过就删掉副本')}</text>{/if}
          {/if}
          {#if phase >= 5}
            <rect x="15" y="440" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="464" class="label">{t('2 · MARKED → RESTART', '2 · 标记 → 重启')}</text>
            <text x="30" y="488" class="mono">import.json</text>
            <text x="30" y="512" class="detail">{t('asks the next start to swap → restarts', '请下次启动换入 → 重启')}</text>
          {/if}
          {#if phase >= 6}
            <text x={W / 2} y="566" text-anchor="middle" class="cut">{t('what happens while it is closed?', '数据库关闭时发生了什么？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/datadir/library.go.', '出处：internal/datadir/library.go。')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('THE SWAP · WHILE THE DATABASE IS CLOSED', '交换 · 在数据库关闭时')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('two renames; a failure keeps the current library', '两次改名；任何失败都保住现在的资料库')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t("MAC B · THE DATA FOLDER, BEFORE THE START", 'Mac B · 启动前的数据文件夹')}</text>
          <text x="40" y="118" class="mono">{phase >= 3 ? 'voxtnew.db.before-import' : 'voxtnew.db'}</text>
          <text x="260" y="118" class="detail">{phase >= 3 ? t("(B's old, kept)", '（B 原来的，留着）') : t("(B's library)", '（B 的资料库）')}</text>
          <text x="40" y="142" class="mono">{phase >= 4 ? 'voxtnew.db' : 'import.voxtlibrary'}</text>
          <text x="260" y="142" class="detail">{phase >= 4 ? t("(A's, now open)", '（A 的，现在打开）') : t("(A's, staged)", '（A 的，放好了）')}</text>
          {#if phase < 1}
            <text x="40" y="166" class="mono">import.json</text>
            <text x="260" y="166" class="detail">{t('(the marker)', '（标记）')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="20" y="192" width="330" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="216" class="label">{t('1 · PATHS, AGAIN', '1 · 再改路径')}</text>
            <text x="40" y="240" class="detail">{t("the stand-in → B's own folder", '替身 → B 自己的文件夹')}</text>
            <text x="40" y="264" class="detail">{t("the file now points at B's files", '文件现在指向 B 的文件')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="370" y="192" width="330" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="390" y="216" class="label">{t('2 · CHECKED AGAIN', '2 · 再查一遍')}</text>
            <text x="390" y="240" class="detail">{t('the same three checks as the import', '和导入时一样的三道检查')}</text>
            <text x="390" y="264" class="detail">{t('integrity · a Voxt library · a readable schema', '完整性 · Voxt 资料库 · 读得了的版本')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="308" width="680" height="90" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="332" class="label">{t(`3 · TWO RENAMES · ${phase >= 4 ? '2' : '1'} of 2`, `3 · 两次改名 · ${phase >= 4 ? '2' : '1'}/2`)}</text>
            <text x="40" y="358" class="mono">voxtnew.db → voxtnew.db.before-import</text>
            {#if phase >= 4}<text x="40" y="384" class="mono">import.voxtlibrary → voxtnew.db</text>{/if}
          {/if}
          {#if phase >= 5}
            <rect x="20" y="404" width="680" height="60" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="428" class="label blue">{t('ANY FAILURE KEEPS THE CURRENT LIBRARY', '任何失败都保住现在的资料库')}</text>
            <text x="40" y="450" class="detail">{t("Voxt opens with A's library · B's old one stays beside it", 'Voxt 打开的是 A 的资料库 · B 原来的留在旁边')}</text>
            <text x={W / 2} y="522" text-anchor="middle" class="cut">{t("Mac B opens — what is still its own to do?", 'Mac B 打开了 —— 还有什么要自己来？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/datadir/library.go (finishImport); internal/datadir/datadir.go (Resolve).', '出处：internal/datadir/library.go（finishImport）；internal/datadir/datadir.go（Resolve）。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label">{t('THE DATA FOLDER, BEFORE START', '启动前的数据文件夹')}</text>
          <text x="30" y="108" class="mono">{phase >= 3 ? 'voxtnew.db.before-import' : 'voxtnew.db'}</text>
          <text x="190" y="108" class="detail">{phase >= 3 ? t("(B's old)", '（B 原来的）') : t("(B's)", '（B 的）')}</text>
          <text x="30" y="134" class="mono">{phase >= 4 ? 'voxtnew.db' : 'import.voxtlibrary'}</text>
          <text x="190" y="134" class="detail">{phase >= 4 ? t("(A's)", '（A 的）') : t("(A's, staged)", '（A 的，放好了）')}</text>
          {#if phase < 1}
            <text x="30" y="160" class="mono">import.json</text>
            <text x="150" y="160" class="detail">{t('(the marker)', '（标记）')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="15" y="224" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="248" class="label">{t('1 · PATHS, AGAIN', '1 · 再改路径')}</text>
            <text x="30" y="272" class="detail">{t("the stand-in → B's own folder", '替身 → B 自己的文件夹')}</text>
            <text x="30" y="294" class="detail">{t("the file points at B's files", '文件指向 B 的文件')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="340" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="364" class="label">{t('2 · CHECKED AGAIN', '2 · 再查一遍')}</text>
            <text x="30" y="388" class="detail">{t('integrity · library · schema', '完整性 · 资料库 · 版本')}</text>
            <text x="30" y="410" class="detail">{t('the same three checks as the import', '和导入时一样的三道检查')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="456" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="480" class="label">{t(`3 · TWO RENAMES · ${phase >= 4 ? '2' : '1'} of 2`, `3 · 两次改名 · ${phase >= 4 ? '2' : '1'}/2`)}</text>
            <text x="30" y="506" class="mono">voxtnew.db →</text>
            <text x="30" y="528" class="mono">voxtnew.db.before-import</text>
            {#if phase >= 4}<text x="30" y="550" class="mono">import.voxtlibrary → voxtnew.db</text>{/if}
          {/if}
          {#if phase >= 5}
            <rect x="15" y="572" width="270" height="80" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="596" class="label blue">{t('FAILURE KEEPS THE CURRENT ONE', '失败就保住现在的')}</text>
            <text x="30" y="620" class="detail">{t("Voxt opens with A's library;", 'Voxt 打开 A 的资料库；')}</text>
            <text x="30" y="640" class="detail">{t("B's old one stays beside it", 'B 原来的留在旁边')}</text>
            <text x={W / 2} y="676" text-anchor="middle" class="cut">{t("what is still B's own to do?", '还有什么要 B 自己来？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: library.go (finishImport); datadir.go.', '出处：library.go（finishImport）；datadir.go。')}</text>
        {/if}
      {/if}

      {#if step === 5}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('THE NEW MAC, AND THE WHOLE BOOK', '新 Mac，和整本书')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('what comes over, what each Mac does itself', '什么跟过来了，什么各机自备')}</text>
        {#if !phone}
          <rect x="20" y="66" width="330" height="170" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="40" y="90" class="label blue">{t("MAC B OPENS WITH A'S LIBRARY", 'Mac B 打开的是 A 的资料库')}</text>
          {#if phase >= 1}<text x="40" y="118" class="detail">{t('settings · history', '设置 · 历史')}</text>{/if}
          {#if phase >= 2}<text x="40" y="142" class="detail">{t('meetings · dictionary', '会议 · 词典')}</text>{/if}
          {#if phase >= 3}
            <text x="40" y="166" class="detail">{t('snippets', '片段')}</text>
            <text x="40" y="188" class="detail">{t('cards and sessions too (Ch. 19)', '卡片和会话也在（第 19 章）')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="370" y="66" width="330" height="170" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="390" y="90" class="label">{t("B'S OWN TO-DOS", 'B 自己要做的')}</text>
            <text x="390" y="118" class="detail">{t("paste the API keys into B's Keychain (Ch. 5)", '把 API key 贴进 B 的钥匙串（第 5 章）')}</text>
            <text x="390" y="142" class="detail">{t("download B's models (Ch. 11)", '下载 B 的模型（第 11 章）')}</text>
            <text x="390" y="166" class="detail">{t('recordings stay on A (Ch. 9)', '录音留在 A 上（第 9 章）')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="20" y="248" width="680" height="56" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="272" class="label">{t('NOTHING LOST', '没有东西丢失')}</text>
            <text x="40" y="294" class="detail">{t("A's library is untouched · B's old one kept as voxtnew.db.before-import", 'A 的资料库没动过 · B 原来的留作 voxtnew.db.before-import')}</text>
          {/if}
          {#if phase >= 6}
            <rect x="20" y="316" width="680" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="340" class="label">{t("THE WHOLE BOOK · ONE SENTENCE'S WORLD", '整本书 · 一句话的世界')}</text>
            <text x="40" y="368" class="detail">{t('1–6 · one dictation: hotkey → sound → text → polished → placed', '1–6 · 一次听写：快捷键 → 声音 → 文字 → 整理好 → 落进 app')}</text>
            <text x="40" y="392" class="detail">{t('7–11 · the desktop around it: delivery, dictionary, history, files, models', '7–11 · 桌面上的文字：交付、词典、历史、文件、模型')}</text>
            <text x="40" y="416" class="detail">{t('12–16 · meetings and evidence: two tracks, then check the evidence', '12–16 · 会议与证据：两条音轨，再核对证据')}</text>
            <text x="40" y="438" class="detail">{t('17–22 · beyond dictation: rewrite, snippets, cards, these moves, the counts', '17–22 · 口述之外：改写、片段、卡片、这几次搬家、计数')}</text>
            <text x={W / 2} y="486" text-anchor="middle" class="cut">{t('Ch. 1 followed one sentence from a hotkey to finished text.', '第 1 章跟着一句话，从快捷键走到文字。')}</text>
            <text x={W / 2} y="508" text-anchor="middle" class="cut">{t("One more move: an older Voxt's data (Ch. 21).", '再搬一次：上一版 Voxt 的数据（第 21 章）。')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/datadir/library.go; CHANGELOG.md (#4651).', '出处：internal/datadir/library.go；CHANGELOG.md（#4651）。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="190" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="82" class="label blue">{t("B OPENS WITH A'S LIBRARY", 'B 打开的是 A 的资料库')}</text>
          {#if phase >= 1}<text x="30" y="106" class="detail">{t('settings · history', '设置 · 历史')}</text>{/if}
          {#if phase >= 2}<text x="30" y="130" class="detail">{t('meetings · dictionary', '会议 · 词典')}</text>{/if}
          {#if phase >= 3}
            <text x="30" y="154" class="detail">{t('snippets', '片段')}</text>
            <text x="30" y="178" class="detail">{t('cards and sessions too (Ch. 19)', '卡片和会话也在（第 19 章）')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="264" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="288" class="label">{t("B'S OWN TO-DOS", 'B 自己要做的')}</text>
            <text x="30" y="312" class="detail">{t('paste the API keys into', '把 API key 贴进')}</text>
            <text x="30" y="334" class="detail">{t("B's Keychain (Ch. 5)", 'B 的钥匙串（第 5 章）')}</text>
            <text x="30" y="356" class="detail">{t("download B's models (Ch. 11)", '下载 B 的模型（第 11 章）')}</text>
            <text x="30" y="378" class="detail">{t('recordings stay on A (Ch. 9)', '录音留在 A 上（第 9 章）')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="15" y="430" width="270" height="90" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="454" class="label">{t('NOTHING LOST', '没有东西丢失')}</text>
            <text x="30" y="478" class="detail">{t("A's library is untouched · B's old", 'A 的资料库没动过 · B 原来的')}</text>
            <text x="30" y="500" class="detail">{t('one kept as voxtnew.db.before-import', '留作 voxtnew.db.before-import')}</text>
          {/if}
          {#if phase >= 6}
            <rect x="15" y="536" width="270" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="560" class="label">{t('THE WHOLE BOOK', '整本书')}</text>
            <text x="30" y="584" class="detail">{t('1–6 · one dictation', '1–6 · 一次听写')}</text>
            <text x="30" y="606" class="detail">{t('7–11 · the desktop around it', '7–11 · 桌面上的文字')}</text>
            <text x="30" y="628" class="detail">{t('12–16 · meetings and evidence', '12–16 · 会议与证据')}</text>
            <text x="30" y="650" class="detail">{t('17–22 · beyond dictation:', '17–22 · 口述之外：')}</text>
            <text x="30" y="672" class="detail">{t('rewrite, snippets, cards, moves, counts', '改写、片段、卡片、搬家、计数')}</text>
            <text x={W / 2} y="758" text-anchor="middle" class="cut">{t('Ch. 1: one sentence, hotkey → text.', '第 1 章：一句话，快捷键 → 文字。')}</text>
            <text x={W / 2} y="782" text-anchor="middle" class="cut">{t("An older Voxt's data moves in too.", '上一版 Voxt 的数据也能搬进来。')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: library.go; CHANGELOG.md.', '出处：library.go；CHANGELOG.md。')}</text>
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
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .motion-focus { pointer-events: none; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
  }
</style>
