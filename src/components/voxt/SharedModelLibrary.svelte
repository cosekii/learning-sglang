<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_FAMILY_CAP_PCT,
    VOXT_FAMILY_PHYSICAL_GB,
    VOXT_FAMILY_CAP_GB,
    VOXT_FAMILY_SISTER_LOADED_GB,
    VOXT_FAMILY_BUDGET_GB,
    VOXT_FAMILY_OWN_LOADED_GB,
    VOXT_FAMILY_WANT_GB,
    VOXT_FAMILY_BEFORE_GB,
    VOXT_FAMILY_SHORT_GB,
    VOXT_FAMILY_OWN_IDLE_GB,
    VOXT_FAMILY_AFTER_GB,
    VOXT_FAMILY_IDLE_UNLOAD_S,
    VOXT_FAMILY_ASK_WAIT_S,
    VOXT_FAMILY_PASTE_WAIT_MS,
    VOXT_FAMILY_MODEL_COMMIT,
    VOXT_FAMILY_MODEL_NAME,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const gb = (n: number, digits = 2) => n.toFixed(digits);

  const steps = [{
    caption: 'At start Voxt reads settings.json. If models.root is unset, it gathers other apps’ models, then writes that path.',
    captionZh: '启动时 Voxt 打开 ActNow 文件夹，读 settings.json。没设 models.root 时，它把别的应用的模型收进 SGLang Omni/models，再写入路径。',
  }, {
    caption: 'A claim is a note that says "I use this model". The second app sees the same model and writes its note without downloading.',
    captionZh: '认领条是一张小纸条，写着「我要用这个模型」。另一个应用看到同一个模型，写下自己的纸条，不用下载。',
  }, {
    caption: 'Gather writes models.root after its checks pass. Five inputs end differently: one blocks the write, four still write it.',
    captionZh: '检查通过后 Gather 才写 models.root。五种输入结局不同：一种不写，四种照写。',
  }, {
    caption: 'Deleting for every app drops our claim and deletes the files, even in use. It then writes a delete note the other app reads later.',
    captionZh: '所有应用一起删时，先去掉 Voxt 的认领，别人还用也删文件。然后写一张删除条，别的应用下次读到再去掉认领。',
  }, {
    caption: 'An app may use 60% of the Mac memory, minus what other apps hold. If it is short, it drops its own unused models first.',
    captionZh: '一个应用最多用 Mac 内存的 60%，再减去别的应用占的。还不够时，先卸掉自己没在用的模型。',
  }, {
    caption: 'Each app marks "pasting"; the other waits at most 500 ms, then pastes anyway. How does a script read the history?',
    captionZh: '一个应用标「正在粘贴」；另一个最多等 500 毫秒，然后照样粘。脚本怎样读历史？',
  }];

  const ariaLabels = [{
    en: 'At each start Voxt opens the shared ActNow folder (creating it if missing) and reads settings.json. If models.root is not set, Voxt uses this shared setting, and the folder format is supported (not newer), Voxt runs Gather: sister models in a folder on the same disk are hard-linked into Voxt’s own model folder, ~/Library/Application Support/SGLang Omni/models, which is another name for the same files with no new copy (0 bytes downloaded); then models.root is written with that folder. A path already set, a newer folder format, or Voxt keeping its own setting skips Gather. Once models.root names the folder, apps using this setting share it: one 2.47 GB copy is stored; two 2.47 GB copies would total 4.94 GB.',
    zh: '每次启动，Voxt 打开共享的 ActNow 文件夹（没有就创建）并读 settings.json。没设 models.root、Voxt 用这个共享设置、且文件夹格式受支持（不是更新版）时，它运行 Gather：同一块盘上别的应用文件夹里的模型用硬链接带进 Voxt 自己的模型文件夹 ~/Library/Application Support/SGLang Omni/models，只是同一个文件的另一个名字，不占第二份（下载 0 字节）；然后把 models.root 写成这个文件夹。已经设了路径、文件夹格式更新、或 Voxt 用自己的设置，都会跳过 Gather。models.root 指向这个文件夹后，用这个共享设置的应用共用它：存一份 2.47 GB；两份各 2.47 GB，共 4.94 GB。',
  }, {
    en: `The model folder already holds snapshot ${VOXT_FAMILY_MODEL_COMMIT}, 2.47 GB. The claims folder has the sister app note. Voxt checks the same repository and commit, finds it on disk, and downloads 0 bytes; its card says the sister app installed it. After "use directly", Voxt writes its own claim with origin reused. Removing Voxt claim leaves the sister claim and the files.`,
    zh: `模型文件夹里已经有快照 ${VOXT_FAMILY_MODEL_COMMIT}，2.47 GB。认领文件夹里有一张同系列应用的纸条。Voxt 核对同一个仓库和版本，发现磁盘上已经有，下载 0 字节，卡片写「由同系列应用安装」。点「直接使用」后，Voxt 写下自己的认领，来源是复用。去掉 Voxt 的认领后，同系列应用的认领和文件都还在。`,
  }, {
    en: 'Gather writes models.root in four cases and skips the write in one. A: a sister claim’s model is in a folder on the same disk, so a hard link brings it into Voxt’s folder and models.root is written. B: a sister claim has no installed files in any source folder, so nothing comes over and models.root is still written. C: the files are in a sister source folder but cannot be brought over (busy or an error), so the check fails, models.root is not written, and the next start retries. D: no other app claims a model, so the import and missing check are skipped and models.root is still written. E: the sister’s files are on another disk, so that library is skipped and models.root is still written.',
    zh: 'Gather 在四种情况下写 models.root，一种情况不写。A：同系列认领的模型在同一块盘的某个文件夹里，硬链接把它带进 Voxt 的文件夹，写 models.root。B：同系列认领了，但哪个来源文件夹都没有装好的文件，没东西可带，照样写 models.root。C：文件在同系列的来源文件夹里，但带不过来（忙或出错），检查失败，不写 models.root，下次启动再试。D：别的应用没有认领任何模型，跳过导入和缺失检查，照样写 models.root。E：同系列的文件在另一块盘，跳过那个库，照样写 models.root。',
  }, {
    en: 'One model with two claims. The left card is This App: Voxt drops its claim, the sister claim keeps the files, and nothing is deleted. The right card is All Apps, in order: Voxt drops its claim, the files are deleted even while the sister claims them, a delete note goes into models/removed.json, and the sister app reads it later and drops its claim. If the sister app is downloading the model and holds its repo lock, the delete fails at once with BusyError; the claim is restored and the files are unchanged.',
    zh: '一个模型，两张认领。左边是只删本应用：Voxt 去掉认领，同系列还要，文件留着，什么都没删。右边是所有应用一起删，按顺序来：Voxt 去掉认领，别人还认领也删文件，往 models/removed.json 写一张删除条，同系列应用下次读到再去掉自己的认领。如果同系列应用正在下载、占着仓库锁，删除马上失败，报 BusyError；认领恢复，文件不变。',
  }, {
    en: 'A Mac with 16 GB of memory. The family cap is 60% of it, 9.6 GB. The sister app already holds 2.5 GB, so Voxt budget is 7.1 GB. Voxt holds 5.0 GB and wants a 2.47 GB model: 5.00 + 2.47 = 7.47, which is 0.37 GB past the budget. Voxt drops its own idle model of 1.2 GB first, bringing the total to 6.27 GB, under the budget. If it were still short, it would ask the other app, wait 1 second, and load anyway.',
    zh: '一台 16 GB 内存的 Mac。小队上限是它的 60%，9.6 GB。同系列应用已经占了 2.5 GB，所以 Voxt 的上限是 7.1 GB。Voxt 自己占着 5.0 GB，还想装一个 2.47 GB 的模型：5.00 + 2.47 = 7.47，比上限多 0.37 GB。Voxt 先卸掉自己闲着的一个 1.2 GB 模型，总数变成 6.27 GB，低于上限。如果还不够，它会去问别的应用，等 1 秒，然后照样加载。',
  }, {
    en: 'Two runtime files, one per app. The sister app is pasting, so its pasting flag is true; Voxt waits up to 500 ms. If the sister clears the flag, Voxt sets its own flag, writes the clipboard, sends Command-V, restores the clipboard, and clears the flag. If the 500 ms runs out first, Voxt pastes anyway while the sister flag may still be true, so the two pastes can overlap.',
    zh: '两份运行时文件，每个应用一份。同系列应用正在粘贴，它的 pasting 是 true；Voxt 最多等 500 毫秒。同系列先清掉标记时，Voxt 打开自己的标记，写剪贴板、发 Command-V、恢复剪贴板，再清掉标记。如果 500 毫秒先用完，Voxt 照样粘贴，而同系列的标记可能还是 true，两次粘贴就可能重叠。',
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
  const H = $derived((phone ? [246, 660, 224, 660, 700, 640] : [530, 540, 530, 560, 560, 520])[step]);

  const PHASE_COUNTS = [5, 5, 6, 5, 5, 5];

  const SCENARIOS = [
    { id: 'A', phase: 1, outcome: 'write',
      head: ['A · INSTALLED IN SISTER’S FOLDER', 'A · 文件在同系列文件夹里'],
      headPhone: ['A · claim + files in sister’s folder', 'A · 认领 + 文件在同系列文件夹'],
      input: ['sister claims it; her folder has the files', '同系列认领了它，她的文件夹里有文件'],
      out: ['→ hard link brings it over → WRITE models.root', '→ 硬链接带过来 → 写 models.root'],
      outPhone: ['→ hard link → WRITE', '→ 硬链接 → 写'] },
    { id: 'B', phase: 2, outcome: 'write',
      head: ['B · CLAIMED, BUT NO FOLDER HAS THE FILES', 'B · 认领了，但哪个文件夹都没有文件'],
      headPhone: ['B · claim, but no folder has files', 'B · 认领了，哪里都没有文件'],
      input: ['sister claims it; no source folder has the files', '同系列认领了它，但哪个来源文件夹都没有文件'],
      out: ['→ nothing to bring → WRITE models.root', '→ 没东西可带 → 写 models.root'],
      outPhone: ['→ nothing to bring → WRITE', '→ 没东西可带 → 写'] },
    { id: 'C', phase: 3, outcome: 'no-write',
      head: ['C · FILES CAN’T COME OVER (busy / error)', 'C · 文件带不过来（忙／出错）'],
      headPhone: ['C · files can’t come over (busy/error)', 'C · 文件带不过来（忙／出错）'],
      input: ['files are in her folder, but cannot be brought', '文件在她文件夹里，但带不过来'],
      out: ['→ check fails → NO write · next start retries', '→ 检查失败 → 不写 · 下次启动再试'],
      outPhone: ['→ NO write · next start retries', '→ 不写 · 下次启动再试'] },
    { id: 'D', phase: 4, outcome: 'write',
      head: ['D · NO OTHER APP CLAIMS A MODEL', 'D · 别的应用都没有认领'],
      headPhone: ['D · no other app claims a model', 'D · 没有别的应用认领'],
      input: ['no sister claim at all', '同系列没有认领任何模型'],
      out: ['→ skip import + check → WRITE models.root', '→ 跳过导入和检查 → 写 models.root'],
      outPhone: ['→ skip import/check → WRITE', '→ 跳过导入和检查 → 写'] },
    { id: 'E', phase: 5, outcome: 'write',
      head: ['E · SISTER’S FILES ARE ON ANOTHER DISK', 'E · 同系列的文件在另一块盘'],
      headPhone: ['E · sister’s files on another disk', 'E · 文件在另一块盘'],
      input: ['sister claims it; her files are off this disk', '同系列认领了它，文件不在这块盘'],
      out: ['→ skipped, not missing → WRITE models.root', '→ 跳过，不算缺失 → 写 models.root'],
      outPhone: ['→ skipped, not missing → WRITE', '→ 跳过，不算缺失 → 写'] },
  ];
  const scT = (pair: string[], zh: boolean) => (zh ? pair[1] : pair[0]);
  const PHASE_MS = 1000;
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

  // Memory bar, in SVG pixels. 16 GB across 680 px.
  const BAR_X = 20, BAR_W = 680;
  const pxPerGb = BAR_W / VOXT_FAMILY_PHYSICAL_GB;
  const phoneBarW = 270;
  const phonePxPerGb = phoneBarW / VOXT_FAMILY_PHYSICAL_GB;
  const capX = BAR_X + VOXT_FAMILY_CAP_GB * pxPerGb;
  const phoneCapX = 15 + VOXT_FAMILY_CAP_GB * phonePxPerGb;
  const sisterW = VOXT_FAMILY_SISTER_LOADED_GB * pxPerGb;
  const ownW = VOXT_FAMILY_OWN_LOADED_GB * pxPerGb;
  const idleW = VOXT_FAMILY_OWN_IDLE_GB * pxPerGb;
  const wantW = VOXT_FAMILY_WANT_GB * pxPerGb;
  const voxtNowW = $derived(phase >= 3 ? ownW - idleW : ownW);
  const wantX = $derived(BAR_X + sisterW + voxtNowW);
  const pasteStage = $derived(phase === 0 ? 'sister-pasting' : phase === 1 ? 'sister-done' : phase < 4 ? 'voxt-pasting' : 'both-done');
  const sisterPast = $derived(phase >= 1);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 14 : 30} text-anchor="middle" class="title">{t('ONE MODEL FOLDER, TWO APPS', '一个模型文件夹，两个应用')}</text>
        <text x={W / 2} y={phone ? 28 : 52} text-anchor="middle" class="subtitle">{t('2.47 GB once; two 2.47 GB copies total 4.94 GB', '存一份 2.47 GB；两份各 2.47 GB，共 4.94 GB')}</text>
        {#if phone}
          <rect data-part="family" x="10" y="33" width="280" height="45" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="18" y="46" class="mono">~/Library/Application Support/ActNow/</text>
          <text x="14" y="60" class="detail">{t('settings.json · models.root = model folder', 'settings.json · models.root = 模型文件夹')}</text>
          {#if phase < 3}
            <text x="18" y="74" class="detail" data-root="unset">{t('models.root: not set', 'models.root：没设')}</text>
          {:else}
            <text x="10" y="74" class="cut" data-root="set">{t('models.root = SGLang Omni/models', 'models.root = SGLang Omni/models')}</text>
          {/if}
          <text x="12" y="89" class="detail">{t('AT STARTUP: open shared folder · read settings.json', '每次启动：打开共享文件夹 · 读 settings.json')}</text>
          {#if phase >= 1}
            <text x="12" y="103" class="detail">{t('not set ✓ · uses shared setting ✓', '没设 ✓ · 用共享设置 ✓')}</text>
            <text x="12" y="117" class="detail muted">{t('folder format OK ✓ · skip: path/newer/own', '格式支持 ✓ · 跳过：已设／更新／用自己的')}</text>
          {/if}
          {#if phase >= 2}
            <text x="12" y="131" class="detail cut">{t('Gather = bring sister’s model over', 'Gather = 把同系列的模型带过来')}</text>
            <text x="12" y="145" class="detail">{t('hard link = same file, 0 B', '硬链接 = 同一个文件，0 字节')}</text>
          {/if}
          {#if phase >= 3}
            <text x="12" y="159" class="cut">{t('all came over ✓ → write root', '全过来了 ✓ → 写 root')}</text>
          {/if}
          {#if phase >= 2}
            <rect data-part="library" x="10" y="166" width="280" height="62" rx="8" fill="var(--bg)" stroke="var(--gen)" />
            <text x="18" y="178" class="mono">~/Library/Application Support/</text>
            <text x="18" y="192" class="mono">SGLang Omni/models/</text>
            <text x="14" y="206" class="detail">{t('sister’s model (2.47 GB)', '同系列的模型（2.47 GB）')}</text>
            {#if phase >= 4}
              <text x="14" y="220" class="cut">{t('using this setting → this folder', '用这个共享设置 → 同一文件夹')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 6} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.19/3.27 · 2.47 GB: Ch.11 Step 3', '出处：behavior.md §3.19/3.27 · 2.47 GB：第 11 章第 3 步')}</text>
        {:else}
          <rect data-part="apps" x="20" y="74" width="230" height="160" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="100" class="label">{t('YOUR MAC', '你的 MAC')}</text>
          <rect x="34" y="112" width="200" height="52" rx="8" fill="var(--bg)" stroke="var(--accent)" />
          <text x="48" y="134" class="label">VOXT</text>
          <text x="48" y="152" class="detail muted">{t('wants the speech model', '要用语音模型')}</text>
          <rect x="34" y="172" width="200" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="194" class="label">SISTER APP</text>
          <text x="48" y="212" class="detail muted">{t('wants the same model', '也要同一个')}</text>
          <rect data-part="startup" x="20" y="252" width="230" height="218" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="276" class="label">{t('AT STARTUP', '每次启动时')}</text>
          <text x="36" y="302" class="detail">{t('open shared folder · read settings.json', '打开共享文件夹 · 读 settings.json')}</text>
          {#if phase >= 1}
            <text x="36" y="326" class="detail">{t('models.root not set ✓', '没设 models.root ✓')}</text>
            <text x="36" y="344" class="detail">{t('Voxt uses shared setting ✓', 'Voxt 用共享设置 ✓')}</text>
            <text x="36" y="362" class="detail">{t('folder format OK ✓', '文件夹格式支持 ✓')}</text>
            <text x="36" y="380" class="detail muted">{t('skip: path set · newer folder', '跳过：已设路径 · 更新格式')}</text>
            <text x="36" y="398" class="detail muted">{t('· Voxt keeps own setting', '· Voxt 用自己的设置')}</text>
          {/if}
          {#if phase >= 2}
            <text x="36" y="422" class="detail cut">{t('Gather = bring models over', 'Gather = 把模型带过来')}</text>
            <text x="36" y="442" class="detail">{t('hard link = same file, 0 B', '硬链接 = 同一个文件，0 字节')}</text>
          {/if}
          {#if phase >= 3}
            <text x="36" y="460" class="cut">{t('all came over ✓ → write root', '全过来了 ✓ → 写 root')}</text>
          {/if}
          <rect data-part="family" x="300" y="74" width="400" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="316" y="98" class="label">{t('SHARED FOLDER · ActNow', '共享文件夹 · ActNow')}</text>
          <text x="316" y="122" class="mono">~/Library/Application Support/ActNow/</text>
          <text x="316" y="148" class="detail">{t('settings.json = shared settings', 'settings.json = 共享设置')}</text>
          <text x="316" y="172" class="detail">{t('models.root = which folder holds models', 'models.root = 哪个文件夹放模型')}</text>
          {#if phase < 3}
            <text x="316" y="202" class="detail" data-root="unset">{t('models.root: not set', 'models.root：没设')}</text>
          {:else}
            <text x="316" y="202" class="cut" data-root="set">{t('models.root =', 'models.root =')}</text>
            <text x="316" y="226" class="mono">~/Library/Application Support/SGLang Omni/models</text>
          {/if}
          {#if phase >= 2}
            <rect data-part="library" x="300" y="270" width="400" height="200" rx="10" fill="var(--bg)" stroke="var(--gen)" />
            <text x="316" y="294" class="label">{t('VOXT’S MODEL FOLDER', 'VOXT 的模型文件夹')}</text>
            <text x="316" y="320" class="mono">~/Library/Application Support/SGLang Omni/models/</text>
            <text x="316" y="346" class="detail">{t('sister’s model (2.47 GB)', '同系列的模型（2.47 GB）')}</text>
            <text x="316" y="370" class="detail">{t('hard link = another name for the same file · 0 B', '硬链接 = 同一个文件的另一个名字 · 0 字节')}</text>
            {#if phase >= 4}
              <text x="316" y="400" class="cut">{t('apps using this setting → this folder', '用这个共享设置的应用 → 这个文件夹')}</text>
              <text x="316" y="426" class="detail">{t('one 2.47 GB copy; two 2.47 GB copies total 4.94 GB', '一份 2.47 GB；两份各 2.47 GB，共 4.94 GB')}</text>
            {/if}
          {/if}
          {#if phase >= 4}
            <line x1="234" y1="138" x2="300" y2="380" stroke="var(--accent)" stroke-width="2" />
            <line x1="234" y1="198" x2="300" y2="380" stroke="var(--accent)" stroke-width="2" />
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.19, §3.27; architecture.md:345-346 · 2.47 GB is Ch. 11 Step 3', '出处：behavior.md §3.19、§3.27；architecture.md:345-346 · 2.47 GB 来自第 11 章第 3 步')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('A CLAIM SAYS I USE THIS', '认领条说「我要用」')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('the files are on disk; a claim says who wants them', '文件已在磁盘上；认领条说谁要用')}</text>
        {#if phone}
          <rect x="15" y="66" width="270" height="140" rx="9" fill="var(--bg)" stroke="var(--gen)" />
          <text x="28" y="90" class="label">{t('THE MODEL FOLDER', '模型文件夹')}</text>
          <text x="28" y="116" class="detail">models--&lt;owner&gt;--&lt;name&gt;/</text>
          <text x="28" y="140" class="detail">snapshots/{VOXT_FAMILY_MODEL_COMMIT}/</text>
          <text x="28" y="164" class="cut">{t(`on disk · ${gb(VOXT_FAMILY_WANT_GB)} GB`, `在磁盘上 · ${gb(VOXT_FAMILY_WANT_GB)} GB`)}</text>
          <text x="28" y="188" class="detail muted">{t('downloaded once', '只下过一次')}</text>
          <rect x="15" y="220" width="270" height="120" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="244" class="label">{t('models/claims/', 'models/claims/')}</text>
          <g data-claim="sister" data-state="claimed">
            <text x="28" y="272" class="detail">sister.json ✓</text>
            <text x="126" y="272" class="detail muted">{t('I use it', '我要用')}</text>
          </g>
          {#if phase >= 3}
            <g data-claim="voxt" data-state={phase >= 4 ? 'gone' : 'claimed'}>
              <text x="28" y="300" class="detail" class:muted={phase < 4}>voxt.json {phase < 4 ? '✓' : '—'}</text>
              <text x="126" y="300" class="detail muted">{phase < 4 ? t('I use it too', '我也要用') : t('claim removed', '认领已去掉')}</text>
            </g>
          {/if}
          {#if phase >= 4}
            <text x="28" y="324" class="cut">{t('sister claim keeps the files', '同系列的认领留下文件')}</text>
          {/if}
          <text x="28" y="386" class="label">{t('WHAT VOX DOES', 'VOXT 做什么')}</text>
          {#if phase >= 1}
            <text x="28" y="412" class="detail">{t(`check repo@commit → found ${VOXT_FAMILY_MODEL_COMMIT}`, `查仓库和版本 → 找到 ${VOXT_FAMILY_MODEL_COMMIT}`)}</text>
          {/if}
          {#if phase >= 2}
            <text x="28" y="436" class="cut">{t('download 0 B', '下载 0 字节')}</text>
            <text x="28" y="460" class="detail">{t('card: installed by sister app', '卡片：由同系列应用安装')}</text>
          {/if}
          {#if phase >= 3 && phase < 4}
            <text x="28" y="484" class="detail">{t('use directly → voxt claim written (reused)', '直接使用 → 写 voxt 认领（复用）')}</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="484" class="detail">{t('remove voxt claim → files stay', '去掉 voxt 认领 → 文件留着')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.1, §3.19', '出处：behavior.md §3.1、§3.19')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('manager.go:57-78 · claims.go:25-62,262-283', 'manager.go:57-78 · claims.go:25-62,262-283')}</text>
        {:else}
          <rect x="20" y="80" width="320" height="160" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="36" y="106" class="label">{t('THE MODEL FOLDER', '模型文件夹')}</text>
          <text x="36" y="132" class="detail">models--&lt;owner&gt;--&lt;name&gt;/</text>
          <text x="36" y="156" class="detail">snapshots/{VOXT_FAMILY_MODEL_COMMIT}/</text>
          <text x="36" y="184" class="cut">{t(`on disk · ${gb(VOXT_FAMILY_WANT_GB)} GB · downloaded once`, `在磁盘上 · ${gb(VOXT_FAMILY_WANT_GB)} GB · 只下过一次`)}</text>
          <text x="36" y="212" class="detail muted">{t('byte-for-byte a real snapshot', '就是一份真的快照')}</text>
          <rect x="20" y="262" width="320" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="288" class="label">{t('models/claims/', 'models/claims/')}</text>
          <g data-claim="sister" data-state="claimed">
            <text x="36" y="318" class="detail">sister.json ✓</text>
            <text x="150" y="318" class="detail muted">{t('I use it', '我要用')}</text>
          </g>
          <text x="36" y="344" class="detail muted">{t('written when the sister app installed it', '同系列应用安装时写的')}</text>
          {#if phase >= 3}
            <g data-claim="voxt" data-state={phase >= 4 ? 'gone' : 'claimed'}>
              <rect x="30" y="362" width="300" height="52" rx="8" fill={phase >= 4 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 4 ? 'var(--line)' : 'var(--accent)'} />
              <text x="46" y="384" class="detail">voxt.json {phase < 4 ? '✓' : '—'}</text>
              <text x="46" y="404" class="detail muted">{phase < 4 ? t('I use it too · origin reused', '我也要用 · 来源是复用') : t('claim removed', '认领已去掉')}</text>
            </g>
          {/if}
          {#if phase >= 4}
            <text x="36" y="432" class="cut">{t('sister claim keeps the files', '同系列的认领留下文件')}</text>
          {/if}
          <rect x="380" y="80" width="320" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="396" y="106" class="label">{t('WHAT VOX DOES', 'VOXT 做什么')}</text>
          {#if phase >= 1}
            <text x="396" y="136" class="detail">{t('check repo@commit', '查仓库和版本')}</text>
            <text x="396" y="160" class="cut">{t(`→ found ${VOXT_FAMILY_MODEL_COMMIT} on disk`, `→ 磁盘上找到 ${VOXT_FAMILY_MODEL_COMMIT}`)}</text>
          {/if}
          {#if phase >= 2}
            <text x="396" y="192" class="cut">{t('download 0 B', '下载 0 字节')}</text>
            <text x="396" y="216" class="detail">{t('card: installed by the sister app', '卡片：由同系列应用安装')}</text>
          {/if}
          {#if phase >= 3 && phase < 4}
            <text x="396" y="244" class="detail">{t('"use directly" writes voxt claim', '「直接使用」写 voxt 认领')}</text>
          {/if}
          {#if phase >= 4}
            <text x="396" y="244" class="detail">{t('remove voxt claim → files stay', '去掉 voxt 认领 → 文件留着')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.1, §3.19 · manager.go:57-78 · claims.go:25-62,262-283', '出处：behavior.md §3.1、§3.19 · manager.go:57-78 · claims.go:25-62,262-283')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 14 : 30} text-anchor="middle" class="title">{t('WHEN GATHER WRITES models.root', 'Gather 什么时候写 models.root')}</text>
        <text x={W / 2} y={phone ? 28 : 52} text-anchor="middle" class="subtitle">{t('five inputs · different ends', '五种输入 · 不同结局')}</text>
        {#if phone}
          {#each SCENARIOS as sc, i}
            <g data-scenario={sc.id} data-outcome={sc.outcome}>
              <text x="12" y={46 + i * 30} class="label">{scT(sc.headPhone, $lang === 'zh')}</text>
              {#if phase >= sc.phase}
                <text x="12" y={60 + i * 30} class={sc.outcome === 'write' ? 'detail cut' : 'detail eos'}>{scT(sc.outPhone, $lang === 'zh')}</text>
              {/if}
            </g>
          {/each}
          <text x={W / 2} y="202" text-anchor="middle" class="detail muted">{t('blue = WRITE models.root · red = NO write', '蓝 = 写 models.root · 红 = 不写')}</text>
          <text x={W / 2} y={H - 6} text-anchor="middle" class="footnote">{t('Source: claims.go:175-190,230-240 · import.go:228-237', '出处：claims.go:175-190,230-240 · import.go:228-237')}</text>
        {:else}
          {#each SCENARIOS as sc, i}
            <g data-scenario={sc.id} data-outcome={sc.outcome}>
              <rect x="20" y={76 + i * 70} width="680" height="62" rx="10" fill="var(--bg)" stroke="var(--line)" />
              <text x="34" y={96 + i * 70} class="label">{scT(sc.head, $lang === 'zh')}</text>
              <text x="34" y={118 + i * 70} class="detail muted">{scT(sc.input, $lang === 'zh')}</text>
              {#if phase >= sc.phase}
                <text x="370" y={118 + i * 70} class={sc.outcome === 'write' ? 'detail cut' : 'detail eos'}>{scT(sc.out, $lang === 'zh')}</text>
              {/if}
            </g>
          {/each}
          <text x={W / 2} y="450" text-anchor="middle" class="detail muted">{t('blue = WRITE models.root · red = NO write', '蓝 = 写 models.root · 红 = 不写')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: claims.go:175-190,230-240 · import.go:228-237', '出处：claims.go:175-190,230-240 · import.go:228-237')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHO GETS TO DELETE IT', '谁说了算')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('remove my claim, or delete for every app', '只去掉我的认领，或者所有应用一起删')}</text>
        {#if phone}
          <rect data-start="both" x="15" y="64" width="270" height="70" rx="9" fill="var(--bg)" stroke="var(--gen)" />
          <text x="28" y="88" class="label">{t('START · both claims', '开始 · 两张认领')}</text>
          <text x="28" y="110" class="detail">{t('voxt ✓ · sister ✓', 'voxt ✓ · 同系列 ✓')}</text>
          <text x="28" y="128" class="detail muted">{t(`files ${gb(VOXT_FAMILY_WANT_GB)} GB`, `文件 ${gb(VOXT_FAMILY_WANT_GB)} GB`)}</text>
          <rect data-path="thisapp" data-this-claim={phase >= 1 ? 'none' : 'claimed'} data-this-files="there" x="15" y="148" width="270" height="178" rx="9" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="172" class="label">{t('THIS APP · KEEP THE FILES', '只删本应用 · 文件留着')}</text>
          {#if phase >= 1}
            <text x="28" y="198" class="detail">{t('1 drop the voxt claim', '1 去掉 voxt 认领')}</text>
            <text x="28" y="222" class="detail">{t('on this path: voxt — · sister ✓', '这条路：voxt — · 同系列 ✓')}</text>
            <text x="28" y="250" class="cut">{t('2 sister still claims', '2 同系列还要')}</text>
            <text x="28" y="274" class="cut">{t('files stay · nothing deleted', '文件留着 · 什么都没删')}</text>
          {/if}
          <rect data-path="allapps" data-all-claim={phase >= 2 ? 'none' : 'claimed'} data-all-files={phase >= 3 ? 'gone' : 'there'} data-all-note={phase >= 3 ? 'written' : 'none'} data-all-sister={phase >= 4 ? 'dropped' : 'claimed'} x="15" y="338" width="270" height="196" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="28" y="362" class="label">{t('ALL APPS · DELETE THE FILES', '所有应用一起删 · 删文件')}</text>
          {#if phase >= 2}
            <text x="28" y="388" class="detail">{t('1 drop the voxt claim', '1 去掉 voxt 认领')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="414" class="cut">{t('2 delete files, even in use', '2 别人还用也删文件')}</text>
            <text x="28" y="438" class="detail">{t('3 write a delete note', '3 写一张删除条')}</text>
            <text x="28" y="460" class="mono">models/removed.json</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="486" class="detail">{t('4 sister reads it later, drops its claim', '4 同系列以后读到，再去掉认领')}</text>
            <text x="28" y="510" class="detail muted">{t('card: download again', '卡片：重新下载')}</text>
          {/if}
          {#if phase >= 1}
            <text x={W / 2} y="552" text-anchor="middle" class="detail eos">{t('sister downloading? BusyError · claim restored', '同系列正在下载？BusyError · 认领恢复')}</text>
            <text x={W / 2} y="570" text-anchor="middle" class="detail eos">{t('files unchanged', '文件不变')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.3, §3.21, §3.24', '出处：behavior.md §3.3、§3.21、§3.24')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('claims.go:25-55; manager.go:197-211', 'claims.go:25-55；manager.go:197-211')}</text>
        {:else}
          <rect data-start="both" x="20" y="70" width="680" height="58" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="36" y="94" class="label">{t('START · both claims', '开始 · 两张认领')}</text>
          <text x="36" y="118" class="detail">{t(`voxt ✓ · sister ✓ · files ${gb(VOXT_FAMILY_WANT_GB)} GB`, `voxt ✓ · 同系列 ✓ · 文件 ${gb(VOXT_FAMILY_WANT_GB)} GB`)}</text>
          <rect data-path="thisapp" data-this-claim={phase >= 1 ? 'none' : 'claimed'} data-this-files="there" x="20" y="146" width="330" height="214" rx="10" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="36" y="172" class="label">{t('THIS APP · KEEP THE FILES', '只删本应用 · 文件留着')}</text>
          {#if phase >= 1}
            <text x="36" y="200" class="detail">{t('1 drop the voxt claim', '1 去掉 voxt 认领')}</text>
            <text x="36" y="226" class="detail">{t('on this path: voxt — · sister ✓', '这条路：voxt — · 同系列 ✓')}</text>
            <text x="36" y="258" class="cut">{t('2 sister still claims', '2 同系列还要')}</text>
            <text x="36" y="286" class="cut">{t('files stay · nothing deleted', '文件留着 · 什么都没删')}</text>
            <text x="36" y="314" class="detail muted">{t('the folder is unchanged', '文件夹没变')}</text>
          {/if}
          <rect data-path="allapps" data-all-claim={phase >= 2 ? 'none' : 'claimed'} data-all-files={phase >= 3 ? 'gone' : 'there'} data-all-note={phase >= 3 ? 'written' : 'none'} data-all-sister={phase >= 4 ? 'dropped' : 'claimed'} x="370" y="146" width="330" height="214" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="386" y="172" class="label">{t('ALL APPS · DELETE THE FILES', '所有应用一起删 · 删文件')}</text>
          {#if phase >= 2}
            <text x="386" y="200" class="detail">{t('1 drop the voxt claim', '1 去掉 voxt 认领')}</text>
          {/if}
          {#if phase >= 3}
            <text x="386" y="228" class="cut">{t('2 delete files, even in use', '2 别人还用也删文件')}</text>
            <text x="386" y="256" class="detail">{t('3 write a delete note', '3 写一张删除条')}</text>
            <text x="386" y="280" class="mono">models/removed.json</text>
          {/if}
          {#if phase >= 4}
            <text x="386" y="310" class="detail">{t('4 sister reads it later, drops its claim', '4 同系列以后读到，再去掉认领')}</text>
            <text x="386" y="336" class="detail muted">{t('card: download again', '卡片：重新下载')}</text>
          {/if}
          {#if phase >= 1}
            <text x="36" y="390" class="detail eos">{t('sister downloading, holding the repo lock? → BusyError; claim restored, files unchanged', '同系列正在下载、占着仓库锁？→ BusyError；认领恢复，文件不变')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.3, §3.21, §3.24 · claims.go:25-55 · manager.go:197-211', '出处：behavior.md §3.3、§3.21、§3.24 · claims.go:25-55 · manager.go:197-211')}</text>
        {/if}
      {:else if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('MAKE ROOM BEFORE LOADING', '装之前先腾地方')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t(`budget = ${VOXT_FAMILY_CAP_PCT}% of ${VOXT_FAMILY_PHYSICAL_GB} GB − the other app`, `上限 = ${VOXT_FAMILY_PHYSICAL_GB} GB 的 ${VOXT_FAMILY_CAP_PCT}%，减去别的应用`)}</text>
        {#if phone}
          <text x="15" y="82" class="detail">{t(`RAM ${VOXT_FAMILY_PHYSICAL_GB} GB · cap ${gb(VOXT_FAMILY_CAP_GB, 1)} GB`, `内存 ${VOXT_FAMILY_PHYSICAL_GB} GB · 上限 ${gb(VOXT_FAMILY_CAP_GB, 1)} GB`)}</text>
          <rect x="15" y="94" width={phoneBarW} height="26" rx="6" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect data-seg="sister" x="15" y="94" width={Math.round(VOXT_FAMILY_SISTER_LOADED_GB * phonePxPerGb)} height="26" fill="var(--gen)" />
          <rect data-seg="voxt" x={15 + Math.round(VOXT_FAMILY_SISTER_LOADED_GB * phonePxPerGb)} y="94" width={Math.round((phase >= 3 ? VOXT_FAMILY_OWN_LOADED_GB - VOXT_FAMILY_OWN_IDLE_GB : VOXT_FAMILY_OWN_LOADED_GB) * phonePxPerGb)} height="26" fill="var(--accent)" />
          <rect data-seg="want" x={15 + Math.round((VOXT_FAMILY_SISTER_LOADED_GB + (phase >= 3 ? VOXT_FAMILY_OWN_LOADED_GB - VOXT_FAMILY_OWN_IDLE_GB : VOXT_FAMILY_OWN_LOADED_GB)) * phonePxPerGb)} y="94" width={Math.round(VOXT_FAMILY_WANT_GB * phonePxPerGb)} height="26" fill="var(--eos)" opacity="0.55" />
          <line x1={phoneCapX} y1="88" x2={phoneCapX} y2="126" stroke="var(--fg)" stroke-width="1.5" stroke-dasharray="4 3" />
          <text x={phoneCapX} y="136" text-anchor="middle" class="detail">{t(`cap ${gb(VOXT_FAMILY_CAP_GB, 1)}`, `上限 ${gb(VOXT_FAMILY_CAP_GB, 1)}`)}</text>
          <text x="15" y="164" class="detail">{t('sister 2.5 · voxt 5.0 · want 2.47', '同系列 2.5 · voxt 5.0 · 要装 2.47')}</text>
          <rect x="15" y="182" width="270" height="220" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="206" class="label">{t('BUDGET', '可用上限')}</text>
          <text x="28" y="234" class="cut">{gb(VOXT_FAMILY_CAP_GB, 1)} − {gb(VOXT_FAMILY_SISTER_LOADED_GB, 1)} = {gb(VOXT_FAMILY_BUDGET_GB, 1)} GB</text>
          {#if phase >= 1}
            <text x="28" y="262" class="detail">{t('before: 5.00 + 2.47 = 7.47', '装之前：5.00 + 2.47 = 7.47')}</text>
            <text x="28" y="286" class="detail eos">{t(`short ${gb(VOXT_FAMILY_SHORT_GB)} GB`, `差 ${gb(VOXT_FAMILY_SHORT_GB)} GB`)}</text>
          {/if}
          {#if phase >= 2}
            <text x="28" y="322" class="detail">{t('drop own unused 1.20 first', '先卸自己没在用的 1.20')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="348" class="cut">{gb(VOXT_FAMILY_AFTER_GB, 2)} ≤ {gb(VOXT_FAMILY_BUDGET_GB, 1)} ✓</text>
          {/if}
          {#if phase >= 4}
            <text x="15" y="420" class="detail">{t('still short? ask others, wait 1 s, load anyway', '还不够？问别的应用，等 1 秒，照样装')}</text>
            <text x="15" y="444" class="detail muted">{t('unused = no use for 60 s', '没在用 = 60 秒没用')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.29; runtime.go:122-135,202-238', '出处：behavior.md §3.29；runtime.go:122-135,202-238')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('16 GB, 2.5 GB and 1.2 GB are a constructed example', '16 GB、2.5 GB、1.2 GB 是构造的例子')}</text>
        {:else}
          <text x="20" y="84" class="detail">{t(`RAM ${VOXT_FAMILY_PHYSICAL_GB} GB · family cap ${VOXT_FAMILY_CAP_PCT}% = ${gb(VOXT_FAMILY_CAP_GB, 1)} GB`, `内存 ${VOXT_FAMILY_PHYSICAL_GB} GB · 小队上限 ${VOXT_FAMILY_CAP_PCT}% = ${gb(VOXT_FAMILY_CAP_GB, 1)} GB`)}</text>
          <rect x={BAR_X} y="94" width={BAR_W} height="30" rx="6" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect data-seg="sister" x={BAR_X} y="94" width={sisterW} height="30" fill="var(--gen)" />
          <rect data-seg="voxt" x={BAR_X + sisterW} y="94" width={voxtNowW} height="30" fill="var(--accent)" />
          <rect data-seg="want" x={wantX} y="94" width={wantW} height="30" fill="var(--eos)" opacity="0.55" />
          <line x1={capX} y1="88" x2={capX} y2="132" stroke="var(--fg)" stroke-width="1.5" stroke-dasharray="4 3" />
          <text x={capX} y="82" text-anchor="middle" class="detail">{t(`cap ${gb(VOXT_FAMILY_CAP_GB, 1)}`, `上限 ${gb(VOXT_FAMILY_CAP_GB, 1)}`)}</text>
          <text x="20" y="150" class="detail">{t('sister 2.5', '同系列 2.5')}</text>
          <text x="126" y="150" class="detail">{t('voxt 5.0', 'voxt 5.0')}</text>
          {#if phase >= 3}
            <text x="250" y="150" class="detail">{t('unused 1.2 dropped', '卸掉没在用的 1.2')}</text>
          {/if}
          <text x="420" y="150" class="detail">{t('want 2.47', '要装 2.47')}</text>
          <rect x="20" y="180" width="330" height="170" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="206" class="label">{t('BUDGET', '可用上限')}</text>
          <text x="36" y="234" class="cut">{gb(VOXT_FAMILY_CAP_GB, 1)} − {gb(VOXT_FAMILY_SISTER_LOADED_GB, 1)} = {gb(VOXT_FAMILY_BUDGET_GB, 1)} GB</text>
          <text x="36" y="262" class="detail muted">{t('take the other app’s 2.5 GB off first', '先减掉别的应用的 2.5 GB')}</text>
          <rect x="370" y="180" width="330" height="170" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="386" y="206" class="label">{t('BEFORE', '装之前')}</text>
          <text x="386" y="234" class="cut">5.00 + 2.47 = {gb(VOXT_FAMILY_BEFORE_GB)}</text>
          <text x="386" y="262" class="detail eos">{t(`> ${gb(VOXT_FAMILY_BUDGET_GB)} → short ${gb(VOXT_FAMILY_SHORT_GB)} GB`, `> ${gb(VOXT_FAMILY_BUDGET_GB)} → 差 ${gb(VOXT_FAMILY_SHORT_GB)} GB`)}</text>
          {#if phase >= 2}
            <text x="386" y="290" class="detail">{t('drop own unused 1.20 (largest first)', '先卸自己没在用的 1.20（大的先）')}</text>
          {/if}
          {#if phase >= 3}
            <text x="386" y="318" class="cut">{gb(VOXT_FAMILY_AFTER_GB, 2)} ≤ {gb(VOXT_FAMILY_BUDGET_GB, 1)} ✓</text>
          {/if}
          <rect x="20" y="380" width="680" height="90" rx="10" fill="var(--bg)" stroke="var(--line)" />
          {#if phase >= 3}
            <text x="36" y="408" class="detail">{t('own models unused for 60 s or more go first', '自己 60 秒以上没在用的模型先让')}</text>
          {/if}
          {#if phase >= 4}
            <text x="36" y="436" class="detail">{t('still short? ask the other apps, wait 1 s, then load anyway', '还不够？问别的应用，等 1 秒，然后照样装')}</text>
          {/if}
          {#if phase < 3}
            <text x="36" y="424" class="detail muted">{t('over budget: unload, then load', '超过上限：先卸，再照样装')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.29; runtime.go:122-135,202-238 · 16/2.5/1.2 GB are constructed', '出处：behavior.md §3.29；runtime.go:122-135,202-238 · 16／2.5／1.2 GB 是构造的')}</text>
        {/if}
      {:else if step === 5}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE CLIPBOARD, TWO APPS', '一个剪贴板，两个应用')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('How does a script read the history?', '脚本怎样读历史？')}</text>
        {#if phone}
          <rect x="15" y="66" width="270" height="120" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="90" class="label">{t('VOXT runtime', 'VOXT 运行时')}</text>
          <text x="28" y="114" class="detail">{t('pasting:', '正在粘贴：')}</text>
          <text x="100" y="114" class="cut" data-paste="voxt" data-state={phase >= 2 && phase < 4 ? 'true' : 'false'}>{phase >= 2 && phase < 4 ? 'true' : 'false'}</text>
          <text x="28" y="142" class="detail muted">{t('writes clipboard → ⌘V → restores', '写剪贴板 → ⌘V → 恢复')}</text>
          <text x="28" y="166" class="detail">{phase < 1 ? t('waits for sister', '等同学系列') : t('sister done', '同系列粘完')}</text>
          <rect x="15" y="198" width="270" height="120" rx="9" fill="var(--bg)" stroke={phase < 1 ? 'var(--gen)' : 'var(--line)'} />
          <text x="28" y="222" class="label">{t('SISTER runtime', '同系列 运行时')}</text>
          <text x="28" y="246" class="detail">{t('pasting:', '正在粘贴：')}</text>
          <text x="100" y="246" class="cut" data-paste="sister" data-state={phase < 1 ? 'true' : 'false'}>{phase < 1 ? 'true' : 'false'}</text>
          <rect x="28" y="262" width="244" height="12" rx="6" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect x="28" y="262" width={phase < 1 ? 150 : 244} height="12" rx="6" fill={phase < 1 ? 'var(--gen)' : 'var(--accent)'} />
          <text x="28" y="300" class="detail">{t(`wait ≤ ${VOXT_FAMILY_PASTE_WAIT_MS} ms, then paste anyway`, `最多等 ${VOXT_FAMILY_PASTE_WAIT_MS} 毫秒，然后照样粘`)}</text>
          <text x="28" y="324" class="detail eos">{t('at 500 ms: paste anyway, even if sister is true', '满 500 毫秒：同系列还是 true 也照样粘')}</text>
          {#if phase >= 1}
            <text x="28" y="352" class="cut">{t('sister clears pasting', '同系列清掉标记')}</text>
          {/if}
          {#if phase >= 2}
            <text x="28" y="378" class="detail">{t('voxt sets pasting', 'voxt 打开标记')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="404" class="detail">{t('⌘V · restore clipboard', '⌘V · 恢复剪贴板')}</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="430" class="cut">{t('voxt clears pasting', 'voxt 清掉标记')}</text>
          {/if}
          <text x="28" y="458" class="detail" data-status={pasteStage}>{t(pasteStage === 'sister-pasting' ? 'sister pasting · voxt waiting' : pasteStage === 'sister-done' ? 'sister done · voxt waiting' : pasteStage === 'voxt-pasting' ? 'voxt pasting' : 'both done', pasteStage === 'sister-pasting' ? '同系列在粘 · voxt 等' : pasteStage === 'sister-done' ? '同系列粘完 · voxt 等' : pasteStage === 'voxt-pasting' ? 'voxt 在粘' : '两个都粘完')}</text>
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.29; runtime.go:240-254', '出处：behavior.md §3.29；runtime.go:240-254')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('the runtime file carries the paste flag', '运行时文件带着这个粘贴标记')}</text>
        {:else}
          <rect x="20" y="80" width="330" height="180" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="36" y="106" class="label">{t('VOXT runtime', 'VOXT 运行时')}</text>
          <text x="36" y="134" class="detail">{t('pasting:', '正在粘贴：')}</text>
          <text x="116" y="134" class="cut" data-paste="voxt" data-state={phase >= 2 && phase < 4 ? 'true' : 'false'}>{phase >= 2 && phase < 4 ? 'true' : 'false'}</text>
          <text x="36" y="164" class="detail muted">{t('writes clipboard → ⌘V → restores', '写剪贴板 → ⌘V → 恢复')}</text>
          <text x="36" y="192" class="detail">{phase < 1 ? t('waits for the sister app', '等同学系列') : phase < 2 ? t('sister finished', '同系列粘完了') : t('its turn', '轮到它')}</text>
          <rect x="370" y="80" width="330" height="180" rx="10" fill="var(--bg)" stroke={phase < 1 ? 'var(--gen)' : 'var(--line)'} />
          <text x="386" y="106" class="label">{t('SISTER runtime', '同系列 运行时')}</text>
          <text x="386" y="134" class="detail">{t('pasting:', '正在粘贴：')}</text>
          <text x="466" y="134" class="cut" data-paste="sister" data-state={phase < 1 ? 'true' : 'false'}>{phase < 1 ? 'true' : 'false'}</text>
          <rect x="386" y="160" width="280" height="14" rx="7" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect x="386" y="160" width={phase < 1 ? 170 : 280} height="14" rx="7" fill={phase < 1 ? 'var(--gen)' : 'var(--accent)'} />
          <text x="386" y="200" class="detail">{t(`voxt waits ≤ ${VOXT_FAMILY_PASTE_WAIT_MS} ms, then pastes anyway`, `voxt 最多等 ${VOXT_FAMILY_PASTE_WAIT_MS} 毫秒，然后照样粘`)}</text>
          <text x="386" y="224" class="detail eos">{t('at 500 ms: paste anyway, even if sister is still true', '满 500 毫秒：同系列还是 true 也照样粘')}</text>
          <rect x="20" y="286" width="680" height="30" rx="8" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect x="20" y="286" width={phase < 1 ? 260 : 340} height="30" rx="8" fill={phase < 1 ? 'var(--gen)' : 'var(--accent)'} />
          <text x="36" y="306" class="detail" data-status={pasteStage}>{t(pasteStage === 'sister-pasting' ? 'sister pasting · voxt waiting' : pasteStage === 'sister-done' ? 'sister done · voxt waiting' : pasteStage === 'voxt-pasting' ? 'voxt pasting' : 'both done', pasteStage === 'sister-pasting' ? '同系列在粘 · voxt 等' : pasteStage === 'sister-done' ? '同系列粘完 · voxt 等' : pasteStage === 'voxt-pasting' ? 'voxt 在粘' : '两个都粘完')}</text>
          {#if phase >= 1}
            <text x="20" y="346" class="detail">{t('1 sister clears pasting', '1 同系列清掉标记')}</text>
          {/if}
          {#if phase >= 2}
            <text x="20" y="372" class="detail">{t('2 voxt sets pasting', '2 voxt 打开标记')}</text>
          {/if}
          {#if phase >= 3}
            <text x="20" y="398" class="detail">{t('3 write clipboard · ⌘V · restore', '3 写剪贴板 · ⌘V · 恢复')}</text>
          {/if}
          {#if phase >= 4}
            <text x="20" y="424" class="cut">{t('4 voxt clears pasting', '4 voxt 清掉标记')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.29; runtime.go:240-254 · the runtime file carries the flag', '出处：behavior.md §3.29；runtime.go:240-254 · 运行时文件带着标记')}</text>
        {/if}
      {/if}
      {#if !reduced}<LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? (step === 0 ? H - 40 : step === 2 ? H - 42 : H - 70) : 20} />{/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .eos { fill: var(--eos); }
  .muted { fill: var(--muted); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .mono, .footnote { font-size: 11px; }
  }
</style>
