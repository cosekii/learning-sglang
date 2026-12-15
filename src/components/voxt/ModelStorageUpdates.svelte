<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_MODEL_FILE_COUNT,
    VOXT_MODEL_WEIGHTS_BYTES,
    VOXT_MODEL_VOCAB_BYTES,
    VOXT_MODEL_TOTAL_BYTES,
    VOXT_MODEL_TOTAL_GB,
    VOXT_MODEL_VAD_BYTES,
    VOXT_MODEL_JOB_BYTES,
    VOXT_MODEL_VAD_FILE_COUNT,
    VOXT_MODEL_JOB_FILE_COUNT,
    VOXT_MODEL_APP_RATIO,
    VOXT_APP_MB,
    VOXT_DOWNLOAD_RESERVE_GB,
    VOXT_SERVER_IDLE_MINUTES,
    VOXT_SERVER_START_TIMEOUT_S,
    VOXT_MODEL_COMMIT,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'The model is a separate download, about nine times the app. The model files, the model server and the app have different results.',
    captionZh: '模型是单独下载的，约是应用的 9 倍。模型文件、模型服务器和应用，结果各不相同。',
  }, {
    caption: "One pinned snapshot fixes the model's exact files.",
    captionZh: '一个固定快照固定了模型的确切文件。',
  }, {
    caption: 'One download job brings the model and a second small model. It resumes, keeps room, and checks each file.',
    captionZh: '一个下载任务会带来主模型和第二个小模型。它会续传、留出空位、逐个校验文件。',
  }, {
    caption: 'Using a model starts its server; the first request waits for ready. Ten idle minutes request a stop; its files stay.',
    captionZh: '用模型会启动服务器，第一个请求等它就绪。空闲 10 分钟后再请求停止，文件留着。',
  }, {
    caption: 'Deleting one model runs four events for one scope. This App or All Apps picks which files go; a lock held makes it fail.',
    captionZh: '删一个模型按顺序做四件事，一次只选一个范围。只删本应用留共享文件，所有应用删掉；锁被占就失败。',
  }, {
    caption: 'A feed is a list of new versions. Without one, a DMG whose name holds the new version.',
    captionZh: '更新源是一份新版本清单。没有它时，只有文件名带新版本的 DMG 才匹配。',
  }, {
    caption: 'Downloads, deletes, unloads, and in-app updates each have their own finish line. A locked delete fails instead.',
    captionZh: '下载、删除、卸载和应用内更新，各有各的完成线。锁被占的删除会失败。',
  }];
  const ariaLabels = [{
    en: 'The 2.47 gigabyte model arrives separately and is about nine times the 280 megabyte app. The total is 2,467,856,503 bytes; divided by 280,000,000 app bytes, the ratio is about 8.8. Three things have different lifetimes: model files on disk; the local model server, which turns recorded audio into text, starts on first use, runs in memory, and is asked to stop after ten minutes with no use; and the app on disk. Chapters 4 and 10 already introduced the server and the files; this step adds one idea, that their results differ: an app update downloads no model, a server stop deletes no file, deleting a model requests removal of its files and updates no app.',
    zh: '2.47 GB 模型单独下载，约是 280 MB 应用的 9 倍。模型共 2,467,856,503 字节，除以应用的字节数 280,000,000，约为 8.8 倍。三样东西有不同寿命：磁盘上的模型文件；把录下的音频变成文字、第一次使用时启动、读进内存、十分钟没人用后被要求停止的本地模型服务器；磁盘上的应用。第 4、10 章已经介绍过这个服务器和这些文件；本步只加一个概念：它们的结果各不相同。更新应用不下载模型，停服务器不删文件，删模型会请求删除模型文件，不更新应用。',
  }, {
    en: 'A pinned snapshot means one exact version. The commit fixes nine tested files. A fingerprint is an ID made from a file\'s bytes, so it catches a changed or broken file. The weights file is stored in git LFS (large-file storage) and uses a SHA-256 fingerprint; the other files use git\'s content ID, called a git blob ID. Both check this pinned commit\'s file bytes. The total is the nine-file sum from Step 1. The snapshot folder on disk uses the full forty-character commit.',
    zh: '固定快照就是一个确定的版本。提交固定了测试过的九个文件。指纹是根据文件字节算出的标记，能发现文件变了或坏了。权重文件存在 git LFS（大文件存储）里，用 SHA-256 指纹；其他文件用 git 的内容标记 git blob ID。两者都核对这个固定提交的文件字节。总数来自第 1 步的九文件求和。磁盘上的快照文件夹使用完整的 40 位提交。',
  }, {
    en: 'One download job brings the model and the small models it needs. A cancel keeps the bytes already here and the next start continues; on the shown job an earlier start cancels at 40 percent and the next start carries it through 70 percent to full, then all eleven files pass their checks. LFS files are checked with SHA-256 and other files with git blob IDs; a mismatch is an error. On a fresh install the job is done only when all nine model files and the two VAD files pass their checks, eleven files in all; once the VAD is already on disk, a later job skips it and covers only the model\'s nine. Two gigabytes is a download reserve, free space kept on the disk, not model bytes; zero lets hfhub, the download helper, use its own 2 GB default. The 1.24 megabyte Silero voice detector is a second small model the main model needs, with its own two files, that finds speech and rides in the same job.',
    zh: '一个下载任务带来模型和它需要的小模型。取消后已经下到的字节留着，下次接着下；图上的例子里，前一次在 40% 取消，下次从 40% 接着下，经过 70% 到满，最后十一个文件全部校验通过。LFS 文件用 SHA-256 校验，其他文件用 git blob ID，不对就报错。全新安装时，九个模型文件和两个 VAD 文件全部校验通过，共十一个文件，任务才算完成；VAD 已经在磁盘上后，后来的任务就跳过它，只下模型的九个。2 GB 是下载要留的空位，是磁盘上要空出来的空间，不是模型字节；设成 0 就用 hfhub（下载助手）默认的 2 GB。1.24 MB 的 Silero 语音检测器是主模型需要的第二个小模型，有它自己的两个文件，负责找出语音，也在同一个任务里。',
  }, {
    en: 'The model files stay on disk. Using a model starts the speech server, a separate program that loads the model into memory. The Silero voice detector has its own small server. Automatic mode asks the speech server to stop after ten idle minutes; the unload finishes when the process exits. Settings offers 5, 15, 30 or 60 minutes, or keep until quit. The next use starts it again. The in-memory panel\'s last row is the first request: while the server is starting it waits for ready, then its first text comes back, and after that it is idle again. A start attempt that is not ready within 180 seconds is killed; if no attempt becomes ready, the first request gets an error instead of text.',
    zh: '模型文件留在磁盘上。用模型会启动语音服务器，它是把模型读进内存的另一个程序。Silero 语音检测器有自己的小服务器。自动模式在十分钟没有请求后请求服务器停止，卸载在进程退出时才算完成。第一个请求要等服务器就绪，才拿到第一段返回的文字；设置里可以选 5、15、30 或 60 分钟，也可以一直留到退出应用。下次用会再启动。一次启动 180 秒还没就绪就被终止；所有尝试都不就绪，第一个请求拿到错误，不是文字。',
  }, {
    en: 'Deleting one model is one run with one scope. Under SUCCESS RUN the four events go in order: REQUEST UNLOAD only asks the speech server to stop, so the process may still run; STOP DOWNLOAD cancels Voxt\'s own download; DROP CLAIM removes Voxt\'s keep-this-model record; REQUEST DELETE asks for file removal. The line under them counts event one of four to four of four, and each card reads asked, stopped, dropped or requested. Under ONE SCOPE PER RUN the two outcomes are alternatives, not two results of one run: CASE A This App keeps files another app claims or loads, and CASE B All Apps removes the files even in use and writes a tombstone. CASE C is a different run: after our claim is dropped, the delete asks for an exclusive repo lock without waiting; another app holds that lock, so the saved claim is restored and the delete returns BusyError, and DeleteSnapshot never runs, so no file is removed.',
    zh: '删除一个模型是一次运行、一个范围。SUCCESS RUN 下面四件事按顺序：请求卸载只是让语音服务器停，进程可能还在跑；停下载取消 Voxt 自己的下载；丢认领去掉 Voxt「要留着这个模型」的记录；请求删除发出删文件的请求。卡下面的计数从第 1 件走到第 4 件，每张卡写着已请求、已停、已去掉或已请求删除。ONE SCOPE PER RUN 下面是两个二选一的结果，不是同一次运行的两个结果：CASE A 只删本应用，别的应用还在认领或加载的文件留着；CASE B 所有应用一起删，别的应用还在用也删，并写一个墓碑。CASE C 是另一次运行：认领去掉之后，删除不等待地申请独占的仓库锁；别的应用占着这把锁，所以存下来的认领被放回去，删除返回 BusyError，DeleteSnapshot 不执行，文件也没删。',
  }, {
    en: "An app update has two routes, and the feed is the update manifest, the list of new versions, that the first route reads. A release build with that feed checks it every 24 hours; when it lists Voxt 2.1.0, the card reads listed in feed. The updater then replaces the app bundle, with its helper, while Voxt 2.0.0 runs; from that swap the card reads on disk, and a card asks for a restart. The helper is the companion program from Chapter 2. The running app stays 2.0.0 while the helper on disk becomes 2.1.0; the app's helper manager compares the two versions, sees 2.0.0 is not 2.1.0, and refuses to start helper 2.1.0. A restart puts app 2.1.0 in place, so app 2.1.0 and helper 2.1.0 match again. A release build without a feed cannot replace itself: it reads GitHub's newest release, and an asset matches only when its name ends in .dmg and holds the new version string 2.1.0, so Voxt-2.1.0.dmg matches and Voxt-2.0.0.dmg does not; a match downloads that DMG, and only when none matches does it open the release page. A development build has no updater. Neither route touches the model folder.",
    zh: '应用更新有两条路，更新源就是第一条路读的更新清单，也就是新版本清单。发布版有这个更新源时每 24 小时查一次；清单里列出 Voxt 2.1.0 时，卡片标「在清单里」。更新器随后替换应用包和它带的 helper，此时 Voxt 2.0.0 还在运行；换包后卡片改标「在磁盘上」，并请用户重启。helper 是第 2 章讲的辅助程序。运行的应用仍是 2.0.0，磁盘上的 helper 变成 2.1.0；应用的 helper 管理器把两个版本一比，2.0.0 不等于 2.1.0，就不启动 helper 2.1.0。重启后应用 2.1.0 上场，应用 2.1.0 和 helper 2.1.0 又相同。发布版没有更新源时不能替换自己：它读 GitHub 上最新的发布，资源名以 .dmg 结尾、并且含新版本字符串 2.1.0 才算匹配，所以 Voxt-2.1.0.dmg 匹配，Voxt-2.0.0.dmg 不匹配；匹配就下载那个 DMG，只有都没有匹配时才打开发布页。开发版没有更新器。两条路都不动模型文件夹。',
  }, {
    en: 'Four actions finish in four ways, and each row names its thing, its action and its done-when condition. On this fresh-install job, a download is done when the nine model files and the two VAD files all pass their checks, eleven files in all, and the files sit in the library; a later job that already has the VAD checks only the model\'s nine. A delete is done when Voxt\'s claim is dropped and the chosen scope is applied: with This App the files go only when no other app claims or loads them, otherwise the shared files stay; with All Apps a successful delete removes them even in use and writes a tombstone. A repo lock held by another app makes the delete fail, not finish: it returns BusyError, and the claim and files are unchanged. The delete request also asks for an unload but does not wait for the server process to exit. An unload is done when the server process exits and frees memory. An in-app update is done after the app bundle is replaced and the app restarts. Each row shows a status chip that moves from in progress to done: this download goes from checking to 11/11, the delete from in library to done, the server from running to exited, the app bundle from old to restarted. The four completion tests are distinct; the row order is only how they are shown. Updating the app downloads no model, stopping the server deletes no file, and deleting a model updates no app. The next panel asks which sounds Voxt records in a meeting: the microphone, other apps, or both.',
    zh: '四个动作有四种收尾，每一行都写明它的东西、动作和算完成的条件。这次全新安装的下载，九个模型文件和两个 VAD 文件全部校验通过，共十一个文件，文件进入模型库，才算完成；VAD 已经在磁盘上后，后来的任务只校验模型的九个。删除在 Voxt 的认领去掉、所选范围处理完时完成：只删本应用时，只有没有别的应用认领或加载才删文件，否则共享文件留着；所有应用一起删时，成功就删，即使别人在用，并留一个墓碑。别的应用占着这个模型的仓库锁时，删除是失败，不是完成：返回 BusyError，认领和文件都不变。删除请求也会请求卸载，但不等服务器进程退出。卸载在服务器进程退出、内存释放时完成。应用内更新在应用包被替换、应用重启后完成。每一行都有一个状态小框，从进行中变成完成：这次下载从校验中变成 11/11，删除从在模型库里变成已完成，服务器从运行中变成已退出，应用包从旧包变成已重启。四种完成条件各不相同；图上的先后只是展示顺序。更新应用不下载模型，停服务器不删文件，删模型不更新应用。下一幅图问会议会录下哪些声音：麦克风、其他应用，还是两者都录。',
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
  const H = $derived((phone ? [690, 610, 700, 170, 340, 720, 590] : [470, 450, 460, 300, 440, 525, 525])[step]);

  const PHASE_COUNTS = [4, 4, 4, 4, 4, 6, 5];
  const PHASE_MS = 900;
  const REST_MS = 2200;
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
  const motionFrames = (isPhone: boolean, s: number): { x: number; y: number; w: number; h: number }[] => (isPhone ? [
    [{ x: 15, y: 64, w: 270, h: 112 }, { x: 15, y: 64, w: 270, h: 112 }, { x: 15, y: 583, w: 270, h: 44 }, { x: 29, y: 36, w: 246, h: 14 }],
    [{ x: 15, y: 64, w: 270, h: 110 }, { x: 22, y: 241, w: 256, h: 38 }, { x: 22, y: 287, w: 256, h: 56 }, { x: 22, y: 352, w: 256, h: 13 }],
    [{ x: 24, y: 78, w: 252, h: 98 }, { x: 24, y: 78, w: 252, h: 98 }, { x: 24, y: 78, w: 252, h: 98 }, { x: 24, y: 140, w: 252, h: 38 }],
    [{ x: 10, y: 44, w: 280, h: 74 }, { x: 158, y: 44, w: 132, h: 74 }, { x: 158, y: 44, w: 132, h: 74 }, { x: 158, y: 44, w: 132, h: 74 }],
    [{ x: 10, y: 78, w: 280, h: 16 }, { x: 10, y: 102, w: 280, h: 16 }, { x: 10, y: 126, w: 280, h: 16 }, { x: 10, y: 150, w: 280, h: 16 }],
    [{ x: 15, y: 64, w: 270, h: 150 }, { x: 15, y: 64, w: 270, h: 150 }, { x: 15, y: 226, w: 270, h: 220 }, { x: 15, y: 64, w: 270, h: 150 }, { x: 12, y: 530, w: 276, h: 163 }, { x: 12, y: 530, w: 276, h: 146 }],
    [{ x: 15, y: 62, w: 270, h: 342 }, { x: 10, y: 61, w: 280, h: 50 }, { x: 10, y: 124, w: 280, h: 104 }, { x: 10, y: 290, w: 280, h: 49 }, { x: 10, y: 352, w: 280, h: 49 }],
  ] : [
    [{ x: 20, y: 72, w: 212, h: 225 }, { x: 20, y: 72, w: 212, h: 225 }, { x: 191, y: 413, w: 338, h: 28 }, { x: 239, y: 38, w: 242, h: 15 }],
    [{ x: 20, y: 74, w: 250, h: 190 }, { x: 310, y: 110, w: 380, h: 44 }, { x: 310, y: 158, w: 380, h: 56 }, { x: 310, y: 219, w: 380, h: 18 }],
    [{ x: 44, y: 84, w: 632, h: 92 }, { x: 44, y: 84, w: 632, h: 92 }, { x: 44, y: 84, w: 632, h: 92 }, { x: 44, y: 152, w: 632, h: 26 }],
    [{ x: 20, y: 64, w: 676, h: 156 }, { x: 370, y: 150, w: 318, h: 64 }, { x: 370, y: 150, w: 318, h: 64 }, { x: 370, y: 150, w: 318, h: 64 }],
    [{ x: 20, y: 84, w: 158, h: 80 }, { x: 193, y: 84, w: 158, h: 80 }, { x: 366, y: 84, w: 158, h: 80 }, { x: 539, y: 84, w: 158, h: 80 }],
    [{ x: 20, y: 72, w: 330, h: 190 }, { x: 20, y: 72, w: 330, h: 190 }, { x: 370, y: 72, w: 330, h: 190 }, { x: 20, y: 72, w: 330, h: 190 }, { x: 16, y: 352, w: 688, h: 88 }, { x: 16, y: 352, w: 688, h: 60 }],
    [{ x: 25, y: 65, w: 679, h: 237 }, { x: 25, y: 77, w: 679, h: 35 }, { x: 25, y: 127, w: 679, h: 68 }, { x: 25, y: 211, w: 679, h: 33 }, { x: 25, y: 259, w: 679, h: 33 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);

  const gb = VOXT_MODEL_TOTAL_GB.toFixed(2);
  const weightsGb = (VOXT_MODEL_WEIGHTS_BYTES / 1_000_000_000).toFixed(2);
  const vocabMb = (VOXT_MODEL_VOCAB_BYTES / 1_000_000).toFixed(2);
  const vadMb = (VOXT_MODEL_VAD_BYTES / 1_000_000).toFixed(2);
  const vadShare = (VOXT_MODEL_VAD_BYTES / VOXT_MODEL_JOB_BYTES * 100).toFixed(2);
  const commitShort = VOXT_MODEL_COMMIT.slice(0, 7);
  const ratio = Math.round(VOXT_MODEL_APP_RATIO);
  const ratioExact = VOXT_MODEL_APP_RATIO.toFixed(1);
  const totalBytes = VOXT_MODEL_TOTAL_BYTES.toLocaleString('en-US');
  const weightsBytes = VOXT_MODEL_WEIGHTS_BYTES.toLocaleString('en-US');
  const otherBytes = (VOXT_MODEL_TOTAL_BYTES - VOXT_MODEL_WEIGHTS_BYTES).toLocaleString('en-US');
  const appBytes = (VOXT_APP_MB * 1_000_000).toLocaleString('en-US');
  const vadBytes = VOXT_MODEL_VAD_BYTES.toLocaleString('en-US');
  const vocabBytes = VOXT_MODEL_VOCAB_BYTES.toLocaleString('en-US');
  const jobBytes = VOXT_MODEL_JOB_BYTES.toLocaleString('en-US');
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="ms-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t(`THE MODEL IS ABOUT ${ratio}× THE APP`, `模型约是应用的 ${ratio} 倍`)}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{phase < 3 ? t('the model arrives separately from the app', '模型和应用分开下载') : phone ? t(`${totalBytes} ÷ ${appBytes} ≈ ${ratioExact}×`, `${totalBytes} ÷ ${appBytes} ≈ ${ratioExact}×`) : t(`model size ÷ app size = ${totalBytes} ÷ ${appBytes} ≈ ${ratioExact}×`, `模型大小 ÷ 应用大小 = ${totalBytes} ÷ ${appBytes} ≈ ${ratioExact}×`)}</text>
        {#if !phone}
          <rect x="20" y="72" width="212" height="225" rx="12" fill="var(--bg)" stroke="var(--accent)" />
          <text x="126" y="98" text-anchor="middle" class="label blue">{t('MODEL FILES', '模型文件')}</text>
          <text x="126" y="145" text-anchor="middle" class="result">{phase === 0 ? '0 B' : `≈ ${gb} GB`}</text>
          <text x="126" y="178" text-anchor="middle" class="detail">{phase === 0 ? t('0 files · not yet downloaded', '0 个文件 · 还没下载') : t(`the model's ${VOXT_MODEL_FILE_COUNT} files`, `模型的 ${VOXT_MODEL_FILE_COUNT} 个文件`)}</text>
          <text x="126" y="200" text-anchor="middle" class="detail">{phase === 0 ? t('the model library is a Mac folder', '模型库就是一个 Mac 文件夹') : t('the model library = a Mac folder', '模型库 = 一个 Mac 文件夹')}</text>
          <text x="126" y="222" text-anchor="middle" class="detail">{t('downloaded after install', '装好应用后再下载')}</text>

          <rect x="254" y="72" width="212" height="225" rx="12" fill="var(--bg)" stroke="var(--gen)" />
          <text x="360" y="98" text-anchor="middle" class="label amber">{t('MODEL SERVER · A PROGRAM', '模型服务器 · 一个程序')}</text>
          <text x="360" y="145" text-anchor="middle" class="result">{t('not started yet', '还没启动')}</text>
          <text x="360" y="178" text-anchor="middle" class="detail">{t('local server turns audio into text', '本地服务器把音频变成文字')}</text>
          <text x="360" y="200" text-anchor="middle" class="detail">{t('starts on first use', '第一次用时启动')}</text>
          <text x="360" y="222" text-anchor="middle" class="detail">{t('10 min no use → stop', '没人用 10 分钟 → 停')}</text>

          <rect x="488" y="72" width="212" height="225" rx="12" fill="var(--bg)" stroke="var(--accent)" />
          <text x="594" y="98" text-anchor="middle" class="label blue">{t('APP', '应用')}</text>
          <text x="594" y="145" text-anchor="middle" class="result">{VOXT_APP_MB} MB</text>
          <text x="594" y="178" text-anchor="middle" class="detail">{t('the app you opened', '你打开的应用')}</text>
          <text x="594" y="200" text-anchor="middle" class="detail">{t('installed separately', '单独安装')}</text>

          <rect x="150" y="316" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="168" y="326" class="detail">{t('a file on disk', '磁盘上的文件')}</text>
          <rect x="360" y="316" width="12" height="12" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="378" y="326" class="detail">{t('a program', '一个程序')}</text>

          <text x="28" y="352" class="pt">·</text>
          <text x="38" y="352" class="detail">{phase === 0 ? t('an app update downloads no model', '更新应用不下载模型') : t(`an app update downloads no model; the ${gb} GB stays`, `更新应用不下载模型；${gb} GB 留着`)}</text>
          <text x="28" y="376" class="pt">·</text>
          <text x="38" y="376" class="detail">{phase === 0 ? t('a server stop deletes no file', '停服务器不删文件') : t(`a server stop deletes no file; the ${gb} GB stays`, `停服务器不删文件；${gb} GB 留着`)}</text>
          <text x="28" y="400" class="pt">·</text>
          <text x="38" y="400" class="detail">{phase === 0 ? t('deleting a model requests removal of its files', '删模型会请求删除模型文件') : t(`deleting a model requests removal of its files; the ${VOXT_APP_MB} MB stays`, `删模型会请求删除模型文件；${VOXT_APP_MB} MB 留着`)}</text>
          <text x={W / 2} y="424" text-anchor="middle" class="formula">{phase < 2 ? '' : `model.safetensors ${weightsBytes} B + other ${otherBytes} B = total ${totalBytes} B ≈ ${gb} GB`}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('B = bytes; 1 MB = 1,000,000 B; 1 GB = 1,000,000,000 B', 'B = 字节；1 MB = 1,000,000 B；1 GB = 1,000,000,000 B')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('280 MB = 280,000,000 B; 2.47 GB is rounded. Sources: catalog.go:205-213, docs/release.md.', '280 MB = 280,000,000 B；2.47 GB 是四舍五入。出处：catalog.go:205-213、docs/release.md。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="112" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="150" y="86" text-anchor="middle" class="label blue">{t('MODEL FILES', '模型文件')}</text>
          <text x="150" y="118" text-anchor="middle" class="result">{phase === 0 ? '0 B' : `≈ ${gb} GB`}</text>
          <text x="150" y="142" text-anchor="middle" class="detail">{phase === 0 ? t('0 files · not yet downloaded', '0 个文件 · 还没下载') : t(`the model's ${VOXT_MODEL_FILE_COUNT} files`, `模型的 ${VOXT_MODEL_FILE_COUNT} 个文件`)}</text>
          <text x="150" y="162" text-anchor="middle" class="detail">{phase === 0 ? t('the model library is a Mac folder', '模型库就是一个 Mac 文件夹') : t('model library = Mac folder, downloaded later', '模型库 = Mac 文件夹，后来下载')}</text>

          <rect x="15" y="186" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="150" y="208" text-anchor="middle" class="label amber">{t('MODEL SERVER · A PROGRAM', '模型服务器 · 一个程序')}</text>
          <text x="150" y="240" text-anchor="middle" class="result">{t('not started yet', '还没启动')}</text>
          <text x="150" y="262" text-anchor="middle" class="detail">{t('local server turns audio into text', '本地服务器把音频变成文字')}</text>
          <text x="150" y="280" text-anchor="middle" class="detail">{t('starts on first use · 10 min no use → stop', '第一次用时启动 · 没人用 10 分钟 → 停')}</text>

          <rect x="15" y="296" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="150" y="318" text-anchor="middle" class="label blue">{t('APP', '应用')}</text>
          <text x="150" y="350" text-anchor="middle" class="result">{VOXT_APP_MB} MB</text>
          <text x="150" y="372" text-anchor="middle" class="detail">{t('not the model', '不是模型')}</text>

          <rect x="30" y="414" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="424" class="detail">{t('a file on disk', '磁盘上的文件')}</text>
          <rect x="160" y="414" width="12" height="12" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="178" y="424" class="detail">{t('a program', '一个程序')}</text>

          <text x="20" y="458" class="pt">·</text>
          <text x="30" y="458" class="detail">{phase === 0 ? t('an app update downloads no model', '更新应用不下载模型') : t('an app update downloads no model;', '更新应用不下载模型；')}</text>
          {#if phase > 0}
            <text x="30" y="478" class="detail">{t(`the ${gb} GB stays`, `${gb} GB 留着`)}</text>
          {/if}
          <text x="20" y="504" class="pt">·</text>
          <text x="30" y="504" class="detail">{phase === 0 ? t('a server stop deletes no file', '停服务器不删文件') : t('a server stop deletes no file;', '停服务器不删文件；')}</text>
          {#if phase > 0}
            <text x="30" y="524" class="detail">{t(`the ${gb} GB stays`, `${gb} GB 留着`)}</text>
          {/if}
          <text x="20" y="550" class="pt">·</text>
          <text x="30" y="550" class="detail">{phase === 0 ? t('deleting a model requests removal of its files', '删模型会请求删除模型文件') : t('deleting a model requests removal of its files;', '删模型会请求删除模型文件；')}</text>
          {#if phase > 0}
            <text x="30" y="570" class="detail">{t(`the ${VOXT_APP_MB} MB stays`, `${VOXT_APP_MB} MB 留着`)}</text>
          {/if}
          <text x={W / 2} y="590" text-anchor="middle" class="formula">{phase < 2 ? '' : `model.safetensors ${weightsBytes} B`}</text>
          <text x={W / 2} y="610" text-anchor="middle" class="formula">{phase < 2 ? '' : `+ other ${otherBytes} B`}</text>
          <text x={W / 2} y="630" text-anchor="middle" class="formula">{phase < 2 ? '' : `= total ${totalBytes} B ≈ ${gb} GB`}</text>
          <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('B = bytes; 1 MB = 1,000,000 B; 1 GB = 1,000,000,000 B', 'B = 字节；1 MB = 1,000,000 B；1 GB = 1,000,000,000 B')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('280 MB = 280,000,000 B; 2.47 GB is rounded.', '280 MB = 280,000,000 B；2.47 GB 是四舍五入。')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('MODEL FILES · ONE PINNED SNAPSHOT', '模型文件 · 一个固定快照')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('pinned = saved version · fingerprint = ID from bytes', '固定 = 保存的版本 · 指纹 = 按字节算的 ID')}</text>
        {#if !phone}
          <rect x="20" y="74" width="250" height="110" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="40" y="98" class="label">{t('REPO · ONLINE HOME', '仓库 · 网上地址')}</text>
          <text x="40" y="122" class="mono">mlx-community/</text>
          <text x="40" y="142" class="mono">Qwen3-ASR-1.7B-8bit</text>
          <text x="40" y="168" class="label">{t('commit', '提交')} {commitShort} {t('= one saved version', '= 一个保存的版本')}</text>
          <line x1="272" y1="129" x2="294" y2="129" stroke="var(--muted)" stroke-width="2" marker-end="url(#ms-arrow)" />
          <rect x="300" y="74" width="400" height="190" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="316" y="98" class="label">{t(`9 FILES (STEP 1) · TOTAL ≈ ${gb} GB`, `第 1 步的 ${VOXT_MODEL_FILE_COUNT} 个文件 · 总 ≈ ${gb} GB`)}</text>
          <text x="316" y="124" class="mono">model.safetensors</text>
          <text x="684" y="124" text-anchor="end" class="mono">{weightsGb} GB</text>
          <text x="316" y="142" class="mono small">{phase >= 1 ? '✓ ' : ''}{t('LFS file (big) → SHA-256 bf304b…', 'LFS 文件（大）→ SHA-256 bf304b…')}</text>
          <text x="316" y="172" class="mono">vocab.json</text>
          <text x="684" y="172" text-anchor="end" class="mono">{vocabMb} MB</text>
          <text x="316" y="190" class="mono small">{phase >= 2 ? '✓ ' : ''}{t('other file → git blob ID (byte ID)', '其他文件 → git blob ID（字节 ID）')}</text>
          <text x="316" y="208" class="mono small">{vocabBytes} B ≈ {vocabMb} MB</text>
          <text x="316" y="230" class="detail">{phase >= 3 ? t(`… and ${VOXT_MODEL_FILE_COUNT - 2} more files · all pass`, `… 还有 ${VOXT_MODEL_FILE_COUNT - 2} 个文件 · 全过`) : t(`… and ${VOXT_MODEL_FILE_COUNT - 2} more files`, `… 还有 ${VOXT_MODEL_FILE_COUNT - 2} 个文件`)}</text>
          <text x="316" y="254" class="mono small">{t("both check this commit's bytes", '两者都核对这个提交的字节')}</text>
          <text x="40" y="316" class="label">{t("ON DISK · THIS COMMIT'S FILES", '在磁盘上 · 这个提交的文件')}</text>
          <text x="40" y="340" class="mono small">models--mlx-community--Qwen3-ASR-1.7B-8bit</text>
          <text x="40" y="358" class="mono small">  snapshots/{VOXT_MODEL_COMMIT}</text>
          <text x="28" y="392" class="pt">·</text>
          <text x="38" y="392" class="detail">{t('a repo can change; the commit fixes the tested files', '仓库会变；提交固定了测试过的文件')}</text>
          <text x="28" y="416" class="pt">·</text>
          <text x="38" y="416" class="detail">{t("one byte ID per file: SHA-256 for the big file, git's ID for the others", '每个文件一个字节 ID：大文件用 SHA-256，其他用 git 的 ID')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Sources: internal/models/catalog.go, hub.go.', '出处：internal/models/catalog.go、hub.go。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="110" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="86" class="label">{t('REPO · ONLINE HOME', '仓库 · 网上地址')}</text>
          <text x="30" y="108" class="mono">mlx-community/</text>
          <text x="30" y="128" class="mono">Qwen3-ASR-1.7B-8bit</text>
          <text x="30" y="154" class="label">{t('commit', '提交')} {commitShort} {t('= saved version', '= 保存的版本')}</text>
          <line x1="150" y1="176" x2="150" y2="196" stroke="var(--muted)" stroke-width="2" marker-end="url(#ms-arrow)" />
          <rect x="15" y="202" width="270" height="240" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="226" class="label">{t(`9 FILES (STEP 1) · TOTAL ≈ ${gb} GB`, `第 1 步的 ${VOXT_MODEL_FILE_COUNT} 个文件 · 总 ≈ ${gb} GB`)}</text>
          <text x="30" y="254" class="mono">model.safetensors</text>
          <text x="30" y="272" class="mono small">{phase >= 1 ? '✓ ' : ''}{weightsGb} GB · {t('LFS (big) → SHA-256', 'LFS（大）→ SHA-256')}</text>
          <text x="30" y="300" class="mono">vocab.json</text>
          <text x="30" y="318" class="mono small">{phase >= 2 ? '✓ ' : ''}{vocabMb} MB · {t('git blob ID (byte ID)', 'git blob ID（字节 ID）')}</text>
          <text x="30" y="336" class="mono small">{vocabBytes} B ≈ {vocabMb} MB</text>
          <text x="30" y="364" class="detail">{phase >= 3 ? t(`… and ${VOXT_MODEL_FILE_COUNT - 2} more files · both checks pass`, `… 还有 ${VOXT_MODEL_FILE_COUNT - 2} 个文件 · 两种校验都过`) : t(`… and ${VOXT_MODEL_FILE_COUNT - 2} more files`, `… 还有 ${VOXT_MODEL_FILE_COUNT - 2} 个文件`)}</text>
          <text x="30" y="382" class="mono small">models--mlx-community--</text>
          <text x="30" y="402" class="mono small">Qwen3-ASR-1.7B-8bit/snapshots/</text>
          <text x="30" y="422" class="mono small">{VOXT_MODEL_COMMIT}</text>
          <text x="20" y="474" class="pt">·</text>
          <text x="30" y="474" class="detail">{t('a repo can change; the commit', '仓库会变；提交')}</text>
          <text x="30" y="494" class="detail">{t('fixes the tested files', '固定了测试过的文件')}</text>
          <text x="20" y="520" class="pt">·</text>
          <text x="30" y="520" class="detail">{t('one byte ID per file:', '每个文件一个字节 ID：')}</text>
          <text x="30" y="540" class="detail">{t("SHA-256 for big, git's ID for others", '大文件 SHA-256，其他 git ID')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: internal/models/catalog.go.', '出处：internal/models/catalog.go。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ONE DOWNLOAD JOB · FOUR PARTS', '一个下载任务 · 四个部分')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('resume · room · checks · vad', '续传 · 空位 · 校验 · VAD')}</text>
        {#if !phone}
          <rect x="30" y="74" width="660" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="50" y="98" class="label">{t('DOWNLOAD · ONE JOB', '下载 · 一个任务')}</text>
          <rect x="50" y="112" width="620" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect x="50" y="112" width={phase === 0 ? 248 : phase === 1 ? 434 : 620} height="26" rx="6" fill="var(--accent)" />
          <line x1="298" y1="106" x2="298" y2="144" stroke="var(--eos)" stroke-width="2" />
          <text x="50" y="162" class="detail">{phase === 0 ? t('Cancel here; these bytes stay.', '在这里取消；这些字节留着。') : phase === 1 ? t('The next start continues from here.', '下次从这里接着下。') : phase === 2 ? t('The resumed download fills the bar.', '续传把进度条下满。') : t(`Fresh install: model ${VOXT_MODEL_FILE_COUNT}/${VOXT_MODEL_FILE_COUNT} + VAD ${VOXT_MODEL_VAD_FILE_COUNT}/${VOXT_MODEL_VAD_FILE_COUNT}; job ${VOXT_MODEL_JOB_FILE_COUNT}/${VOXT_MODEL_JOB_FILE_COUNT} done.`, `全新安装：主模型 ${VOXT_MODEL_FILE_COUNT}/${VOXT_MODEL_FILE_COUNT} + VAD ${VOXT_MODEL_VAD_FILE_COUNT}/${VOXT_MODEL_VAD_FILE_COUNT}；任务 ${VOXT_MODEL_JOB_FILE_COUNT}/${VOXT_MODEL_JOB_FILE_COUNT} 完成。`)}</text>
          <text x="670" y="162" text-anchor="end" class="mono">{gb} GB{phase === 3 ? ' ✓' : ''}</text>

          <rect x="30" y="212" width="200" height="116" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="130" y="236" text-anchor="middle" class="label">{t('RESERVE · hfhub DEFAULT', '空位 · hfhub 默认')}</text>
          <text x="130" y="268" text-anchor="middle" class="result">{VOXT_DOWNLOAD_RESERVE_GB} GB</text>
          <text x="130" y="292" text-anchor="middle" class="detail">{t('free space, not model bytes', '是空位，不是模型字节')}</text>
          <text x="130" y="312" text-anchor="middle" class="detail">{t("0 → hfhub's 2 GB", '设 0 → hfhub 的 2 GB')}</text>

          <rect x="260" y="212" width="200" height="116" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="360" y="236" text-anchor="middle" class="label">{t('CHECK · EACH FILE', '校验 · 每个文件')}</text>
          <text x="360" y="268" text-anchor="middle" class="result">{t('SHA-256', 'SHA-256')}</text>
          <text x="360" y="292" text-anchor="middle" class="detail">{t('or git blob ID', '或 git blob ID')}</text>
          <text x="360" y="312" text-anchor="middle" class="detail">{t('mismatch → error', '不对就报错')}</text>

          <rect x="490" y="212" width="200" height="116" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="590" y="236" text-anchor="middle" class="label">{t('VAD · SECOND MODEL', 'VAD · 第二个模型')}</text>
          <text x="590" y="268" text-anchor="middle" class="result">{vadMb} MB</text>
          <text x="590" y="292" text-anchor="middle" class="detail">{t('Silero VAD · 2 files', 'Silero VAD · 2 个文件')}</text>
          <text x="590" y="312" text-anchor="middle" class="detail">{t('needed by the model · finds speech', '主模型需要它 · 找出语音')}</text>

          <text x={W / 2} y="360" text-anchor="middle" class="formula">{totalBytes} B + {vadBytes} B = {jobBytes} B</text>
          <text x={W / 2} y="386" text-anchor="middle" class="formula">{vadBytes} ÷ {jobBytes} × 100 ≈ {vadShare}%</text>
          <text x={W / 2} y="404" text-anchor="middle" class="detail">{t('an earlier start canceled at 40%; the next start continues from 40%', '前一次在 40% 取消；下次从 40% 接着下')}</text>
          <text x={W / 2} y="424" text-anchor="middle" class="cut">{t('through 70% to full → 11/11 checks pass', '经过 70% 到满 → 11/11 校验通过')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('hfhub = the download helper that fetches files; 0 → its 2 GB default. Sources: internal/models/manager.go, catalog.go.', 'hfhub = 负责下载文件的下载助手；设 0 → 它默认的 2 GB。出处：internal/models/manager.go、catalog.go。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="88" class="label">{t('DOWNLOAD · ONE JOB', '下载 · 一个任务')}</text>
          <rect x="30" y="102" width="240" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect x="30" y="102" width={phase === 0 ? 96 : phase === 1 ? 168 : 240} height="24" rx="6" fill="var(--accent)" />
          <line x1="126" y1="96" x2="126" y2="132" stroke="var(--eos)" stroke-width="2" />
          <text x="30" y="148" class="detail">{phase === 0 ? t('cancel keeps the bytes', '取消后字节留着') : phase === 1 ? t('next start continues', '下次接着下') : phase === 2 ? t('the bar fills up', '下到满格') : t(`fresh install: ${VOXT_MODEL_FILE_COUNT}/${VOXT_MODEL_FILE_COUNT} + VAD ${VOXT_MODEL_VAD_FILE_COUNT}/${VOXT_MODEL_VAD_FILE_COUNT} = ${VOXT_MODEL_JOB_FILE_COUNT}/${VOXT_MODEL_JOB_FILE_COUNT}`, `全新安装：${VOXT_MODEL_FILE_COUNT}/${VOXT_MODEL_FILE_COUNT} + VAD ${VOXT_MODEL_VAD_FILE_COUNT}/${VOXT_MODEL_VAD_FILE_COUNT} = ${VOXT_MODEL_JOB_FILE_COUNT}/${VOXT_MODEL_JOB_FILE_COUNT}`)}</text>
          <text x="30" y="168" class="mono">{gb} GB{phase === 3 ? ' ✓' : ''}</text>
          <text x="270" y="168" text-anchor="end" class="detail">{t('total', '总共')}</text>

          <rect x="15" y="210" width="270" height="84" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="234" class="label">{t('RESERVE · hfhub DEFAULT', '空位 · hfhub 默认')}</text>
          <text x="150" y="262" text-anchor="middle" class="result">{VOXT_DOWNLOAD_RESERVE_GB} GB</text>
          <text x="270" y="262" text-anchor="end" class="detail">{t('not model bytes', '不是模型字节')}</text>
          <text x="150" y="284" text-anchor="middle" class="detail">{t("0 → hfhub's 2 GB", '设 0 → hfhub 的 2 GB')}</text>

          <rect x="15" y="300" width="270" height="76" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="324" class="label">{t('CHECK · SHA-256 OR GIT BLOB ID', '校验 · SHA-256 或 GIT BLOB ID')}</text>
          <text x="150" y="346" text-anchor="middle" class="result">{t('each file', '每个文件')}</text>
          <text x="150" y="368" text-anchor="middle" class="detail">{t('mismatch → error', '不对就报错')}</text>

          <rect x="15" y="390" width="270" height="100" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="414" class="label">{t('VAD · SECOND MODEL', 'VAD · 第二个模型')}</text>
          <text x="150" y="440" text-anchor="middle" class="result">{vadMb} MB</text>
          <text x="30" y="462" class="detail">{t('Silero VAD · 2 files', 'Silero VAD · 2 个文件')}</text>
          <text x="30" y="482" class="detail">{t('needed by the model · finds speech', '主模型需要它 · 找出语音')}</text>

          <text x={W / 2} y="500" text-anchor="middle" class="formula">{totalBytes} B</text>
          <text x={W / 2} y="522" text-anchor="middle" class="formula">+ {vadBytes} B = {jobBytes} B</text>
          <text x={W / 2} y="548" text-anchor="middle" class="formula">{vadBytes} ÷ {jobBytes}</text>
          <text x={W / 2} y="570" text-anchor="middle" class="formula">× 100 ≈ {vadShare}%</text>
          <text x={W / 2} y="598" text-anchor="middle" class="detail">{t('an earlier start canceled at 40%', '前一次在 40% 取消')}</text>
          <text x={W / 2} y="618" text-anchor="middle" class="detail">{t('the next start continues from 40%', '下次从 40% 接着下')}</text>
          <text x={W / 2} y="638" text-anchor="middle" class="cut">{t('through 70% to full → 11/11 checks pass', '经过 70% 到满 → 11/11 校验通过')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t("hfhub = the download helper; 0 → its 2 GB", 'hfhub = 下载助手；设 0 → 它默认的 2 GB')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Sources: models/manager.go, catalog.go.', '出处：models/manager.go、catalog.go。')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 22 : 27} text-anchor="middle" class="title">{t(phone ? 'SERVER LIFE' : "ONE SERVER'S LIFE", '服务器的一生')}</text>
        <text x={W / 2} y={phone ? 40 : 50} text-anchor="middle" class="subtitle">{t('first use · idle wait · unload', '首次使用 · 空闲等待 · 卸载')}</text>
        {#if !phone}
          <rect x="20" y="72" width="300" height="140" rx="12" fill="var(--bg)" stroke="var(--accent)" />
          <text x="170" y="92" text-anchor="middle" class="label blue">{t('ON DISK', '在磁盘上')}</text>
          <text x="170" y="116" text-anchor="middle" class="detail">{t('the snapshot folder', '快照文件夹')}</text>
          <text x="170" y="140" text-anchor="middle" class="mono">Qwen3-ASR-1.7B-8bit</text>
          <text x="170" y="164" text-anchor="middle" class="label">{gb} GB</text>
          <text x="170" y="188" text-anchor="middle" class="detail">{t('stays after the server exits', '服务器退出后还留着')}</text>
          <line x1="322" y1="142" x2="352" y2="142" stroke="var(--muted)" stroke-width="2" marker-end="url(#ms-arrow)" />
          <rect x="358" y="72" width="342" height="140" rx="12" fill="var(--bg)" stroke="var(--gen)" />
          <text x="529" y="90" text-anchor="middle" class="label amber">{t('IN MEMORY', '在内存里')}</text>
          <text x="529" y="108" text-anchor="middle" class="mono">qwen3_asr_server</text>
          <text x="529" y="126" text-anchor="middle" class="detail">{t('loads the model from the folder', '从这个文件夹读模型')}</text>
          <text x="529" y="144" text-anchor="middle" class="detail">{t('VAD has its own small server', 'VAD 有自己的小服务器')}</text>
          <text x="529" y="164" text-anchor="middle" class="label">{phase === 0 ? t('starting… → ready', '启动中… → 就绪') : phase === 1 ? t(`ready · idle ${VOXT_SERVER_IDLE_MINUTES}/${VOXT_SERVER_IDLE_MINUTES} min`, `就绪 · 空闲 ${VOXT_SERVER_IDLE_MINUTES}/${VOXT_SERVER_IDLE_MINUTES} 分钟`) : phase === 2 ? t('stop request sent', '已发停止请求') : t('process exits → memory freed', '进程退出 → 内存释放')}</text>
          <text x="529" y="182" text-anchor="middle" class="detail">{phase === 0 ? t('files stay on disk', '文件留在磁盘') : phase === 1 ? t('next use → restart', '下次用 → 再启动') : phase === 2 ? t('the process still runs', '进程还在运行') : t('files stay on disk', '文件留在磁盘')}</text>
          <text x="529" y="200" text-anchor="middle" class={phase === 0 ? 'detail' : 'label amber'}>{phase === 0 ? t('first request · waits for ready', '第一个请求 · 等就绪') : phase === 1 ? t('ready → first text back', '就绪 → 返回第一段文字') : t('request done · idle again', '请求完成 · 又空闲')}</text>
          <text x={W / 2} y="228" text-anchor="middle" class="detail">{t(`No ready in ${VOXT_SERVER_START_TIMEOUT_S} s kills that process. If no attempt becomes ready, the request errors.`, `${VOXT_SERVER_START_TIMEOUT_S} 秒还没就绪，那个进程被终止。所有尝试都不就绪，请求才报错。`)}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Settings: 5, 15, 30 or 60 minutes, or keep until quit.', '设置：5、15、30 或 60 分钟，或留到退出应用。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: omni/runtime.go, server.go, models.go.', '出处：omni/runtime.go、server.go、models.go。')}</text>
        {:else}
          <rect x="10" y="46" width="132" height="66" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="76" y="62" text-anchor="middle" class="label blue">{t('ON DISK', '在磁盘上')}</text>
          <text x="76" y="80" text-anchor="middle" class="label">{gb} GB</text>
          <text x="76" y="98" text-anchor="middle" class="detail">{t('stays after exit', '退出后还留着')}</text>
          <line x1="144" y1="82" x2="154" y2="82" stroke="var(--muted)" stroke-width="2" marker-end="url(#ms-arrow)" />
          <rect x="158" y="46" width="132" height="66" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="224" y="62" text-anchor="middle" class="label amber">{t('IN MEMORY', '在内存里')}</text>
          <text x="224" y="78" text-anchor="middle" class="mono small">qwen3_asr_server</text>
          <text x="224" y="94" text-anchor="middle" class="label">{phase === 0 ? t('starting → ready', '启动 → 就绪') : phase === 1 ? t('ready · idle 10/10', '就绪 · 空闲 10/10') : phase === 2 ? t('stop requested', '已请求停止') : t('exits · freed', '退出 · 释放')}</text>
          <text x="224" y="108" text-anchor="middle" class="detail">{phase === 0 ? t('1st request waits', '第一个请求等') : phase === 1 ? t('1st text back', '拿到第一段') : t('request done', '请求完成')}</text>
          <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Settings: 5, 15, 30, 60 min, or keep until quit.', '设置：5、15、30、60 分钟，或留到退出。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Sources: omni/runtime.go, server.go.', '出处：omni/runtime.go、server.go。')}</text>
        {/if}
      {:else if step === 4}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('DELETE ONE MODEL', '删除一个模型')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('one scope per run · a lock is a failed run', '一次一个范围 · 锁被占是失败的一次')}</text>
        {#if !phone}
          <text x="20" y="74" class="label">{t('SUCCESS RUN · four events · one scope', '成功的一次 · 四件事 · 一个范围')}</text>
          {#each [[t('1 · REQUEST UNLOAD', '1 · 请求卸载'), t('ask the server to stop', '让服务器停一下'), t('asked', '已请求')], [t('2 · STOP DOWNLOAD', '2 · 停下载'), t("stop Voxt's download", '停 Voxt 的下载'), t('stopped', '已停')], [t('3 · DROP CLAIM', '3 · 丢认领'), t("drop Voxt's claim", '去掉 Voxt 的认领'), t('dropped', '已去掉')], [t('4 · REQUEST DELETE', '4 · 请求删除'), t('request file removal', '请求删文件'), t('requested', '已请求删除')]] as [name, what, at], i}
            <rect x={20 + i * 173} y="84" width="158" height="80" rx="8" fill="var(--bg)" stroke={phase >= i ? 'var(--accent)' : 'var(--line)'} />
            <text x={99 + i * 173} y="106" text-anchor="middle" class="label">{name}</text>
            <text x={99 + i * 173} y="126" text-anchor="middle" class="detail">{what}</text>
            <text x={99 + i * 173} y="150" text-anchor="middle" class={phase >= i ? 'label' : 'detail'}>{phase >= i ? at : t('waiting', '等着')}</text>
          {/each}
          <text x={W / 2} y="186" text-anchor="middle" class="label">{t(`event ${Math.min(phase + 1, 4)} of 4`, `第 ${Math.min(phase + 1, 4)} 件，共 4 件`)}</text>
          <text x="20" y="212" class="label">{t('ONE SCOPE PER RUN · the two outcomes are alternatives', '一次只选一个范围 · 两种结果是二选一')}</text>
          <rect x="20" y="224" width="330" height="76" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="246" class="label blue">{t('CASE A · THIS APP', '情况 A · 只删本应用')}</text>
          <text x="40" y="268" class="detail">{t('our claim dropped', '我们的认领去掉')}</text>
          <text x="40" y="288" class="detail">{t('another app claims it → files stay', '别的应用还在认领 → 文件留着')}</text>
          <rect x="370" y="224" width="330" height="76" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="390" y="246" class="label">{t('CASE B · ALL APPS', '情况 B · 所有应用一起删')}</text>
          <text x="390" y="268" class="detail">{t('our claim dropped', '我们的认领去掉')}</text>
          <text x="390" y="288" class="detail">{t('files removed even in use + tombstone', '别的应用还在用也删 + 墓碑')}</text>
          <rect x="20" y="316" width="680" height="80" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
          <text x="40" y="338" class="label">{t('CASE C · LOCK HELD · a different run', '情况 C · 仓库锁被占 · 另一次运行')}</text>
          <text x="40" y="358" class="detail">{t('3 · claim dropped → 4 · ask for the repo lock → another app holds it', '3 · 认领去掉 → 4 · 申请仓库锁 → 别的应用占着')}</text>
          <text x="40" y="376" class="detail">{t('the saved claim is restored · DeleteSnapshot never runs', '存下的认领放回去 · DeleteSnapshot 不执行')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('claim = keep-this-model record · scope = This App/All Apps · tombstone = deletion record other apps read', 'claim = 要留着这个模型的记录 · 范围 = 只删本应用／所有应用 · tombstone = 别的应用会读的删除记录')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: local/library.go:72-79, models/claims.go:33-55,328-336.', '出处：local/library.go:72-79、models/claims.go:33-55、328-336。')}</text>
        {:else}
          <text x="14" y="64" class="label">{t('SUCCESS RUN · one scope', '成功的一次 · 一个范围')}</text>
          {#each [[t('1 · REQUEST UNLOAD', '1 · 请求卸载'), t('ask the server to stop', '让服务器停一下'), t('asked', '已请求')], [t('2 · STOP DOWNLOAD', '2 · 停下载'), t("stop Voxt's download", '停 Voxt 的下载'), t('stopped', '已停')], [t('3 · DROP CLAIM', '3 · 丢认领'), t("drop Voxt's claim", '去掉 Voxt 的认领'), t('dropped', '已去掉')], [t('4 · REQUEST DELETE', '4 · 请求删除'), t('request file removal', '请求删文件'), t('requested', '已请求删除')]] as [name, what, at], i}
            <text x="14" y={86 + i * 24} class="label">{name}</text>
            <text x="128" y={86 + i * 24} class="detail">{what}</text>
            <text x="290" y={86 + i * 24} text-anchor="end" class={phase >= i ? 'label' : 'detail'}>{phase >= i ? at : t('waiting', '等着')}</text>
          {/each}
          <text x={W / 2} y="178" text-anchor="middle" class="label">{t(`event ${Math.min(phase + 1, 4)} of 4`, `第 ${Math.min(phase + 1, 4)} 件，共 4 件`)}</text>
          <text x="14" y="196" class="label">{t('ONE SCOPE PER RUN', '一次只选一个范围')}</text>
          <text x="14" y="214" class="detail">{t('A · This App → shared files stay', 'A · 只删本应用 → 共享文件留着')}</text>
          <text x="14" y="232" class="detail">{t('B · All Apps → removed + tombstone', 'B · 所有应用 → 删掉 + 墓碑')}</text>
          <rect x="14" y="244" width="272" height="60" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
          <text x="26" y="260" class="label">{t('C · LOCK HELD · different run', 'C · 锁被占 · 另一次运行')}</text>
          <text x="26" y="276" class="detail">{t('claim dropped → lock fails → restored', '认领去掉 → 锁失败 → 放回去')}</text>
          <text x="26" y="292" class="detail">{t('BusyError · no snapshot removed', 'BusyError · 不删快照')}</text>
          <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('claim = keep record · tombstone = removal record', 'claim = 要留着的记录 · 墓碑 = 删除记录')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Sources: local/library.go, models/claims.go.', '出处：local/library.go、models/claims.go。')}</text>
        {/if}
      {:else if step === 5}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ONE APP UPDATE · TWO ROUTES', '一次应用更新 · 两条路')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('feed = version list · no feed = matching DMG', '有源：版本清单 · 无源：匹配的 DMG')}</text>
        {#if !phone}
          <rect x="20" y="72" width="330" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="185" y="96" text-anchor="middle" class="label">{t('WITH FEED · RELEASE BUILD', '有更新源 · 发布版')}</text>
          <rect x="40" y="112" width="110" height="50" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="95" y="134" text-anchor="middle" class="detail">{t('Voxt 2.0.0', 'Voxt 2.0.0')}</text>
          <text x="95" y="151" text-anchor="middle" class="detail">{t('running now', '正在运行')}</text>
          <line x1="154" y1="137" x2="176" y2="137" stroke="var(--muted)" stroke-width="2" marker-end="url(#ms-arrow)" />
          <rect x="182" y="112" width="148" height="50" rx="8" fill={phase === 0 ? 'var(--bg)' : 'var(--accent-soft)'} stroke="var(--accent)" stroke-dasharray={phase === 0 ? '6 4' : 'none'} />
          <text x="256" y="134" text-anchor="middle" class="detail">{phase === 0 ? t('newer version ?', '更新的版本？') : t('Voxt 2.1.0', 'Voxt 2.1.0')}</text>
          <text x="256" y="151" text-anchor="middle" class="detail">{phase === 0 ? t('the updater asks', '更新器在查') : phase < 3 ? t('listed in feed', '在清单里') : t('on disk', '在磁盘上')}</text>
          <text x="185" y="184" text-anchor="middle" class="label">{t('feed = list of new versions', '更新源 = 新版本清单')}</text>
          <text x="185" y="206" text-anchor="middle" class="detail">{phase === 0 ? t('checked every 24 hours', '每 24 小时查一次') : t('it lists Voxt 2.1.0', '清单里有 Voxt 2.1.0')}</text>

          <rect x="370" y="72" width="330" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="535" y="96" text-anchor="middle" class="label">{t('NO FEED · RELEASE BUILD', '没有更新源 · 发布版')}</text>
          <text x="390" y="118" class="mono small">voxt-v2.1.0</text>
          <text x="390" y="138" class="label">{t('assets in that release', '那个发布里的文件')}</text>
          <text x="390" y="158" class="mono small">{phase >= 2 ? '✓ ' : ''}Voxt-2.1.0.dmg</text>
          <text x="684" y="158" text-anchor="end" class="detail">{t('ends .dmg + holds 2.1.0', '.dmg 结尾 + 含 2.1.0')}</text>
          <text x="390" y="176" class="mono small">{phase >= 2 ? '✗ ' : ''}Voxt-2.0.0.dmg</text>
          <text x="684" y="176" text-anchor="end" class="detail">{t('.dmg but holds 2.0.0', '.dmg 但含 2.0.0')}</text>
          <text x="535" y="200" text-anchor="middle" class={phase >= 2 ? 'detail blue' : 'detail'}>{phase < 2 ? t('a match downloads the DMG; no match opens the release page', '匹配就下载 DMG；没有匹配才开发布页') : t('✓ match → download Voxt-2.1.0.dmg', '✓ 匹配 → 下载 Voxt-2.1.0.dmg')}</text>
          <text x="535" y="218" text-anchor="middle" class="detail">{phase < 2 ? t('DMG = a Mac installer file', 'DMG = Mac 安装包') : t('no match → open the release page', '没有匹配 → 打开 Release 页')}</text>
          <text x="535" y="244" text-anchor="middle" class="label">{t('development build · no updater', '开发版 · 没有更新器')}</text>

          <rect x="20" y="278" width="680" height="40" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="40" y="303" class="label blue">{t('MODEL FOLDER', '模型文件夹')}</text>
          <text x="190" y="303" class="mono">SGLang Omni/models · {gb} GB</text>
          <text x="680" y="303" text-anchor="end" class="detail">{t('untouched by both routes', '两条路都不碰它')}</text>

          <text x="40" y="342" class="label">{t('UNTIL RESTART · WHO REFUSES WHOM', '重启之前 · 谁拒绝谁')}</text>
          <rect x="20" y="352" width="150" height="58" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="95" y="372" text-anchor="middle" class="label">{t('APP · RUNNING', '应用 · 运行中')}</text>
          <text x="95" y="393" text-anchor="middle" class="detail">{t(`Voxt ${phase >= 5 ? '2.1.0' : '2.0.0'}`, `Voxt ${phase >= 5 ? '2.1.0' : '2.0.0'}`)}</text>
          <rect x="190" y="352" width="150" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="265" y="372" text-anchor="middle" class="label">{t('HELPER · COMPANION', 'HELPER · 辅助程序')}</text>
          <text x="265" y="393" text-anchor="middle" class="detail">{t(`Voxt ${phase >= 4 ? '2.1.0' : '2.0.0'}`, `Voxt ${phase >= 4 ? '2.1.0' : '2.0.0'}`)}</text>
          <line x1="344" y1="381" x2="364" y2="381" stroke="var(--muted)" stroke-width="2" marker-end="url(#ms-arrow)" />
          <rect x="370" y="352" width="330" height="58" rx="8" fill={phase === 4 ? 'var(--eos-soft)' : 'var(--bg)'} stroke={phase === 4 ? 'var(--eos)' : 'var(--accent)'} />
          <text x="535" y="376" text-anchor="middle" class="detail">{phase < 4 ? t('app 2.0.0 = helper 2.0.0', '应用 2.0.0 = helper 2.0.0') : phase === 4 ? t('app 2.0.0 ≠ helper 2.1.0 · mismatch', '应用 2.0.0 ≠ helper 2.1.0 · 对不上') : t('app 2.1.0 = helper 2.1.0', '应用 2.1.0 = helper 2.1.0')}</text>
          <text x="535" y="396" text-anchor="middle" class="detail">{phase < 4 ? t('versions match · helper runs', '版本相同 · helper 运行') : phase === 4 ? t("the app's helper manager refuses helper 2.1.0", '应用的 helper 管理器不启动 helper 2.1.0') : t('after restart · helper runs', '重启后 · helper 运行')}</text>
          {#if phase >= 4}
          <text x={W / 2} y="432" text-anchor="middle" class="cut">{t('CARD: RESTART VOXT → APP 2.1.0 + HELPER 2.1.0', '卡片请重启 → 应用 2.1.0 + helper 2.1.0')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Sources: Voxt/updates.go, updates_github.go, docs/release.md.', '出处：Voxt/updates.go、updates_github.go、docs/release.md。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="86" text-anchor="middle" class="label">{t('WITH FEED · RELEASE BUILD', '有更新源 · 发布版')}</text>
          <rect x="30" y="98" width="100" height="42" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="80" y="116" text-anchor="middle" class="detail">{t('Voxt 2.0.0', 'Voxt 2.0.0')}</text>
          <text x="80" y="132" text-anchor="middle" class="detail">{t('running', '在运行')}</text>
          <line x1="134" y1="119" x2="156" y2="119" stroke="var(--muted)" stroke-width="2" marker-end="url(#ms-arrow)" />
          <rect x="162" y="98" width="108" height="42" rx="8" fill={phase === 0 ? 'var(--bg)' : 'var(--accent-soft)'} stroke="var(--accent)" stroke-dasharray={phase === 0 ? '6 4' : 'none'} />
          <text x="216" y="116" text-anchor="middle" class="detail">{phase === 0 ? t('newer ?', '更新？') : t('Voxt 2.1.0', 'Voxt 2.1.0')}</text>
          <text x="216" y="132" text-anchor="middle" class="detail">{phase === 0 ? t('asks', '在查') : phase < 3 ? t('listed in feed', '在清单里') : t('on disk', '在磁盘')}</text>
          <text x="150" y="162" text-anchor="middle" class="label">{t('feed = list of versions', '更新源 = 版本清单')}</text>
          <text x="150" y="182" text-anchor="middle" class="detail">{phase === 0 ? t('checked every 24 hours', '每 24 小时查一次') : t('it lists Voxt 2.1.0', '清单里有 Voxt 2.1.0')}</text>

          <rect x="15" y="226" width="270" height="220" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="248" text-anchor="middle" class="label">{t('NO FEED · RELEASE BUILD', '没有更新源 · 发布版')}</text>
          <text x="30" y="270" class="mono small">voxt-v2.1.0</text>
          <text x="30" y="290" class="label">{t('assets in that release', '那个发布里的文件')}</text>
          <text x="30" y="310" class="mono small">{phase >= 2 ? '✓ ' : ''}Voxt-2.1.0.dmg</text>
          <text x="30" y="328" class="mono small">{phase >= 2 ? '✗ ' : ''}Voxt-2.0.0.dmg</text>
          <text x="30" y="348" class="detail">{t('✓ ends .dmg + holds 2.1.0', '✓ .dmg 结尾 + 含 2.1.0')}</text>
          <text x="30" y="366" class="detail">{t('✗ .dmg but holds 2.0.0', '✗ .dmg 但含 2.0.0')}</text>
          <text x="30" y="386" class={phase >= 2 ? 'detail blue' : 'detail'}>{phase < 2 ? t('match → DMG · no match → page', '匹配 → DMG；不匹配 → 发布页') : t('✓ match → download Voxt-2.1.0.dmg', '✓ 匹配 → 下载 Voxt-2.1.0.dmg')}</text>
          <text x="30" y="404" class="detail">{phase < 2 ? t('DMG = a Mac installer file', 'DMG = Mac 安装包') : t('no match → open the release page', '没有匹配 → 打开 Release 页')}</text>
          <text x="30" y="430" class="label">{t('development build · no updater', '开发版 · 没有更新器')}</text>

          <rect x="15" y="458" width="270" height="40" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="483" text-anchor="middle" class="detail">{t(`model folder · ${gb} GB · untouched`, `模型文件夹 · ${gb} GB · 两条路都不碰`)}</text>

          <text x="30" y="522" class="label">{t('UNTIL RESTART', '重启之前')}</text>
          <rect x="15" y="532" width="270" height="42" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="150" y="548" text-anchor="middle" class="label">{t('APP · RUNNING', '应用 · 运行中')}</text>
          <text x="150" y="566" text-anchor="middle" class="detail">{t(`Voxt ${phase >= 5 ? '2.1.0' : '2.0.0'}`, `Voxt ${phase >= 5 ? '2.1.0' : '2.0.0'}`)}</text>
          <rect x="15" y="580" width="270" height="42" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="596" text-anchor="middle" class="label">{t('HELPER · COMPANION', 'HELPER · 辅助程序')}</text>
          <text x="150" y="614" text-anchor="middle" class="detail">{t(`Voxt ${phase >= 4 ? '2.1.0' : '2.0.0'}`, `Voxt ${phase >= 4 ? '2.1.0' : '2.0.0'}`)}</text>
          <rect x="15" y="628" width="270" height="46" rx="8" fill={phase === 4 ? 'var(--eos-soft)' : 'var(--bg)'} stroke={phase === 4 ? 'var(--eos)' : 'var(--accent)'} />
          <text x="150" y="656" text-anchor="middle" class="detail">{phase < 4 ? t('2.0.0 = 2.0.0 · helper runs', '2.0.0 = 2.0.0 · helper 运行') : phase === 4 ? t('2.0.0 ≠ 2.1.0 · app manager refuses 2.1.0', '2.0.0 ≠ 2.1.0 · 应用管理器不启动 2.1.0') : t('restart → 2.1.0 = 2.1.0 · runs', '重启 → 2.1.0 = 2.1.0 · 运行')}</text>
          {#if phase >= 4}
          <text x={W / 2} y="692" text-anchor="middle" class="cut">{t('CARD: RESTART VOXT → UPDATE DONE', '卡片请重启 Voxt → 更新完成')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: updates.go, updates_github.go.', '出处：updates.go、updates_github.go。')}</text>
        {/if}
      {:else if step === 6}
        <text x={W / 2} y={phone ? 28 : 27} text-anchor="middle" class="title">{t('FOUR ACTIONS, FOUR ENDINGS', '四个动作，四种收尾')}</text>
        <text x={W / 2} y={phone ? 48 : 50} text-anchor="middle" class="subtitle">{t('download · delete · unload · update', '下载 · 删除 · 卸载 · 更新')}</text>
        {#if !phone}
          <line x1="20" y1="68" x2="700" y2="68" stroke="var(--line)" />

          <text x="40" y="90" class="label blue">{t('thing: model files (fresh install)', '东西：模型文件（全新安装）')}</text>
          <text x="240" y="90" class="detail">{t('action: download', '动作：下载')}</text>
          <text x="420" y="90" class="detail">{t(`done when: ${VOXT_MODEL_FILE_COUNT} model + ${VOXT_MODEL_VAD_FILE_COUNT} VAD checks`, `算完成：模型 ${VOXT_MODEL_FILE_COUNT} + VAD ${VOXT_MODEL_VAD_FILE_COUNT} 校验`)}</text>
          <text x="420" y="108" class="detail">{t(`= ${VOXT_MODEL_JOB_FILE_COUNT} files; in the library`, `= ${VOXT_MODEL_JOB_FILE_COUNT} 个文件；进入模型库`)}</text>
          <circle cx="616" cy="104" r="5" fill={phase >= 1 ? 'var(--accent)' : 'none'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--muted)'} />
          <text x="704" y="108" text-anchor="end" class="label">{phase >= 1 ? t(`${VOXT_MODEL_JOB_FILE_COUNT}/${VOXT_MODEL_JOB_FILE_COUNT} ✓`, `${VOXT_MODEL_JOB_FILE_COUNT}/${VOXT_MODEL_JOB_FILE_COUNT} ✓`) : t('checking…', '校验中…')}</text>
          <line x1="20" y1="120" x2="700" y2="120" stroke="var(--line)" />

          <text x="40" y="138" class="label blue">{t('thing: model files (delete)', '东西：模型文件（删除）')}</text>
          <text x="240" y="138" class="detail">{t('action: delete; returns now', '动作：删除；马上返回')}</text>
          <text x="240" y="156" class="detail">{t('asks unload; no wait for exit', '也会请求卸载，不等退出')}</text>
          <text x="420" y="138" class="detail">{t('done when: claim dropped, then choice', '算完成：认领去掉，再按选择处理')}</text>
          <text x="420" y="156" class="detail">{t('This App: files go only if no other', '只删本应用：没有别的应用认领')}</text>
          <text x="420" y="174" class="detail">{t('app claims or loads; else they stay', '或加载才删；否则留着')}</text>
          <text x="420" y="192" class="detail">{t('All Apps: in use too, + tombstone', '所有应用：在用也删 + 墓碑')}</text>
          <circle cx="616" cy="156" r="5" fill={phase >= 2 ? 'var(--accent)' : 'none'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--muted)'} />
          <text x="704" y="156" text-anchor="end" class="label">{phase >= 2 ? t('done ✓', '已完成 ✓') : t('in library', '在库里')}</text>
          <line x1="20" y1="204" x2="700" y2="204" stroke="var(--line)" />

          <text x="40" y="222" class="label amber">{t('thing: speech server', '东西：语音服务器')}</text>
          <text x="240" y="222" class="detail">{t('action: unload', '动作：卸载')}</text>
          <text x="420" y="222" class="detail">{t('done when: the process exits;', '算完成：进程退出；')}</text>
          <text x="420" y="240" class="detail">{t('memory is freed', '内存释放')}</text>
          <circle cx="616" cy="236" r="5" fill={phase >= 3 ? 'var(--accent)' : 'none'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--muted)'} />
          <text x="704" y="240" text-anchor="end" class="label">{phase >= 3 ? t('exited ✓', '已退出 ✓') : t('running', '运行中')}</text>
          <line x1="20" y1="252" x2="700" y2="252" stroke="var(--line)" />

          <text x="40" y="270" class="label blue">{t('thing: app bundle', '东西：应用包')}</text>
          <text x="240" y="270" class="detail">{t('action: in-app update', '动作：应用内更新')}</text>
          <text x="420" y="270" class="detail">{t('done when: the bundle is replaced;', '算完成：应用包被替换；')}</text>
          <text x="420" y="288" class="detail">{t('the app restarts', '应用重启')}</text>
          <circle cx="616" cy="284" r="5" fill={phase >= 4 ? 'var(--accent)' : 'none'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--muted)'} />
          <text x="704" y="288" text-anchor="end" class="label">{phase >= 4 ? t('restarted ✓', '已重启 ✓') : t('old bundle', '旧包')}</text>
          <line x1="20" y1="300" x2="700" y2="300" stroke="var(--line)" />

          <rect x="20" y="312" width="680" height="32" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
          <text x="38" y="332" class="detail">{t('DELETE CAN FAIL · another app holds the repo lock → BusyError; claim and files unchanged', '删除会失败 · 别的应用占着仓库锁 → BusyError；认领和文件都不变')}</text>

          <text x="28" y="360" class="pt">·</text>
          <text x="38" y="360" class="detail">{t('updating the app downloads no model', '更新应用不下载模型')}</text>
          <text x="28" y="382" class="pt">·</text>
          <text x="38" y="382" class="detail">{t('stopping the server deletes no file', '停服务器不删文件')}</text>
          <text x="28" y="404" class="pt">·</text>
          <text x="38" y="404" class="detail">{t('deleting a model updates no app', '删模型不更新应用')}</text>
          <text x={W / 2} y="426" text-anchor="middle" class="label">{t('NEXT · ONE MEETING', '下一步 · 一场会议')}</text>
          <rect x="160" y="438" width="400" height="40" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="463" text-anchor="middle" class="detail">{t('microphone ?  ·  app sounds ?', '麦克风？ · 其他应用的声音？')}</text>
          <text x={W / 2} y="494" text-anchor="middle" class="cut">{t(phone ? 'APP READY: WHAT DOES A MEETING RECORD?' : 'WITH THE APP READY, WHAT DOES A MEETING RECORD?', '应用就绪后，会议要录下什么？')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: models, omni/runtime.go, updates.go.', '出处：models、omni/runtime.go、updates.go。')}</text>
        {:else}
          <line x1="15" y1="56" x2="285" y2="56" stroke="var(--line)" />

          <text x="30" y="72" class="label blue">{t('thing: model files · fresh install', '东西：模型文件 · 全新安装')}</text>
          <text x="282" y="72" text-anchor="end" class="detail">{phase >= 1 ? t(`${VOXT_MODEL_JOB_FILE_COUNT}/${VOXT_MODEL_JOB_FILE_COUNT} ✓`, `${VOXT_MODEL_JOB_FILE_COUNT}/${VOXT_MODEL_JOB_FILE_COUNT} ✓`) : t('checking…', '校验中…')}</text>
          <text x="30" y="90" class="detail">{t(`action: download · done when: ${VOXT_MODEL_FILE_COUNT} model + ${VOXT_MODEL_VAD_FILE_COUNT} VAD`, `动作：下载 · 算完成：模型 ${VOXT_MODEL_FILE_COUNT} + VAD ${VOXT_MODEL_VAD_FILE_COUNT}`)}</text>
          <text x="30" y="108" class="detail">{t(`checks pass = ${VOXT_MODEL_JOB_FILE_COUNT} files; in the library`, `校验通过 = ${VOXT_MODEL_JOB_FILE_COUNT} 个文件；进入模型库`)}</text>
          <line x1="15" y1="118" x2="285" y2="118" stroke="var(--line)" />

          <text x="30" y="134" class="label blue">{t('thing: model files · delete', '东西：模型文件 · 删除')}</text>
          <text x="282" y="134" text-anchor="end" class="detail">{phase >= 2 ? t('done ✓', '已完成 ✓') : t('in library', '在库里')}</text>
          <text x="30" y="152" class="detail">{t('action: delete; asks unload, no wait for exit', '动作：删除；也会请求卸载，不等退出')}</text>
          <text x="30" y="170" class="detail">{t('done when: claim dropped; choice applied', '算完成：认领去掉，再按选择处理')}</text>
          <text x="30" y="188" class="detail">{t('This App: files go only if no other app', '只删本应用：没有别的应用认领')}</text>
          <text x="30" y="206" class="detail">{t('claims or loads; otherwise they stay', '或加载时才删；否则共享文件留着')}</text>
          <text x="30" y="224" class="detail">{t('All Apps: removes even in use + tombstone', '所有应用：在用也删 + 墓碑')}</text>
          <line x1="15" y1="236" x2="285" y2="236" stroke="var(--line)" />

          <rect x="15" y="244" width="270" height="34" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
          <text x="28" y="265" class="detail">{t('FAIL: repo lock held → BusyError; no changes', '失败：仓库锁被占 → BusyError，什么都不变')}</text>

          <text x="30" y="300" class="label amber">{t('thing: speech server · unload', '东西：语音服务器 · 卸载')}</text>
          <text x="282" y="300" text-anchor="end" class="detail">{phase >= 3 ? t('exited ✓', '已退出 ✓') : t('running', '运行中')}</text>
          <text x="30" y="318" class="detail">{t('action: unload · done when: process exits', '动作：卸载 · 算完成：进程退出')}</text>
          <text x="30" y="336" class="detail">{t('memory is freed', '内存释放')}</text>
          <line x1="15" y1="346" x2="285" y2="346" stroke="var(--line)" />

          <text x="30" y="362" class="label blue">{t('thing: app bundle · in-app update', '东西：应用包 · 应用内更新')}</text>
          <text x="282" y="362" text-anchor="end" class="detail">{phase >= 4 ? t('restarted ✓', '已重启 ✓') : t('old bundle', '旧包')}</text>
          <text x="30" y="380" class="detail">{t('action: in-app update · done when:', '动作：应用内更新 · 算完成：')}</text>
          <text x="30" y="398" class="detail">{t('bundle replaced; the app restarts', '应用包替换；应用重启')}</text>

          <text x="20" y="424" class="pt">·</text>
          <text x="30" y="424" class="detail">{t('an update downloads no model', '更新不下载模型')}</text>
          <text x="20" y="446" class="pt">·</text>
          <text x="30" y="446" class="detail">{t('a stop deletes no file', '停服务器不删文件')}</text>
          <text x="20" y="468" class="pt">·</text>
          <text x="30" y="468" class="detail">{t('a delete updates no app', '删模型不更新应用')}</text>

          <text x={W / 2} y="490" text-anchor="middle" class="label">{t('NEXT · ONE MEETING', '下一步 · 一场会议')}</text>
          <rect x="15" y="502" width="270" height="40" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="527" text-anchor="middle" class="detail">{t('microphone ? · app sounds ?', '麦克风？ · 其他应用的声音？')}</text>
          <text x={W / 2} y="560" text-anchor="middle" class="cut">{t('APP READY: WHAT DOES A MEETING RECORD?', '应用就绪后，会议要录下什么？')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: models, runtime.go, updates.go.', '出处：models、runtime.go、updates.go。')}</text>
        {/if}
      {/if}
      {#if focus}
        <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="10" fill="none" stroke="var(--eos)" stroke-width="3" />
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? (step === 0 ? H - 94 : step === 6 ? 6 : step === 3 ? 8 : step === 4 ? 6 : step === 5 ? 502 : H - 44) : 20} />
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
  .formula { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .result { font-size: 20px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .mono.small { font-size: 10.5px; }
  .blue { fill: var(--accent); }
  .amber { fill: var(--gen); }
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .formula, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
    .mono.small { font-size: 9.5px; }
    .result { font-size: 16px; }
  }
</style>
