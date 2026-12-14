<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_SETUP_STEPS,
    VOXT_SETUP_DIALOG_MAX_W,
    VOXT_SETUP_DIALOG_MAX_H,
    VOXT_SETUP_ASR_NAME,
    VOXT_SETUP_DRAFT_NAME,
    VOXT_SETUP_VAD_NAME,
    VOXT_SETUP_DRAFT_BYTES,
    VOXT_SETUP_PACK_BYTES,
    VOXT_SETUP_PACK_GB,
    VOXT_SETUP_PACK_APP_RATIO,
    VOXT_SETUP_PACK_FILE_COUNT,
    VOXT_MODEL_TOTAL_BYTES,
    VOXT_MODEL_VAD_BYTES,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fmt = (n: number) => n.toLocaleString('en-US');

  const steps = [{
    caption: 'A fresh Mac lacks permission, a speech model and a language model. The guide opens once; Welcome keeps the promise local unless you choose remote.',
    captionZh: '新 Mac 缺权限、语音模型和语言模型。引导只开一次；欢迎页说清默认留本机，选了远程服务才外发。',
  }, {
    caption: 'Seven steps: welcome, permissions, models, three tries and more. Each can be skipped, from Welcome to More.',
    captionZh: '七个步骤：欢迎、权限、模型、三次试用和更多。从欢迎到更多，每步都能跳过。',
  }, {
    caption: 'A try is a real session that saves nothing. Start or this feature\'s shortcut begins it; only that session\'s result checks the step.',
    captionZh: '试用会真跑一次会话，但不保存。「开始」或本功能的快捷键启动；带结果结束才算过。',
  }, {
    caption: 'A 3.19 GB pack holds the speech model, its draft and the VAD. Models another ActNow app put on this Mac are offered first.',
    captionZh: '引导在后台下载 3.19 GB 的语音包：语音模型、它的草稿和 VAD。别的 ActNow 应用已经下好的模型会先拿来用。',
  }, {
    caption: 'Finish clears the try list and the pass checks; closing keeps them. What does the Dictionary page\'s search mark?',
    captionZh: '走完清掉试用清单和通过的勾；早关留下它们。词典页的搜索会标出什么？',
  }];

  const ariaLabels = [{
    en: 'A fresh Mac shows three missing pieces, permissions, a speech model and a language model, and the setup guide opens on the first start because the saved "finished" flag is still no. The welcome step splits the privacy promise: audio to words, history and recordings stay on this Mac by default; only a remote speech service you choose receives the audio (Ch. 4 Step 1), only the language model you set up receives the text (Ch. 5 Step 1), and the browser address picks rules while the model never sees it.',
    zh: '刚装好的 Mac 上缺三样东西：权限、语音模型和语言模型；因为引导还没走完（「已完成」为否），设置引导在第一次启动时打开。欢迎页把隐私承诺分成两边：声音变文字、历史和录音默认留在这台 Mac；只有你选的远程识别服务才收到声音（第 4 章第 1 步），只有你配好的语言模型才收到文字（第 5 章第 1 步），浏览器地址只用来选规则，语言模型看不到它。',
  }, {
    en: 'The guide\'s seven steps appear in order, welcome, permissions, models, transcribe, translate, rewrite and more; every step can be skipped, and no step has a check yet because no try has passed.',
    zh: '引导的七个步骤依次出现：欢迎、权限、模型、转写、翻译、改写和更多；每步都能跳过，因为还没有试用通过，所以还没有勾。',
  }, {
    en: 'One try runs as a real transcribe session, from Start or this feature\'s own shortcut through recording and working to done with the result hello world; when that same session ends with a result the guide step gets a check, while a key press, another feature and an older session do not count.',
    zh: '一次试用就是一个真的转写会话，由「开始」或这个功能自己的快捷键启动，从录音、处理到带着结果 hello world 结束；同一个会话带着结果结束时，引导那一步才打勾，按键、别的功能或更早的会话都不算。',
  }, {
    en: 'The models step offers models another ActNow app already downloaded, then the recommended pack of Qwen3-ASR 1.7B 8bit, its DFlash draft, a smaller model that guesses words ahead, and Silero VAD, which finds speech, 3.19 GB in 13 files, downloading in the background, and the remote language model set up in Settings.',
    zh: '模型这一步先提供别的 ActNow 应用已下好的模型，再是推荐的包：Qwen3-ASR 1.7B 8bit、它的 DFlash 草稿（更小的模型，先猜后面的词）和 Silero VAD（找出说话声），13 个文件共 3.19 GB，在后台下载；语言模型是远程的，在设置里配。',
  }, {
    en: 'Closing the guide or finishing it sets the saved "finished" switch to yes; the next start shows no guide, it opens from Settings, Home or ⌘K, and a guide closed early returns to the step it was on this run. The final phase adds an example of the branch where the reader chose Dictionary: Finish opens that page and clears the try list and the pass checks, and its own search is drawn here.',
    zh: '关掉引导或走完都会把存着的「已完成」开关写成「是」；下次启动不再出现引导，从设置、首页或 ⌘K 打开；中途关掉的引导在这次运行里回到原来那一步。最后一相为「选了词典页」这一分支加一个示意：走完清掉试用清单和通过的勾、打开词典页；这一页自己的搜索画在这里。',
  }];

  const labels = [
    { en: 'Welcome', zh: '欢迎' },
    { en: 'Permissions', zh: '权限' },
    { en: 'Models', zh: '模型' },
    { en: 'Transcribe', zh: '转写' },
    { en: 'Translate', zh: '翻译' },
    { en: 'Rewrite', zh: '改写' },
    { en: 'More', zh: '更多' },
  ];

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
  const H = $derived((phone ? [670, 560, 275, 275, 236] : [490, 470, 470, 470, 460])[step]);

  const PHASE_COUNTS = [2, 3, 4, 4, 4];
  const PHASE_MS = 1100;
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-step0-guide={step === 0 ? (phase >= 1 ? 'open' : 'closed') : 'n/a'}
  data-step1-current={step === 1 ? '0' : 'n/a'}
  data-step1-passed={step === 1 ? 'none' : 'n/a'}
  data-step1-visible={step === 1 ? String([1, 3, 7][Math.min(phase, 2)]) : 'n/a'}
  data-step2-state={step === 2 ? ['idle', 'recording', 'working', 'done'][Math.min(phase, 3)] : 'n/a'}
  data-step2-checked={step === 2 ? (phase >= 3 ? 'yes' : 'no') : 'n/a'}
  data-step3-download={step === 3 ? ['idle', 'claimed', 'running', 'ready'][Math.min(phase, 3)] : 'n/a'}
  data-step3-bar={step === 3 ? (phase === 2 ? 'partial' : phase >= 3 ? 'full' : 'empty') : 'n/a'}
  data-step4-done={step === 4 ? (phase >= 1 ? 'true' : 'false') : 'n/a'}
  data-step4-next={step === 4 ? (phase >= 2 ? 'hidden' : 'opens') : 'n/a'}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="sgArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
        <marker id="sgArrowMuted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--line)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('FIRST START', '第一次启动')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('the guide opens once, by itself', '引导只自己打开一次')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="190" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="26" y="86" class="boxtitle">{t('THIS MAC · NOT SET UP', '这台 Mac · 还没设置')}</text>
          <text x="26" y="116" class="detail strong">{t('permissions', '权限')}</text>
          <text x="26" y="136" class="detail" fill="var(--eos)">{t('not asked yet', '还没问')}</text>
          <text x="26" y="166" class="detail strong">{t('speech model', '语音模型')}</text>
          <text x="26" y="186" class="detail" fill="var(--eos)">{t('not downloaded', '没下载')}</text>
          <text x="26" y="216" class="detail strong">{t('language model', '语言模型')}</text>
          <text x="26" y="236" class="detail" fill="var(--eos)">{t('none chosen', '还没选')}</text>

          <rect x="12" y="272" width="276" height="190" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y="294" class="boxtitle">{t('SETUP GUIDE', '设置引导')}</text>
          {#if phase >= 1}
            <text x="26" y="322" class="detail strong">{t('Step 1 of 7 · Welcome', '第 1 / 7 步 · 欢迎')}</text>
            <text x="26" y="348" class="detail">{t('opens because the "finished" flag is still no', '打开是因为「已完成」开关还是「否」')}</text>
            <text x="26" y="374" class="detail" fill="var(--muted)">{t('closing it sets it to yes', '关掉它就把「已完成」写成「是」')}</text>
            <text x="26" y="400" class="detail">{t('it is a yes/no switch saved in Settings', '它就是一个存在设置里的是/否开关')}</text>
            <text x="26" y="424" class="detail" fill="var(--muted)">{t(`the guide is at most ${VOXT_SETUP_DIALOG_MAX_W} wide, ${VOXT_SETUP_DIALOG_MAX_H} tall`, `引导最大宽 ${VOXT_SETUP_DIALOG_MAX_W}、高 ${VOXT_SETUP_DIALOG_MAX_H}`)}</text>
          {:else}
            <text x="26" y="322" class="detail" fill="var(--muted)">{t('not open yet', '还没打开')}</text>
          {/if}

          <text x="12" y="482" class="boxtitle">{t('ON THIS MAC', '留在这台 Mac')}</text>
          <text x="12" y="502" class="detail">{t('audio → words, history, recordings', '声音 → 文字、历史、录音')}</text>
          <text x="12" y="522" class="detail">{t('off in Settings → Privacy', '在设置 → 隐私里可关')}</text>
          <text x="12" y="548" class="boxtitle">{t('REMOTE · ONLY IF YOU CHOOSE', '远程 · 只有你选了才走')}</text>
          <text x="12" y="568" class="detail">{t('a speech service gets the audio (Ch. 4 Step 1)', '识别服务收到声音（第 4 章第 1 步）')}</text>
          <text x="12" y="588" class="detail">{t('the language model gets the text (Ch. 5 Step 1)', '语言模型收到文字（第 5 章第 1 步）')}</text>
          <text x="12" y="608" class="detail">{t('browser address picks rules; model never sees it', '浏览器地址只选规则，模型看不到它')}</text>
          <text x="12" y="632" class="detail">{t('no server of our own · no account · no analytics', '没有我们自己的服务器 · 不要账号 · 不做统计')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`the guide is at most ${VOXT_SETUP_DIALOG_MAX_W} wide, ${VOXT_SETUP_DIALOG_MAX_H} tall`, `引导最大宽 ${VOXT_SETUP_DIALOG_MAX_W}、高 ${VOXT_SETUP_DIALOG_MAX_H}`)}</text>
        {:else}
          <rect x="24" y="76" width="300" height="176" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="102" class="boxtitle">{t('THIS MAC · NOT SET UP YET', '这台 Mac · 还没设置')}</text>
          <text x="42" y="132" class="detail strong">{t('permissions', '权限')}</text>
          <text x="42" y="150" class="detail" fill="var(--eos)">{t('not asked yet', '还没问')}</text>
          <text x="42" y="176" class="detail strong">{t('speech model', '语音模型')}</text>
          <text x="42" y="194" class="detail" fill="var(--eos)">{t('not downloaded', '没下载')}</text>
          <text x="42" y="220" class="detail strong">{t('language model', '语言模型')}</text>
          <text x="42" y="238" class="detail" fill="var(--eos)">{t('none chosen', '还没选')}</text>

          <line x1="328" y1="164" x2="356" y2="164" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 1 ? 'url(#sgArrow)' : 'url(#sgArrowMuted)'} />

          <rect x="360" y="76" width="336" height="176" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="378" y="102" class="boxtitle">{t('SETUP GUIDE', '设置引导')}</text>
          {#if phase >= 1}
            <text x="378" y="130" class="detail strong">{t('Step 1 of 7 · Welcome', '第 1 / 7 步 · 欢迎')}</text>
            {#each labels as _, i}
              <circle cx={386 + i * 18} cy="152" r="4" fill={i === 0 ? 'var(--accent)' : 'var(--line)'} />
            {/each}
            <text x="378" y="180" class="detail">{t('opens because the "finished" flag is still no', '打开是因为「已完成」开关还是「否」')}</text>
            <text x="378" y="204" class="detail" fill="var(--muted)">{t('closing it sets it to yes', '关掉它就把「已完成」写成「是」')}</text>
            <text x="378" y="228" class="detail">{t('it is a yes/no switch saved in Settings', '它就是一个存在设置里的是/否开关')}</text>
          {:else}
            <text x="378" y="130" class="detail" fill="var(--muted)">{t('not open yet', '还没打开')}</text>
          {/if}

          <rect x="24" y="272" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="296" class="boxtitle">{t('ON THIS MAC', '留在这台 Mac')}</text>
          <text x="42" y="324" class="detail">{t('audio → words, by default', '声音 → 文字：默认在本机')}</text>
          <text x="42" y="348" class="detail">{t('history and recordings, if kept', '历史和录音：留着就只在这')}</text>
          <text x="42" y="372" class="detail">{t('off in Settings → Privacy', '在设置 → 隐私里可关')}</text>

          <rect x="366" y="272" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="384" y="296" class="boxtitle">{t('REMOTE · ONLY IF YOU CHOOSE', '远程 · 只有你选了才走')}</text>
          <text x="384" y="324" class="detail">{t('a speech service gets the audio (Ch. 4 Step 1)', '识别服务收到声音（第 4 章第 1 步）')}</text>
          <text x="384" y="348" class="detail">{t('the language model gets the text (Ch. 5 Step 1)', '语言模型收到文字（第 5 章第 1 步）')}</text>
          <text x="384" y="372" class="detail">{t('browser address picks rules; model never sees it', '浏览器地址只选规则，模型看不到它')}</text>

          <text x="24" y="454" class="detail">{t('no server of our own · no account · no analytics', '没有我们自己的服务器 · 不要账号 · 不做统计')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`the guide is at most ${VOXT_SETUP_DIALOG_MAX_W} wide, ${VOXT_SETUP_DIALOG_MAX_H} tall`, `引导最大宽 ${VOXT_SETUP_DIALOG_MAX_W}、高 ${VOXT_SETUP_DIALOG_MAX_H}`)}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('SEVEN STEPS', '七个步骤')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('7 steps · any can be skipped', '7 步 · 每一步都能跳过')}</text>

        {#if phone}
          {#each labels as lab, i}
            {#if i < [1, 3, 7][Math.min(phase, 2)]}
              <rect x="12" y={60 + i * 44} width="276" height="38" rx="8" fill="var(--bg)"
                stroke={i === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={i === 0 ? 2 : 1} />
              <text x="26" y={84 + i * 44} class="detail">{i + 1}. {t(lab.en, lab.zh)}</text>
            {/if}
          {/each}
          <line x1="12" y1="374" x2="288" y2="374" stroke="var(--line)" stroke-width="2" />
          <line x1="12" y1="374" x2={12 + (276 * [1, 3, 7][Math.min(phase, 2)]) / VOXT_SETUP_STEPS} y2="374" stroke="var(--accent)" stroke-width="2" />
          <text x="12" y="396" class="detail">{t('Back · Continue · Skip step', '上一步 · 继续 · 跳过这步')}</text>
          <text x="12" y="418" class="detail" fill="var(--muted)">{t('every step can be skipped', '每一步都能跳过')}</text>
          <text x="12" y="440" class="detail" fill="var(--muted)">{t('no check yet: no try has passed', '还没有勾：没有试用通过')}</text>
          <text x="12" y="468" class="detail">{t('4–6 are real tries', '4–6 是真跑一次')}</text>
          <text x="12" y="490" class="detail" fill="var(--muted)">{t('7 adds per-app rules, the dictionary and shortcuts', '7 加按应用的规则、词典和快捷键')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Welcome, Permissions, Models · then three tries and More', '欢迎、权限、模型 · 再是三次试用和更多')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the guide starts at Welcome and ends at More', '引导从「欢迎」走到「更多」')}</text>
        {:else}
          {#each labels as lab, i}
            {#if i < [1, 3, 7][Math.min(phase, 2)]}
              <g>
                <rect x={28 + i * 96} y="82" width="88" height="46" rx="8" fill="var(--bg)"
                  stroke={i === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={i === 0 ? 2 : 1} />
                <text x={72 + i * 96} y="114" text-anchor="middle" class="tag">{i + 1}. {t(lab.en, lab.zh)}</text>
              </g>
            {/if}
          {/each}
          <line x1="28" y1="146" x2="692" y2="146" stroke="var(--line)" stroke-width="2" />
          <line x1="28" y1="146" x2={28 + (664 * [1, 3, 7][Math.min(phase, 2)]) / VOXT_SETUP_STEPS} y2="146" stroke="var(--accent)" stroke-width="2" />

          <text x="28" y="182" class="detail">{t('Back · Continue · Skip step', '上一步 · 继续 · 跳过这步')}</text>
          <text x="28" y="206" class="detail" fill="var(--muted)">{t('every step can be skipped, from Welcome to More', '从欢迎到更多，每一步都能跳过')}</text>
          <text x="28" y="230" class="detail" fill="var(--muted)">{t('no check yet: no try has passed', '还没有勾：没有试用通过')}</text>

          <text x="28" y="272" class="detail">{t('4–6 are real tries: Transcribe, Translate, Rewrite. 7 adds per-app rules, the dictionary and shortcuts.', '4–6 是真跑一次：转写、翻译、改写。7 加按应用的规则、词典和快捷键。')}</text>
          <text x="28" y="298" class="detail" fill="var(--muted)">{t('step 1 carries the privacy promise; it is on the first step.', '第 1 步带着隐私承诺；它在第一步。')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the guide starts at Welcome and ends at More', '引导从「欢迎」走到「更多」')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('A TRY THAT COUNTS', '试用怎样才算过')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('its own session, ended with a result', '它自己那次会话带着结果结束')}</text>

        {#if phone}
          <rect x="10" y="50" width="280" height="200" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="66" class="boxtitle">{t('TRY · TRANSCRIBE', '试用 · 转写')}</text>
          {#each [{ en: 'Start', zh: '开始' }, { en: 'Record', zh: '录音' }, { en: 'Work', zh: '处理' }, { en: 'Done', zh: '完成' }] as st, i}
            <rect x={16 + i * 66} y="74" width="58" height="22" rx="11" fill={i === Math.min(phase, 3) ? 'var(--accent)' : 'var(--bg)'} stroke={i <= Math.min(phase, 3) ? 'var(--accent)' : 'var(--line)'} />
            <text x={45 + i * 66} y="89" text-anchor="middle" class={i === Math.min(phase, 3) ? 'tag onbox' : 'tag'}>{t(st.en, st.zh)}</text>
          {/each}
          {#if phase === 0}
            <text x="24" y="112" class="detail">{t('press Start, or the shortcut', '按「开始」，或按快捷键')}</text>
          {:else if phase === 1}
            <text x="24" y="112" class="detail" fill="var(--gen)">{t('recording: listening', '录音：在听')}</text>
          {:else if phase === 2}
            <text x="24" y="112" class="detail" fill="var(--gen)">{t('working: the model runs', '处理：模型在跑')}</text>
          {:else}
            <text x="24" y="112" class="detail" fill="var(--accent)">{t('done: it has a result', '完成：有结果了')}</text>
          {/if}
          <rect x="16" y="120" width="268" height="22" rx="6" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y="135" class="detail strong">{t('RESULT ', '结果 ')}{phase >= 3 ? 'hello world' : '—'}</text>
          <text x="24" y="156" class="detail" fill="var(--muted)">{t('a try keeps nothing: nothing inserted, no history', '试用什么都不留下：不插入，也不写历史')}</text>
          <line x1="16" y1="164" x2="284" y2="164" stroke="var(--line)" />
          <text x="24" y="178" class="boxtitle">{t('GUIDE · STEP 4 OF 7 · ', '引导 · 第 4 / 7 步 · ')}{t('Transcribe', '转写')} {phase >= 3 ? '✓' : ''}</text>
          <text x="24" y="194" class="detail" fill="var(--muted)">{t('not counted:', '不算数：')}</text>
          <text x="24" y="210" class="detail" fill="var(--eos)">{t('× key press · other feature', '× 按键 · 别的功能')}</text>
          <text x="24" y="226" class="detail" fill="var(--eos)">{t('× older session\'s late result', '× 更早会话迟到的结果')}</text>
          <text x="24" y="242" class="detail" fill="var(--muted)">{t('only this try\'s session counts', '只认这次试用启动的那次会话')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('controls wait · closing cancels the try', '试用时按钮按不动 · 关掉会取消试用')}</text>
        {:else}
          <rect x="24" y="76" width="430" height="280" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="102" class="boxtitle">{t('TRY · TRANSCRIBE', '试用 · 转写')}</text>
          {#each [{ en: 'Start', zh: '开始' }, { en: 'Recording', zh: '录音' }, { en: 'Working', zh: '处理' }, { en: 'Done', zh: '完成' }] as st, i}
            <rect x={42 + i * 100} y="120" width="86" height="34" rx="17" fill={i === Math.min(phase, 3) ? 'var(--accent)' : 'var(--bg)'} stroke={i <= Math.min(phase, 3) ? 'var(--accent)' : 'var(--line)'} />
            <text x={85 + i * 100} y="141" text-anchor="middle" class={i === Math.min(phase, 3) ? 'tag onbox' : 'tag'}>{t(st.en, st.zh)}</text>
          {/each}
          {#if phase === 0}
            <text x="42" y="190" class="detail">{t('press Start, or the feature\'s own shortcut', '按「开始」，或这个功能自己的快捷键')}</text>
          {:else if phase === 1}
            <text x="42" y="190" class="detail" fill="var(--gen)">{t('recording: the microphone and the speech model run', '录音：麦克风和语音模型在跑')}</text>
          {:else if phase === 2}
            <text x="42" y="190" class="detail" fill="var(--gen)">{t('working: the language model writes the result', '处理：语言模型写出结果')}</text>
          {:else}
            <text x="42" y="190" class="detail" fill="var(--accent)">{t('done with a result: only now does the step pass', '带着结果完成：现在这一步才算过')}</text>
          {/if}
          <rect x="42" y="208" width="394" height="72" rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="58" y="232" class="boxtitle">{t('RESULT', '结果')}</text>
          <text x="58" y="262" class="mono">{phase >= 3 ? 'hello world' : '—'}</text>
          <text x="42" y="304" class="detail" fill="var(--muted)">{t('a try is a real session, but it keeps nothing:', '试用是真会话，但什么都不留下：')}</text>
          <text x="42" y="326" class="detail" fill="var(--muted)">{t('nothing is inserted and no history is written', '不插入，也不写历史')}</text>

          <rect x="470" y="76" width="226" height="280" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="486" y="102" class="boxtitle">{t('THE GUIDE', '引导')}</text>
          <text x="486" y="132" class="detail">{t('Step 4 of 7', '第 4 / 7 步')}</text>
          <text x="486" y="158" class="detail strong">{t('Transcribe', '转写')}</text>
          <text x="592" y="158" class="detail strong" fill="var(--accent)">{phase >= 3 ? '✓' : ''}</text>
          <text x="486" y="196" class="detail" fill="var(--muted)">{t('does not count:', '不算数：')}</text>
          <text x="486" y="222" class="detail" fill="var(--eos)">{t('× a key press', '× 按一下键')}</text>
          <text x="486" y="248" class="detail" fill="var(--eos)">{t('× another feature\'s shortcut', '× 别的功能的快捷键')}</text>
          <text x="486" y="274" class="detail" fill="var(--eos)">{t('× an older session\'s late result', '× 更早会话迟到的结果')}</text>
          <text x="486" y="316" class="detail" fill="var(--muted)">{t('only this try\'s session counts', '只认这次试用启动的那次会话')}</text>
          <text x="486" y="342" class="detail" fill="var(--muted)">{t('closing cancels the try', '关掉就取消试用')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the step controls wait while a try runs', '试用跑着时，步骤按钮按不动')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a key press, a selection or an older result never passes a try step', '按键、选区或更早的结果，永远不算通过试用步')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('THE MODELS STEP', '模型这一步')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('the speech pack it downloads, and models already here', '要下的语音包，和已经在这的模型')}</text>

        {#if phone}
          <rect x="10" y="48" width="280" height="112" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="62" class="boxtitle">{t('SPEECH PACK', '语音包')}</text>
          <text x="24" y="78" class="mono">{VOXT_SETUP_ASR_NAME}</text>
          <text x="24" y="92" class="detail">{VOXT_SETUP_DRAFT_NAME} · {t('guesses words', '先猜词')}</text>
          <text x="24" y="106" class="detail">{VOXT_SETUP_VAD_NAME} · {t('finds speech', '找出说话声')}</text>
          <text x="24" y="124" class="detail strong">{VOXT_SETUP_PACK_GB.toFixed(2)} GB · {VOXT_SETUP_PACK_FILE_COUNT} files · {VOXT_SETUP_PACK_APP_RATIO.toFixed(1)}× {t('the 280 MB app', '280 MB 的 app')}</text>
          <rect x="24" y="130" width="252" height="9" rx="4.5" fill="var(--line)" />
          <rect x="24" y="130" width={phase === 2 ? 134 : phase >= 3 ? 252 : 0} height="9" rx="4.5" fill="var(--gen)" />
          <text x="24" y="152" class="detail" fill={phase === 2 ? 'var(--gen)' : phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{phase === 2 ? t('downloading in the background', '在后台下载') : phase >= 3 ? t('ready on this Mac', '这台 Mac 上已就绪') : t('not on this Mac yet', '这台 Mac 上还没有')}</text>

          <rect x="10" y="164" width="280" height="48" rx="9" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="178" class="boxtitle">{t('ALREADY ON THIS MAC', '已经在这台 Mac 上')}</text>
          <text x="24" y="194" class="detail strong" fill={phase === 1 ? 'var(--accent)' : 'var(--fg)'}>{t('Use them: claims the files, no second copy', '用它们：认领这些文件，不再存一份')}</text>
          <text x="24" y="208" class="detail" fill="var(--muted)">{t('a missing VAD still downloads', '缺的 VAD 仍要下载')}</text>

          <rect x="10" y="218" width="280" height="32" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="231" class="boxtitle">{t('LANGUAGE MODEL', '语言模型')}</text>
          <text x="24" y="245" class="detail">{t('remote, set in Settings → Language models', '远程，在设置 → 语言模型里配')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('13 files: 9 speech, 2 draft, 2 VAD', '13 个文件：9 个语音、2 个草稿、2 个 VAD')}</text>
        {:else}
          <rect x="24" y="76" width="340" height="270" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="102" class="boxtitle">{t('SPEECH PACK · SOUND → WORDS', '语音包 · 声音 → 文字')}</text>
          <text x="42" y="130" class="mono">{VOXT_SETUP_ASR_NAME}</text>
          <text x="42" y="152" class="mono">{VOXT_SETUP_DRAFT_NAME}</text>
          <text x="42" y="174" class="mono">{VOXT_SETUP_VAD_NAME}</text>
          <text x="42" y="202" class="detail strong">{VOXT_SETUP_PACK_GB.toFixed(2)} GB · {VOXT_SETUP_PACK_FILE_COUNT} files</text>
          <text x="42" y="224" class="detail" fill="var(--muted)">{fmt(VOXT_MODEL_TOTAL_BYTES)} + {fmt(VOXT_SETUP_DRAFT_BYTES)}</text>
          <text x="42" y="244" class="detail" fill="var(--muted)">+ {fmt(VOXT_MODEL_VAD_BYTES)} B = {fmt(VOXT_SETUP_PACK_BYTES)} B</text>
          <text x="42" y="266" class="detail">{t('about', '约')} {VOXT_SETUP_PACK_APP_RATIO.toFixed(1)}× {t('the 280 MB app', '280 MB 的 app')}</text>
          <rect x="42" y="282" width="300" height="10" rx="5" fill="var(--line)" />
          <rect x="42" y="282" width={phase === 2 ? 160 : phase >= 3 ? 300 : 0} height="10" rx="5" fill="var(--gen)" />
          <text x="42" y="308" class="detail" fill={phase === 2 ? 'var(--gen)' : phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{phase === 2 ? t('downloading in the background', '在后台下载') : phase >= 3 ? t('ready on this Mac', '这台 Mac 上已就绪') : t('not on this Mac yet', '这台 Mac 上还没有')}</text>
          <text x="42" y="332" class="detail" fill="var(--muted)">{t('a draft guesses words ahead; the VAD finds speech', '草稿小模型先猜后面的词；VAD 找出说话声')}</text>

          <rect x="384" y="76" width="312" height="156" rx="10" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="402" y="102" class="boxtitle">{t('ALREADY ON THIS MAC', '已经在这台 Mac 上')}</text>
          <text x="402" y="130" class="detail">{t('another ActNow app (same family) put its models here', '同属 ActNow 家族的另一个应用把模型下在这儿')}</text>
          <text x="402" y="156" class="detail strong" fill={phase === 1 ? 'var(--accent)' : 'var(--fg)'}>{t('Use them: claims the files, no second copy', '用它们：认领这些文件，不再存一份')}</text>
          <text x="402" y="180" class="detail" fill="var(--muted)">{t('a missing VAD still downloads', '缺的 VAD 仍要下载')}</text>
          <text x="402" y="206" class="detail" fill="var(--muted)">{t('an alternative for now, only if the pack is missing', '推荐包不在时，才先用替代的')}</text>

          <rect x="384" y="244" width="312" height="104" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="402" y="270" class="boxtitle">{t('LANGUAGE MODEL', '语言模型')}</text>
          <text x="402" y="298" class="detail">{t('remote: an API or a server on this Mac', '远程：API 或本机的服务器')}</text>
          <text x="402" y="322" class="detail">{t('set up in Settings → Language models', '去设置 → 语言模型里配')}</text>
          <text x="402" y="342" class="detail" fill="var(--muted)">{t('the guide waits here, with a way back', '引导在这里等，配好能回来')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('13 files: 9 speech, 2 draft, 2 VAD', '13 个文件：9 个语音、2 个草稿、2 个 VAD')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('CLOSED OR FINISHED', '关掉还是走完')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{phone ? t('Next start: no guide. Finish clears; close keeps', '下次不出引导。走完清掉；早关留下') : t('Next start: no guide. Finish clears the try list and pass checks; close keeps them', '下次启动不出引导。走完清掉试用清单和通过的勾；早关留下')}</text>

        {#if phone}
          <rect x="10" y="44" width="280" height="52" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="60" class="boxtitle">{t('TWO WAYS OUT', '两种离开')}</text>
          <text x="24" y="76" class="detail">{t('× close it, or Finish', '× 关掉，或走完')}</text>
          <rect x="20" y="80" width="260" height="14" rx="6" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="32" y="91" class="mono">{t('finished: ', '已完成：')}{phase >= 1 ? t('yes', '是') : t('no', '否')}</text>

          <rect x="10" y="100" width="280" height="64" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="116" class="boxtitle">{t('NEXT START', '下次启动')}</text>
          {#if phase >= 2}
            <text x="24" y="132" class="detail strong">{t('no guide by itself', '不会自己出现')}</text>
            <text x="24" y="146" class="detail" fill="var(--muted)">{t('open it from Settings / Home', '从设置 / 首页打开')}</text>
          {:else}
            <text x="24" y="132" class="detail" fill="var(--muted)">{t('the guide would open again', '引导还会自己打开')}</text>
          {/if}
          <text x="24" y="160" class="detail">{t('closed early: back at step 4 this run', '早关：这次回到第 4 步')}</text>

          {#if phase >= 3}
            <rect data-role="dictionary-preview" x="10" y="168" width="280" height="42" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="24" y="184" class="boxtitle">{t('FINISH → DICTIONARY (chosen) · example', '走完 → 词典页（选了它）· 示意')}</text>
            <rect data-role="dict-search-field" x="24" y="190" width="252" height="14" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y="201" class="mono">{t('search: meeting', '搜索：meeting')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Finish clears try list and pass checks; close keeps them', '走完清掉试用清单和通过的勾；关掉留下它们')}</text>
        {:else}
          <rect x="24" y="76" width="330" height="250" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="102" class="boxtitle">{t('TWO WAYS OUT', '两种离开')}</text>
          <text x="42" y="132" class="detail">{t('× close it: keeps the try list and pass checks', '× 关掉：留下试用清单和通过的勾')}</text>
          <text x="42" y="158" class="detail">{t('Finish: clears the try list and pass checks', '走完：清掉试用清单和通过的勾')}</text>
          <text x="42" y="190" class="detail">{t('both set it to yes', '都会把它写成「是」')}</text>
          <rect x="42" y="208" width="290" height="56" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="56" y="232" class="boxtitle">{t('SETTINGS', '设置文件')}</text>
          <text x="56" y="252" class="mono">{t('finished: ', '已完成：')}{phase >= 1 ? t('yes', '是') : t('no', '否')}</text>
          <text x="42" y="294" class="detail" fill="var(--muted)">{t('a first close before the end still marks it done for good', '第一次没走完就关，也算以后不再自己开')}</text>
          <text x="42" y="316" class="detail" fill="var(--muted)">{t('but this run keeps your step', '但这次运行还记得你走到哪')}</text>

          <rect x="374" y="76" width="322" height="250" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="392" y="102" class="boxtitle">{t('NEXT START', '下次启动')}</text>
          {#if phase >= 2}
            <text x="392" y="132" class="detail strong">{t('no guide by itself', '不会自己出现')}</text>
            <text x="392" y="158" class="detail" fill="var(--muted)">{t('open it from Settings → General or Home', '从设置 → 通用或首页打开')}</text>
          {:else}
            <text x="392" y="132" class="detail" fill="var(--muted)">{t('the guide would open again on the first start', '第一次启动时引导还会自己打开')}</text>
          {/if}
          <text x="392" y="196" class="detail">{t('closed early: back at step 4 this run', '早关：这次回到第 4 步')}</text>
          {#each labels as _, i}
            <circle cx={396 + i * 36} cy="222" r="5" fill={i < 3 ? 'var(--fg)' : i === 3 ? 'var(--accent)' : 'var(--line)'} />
          {/each}
          <text x="392" y="252" class="detail" fill="var(--muted)">{t("welcome may offer the previous Voxt's data to import", '欢迎那步可能提供上一版 Voxt 的数据来导入')}</text>
          <text x="392" y="278" class="detail" fill="var(--muted)">{t('closing early keeps the pass checks', '早关留下通过的勾')}</text>

          {#if phase >= 3}
            <rect data-role="dictionary-preview" x="24" y="332" width="672" height="98" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="42" y="354" class="boxtitle">{t('FINISH → DICTIONARY PAGE (chosen) · example', '走完 → 词典页（选了它）· 示意')}</text>
            <rect data-role="dict-search-field" x="42" y="362" width="300" height="28" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x="54" y="381" class="mono">{t('search: meeting', '搜索：meeting')}</text>
            <text x="360" y="381" class="detail">{t("this page's own search", '这一页自己的搜索')}</text>
            <text x="42" y="414" class="detail" fill="var(--muted)">{t('this is what Finish opens: the page you chose', '这就是走完后打开的：你选的那一页')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('finishing clears the try list and the pass checks; closing keeps them', '走完清掉试用清单和通过的勾，带你去选的那页；关掉留下它们')}</text>
        {/if}
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? W - 76 : 640} y={phone ? 54 : 20} label={$lang === 'zh' ? '会重播' : 'replays'} />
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
  .detail.strong { font-weight: 600; }
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .footnote { font-size: 10.5px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .detail, .mono, .footnote { font-size: 10.5px; }
  }
</style>
