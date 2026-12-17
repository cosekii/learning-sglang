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
    VOXT_MODEL_REPO,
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
    caption: 'In Voxt, both scopes first request unload; idle stops now, busy after its last use. This App deletes only voxt’s claim; All Apps deletes the snapshot and writes removed.json.',
    captionZh: '在 Voxt 里，两种删除都先请求卸载：闲着的马上停，忙的等用完。只删本应用只去掉认领；所有应用一起删会删快照并写 removed.json。',
  }, {
    caption: 'Voxt’s soft target is 60% of memory, minus what sister holds. If short, Voxt unloads its own idle models first.',
    captionZh: 'Voxt 的软目标是内存的 60%，再减掉同系列占的。不够时，先卸自己闲着的模型。',
  }, {
    caption: 'Each app marks "pasting"; the other waits up to 500 ms, then pastes anyway. After 500 ms, two pastes can overlap.',
    captionZh: '每个应用写「正在粘贴」；另一个最多等 500 毫秒，然后照样粘。满 500 毫秒后两次粘贴可能重叠。',
  }];

  const ariaLabels = [{
    en: `Two ActNow apps, voxt and sister, use two folders on this Mac. ~/Library/Application Support/ActNow/ holds coordination records: settings.json carries models.root, the setting that names the folder holding model bytes; each app writes its own claim file (voxt.json, sister.json) and runtime file (loaded models for RAM plus its pasting flag) there. ~/Library/Application Support/SGLang Omni/models/ holds model bytes: the model is ${VOXT_MODEL_REPO} at exact commit ${VOXT_FAMILY_MODEL_COMMIT}; refs/main resolves to ${VOXT_FAMILY_MODEL_COMMIT}, snapshots/${VOXT_FAMILY_MODEL_COMMIT}/ exposes that revision’s files, and blobs/ holds their contents; the same repo at another commit is not this pinned model. Three shared lines sit on this Mac: disk (this snapshot), RAM (loaded models), clipboard (the pasting flag in each runtime file). At each start voxt opens ActNow/, reads settings.json, and if models.root is not set, voxt uses the shared setting, and the folder format is supported (not newer), runs Gather: sister’s same-disk snapshot is hard-linked into SGLang Omni/models as another name for the same file, no new copy (0 bytes downloaded); then models.root is written with that folder. A path already set, a newer folder format, or voxt keeping its own setting skips Gather. Once models.root names the folder, apps using this setting read snapshots from it: one 2.47 GB snapshot is stored; two 2.47 GB copies would total 4.94 GB.`,
    zh: `两个 ActNow 应用 voxt 和 sister 用这台 Mac 上的两个文件夹。~/Library/Application Support/ActNow/ 放协调记录：settings.json 里的 models.root 说明哪个文件夹放模型文件；每个应用把自己的认领（voxt.json、sister.json）和运行时文件（内存用的已加载模型与粘贴标记）写在这里。~/Library/Application Support/SGLang Omni/models/ 放模型文件：模型是 ${VOXT_MODEL_REPO} 的精确版本 ${VOXT_FAMILY_MODEL_COMMIT}；refs/main 指向 ${VOXT_FAMILY_MODEL_COMMIT}，snapshots/${VOXT_FAMILY_MODEL_COMMIT}/ 是这个版本的文件，blobs/ 放文件内容；同一个仓库换一个版本就不是这个固定模型。这台 Mac 共用三条线：磁盘（这份快照）、内存（已加载的模型）、剪贴板（各运行时文件里的粘贴标记）。每次启动 voxt 打开 ActNow/ 读 settings.json；没设 models.root、voxt 用这个共享设置、文件夹格式受支持（不是更新版）时，它运行 Gather：把 sister 同一块盘上的快照硬链接进 SGLang Omni/models，只是同一个文件的另一个名字，不占第二份（下载 0 字节）；然后把 models.root 写成这个文件夹。已经设了路径、格式更新、或 voxt 用自己的设置，就跳过 Gather。models.root 指向这个文件夹后，用这个共享设置的应用从它读快照：存一份 2.47 GB；两份各 2.47 GB，共 4.94 GB。`,
  }, {
    en: `The model folder SGLang Omni/models/ already holds snapshot ${VOXT_FAMILY_MODEL_COMMIT} of ${VOXT_FAMILY_MODEL_NAME} (${gb(VOXT_FAMILY_WANT_GB)} GB, read by voxt). ActNow/models/claims/sister.json says sister uses it. Voxt checks repo + exact commit ${VOXT_FAMILY_MODEL_COMMIT}, finds the snapshot on disk (refs/main points to ${VOXT_FAMILY_MODEL_COMMIT}; snapshots/${VOXT_FAMILY_MODEL_COMMIT}/ holds its files), and reads 0 bytes from the network; the model card in Voxt’s Speech models list says sister installed it. Choosing use directly makes voxt write ActNow/models/claims/voxt.json with origin reused. Two claims now point at one snapshot; removing only voxt’s claim is the This App path in Step 4.`,
    zh: `模型文件夹 SGLang Omni/models/ 里已经有 ${VOXT_FAMILY_MODEL_NAME} 的快照 ${VOXT_FAMILY_MODEL_COMMIT}（${gb(VOXT_FAMILY_WANT_GB)} GB，由 voxt 读取）。ActNow/models/claims/sister.json 说 sister 要用它。voxt 核对仓库和精确版本 ${VOXT_FAMILY_MODEL_COMMIT}，在磁盘上找到这份快照（refs/main 指向 ${VOXT_FAMILY_MODEL_COMMIT}；snapshots/${VOXT_FAMILY_MODEL_COMMIT}/ 里是它的文件），从网络读 0 字节；Voxt「语音模型」列表里的模型卡写「由 sister 安装」。点「直接使用」后，voxt 写 ActNow/models/claims/voxt.json，来源是复用。两张认领现在都指向同一份快照；只去掉 voxt 的认领是第 4 步「只删本应用」那条路。`,
  }, {
    en: 'Gather writes models.root in four cases and skips the write in one. A: a sister claim’s model is in a folder on the same disk, so a hard link brings it into Voxt’s folder and models.root is written. B: a sister claim has no installed files in any source folder, so nothing comes over and models.root is still written. C: the files are in a sister source folder but cannot be brought over (busy or an error), so the check fails, models.root is not written, and the next start retries. D: no other app claims a model, so the import and missing check are skipped and models.root is still written. E: the sister’s files are on another disk, so that library is skipped and models.root is still written.',
    zh: 'Gather 在四种情况下写 models.root，一种情况不写。A：同系列认领的模型在同一块盘的某个文件夹里，硬链接把它带进 Voxt 的文件夹，写 models.root。B：同系列认领了，但哪个来源文件夹都没有装好的文件，没东西可带，照样写 models.root。C：文件在同系列的来源文件夹里，但带不过来（忙或出错），检查失败，不写 models.root，下次启动再试。D：别的应用没有认领任何模型，跳过导入和缺失检查，照样写 models.root。E：同系列的文件在另一块盘，跳过那个库，照样写 models.root。',
  }, {
    en: `In Voxt’s Speech models list, both scopes act on ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT}, snapshot ${VOXT_FAMILY_MODEL_COMMIT} in SGLang Omni/models/, with claims voxt.json and sister.json in ActNow/models/claims/. Both first request unload: an idle worker stops now; a busy worker retires and stops after its last use. Remove from Voxt deletes ActNow/models/claims/voxt.json; sister.json still claims, so the snapshot stays and nothing is deleted. Delete for All Apps deletes voxt.json, deletes snapshot ${VOXT_FAMILY_MODEL_COMMIT} (${gb(VOXT_FAMILY_WANT_GB)} GB) even in use, then writes ActNow/models/removed.json; sister reads it on its next refresh, drops sister.json, and must download again before its next load. Separate busy case: if sister is downloading this repo and holds this repo’s shared lock, voxt requests this repo’s exclusive delete lock, gets BusyError, voxt.json is restored, the snapshot is unchanged, and no removed.json is written.`,
    zh: `在 Voxt 的「语音模型」列表里，两条删除路都作用于 ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT}、SGLang Omni/models/ 里的快照 ${VOXT_FAMILY_MODEL_COMMIT}，以及 ActNow/models/claims/ 里的 voxt.json 和 sister.json。两边都先请求卸载：闲着的 worker 马上停，忙的 worker 退役，等最后一次用完再停。「只删本应用」删掉 ActNow/models/claims/voxt.json；sister.json 还认领，所以快照留下，什么都没删。「所有应用一起删」删掉 voxt.json，删掉快照 ${VOXT_FAMILY_MODEL_COMMIT}（${gb(VOXT_FAMILY_WANT_GB)} GB，别人还在用也删），再把删除条写到 ActNow/models/removed.json；sister 下次刷新读到它，去掉 sister.json，下次加载前必须重新下载。单独的忙分支：如果 sister 正在下载这个仓库、占着这个仓库的共享锁，voxt 申请这个仓库的独占删除锁，收到 BusyError，voxt.json 恢复，快照不变，也不会写 removed.json。`,
  }, {
    en: `On the RAM line, voxt and sister each write loaded models to ActNow/runtime/voxt.json and ActNow/runtime/sister.json. On a 16 GB Mac with a soft target of ${VOXT_FAMILY_CAP_PCT}% (${gb(VOXT_FAMILY_CAP_GB, 1)} GB), voxt reads sister’s runtime file showing ${VOXT_FAMILY_SISTER_LOADED_GB} GB, so voxt’s budget is ${gb(VOXT_FAMILY_CAP_GB, 1)} − ${gb(VOXT_FAMILY_SISTER_LOADED_GB, 1)} = ${gb(VOXT_FAMILY_BUDGET_GB, 1)} GB. Voxt already holds ${gb(VOXT_FAMILY_OWN_LOADED_GB, 1)} GB and wants to load ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT} (Reserve input ${gb(VOXT_FAMILY_WANT_GB)} GB): ${gb(VOXT_FAMILY_OWN_LOADED_GB)} + ${gb(VOXT_FAMILY_WANT_GB)} = ${gb(VOXT_FAMILY_BEFORE_GB)}, which is ${gb(VOXT_FAMILY_SHORT_GB)} GB over budget. Voxt selects its own models idle for ${VOXT_FAMILY_IDLE_UNLOAD_S} s or more and unloads the largest first: ${gb(VOXT_FAMILY_OWN_LOADED_GB)} − ${gb(VOXT_FAMILY_OWN_IDLE_GB)} + ${gb(VOXT_FAMILY_WANT_GB)} = ${gb(VOXT_FAMILY_AFTER_GB)} ≤ ${gb(VOXT_FAMILY_BUDGET_GB)}, and writes ${gb(VOXT_FAMILY_AFTER_GB)} GB to runtime/voxt.json. If still short, voxt asks sister, waits ${VOXT_FAMILY_ASK_WAIT_S} s, and loads anyway: ${VOXT_FAMILY_CAP_PCT}% is a soft coordination target, not a hard limit.`,
    zh: `在内存这条线上，voxt 和 sister 各自把已加载的模型写进 ActNow/runtime/voxt.json 和 ActNow/runtime/sister.json。在一台 16 GB 的 Mac 上，软目标是 ${VOXT_FAMILY_CAP_PCT}%（${gb(VOXT_FAMILY_CAP_GB, 1)} GB）；voxt 读 sister 的运行时文件看到已占 ${VOXT_FAMILY_SISTER_LOADED_GB} GB，所以 voxt 的预算是 ${gb(VOXT_FAMILY_CAP_GB, 1)} − ${gb(VOXT_FAMILY_SISTER_LOADED_GB, 1)} = ${gb(VOXT_FAMILY_BUDGET_GB, 1)} GB。voxt 自己已经占着 ${gb(VOXT_FAMILY_OWN_LOADED_GB, 1)} GB，还想加载 ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT}（Reserve 输入 ${gb(VOXT_FAMILY_WANT_GB)} GB）：${gb(VOXT_FAMILY_OWN_LOADED_GB)} + ${gb(VOXT_FAMILY_WANT_GB)} = ${gb(VOXT_FAMILY_BEFORE_GB)}，比预算多 ${gb(VOXT_FAMILY_SHORT_GB)} GB。voxt 挑出自己闲着 ${VOXT_FAMILY_IDLE_UNLOAD_S} 秒或更久的模型，先卸最大的：${gb(VOXT_FAMILY_OWN_LOADED_GB)} − ${gb(VOXT_FAMILY_OWN_IDLE_GB)} + ${gb(VOXT_FAMILY_WANT_GB)} = ${gb(VOXT_FAMILY_AFTER_GB)} ≤ ${gb(VOXT_FAMILY_BUDGET_GB)}，并把 ${gb(VOXT_FAMILY_AFTER_GB)} GB 写进 runtime/voxt.json。如果还不够，voxt 问 sister，等 ${VOXT_FAMILY_ASK_WAIT_S} 秒，然后照样加载：${VOXT_FAMILY_CAP_PCT}% 是软协调目标，不是硬上限。`,
  }, {
    en: `On the clipboard line, voxt and sister each write a pasting flag in ActNow/runtime/voxt.json and ActNow/runtime/sister.json. Normal case: sister’s pasting flag is true, so voxt reads it and waits up to ${VOXT_FAMILY_PASTE_WAIT_MS} ms; sister clears its flag before ${VOXT_FAMILY_PASTE_WAIT_MS} ms, voxt writes pasting true in its own runtime file, writes the temporary text to the clipboard, sends Command-V, restores the previous clipboard, and clears its flag. Timeout case: at ${VOXT_FAMILY_PASTE_WAIT_MS} ms sister’s flag is still true; voxt writes its own pasting true and pastes anyway, so the two clipboard writes and restores can overlap, and the final clipboard and pasted text are not determined by this rule.`,
    zh: `在剪贴板这条线上，voxt 和 sister 各自把粘贴标记写进 ActNow/runtime/voxt.json 和 ActNow/runtime/sister.json。正常情况：sister 的粘贴标记是 true，voxt 读到它，最多等 ${VOXT_FAMILY_PASTE_WAIT_MS} 毫秒；sister 在 ${VOXT_FAMILY_PASTE_WAIT_MS} 毫秒前清掉标记，voxt 在自己的运行时文件里把粘贴标记写成 true，把临时文字写进剪贴板，发 Command-V，恢复原来的剪贴板，再清掉自己的标记。超时情况：到 ${VOXT_FAMILY_PASTE_WAIT_MS} 毫秒时 sister 的标记还是 true；voxt 照样打开自己的粘贴标记并粘贴，两次剪贴板写入和恢复可能重叠，最终剪贴板内容和粘贴出的文字不由这条规则决定。`,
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
  const H = $derived((phone ? [254, 256, 224, 256, 256, 256] : [530, 540, 530, 540, 540, 540])[step]);

  const PHASE_COUNTS = [5, 5, 6, 7, 5, 7];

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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 14 : 28} text-anchor="middle" class="title">{t('TWO APPS, TWO FOLDERS', '两个应用，两个文件夹')}</text>
        {#if phone}
          <text x={W / 2} y="28" text-anchor="middle" class="subtitle">{t('voxt + sister · 2.47 GB once (two = 4.94 GB)', 'voxt + sister · 一份 2.47 GB；两份 4.94 GB')}</text>
          <rect data-part="family" x="10" y="38" width="280" height="62" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="18" y="50" class="label">{t('ActNow/ · records: settings, claims, runtime', 'ActNow/ · 记录：设置、认领、运行时')}</text>
          <text x="18" y="64" class="mono">~/Library/Application Support/ActNow/</text>
          <text x="18" y="78" class="detail">{t('read settings.json · models.root', '读 settings.json · models.root')}</text>
          {#if phase < 3}
            <text x="18" y="92" class="detail" data-root="unset">{t('models.root: not set', 'models.root：没设')}</text>
          {:else}
            <text x="14" y="92" class="detail cut" data-root="set">{t('models.root = SGLang Omni/models', 'models.root = SGLang Omni/models')}</text>
          {/if}
          <rect data-part="library" x="10" y="106" width="280" height="112" rx="8" fill="var(--bg)" stroke="var(--gen)" />
          <text x="18" y="118" class="label">{t('MODEL BYTES · SGLang Omni/models/', '模型文件 · SGLang Omni/models/')}</text>
          <text x="16" y="131" class="detail">{`${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT} · 2.47 GB`}</text>
          <text x="16" y="144" class="detail fine">{`refs/main → ${VOXT_FAMILY_MODEL_COMMIT} → snapshots/${VOXT_FAMILY_MODEL_COMMIT}/ → blobs/`}</text>
          {#if phase >= 1}
            <text x="16" y="157" class="detail">{t('not set ✓ · uses shared setting ✓ · format OK ✓', '没设 ✓ · 用共享设置 ✓ · 格式支持 ✓')}</text>
            <text x="16" y="170" class="detail muted">{t('skip: path set · newer folder · own setting', '跳过：已设路径 · 更新格式 · 用自己的')}</text>
          {/if}
          {#if phase >= 2}
            <text x="16" y="183" class="detail cut">{t('Gather = bring over · hard link = same file · 0 B', 'Gather = 带过来 · 硬链接 = 同一个文件 · 0 字节')}</text>
          {/if}
          {#if phase >= 3}
            <text x="16" y="196" class="cut">{t('all came over ✓ → write root', '全过来了 ✓ → 写 root')}</text>
          {/if}
          {#if phase >= 4}
            <text x="16" y="209" class="cut">{t('using this setting · 2.47 GB once · two = 4.94 GB', '用这个共享设置 · 一份 2.47 GB · 两份 4.94 GB')}</text>
          {/if}
          <text x="14" y="235" class="detail fine">{t('clipboard pasting · runtime', '剪贴板粘贴 · runtime')}</text>
          <text x="14" y="222" class="detail fine">{t('disk snapshot · RAM loaded', '磁盘快照 · 内存已加载')}</text>
          <text x={W / 2} y={H - 6} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.19/3.27 · 2.47 GB: Ch.11 Step 3', '出处：behavior.md §3.19/3.27 · 2.47 GB：第 11 章第 3 步')}</text>
        {:else}
          <text x={W / 2} y="48" text-anchor="middle" class="subtitle">{t('2.47 GB once; two 2.47 GB copies total 4.94 GB', '存一份 2.47 GB；两份各 2.47 GB，共 4.94 GB')}</text>
          <rect data-part="apps" x="20" y="64" width="200" height="98" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="86" class="label">{t('ACTORS · two ActNow apps', '角色 · 两个 ActNow 应用')}</text>
          <text x="36" y="112" class="label" fill="var(--accent)">voxt</text>
          <text x="82" y="112" class="detail muted">{t('voice input', '语音输入')}</text>
          <text x="36" y="136" class="label">sister</text>
          <text x="82" y="136" class="detail muted">{t('another ActNow app', '另一个 ActNow 应用')}</text>
          <text x="36" y="156" class="detail muted">{t('same Mac · same disk', '同一台 Mac · 同一块盘')}</text>
          <rect data-part="startup" x="20" y="172" width="200" height="300" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="194" class="label">{t('AT STARTUP · voxt', '每次启动 · voxt')}</text>
          <text x="36" y="218" class="detail">{t('open ActNow/', '打开 ActNow/')}</text>
          <text x="36" y="236" class="detail">{t('read settings.json', '读 settings.json')}</text>
          {#if phase >= 1}
            <text x="36" y="260" class="detail">{t('models.root not set ✓', '没设 models.root ✓')}</text>
            <text x="36" y="277" class="detail">{t('uses shared setting ✓', '用共享设置 ✓')}</text>
            <text x="36" y="294" class="detail">{t('folder format OK ✓', '文件夹格式支持 ✓')}</text>
            <text x="36" y="313" class="detail muted">{t('skip: path set · newer folder', '跳过：已设路径 · 更新格式')}</text>
            <text x="36" y="331" class="detail muted">{t('· own setting kept', '· 用自己的设置')}</text>
          {/if}
          {#if phase >= 2}
            <text x="36" y="357" class="detail cut">{t('Gather = bring models over', 'Gather = 把模型带过来')}</text>
            <text x="36" y="377" class="detail">{t('hard link = same file, 0 B', '硬链接 = 同一个文件，0 字节')}</text>
          {/if}
          {#if phase >= 3}
            <text x="36" y="401" class="cut">{t('all came over ✓ → write root', '全过来了 ✓ → 写 root')}</text>
          {/if}
          {#if phase >= 4}
            <text x="36" y="425" class="detail">{t('using this setting ✓', '用这个共享设置 ✓')}</text>
            <text x="36" y="447" class="detail muted">{t('voxt + sister read snapshots', 'voxt + sister 读快照')}</text>
          {/if}
          <rect data-part="family" x="240" y="64" width="460" height="162" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="256" y="86" class="label">{t('COORDINATION RECORDS · ActNow', '协调记录 · ActNow')}</text>
          <text x="256" y="110" class="mono">~/Library/Application Support/ActNow/</text>
          <text x="256" y="134" class="detail">{t('each app writes its records here; model bytes are in the next box', '每个应用把自己的记录写在这里；模型文件在下面那个框')}</text>
          <text x="256" y="156" class="detail">{t('settings.json: shared settings · models.root = which folder holds model bytes', 'settings.json：共享设置 · models.root = 哪个文件夹放模型文件')}</text>
          <text x="256" y="178" class="detail">{t('claims: voxt.json · sister.json (each app writes its own) · removed.json', 'claims：voxt.json · sister.json（各写各的）· removed.json')}</text>
          <text x="256" y="200" class="detail">{t('runtime: voxt.json · sister.json (each app writes RAM + pasting)', 'runtime：voxt.json · sister.json（各写内存 + 粘贴标记）')}</text>
          {#if phase < 3}
            <text x="256" y="220" class="detail" data-root="unset">{t('models.root: not set', 'models.root：没设')}</text>
          {:else}
            <text x="256" y="220" class="detail cut" data-root="set">{t('models.root = ~/Library/Application Support/SGLang Omni/models', 'models.root = ~/Library/Application Support/SGLang Omni/models')}</text>
          {/if}
          <rect data-part="library" x="240" y="236" width="460" height="238" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="256" y="258" class="label">{t('MODEL BYTES · SGLang Omni/models/', '模型文件 · SGLang Omni/models/')}</text>
          <text x="256" y="282" class="mono">models--mlx-community--Qwen3-ASR-1.7B-8bit/</text>
          <text x="256" y="304" class="detail">{t('Qwen3-ASR-1.7B-8bit @ a8379a2 · same repo, other commit ≠ this model', 'Qwen3-ASR-1.7B-8bit @ a8379a2 · 同一仓库换版本 ≠ 这个模型')}</text>
          <text x="256" y="326" class="detail">{`refs/main → ${VOXT_FAMILY_MODEL_COMMIT} → snapshots/${VOXT_FAMILY_MODEL_COMMIT}/ → blobs/`}</text>
          <text x="256" y="348" class="detail">{t('refs/main names the commit · snapshots/ files · blobs/ bytes · 2.47 GB once', 'refs/main 指版本 · snapshots/ 文件 · blobs/ 字节 · 2.47 GB 一份')}</text>
          {#if phase >= 2}
            <text x="256" y="374" class="cut">{t('Gather hard-links sister’s snapshot here · 0 B', 'Gather 把 sister 的快照硬链接到这里 · 0 字节')}</text>
            <text x="256" y="394" class="detail">{t('hard link = another name for the same file', '硬链接 = 同一个文件的另一个名字')}</text>
          {/if}
          {#if phase >= 3}
            <text x="256" y="418" class="cut">{t('models.root now points both apps here', 'models.root 现在把两个应用都指到这里')}</text>
          {/if}
          {#if phase >= 4}
            <text x="256" y="442" class="detail">{t('apps using this setting read one snapshot: 2.47 GB once (two = 4.94 GB)', '用这个共享设置的应用读同一份快照：一份 2.47 GB（两份 4.94 GB）')}</text>
          {/if}
          <text x={W / 2} y="498" text-anchor="middle" class="detail">{t('THREE SHARED LINES · disk snapshot a8379a2 · RAM loaded models · clipboard pasting flag (runtime/<id>.json)', '三条共用的线 · 磁盘快照 a8379a2 · 内存已加载 · 剪贴板粘贴标记（runtime/<id>.json）')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.19, §3.27; architecture.md:345-346 · 2.47 GB is Ch. 11 Step 3', '出处：behavior.md §3.19、§3.27；architecture.md:345-346 · 2.47 GB 来自第 11 章第 3 步')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 14 : 30} text-anchor="middle" class="title">{t('A CLAIM SAYS I USE THIS', '认领条说「我要用」')}</text>
        <text x={W / 2} y={phone ? 28 : 52} text-anchor="middle" class="subtitle">{t(`voxt reads ${VOXT_FAMILY_MODEL_COMMIT} · writes claims in ActNow/`, `voxt 读 ${VOXT_FAMILY_MODEL_COMMIT} · 认领写进 ActNow/`)}</text>
        {#if phone}
          <rect x="10" y="32" width="280" height="78" rx="9" fill="var(--bg)" stroke="var(--gen)" />
          <text x="18" y="44" class="label">{t('MODEL BYTES · SGLang Omni/models/', '模型文件 · SGLang Omni/models/')}</text>
          <text x="16" y="57" class="detail fine">models--mlx-community--Qwen3-ASR-1.7B-8bit/</text>
          <text x="16" y="69" class="detail fine">{`refs/main → ${VOXT_FAMILY_MODEL_COMMIT} → snapshots/${VOXT_FAMILY_MODEL_COMMIT}/ → blobs/`}</text>
          <text x="16" y="82" class="cut">{t(`on disk ${gb(VOXT_FAMILY_WANT_GB)} GB · read by voxt`, `磁盘上 ${gb(VOXT_FAMILY_WANT_GB)} GB · voxt 读`)}</text>
          <text x="16" y="95" class="detail muted">{t('downloaded once · a real snapshot', '只下过一次 · 真的快照')}</text>
          <rect x="10" y="116" width="280" height="64" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="18" y="128" class="label">{t('ActNow/models/claims/', 'ActNow/models/claims/')}</text>
          <g data-claim="sister" data-state="claimed">
            <text x="18" y="145" class="detail">sister.json ✓</text>
            <text x="120" y="145" class="detail muted">{t('I use it', '我要用')}</text>
          </g>
          {#if phase >= 3}
            <g data-claim="voxt" data-state="claimed">
              <text x="18" y="161" class="detail">voxt.json ✓</text>
              <text x="120" y="161" class="detail muted">{t('origin reused', '来源是复用')}</text>
            </g>
          {/if}
          {#if phase >= 4}
            <text x="18" y="176" class="cut">{t('two claims → one snapshot a8379a2', '两张认领 → 同一份快照 a8379a2')}</text>
          {/if}
          <rect x="10" y="184" width="280" height="54" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="18" y="196" class="label">{t('WHAT VOX DOES · reads snapshot', 'VOXT 做什么 · 读快照')}</text>
          {#if phase >= 1}
            <text x="16" y="208" class="detail fine">{t(`check ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT} → found`, `查 ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT} → 找到`)}</text>
          {/if}
          {#if phase >= 2}
            <text x="16" y="220" class="detail fine">{t('read 0 B · card in Speech models list: installed by sister', '读 0 字节 · 语音模型列表的卡：由 sister 安装')}</text>
          {/if}
          {#if phase >= 3}
            <text x="16" y="232" class="detail fine">{t('use directly → voxt writes voxt.json (reused)', '直接使用 → voxt 写 voxt.json（复用）')}</text>
          {/if}
          <text x={W / 2} y={H - 6} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.1 · claims.go:25-62', '出处：behavior.md §3.1 · claims.go:25-62')}</text>
        {:else}
          <rect x="20" y="80" width="320" height="160" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="36" y="106" class="label">{t('MODEL BYTES · SGLang Omni/models/', '模型文件 · SGLang Omni/models/')}</text>
          <text x="36" y="132" class="detail">models--mlx-community--Qwen3-ASR-1.7B-8bit/</text>
          <text x="36" y="156" class="detail">{`refs/main → ${VOXT_FAMILY_MODEL_COMMIT} → snapshots/${VOXT_FAMILY_MODEL_COMMIT}/ → blobs/`}</text>
          <text x="36" y="184" class="cut">{t(`on disk · ${gb(VOXT_FAMILY_WANT_GB)} GB · read by voxt · downloaded once`, `在磁盘上 · ${gb(VOXT_FAMILY_WANT_GB)} GB · voxt 读 · 只下过一次`)}</text>
          <text x="36" y="212" class="detail muted">{t('byte-for-byte a real snapshot', '就是一份真的快照')}</text>
          <rect x="20" y="262" width="320" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="288" class="label">{t('COORDINATION RECORDS · ActNow', '协调记录 · ActNow')}</text>
          <g data-claim="sister" data-state="claimed">
            <text x="36" y="318" class="detail">sister.json ✓</text>
            <text x="150" y="318" class="detail muted">{t('I use it', '我要用')}</text>
          </g>
          <text x="36" y="344" class="detail muted">{t('ActNow/models/claims/ · sister wrote this', 'ActNow/models/claims/ · sister 安装时写的')}</text>
          {#if phase >= 3}
            <g data-claim="voxt" data-state="claimed">
              <rect x="30" y="362" width="300" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="46" y="384" class="detail">voxt.json ✓</text>
              <text x="46" y="404" class="detail muted">{t('voxt writes this · origin reused', 'voxt 写这张 · 来源是复用')}</text>
            </g>
          {/if}
          {#if phase >= 4}
            <text x="36" y="432" class="cut">{t('two claims → one snapshot a8379a2', '两张认领 → 同一份快照 a8379a2')}</text>
          {/if}
          <rect x="380" y="80" width="320" height="230" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="396" y="106" class="label">{t('WHAT VOX DOES · reads snapshot', 'VOXT 做什么 · 读快照')}</text>
          {#if phase >= 1}
            <text x="396" y="136" class="detail">{t(`check ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT}`, `查 ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT}`)}</text>
            <text x="396" y="160" class="cut">{t(`→ found snapshot ${VOXT_FAMILY_MODEL_COMMIT} on disk`, `→ 磁盘上找到快照 ${VOXT_FAMILY_MODEL_COMMIT}`)}</text>
          {/if}
          {#if phase >= 2}
            <text x="396" y="192" class="cut">{t('read 0 B from network', '从网络读 0 字节')}</text>
            <text x="396" y="216" class="detail">{t('MODEL CARD · Speech models list · this row', '模型卡 · 语音模型列表 · 这一行')}</text>
            <text x="396" y="240" class="detail">{t('card: installed by sister', '卡片：由 sister 安装')}</text>
          {/if}
          {#if phase >= 3}
            <text x="396" y="264" class="detail">{t('use directly → voxt writes voxt.json (reused)', '直接使用 → voxt 写 voxt.json（复用）')}</text>
          {/if}
          {#if phase >= 4}
            <text x="396" y="288" class="cut">{t('two claims → one snapshot a8379a2 · read 0 B', '两张认领 → 同一份快照 a8379a2 · 读 0 字节')}</text>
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
        <text x={W / 2} y={phone ? 14 : 30} text-anchor="middle" class="title">{t('WHO GETS TO DELETE IT', '谁说了算')}</text>
        <text x={W / 2} y={phone ? 28 : 52} text-anchor="middle" class="subtitle">{t('In Voxt: Remove from Voxt or Delete for All Apps', '在 Voxt 里：只删本应用，或所有应用一起删')}</text>
        {#if phone}
          <rect data-start="both" x="10" y="32" width="280" height="44" rx="9" fill="var(--bg)" stroke="var(--gen)" />
          <text x="18" y="43" class="label">{t('START · voxt.json + sister.json', '开始 · voxt.json + sister.json')}</text>
          <text x="18" y="55" class="detail fine">{`${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT} · 2.47 GB`}</text>
          <text x="18" y="68" class="detail fine muted">{t('SGLang Omni/models · unload first: idle now, busy later', 'SGLang Omni/models · 先卸载：闲的马上，忙的等用完')}</text>
          <rect data-path="thisapp" data-this-claim={phase >= 1 ? 'none' : 'claimed'} data-this-files="there" x="10" y="80" width="280" height="58" rx="9" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="18" y="92" class="label">{t('THIS APP · REMOVE FROM VOXT', '只删本应用 · 从 Voxt 移除')}</text>
          {#if phase >= 1}
            <text x="18" y="106" class="detail fine">{t('1 unload: idle now · busy after last use', '1 卸载：闲的马上 · 忙的等用完')}</text>
            <text x="18" y="119" class="detail fine">{t('2 voxt deletes ActNow/models/claims/voxt.json', '2 voxt 删 ActNow/models/claims/voxt.json')}</text>
            <text x="18" y="133" class="cut">{t('3 sister.json still claims → snapshot stays', '3 sister.json 还认领 → 快照留下')}</text>
          {/if}
          <rect data-path="allapps" data-all-claim={phase >= 2 ? 'none' : 'claimed'} data-all-files={phase >= 3 ? 'gone' : 'there'} data-all-note={phase >= 3 ? 'written' : 'none'} data-all-sister={phase >= 4 ? 'dropped' : 'claimed'} x="10" y="142" width="280" height="70" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="18" y="154" class="label">{t('ALL APPS · DELETE FOR ALL APPS', '所有应用一起删 · 删除所有应用')}</text>
          {#if phase >= 2}
            <text x="18" y="167" class="detail fine">{t('1 voxt deletes ActNow/models/claims/voxt.json', '1 voxt 删 ActNow/models/claims/voxt.json')}</text>
          {/if}
          {#if phase >= 3}
            <text x="18" y="180" class="cut">{t('2 deletes snapshot a8379a2 · 2.47 GB', '2 删快照 a8379a2 · 2.47 GB')}</text>
            <text x="18" y="193" class="detail fine">{t('3 writes ActNow/models/removed.json', '3 写 ActNow/models/removed.json')}</text>
          {/if}
          {#if phase >= 4}
            <text x="18" y="206" class="detail fine">{t('4 sister drops sister.json · download again', '4 sister 去掉 sister.json · 要重新下')}</text>
          {/if}
          {#if phase >= 5}
            <g data-busy="lock">
              <text x="14" y="224" class="detail">{t('BUSY · sister shared lock → voxt exclusive', '忙 · sister 共享锁 → voxt 独占锁')}</text>
              {#if phase >= 6}
                <text x="14" y="236" class="detail fine eos">{t('BusyError → voxt.json restored · no removed.json', 'BusyError → voxt.json 恢复 · 不写 removed.json')}</text>
              {/if}
            </g>
          {/if}
          <text x={W / 2} y={H - 6} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.3 · claims.go:25-55', '出处：behavior.md §3.3 · claims.go:25-55')}</text>
        {:else}
          <rect data-start="both" x="20" y="64" width="680" height="78" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="36" y="86" class="label">{t('START · voxt.json ✓ · sister.json ✓ (ActNow/models/claims/)', '开始 · voxt.json ✓ · sister.json ✓（ActNow/models/claims/）')}</text>
          <text x="36" y="106" class="detail">{`${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT} · snapshot a8379a2 in SGLang Omni/models/ · 2.47 GB`}</text>
          <text x="36" y="128" class="detail muted">{t('In Voxt: Remove from Voxt / Delete for All Apps · both first request unload: idle stops now; busy retires, stops after last use', '在 Voxt 里：只删本应用／所有应用一起删 · 两边都先请求卸载：闲的马上停，忙的退役、等最后一次用完再停')}</text>
          <rect data-path="thisapp" data-this-claim={phase >= 1 ? 'none' : 'claimed'} data-this-files="there" x="20" y="152" width="330" height="214" rx="10" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="36" y="176" class="label">{t('THIS APP · REMOVE FROM VOXT', '只删本应用 · 从 Voxt 移除')}</text>
          {#if phase >= 1}
            <text x="36" y="200" class="detail">{t('1 unload request: idle stops now · busy after last use', '1 请求卸载：闲的马上停 · 忙的等用完')}</text>
            <text x="36" y="226" class="detail">{t('2 voxt deletes ActNow/models/claims/voxt.json', '2 voxt 删 ActNow/models/claims/voxt.json')}</text>
            <text x="36" y="252" class="cut">{t('3 sister.json still claims → snapshot stays', '3 sister.json 还认领 → 快照留下')}</text>
            <text x="36" y="278" class="detail">{t('snapshot a8379a2 in SGLang Omni/models/ stays', '快照 a8379a2 在 SGLang Omni/models/ 留着')}</text>
            <text x="36" y="304" class="detail muted">{t('voxt.json gone · sister.json ✓ · files unchanged', 'voxt.json 没了 · sister.json ✓ · 文件没变')}</text>
          {/if}
          <rect data-path="allapps" data-all-claim={phase >= 2 ? 'none' : 'claimed'} data-all-files={phase >= 3 ? 'gone' : 'there'} data-all-note={phase >= 3 ? 'written' : 'none'} data-all-sister={phase >= 4 ? 'dropped' : 'claimed'} x="370" y="152" width="330" height="214" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="386" y="176" class="label">{t('ALL APPS · DELETE FOR ALL APPS', '所有应用一起删 · 删除所有应用')}</text>
          {#if phase >= 2}
            <text x="386" y="200" class="detail">{t('1 request unload (same rule)', '1 请求卸载（同一规则）')}</text>
            <text x="386" y="220" class="detail">{t('2 voxt deletes ActNow/models/claims/voxt.json', '2 voxt 删 ActNow/models/claims/voxt.json')}</text>
          {/if}
          {#if phase >= 3}
            <text x="386" y="246" class="cut">{t('3 deletes snapshot a8379a2 · 2.47 GB', '3 删快照 a8379a2 · 2.47 GB')}</text>
            <text x="386" y="268" class="detail">{t('in SGLang Omni/models/ · busy worker finishes last use', '在 SGLang Omni/models/ · 忙的 worker 等用完')}</text>
            <text x="386" y="292" class="detail">{t('4 voxt writes ActNow/models/removed.json', '4 voxt 写 ActNow/models/removed.json')}</text>
          {/if}
          {#if phase >= 4}
            <text x="386" y="316" class="detail">{t('5 sister refresh: reads removed.json, drops sister.json', '5 sister 刷新：读 removed.json，去掉 sister.json')}</text>
            <text x="386" y="342" class="detail muted">{t('6 card: download again before load', '6 卡片：下次加载前要重新下')}</text>
          {/if}
          {#if phase >= 5}
            <rect data-busy="lock" x="20" y="380" width="680" height="130" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="36" y="404" class="label">{t('BUSY · SEPARATE CASE (sister downloading this repo)', '忙 · 单独一种情况（sister 正在下载这个仓库）')}</text>
            <text x="36" y="430" class="detail">{t('sister holds this repo’s shared download lock · voxt asks this repo’s exclusive delete lock', 'sister 占着这个仓库的共享下载锁 · voxt 要这个仓库的独占删除锁')}</text>
            <text x="36" y="452" class="detail">{t('voxt first deletes voxt.json, then the lock request fails', 'voxt 先删 voxt.json，然后申请锁失败')}</text>
          {/if}
          {#if phase >= 6}
            <text x="36" y="478" class="cut">{t('→ BusyError · voxt.json restored', '→ BusyError · voxt.json 恢复')}</text>
            <text x="36" y="502" class="detail">{t('snapshot a8379a2 unchanged · no removed.json', '快照 a8379a2 不变 · 不写 removed.json')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.3, §3.21, §3.24 · claims.go:25-55 · manager.go:188-211', '出处：behavior.md §3.3、§3.21、§3.24 · claims.go:25-55 · manager.go:188-211')}</text>
        {/if}
      {:else if step === 4}
        <text x={W / 2} y={phone ? 14 : 30} text-anchor="middle" class="title">{t('MAKE ROOM BEFORE LOADING', '装之前先腾地方')}</text>
        <text x={W / 2} y={phone ? 28 : 52} text-anchor="middle" class="subtitle">{phone ? t(`soft target ${VOXT_FAMILY_CAP_PCT}% · loads Qwen3-ASR @ a8379a2`, `软目标 ${VOXT_FAMILY_CAP_PCT}% · 装 Qwen3-ASR @ a8379a2`) : t(`soft target = ${VOXT_FAMILY_CAP_PCT}% of ${VOXT_FAMILY_PHYSICAL_GB} GB − sister loaded · loads ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT}`, `软目标 = ${VOXT_FAMILY_PHYSICAL_GB} GB 的 ${VOXT_FAMILY_CAP_PCT}% − sister 已加载 · 装 ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT}`)}</text>
        {#if phone}
          <text x="12" y="42" class="detail">{t(`RAM ${VOXT_FAMILY_PHYSICAL_GB} GB · soft target ${VOXT_FAMILY_CAP_PCT}% = ${gb(VOXT_FAMILY_CAP_GB, 1)} GB`, `内存 ${VOXT_FAMILY_PHYSICAL_GB} GB · 软目标 ${VOXT_FAMILY_CAP_PCT}% = ${gb(VOXT_FAMILY_CAP_GB, 1)} GB`)}</text>
          <rect x="15" y="50" width={phoneBarW} height="26" rx="6" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect data-seg="sister" x="15" y="50" width={Math.round(VOXT_FAMILY_SISTER_LOADED_GB * phonePxPerGb)} height="26" fill="var(--gen)" />
          <rect data-seg="voxt" x={15 + Math.round(VOXT_FAMILY_SISTER_LOADED_GB * phonePxPerGb)} y="50" width={Math.round((phase >= 3 ? VOXT_FAMILY_OWN_LOADED_GB - VOXT_FAMILY_OWN_IDLE_GB : VOXT_FAMILY_OWN_LOADED_GB) * phonePxPerGb)} height="26" fill="var(--accent)" />
          {#if phase < 3}
            <rect data-seg="idle" x={15 + Math.round((VOXT_FAMILY_SISTER_LOADED_GB + VOXT_FAMILY_OWN_LOADED_GB - VOXT_FAMILY_OWN_IDLE_GB) * phonePxPerGb)} y="50" width={Math.round(VOXT_FAMILY_OWN_IDLE_GB * phonePxPerGb)} height="26" fill="none" stroke="var(--fg)" stroke-width="1.2" stroke-dasharray="3 2" />
          {/if}
          <rect data-seg="want" x={15 + Math.round((VOXT_FAMILY_SISTER_LOADED_GB + (phase >= 3 ? VOXT_FAMILY_OWN_LOADED_GB - VOXT_FAMILY_OWN_IDLE_GB : VOXT_FAMILY_OWN_LOADED_GB)) * phonePxPerGb)} y="50" width={Math.round(VOXT_FAMILY_WANT_GB * phonePxPerGb)} height="26" fill="var(--eos)" opacity="0.55" />
          <line x1={phoneCapX} y1="44" x2={phoneCapX} y2="82" stroke="var(--fg)" stroke-width="1.5" stroke-dasharray="4 3" />
          <text x={phoneCapX} y="90" text-anchor="middle" class="detail fine">{t(`soft target ${gb(VOXT_FAMILY_CAP_GB, 1)}`, `软目标 ${gb(VOXT_FAMILY_CAP_GB, 1)}`)}</text>
          <text x="12" y="102" class="detail fine">{phase >= 3 ? t('sister 2.5 · voxt 3.8 · want 2.47', 'sister 2.5 · voxt 3.8 · 要装 2.47') : t('sister 2.5 · voxt 5.0 (unused 1.2) · want 2.47', 'sister 2.5 · voxt 5.0（闲着 1.2）· 要装 2.47')}</text>
          <rect x="10" y="108" width="280" height="126" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="18" y="120" class="label">{t('VOXT BUDGET · Reserve 2.47 GB', 'VOXT 的预算 · Reserve 2.47 GB')}</text>
          <text x="18" y="134" class="cut">{gb(VOXT_FAMILY_CAP_GB, 1)} − {gb(VOXT_FAMILY_SISTER_LOADED_GB, 1)} = {gb(VOXT_FAMILY_BUDGET_GB, 1)} GB</text>
          <text x="18" y="146" class="detail fine muted">{t('reads ActNow/runtime/sister.json: 2.5 GB', '读 ActNow/runtime/sister.json：2.5 GB')}</text>
          {#if phase >= 1}
            <text x="18" y="160" class="detail fine">{t(`before: 5.00 + 2.47 = 7.47 · short ${gb(VOXT_FAMILY_SHORT_GB)} GB`, `装之前：5.00 + 2.47 = 7.47 · 差 ${gb(VOXT_FAMILY_SHORT_GB)} GB`)}</text>
          {/if}
          {#if phase >= 2}
            <text x="18" y="174" class="detail fine">{t('voxt unloads own idle 1.20 (largest first)', 'voxt 先卸自己闲着的 1.20（大的先）')}</text>
          {/if}
          {#if phase >= 3}
            <text x="18" y="188" class="cut">{t('6.27 ≤ 7.10 ✓ · writes runtime/voxt.json', '6.27 ≤ 7.10 ✓ · 写 runtime/voxt.json')}</text>
          {/if}
          {#if phase >= 4}
            <text x="18" y="202" class="detail fine">{t('still short? ask sister, wait 1 s, load anyway', '还不够？问 sister，等 1 秒，照样装')}</text>
          {/if}
          <text x="18" y="214" class="detail fine muted">{t('60% soft target, not a hard limit', '60% 软目标，不是硬上限')}</text>
          {#if phase >= 3}
            <text x="18" y="226" class="detail fine muted">{t('idle = no use for 60 s · largest first', '闲着 = 60 秒没用 · 大的先')}</text>
          {/if}
          <text x={W / 2} y={H - 6} text-anchor="middle" class="footnote">{t('Source: runtime.go:122-238 · 16/2.5/5/1.2 GB constructed', '出处：runtime.go:122-238 · 16／2.5／5／1.2 GB 构造')}</text>
        {:else}
          <text x="20" y="84" class="detail">{t(`RAM ${VOXT_FAMILY_PHYSICAL_GB} GB · soft target ${VOXT_FAMILY_CAP_PCT}% = ${gb(VOXT_FAMILY_CAP_GB, 1)} GB`, `内存 ${VOXT_FAMILY_PHYSICAL_GB} GB · 软目标 ${VOXT_FAMILY_CAP_PCT}% = ${gb(VOXT_FAMILY_CAP_GB, 1)} GB`)}</text>
          <rect x={BAR_X} y="94" width={BAR_W} height="30" rx="6" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect data-seg="sister" x={BAR_X} y="94" width={sisterW} height="30" fill="var(--gen)" />
          <rect data-seg="voxt" x={BAR_X + sisterW} y="94" width={voxtNowW} height="30" fill="var(--accent)" />
          {#if phase < 3}
            <rect data-seg="idle" x={BAR_X + sisterW + ownW - idleW} y="94" width={idleW} height="30" fill="none" stroke="var(--fg)" stroke-width="1.2" stroke-dasharray="3 2" />
          {/if}
          <rect data-seg="want" x={wantX} y="94" width={wantW} height="30" fill="var(--eos)" opacity="0.55" />
          <line x1={capX} y1="88" x2={capX} y2="132" stroke="var(--fg)" stroke-width="1.5" stroke-dasharray="4 3" />
          <text x={capX} y="82" text-anchor="middle" class="detail">{t(`soft target ${gb(VOXT_FAMILY_CAP_GB, 1)}`, `软目标 ${gb(VOXT_FAMILY_CAP_GB, 1)}`)}</text>
          <text x="20" y="150" class="detail">{t('sister 2.5', 'sister 2.5')}</text>
          <text x="126" y="150" class="detail">{t('voxt 5.0', 'voxt 5.0')}</text>
          {#if phase < 3}
            <text x="313" y="150" text-anchor="middle" class="detail">{t('unused 1.2', '闲着 1.2')}</text>
          {/if}
          {#if phase >= 3}
            <text x="250" y="150" class="detail">{t('unused 1.2 dropped', '卸掉没在用的 1.2')}</text>
          {/if}
          <text x="420" y="150" class="detail">{t('want 2.47', '要装 2.47')}</text>
          <rect x="20" y="180" width="330" height="170" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="206" class="label">{t('VOXT BUDGET · writes runtime/voxt.json', 'VOXT 的预算 · 写 runtime/voxt.json')}</text>
          <text x="36" y="234" class="cut">{gb(VOXT_FAMILY_CAP_GB, 1)} − {gb(VOXT_FAMILY_SISTER_LOADED_GB, 1)} = {gb(VOXT_FAMILY_BUDGET_GB, 1)} GB</text>
          <text x="36" y="262" class="detail muted">{t('reads ActNow/runtime/sister.json: sister holds 2.5 GB', '读 ActNow/runtime/sister.json：sister 占 2.5 GB')}</text>
          <rect x="370" y="180" width="330" height="170" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="386" y="206" class="label">{t(`BEFORE LOAD · ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT}`, `装之前 · ${VOXT_FAMILY_MODEL_NAME} @ ${VOXT_FAMILY_MODEL_COMMIT}`)}</text>
          <text x="386" y="234" class="cut">{t('5.00 + 2.47 = 7.47 · Reserve input 2.47', '5.00 + 2.47 = 7.47 · Reserve 输入 2.47')}</text>
          <text x="386" y="262" class="detail eos">{t(`> ${gb(VOXT_FAMILY_BUDGET_GB)} → short ${gb(VOXT_FAMILY_SHORT_GB)} GB`, `> ${gb(VOXT_FAMILY_BUDGET_GB)} → 差 ${gb(VOXT_FAMILY_SHORT_GB)} GB`)}</text>
          {#if phase >= 2}
            <text x="386" y="290" class="detail">{t('voxt unloads own idle 1.20 (largest first)', 'voxt 先卸自己闲着的 1.20（大的先）')}</text>
          {/if}
          {#if phase >= 3}
            <text x="386" y="318" class="cut">{t('6.27 ≤ 7.1 ✓ · writes runtime/voxt.json', '6.27 ≤ 7.1 ✓ · 写 runtime/voxt.json')}</text>
          {/if}
          <rect x="20" y="380" width="680" height="90" rx="10" fill="var(--bg)" stroke="var(--line)" />
          {#if phase >= 3}
            <text x="36" y="408" class="detail">{t('idle = no use for 60 s or more · largest first', '闲着 = 60 秒或更久没用 · 大的先')}</text>
          {/if}
          {#if phase >= 4}
            <text x="36" y="436" class="detail">{t('still short? voxt asks sister, waits 1 s, loads anyway (soft target)', '还不够？voxt 问 sister，等 1 秒，照样装（软目标）')}</text>
          {/if}
          {#if phase < 3}
            <text x="36" y="424" class="detail muted">{t('over the soft target: unload idle first, load anyway', '超过软目标：先卸闲着的，再照样装')}</text>
          {/if}
          <text x="36" y="456" class="detail muted">{t('soft target, not a hard limit · idle = no use for 60 s', '软目标，不是硬上限 · 闲着 = 60 秒没用')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.29; runtime.go:122-135,202-238 · 16/2.5/5.0/1.2 GB are constructed', '出处：behavior.md §3.29；runtime.go:122-135,202-238 · 16／2.5／5.0／1.2 GB 是构造的')}</text>
        {/if}
      {:else if step === 5}
        <text x={W / 2} y={phone ? 14 : 30} text-anchor="middle" class="title">{t('ONE CLIPBOARD, TWO APPS', '一个剪贴板，两个应用')}</text>
        <text x={W / 2} y={phone ? 28 : 52} text-anchor="middle" class="subtitle">{phone ? t('ActNow/runtime/<id>.json · one clipboard', 'ActNow/runtime/<id>.json · 一个剪贴板') : t('ActNow/runtime/voxt.json + sister.json · one clipboard', 'ActNow/runtime/voxt.json + sister.json · 一个剪贴板')}</text>
        {#if phone}
          <rect x="10" y="32" width="280" height="110" rx="9" fill="var(--bg)" stroke={phase >= 2 && phase < 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="18" y="44" class="label">{t('A · NORMAL RUN · same two runtime files', 'A · 正常那次 · 同样两个运行时文件')}</text>
          <text x="18" y="58" class="detail fine">{t('voxt pasting:', 'voxt 的 pasting：')}</text>
          <text x="118" y="58" class="cut" data-paste="voxt" data-state={phase >= 2 && phase < 3 ? 'true' : 'false'}>{phase >= 2 && phase < 3 ? 'true' : 'false'}</text>
          <text x="150" y="58" class="detail fine">{t('sister pasting:', 'sister 的 pasting：')}</text>
          <text x="256" y="58" class="cut" data-paste="sister" data-state={phase === 0 ? 'true' : 'false'}>{phase === 0 ? 'true' : 'false'}</text>
          <text x="18" y="72" class="detail fine muted">{t('reads sister runtime · waits ≤ 500 ms', '读 sister 运行时 · 等 ≤ 500 毫秒')}</text>
          <text x="18" y="84" class="detail fine muted">{t('writes clipboard → ⌘V → restores old', '写剪贴板 → ⌘V → 恢复旧内容')}</text>
          {#if phase >= 1}
            <text x="18" y="98" class="detail fine">{t('1 sister clears pasting: false (before 500 ms)', '1 sister 清掉 pasting: false（500 毫秒前）')}</text>
          {/if}
          {#if phase >= 2}
            <text x="18" y="110" class="detail fine">{t('2 voxt writes pasting: true', '2 voxt 写 pasting: true')}</text>
          {/if}
          {#if phase >= 3}
            <text x="18" y="123" class="detail fine">{t('3 temp text → ⌘V → restores old clipboard', '3 临时文字 → ⌘V → 恢复旧剪贴板')}</text>
            <text x="18" y="137" class="cut">{t('normal done: clipboard restored · both false', '正常做完：剪贴板恢复 · 两边都是 false')}</text>
          {/if}
          {#if phase >= 4}
            <rect data-busy="timeout" x="10" y="148" width="280" height="88" rx="9" fill="var(--bg)" stroke="var(--eos)" />
            <text x="18" y="160" class="label">{t('B · TIMEOUT RUN (separate run)', 'B · 超时那一次（单独一次运行）')}</text>
            <text x="18" y="174" class="detail fine">{t('sister pasting: true at 500 ms → voxt times out', '满 500 毫秒 sister 还是 true → voxt 等超时')}</text>
          {/if}
          {#if phase >= 5}
            <text x="18" y="187" class="detail fine">{t('voxt writes pasting: true · pastes anyway', 'voxt 写 pasting: true · 照样粘贴')}</text>
          {/if}
          {#if phase >= 6}
            <text x="18" y="200" class="detail fine eos">{t('both write/restore clipboard → may overlap', '两边都写／恢复剪贴板 → 可能重叠')}</text>
            <text x="18" y="212" class="detail fine">{t('final clipboard and pasted text: not determined', '最终剪贴板和粘出的文字：不确定')}</text>
          {/if}
          <text x={W / 2} y={H - 6} text-anchor="middle" class="footnote">{t('Source: runtime.go:240-254 · ActNow/runtime/', '出处：runtime.go:240-254 · ActNow/runtime/')}</text>
        {:else}
          <rect x="20" y="72" width="330" height="150" rx="10" fill="var(--bg)" stroke={phase >= 2 && phase < 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="36" y="96" class="label">{t('A · voxt · ActNow/runtime/voxt.json', 'A · voxt · ActNow/runtime/voxt.json')}</text>
          <text x="36" y="122" class="detail">{t('pasting:', '写 pasting：')}</text>
          <text x="124" y="122" class="cut" data-paste="voxt" data-state={phase >= 2 && phase < 3 ? 'true' : 'false'}>{phase >= 2 && phase < 3 ? 'true' : 'false'}</text>
          <text x="36" y="148" class="detail muted">{t('reads sister runtime · waits ≤ 500 ms', '读 sister 运行时 · 等 ≤ 500 毫秒')}</text>
          <text x="36" y="174" class="detail muted">{t('writes clipboard → ⌘V → restores old', '写剪贴板 → ⌘V → 恢复旧内容')}</text>
          <text x="36" y="200" class="detail">{t('normal result: temp text pasted, old clipboard restored', '正常结果：临时文字粘出，旧剪贴板恢复')}</text>
          <rect x="370" y="72" width="330" height="150" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--gen)' : 'var(--line)'} />
          <text x="386" y="96" class="label">{t('A · sister · ActNow/runtime/sister.json', 'A · sister · ActNow/runtime/sister.json')}</text>
          <text x="386" y="122" class="detail">{t('pasting:', '写 pasting：')}</text>
          <text x="474" y="122" class="cut" data-paste="sister" data-state={phase === 0 ? 'true' : 'false'}>{phase === 0 ? 'true' : 'false'}</text>
          <text x="386" y="148" class="detail muted">{t('sister writes pasting: true → voxt waits', 'sister 写 pasting: true → voxt 等')}</text>
          <text x="386" y="174" class="detail muted">{t('before 500 ms: sister clears pasting: false', '500 毫秒前：sister 清掉 pasting: false')}</text>
          <text x="386" y="200" class="detail muted">{t('sister pastes its own text, then clears', 'sister 粘自己的文字，然后清掉')}</text>
          {#if phase >= 1}
            <text x="20" y="252" class="detail">{t('1 sister writes pasting: false (before 500 ms)', '1 sister 写 pasting: false（500 毫秒前）')}</text>
          {/if}
          {#if phase >= 2}
            <text x="20" y="274" class="detail">{t('2 voxt writes pasting: true', '2 voxt 写 pasting: true')}</text>
          {/if}
          {#if phase >= 3}
            <text x="20" y="296" class="detail">{t('3 voxt writes temp text → ⌘V → restores old clipboard → clears pasting', '3 voxt 写临时文字 → ⌘V → 恢复旧剪贴板 → 清掉 pasting')}</text>
            <text x="20" y="318" class="cut">{t('normal done: clipboard restored · both flags false', '正常做完：剪贴板恢复 · 两边都是 false')}</text>
          {/if}
          {#if phase >= 4}
            <rect data-busy="timeout" x="20" y="336" width="680" height="146" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="36" y="360" class="label">{t('B · TIMEOUT RUN (separate run on the same two files)', 'B · 超时那一次（同样两个文件，单独一次运行）')}</text>
            <text x="36" y="384" class="detail">{t('at 500 ms sister is still pasting: true · voxt wait times out', '满 500 毫秒时 sister 还是 pasting: true · voxt 等超时')}</text>
            <text x="36" y="406" class="detail">{t('voxt writes its own pasting: true and pastes', 'voxt 写自己的 pasting: true，然后粘贴')}</text>
          {/if}
          {#if phase >= 5}
            <text x="36" y="430" class="cut">{t('both paste while their flags are true', '两边都带着 true 粘贴')}</text>
          {/if}
          {#if phase >= 6}
            <text x="36" y="454" class="detail eos">{t('both write and restore the clipboard → the two pastes can overlap', '两边都写并恢复剪贴板 → 两次粘贴可能重叠')}</text>
            <text x="36" y="474" class="detail">{t('final clipboard and pasted text: not determined by this rule', '最终剪贴板和粘出的文字：不确定')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: behavior.md §3.29; runtime.go:240-254 · ActNow/runtime/<id>.json carries the pasting flag', '出处：behavior.md §3.29；runtime.go:240-254 · ActNow/runtime/<id>.json 带着粘贴标记')}</text>
        {/if}
      {/if}
      {#if !reduced}<LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? (step === 0 ? 222 : step === 1 ? 135 : step === 2 ? H - 42 : step === 3 ? 37 : step === 4 ? 114 : 156) : 20} />{/if}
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
  .detail.fine { font-size: 10px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .mono, .footnote { font-size: 11px; }
  }
</style>
