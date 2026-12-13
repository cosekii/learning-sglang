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
    VOXT_SETUP_WINDOW_W,
    VOXT_SETUP_WINDOW_H,
    VOXT_SETUP_ASR_NAME,
    VOXT_SETUP_DRAFT_NAME,
    VOXT_SETUP_VAD_NAME,
    VOXT_SETUP_DRAFT_BYTES,
    VOXT_SETUP_PACK_BYTES,
    VOXT_SETUP_PACK_GB,
    VOXT_SETUP_PACK_APP_RATIO,
    VOXT_SETUP_PACK_FILE_COUNT,
    VOXT_SETUP_LEGACY,
    VOXT_MODEL_TOTAL_BYTES,
    VOXT_MODEL_VAD_BYTES,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fmt = (n: number) => n.toLocaleString('en-US');

  const steps = [{
    caption: 'A fresh Mac has no permission, no speech model and no language model. Voxt opens the setup guide once on that first start.',
    captionZh: '新 Mac 上还没有权限、语音模型和语言模型。第一次启动时，Voxt 打开一次设置引导。',
  }, {
    caption: 'Seven steps: welcome, permissions, models, three tries and more. Each can be skipped, from Welcome to More.',
    captionZh: '七个步骤：欢迎、权限、模型、三次试用和更多。从欢迎到更多，每步都能跳过。',
  }, {
    caption: 'A try is a real session that saves nothing. Only its own session ending with a result checks the step.',
    captionZh: '试用会真跑一次会话，但不保存。只有这一次会话带着结果结束，才给这一步打勾。',
  }, {
    caption: 'A 3.19 GB pack holds the speech model, its draft and the VAD. Models another ActNow app put on this Mac are offered first.',
    captionZh: '引导在后台下载 3.19 GB 的语音包：语音模型、它的草稿和 VAD。别的 ActNow 应用已经下好的模型会先拿来用。',
  }, {
    caption: 'Closing or finishing writes done, so the guide stays away next time. Closed early, it reopens where you left it this run.',
    captionZh: '关掉或走完都会写下「已完成」，下次不再自己打开。中途关掉，这次运行里会回到你离开的那一步。',
  }];

  const ariaLabels = [{
    en: 'A fresh Mac shows three missing pieces, permissions, a speech model and a language model, and the setup guide opens on the first start because setup done is false.',
    zh: '刚装好的 Mac 上缺三样东西：权限、语音模型和语言模型；因为「已完成」还是空的，设置引导在第一次启动时打开。',
  }, {
    en: 'The guide\'s seven steps appear in order, welcome, permissions, models, transcribe, translate, rewrite and more; every step can be skipped, and no step has a check yet because no try has passed.',
    zh: '引导的七个步骤依次出现：欢迎、权限、模型、转写、翻译、改写和更多；每步都能跳过，因为还没有试用通过，所以还没有勾。',
  }, {
    en: 'One try runs as a real transcribe session, from Start through recording and working to done with the result hello world; when that same session ends with a result the guide step gets a check, while a key press, another feature and an older session do not count.',
    zh: '一次试用就是一个真的转写会话，从开始、录音、处理到带着结果 hello world 结束；同一个会话带着结果结束时，引导那一步才打勾，按键、别的功能或更早的会话都不算。',
  }, {
    en: 'The models step offers models another ActNow app already downloaded, then the recommended pack of Qwen3-ASR 1.7B 8bit, its DFlash draft and Silero VAD, 3.19 GB in 13 files, downloading in the background, and the remote language model set up in Settings.',
    zh: '模型这一步先提供别的 ActNow 应用已下好的模型，再是推荐的包：Qwen3-ASR 1.7B 8bit、它的 DFlash 草稿和 Silero VAD，13 个文件共 3.19 GB，在后台下载；语言模型是远程的，在设置里配。',
  }, {
    en: 'Closing the guide or finishing it writes setup done true; the next start shows no guide, it opens only from Settings, Home or the command palette, and a guide closed early returns to the step it was on this run.',
    zh: '关掉引导或走完都会把「已完成」写成真；下次启动不再出现引导，只能从设置、首页或命令面板打开；中途关掉的引导在这次运行里回到原来那一步。',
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
  const H = $derived((phone ? [560, 560, 600, 660, 600] : [420, 470, 470, 470, 460])[step]);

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
  data-step4-done={step === 4 ? (phase >= 1 ? 'true' : 'false') : 'n/a'}>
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
            <text x="26" y="348" class="detail">{t('opens because setup.done is false', '打开是因为 setup.done 还是空的')}</text>
            <text x="26" y="374" class="detail" fill="var(--muted)">{t('closing it will set done true', '关掉它就会把「已完成」写成真')}</text>
            <text x="26" y="404" class="detail" fill="var(--muted)">{t('at most 600 × 440 in the window', '在窗口里最多 600 × 440')}</text>
          {:else}
            <text x="26" y="322" class="detail" fill="var(--muted)">{t('not open yet', '还没打开')}</text>
          {/if}

          <text x="12" y="480" class="detail">{t('Welcome promises: audio and history stay here', '欢迎页承诺：声音和历史留在这里')}</text>
          <text x="12" y="500" class="detail">{t('addresses only pick rules', '地址只用来选规则')}</text>
          <text x="12" y="520" class="detail" fill="var(--muted)">{t('the model never sees the address', '模型看不到这个地址')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('800 × 520 window, guide at most 600 × 440', '窗口 800 × 520，引导最多 600 × 440')}</text>
        {:else}
          <rect x="24" y="76" width="300" height="270" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="102" class="boxtitle">{t('THIS MAC · NOT SET UP YET', '这台 Mac · 还没设置')}</text>
          <text x="42" y="140" class="detail strong">{t('permissions', '权限')}</text>
          <text x="42" y="160" class="detail" fill="var(--eos)">{t('not asked yet', '还没问')}</text>
          <text x="42" y="196" class="detail strong">{t('speech model', '语音模型')}</text>
          <text x="42" y="216" class="detail" fill="var(--eos)">{t('not downloaded', '没下载')}</text>
          <text x="42" y="252" class="detail strong">{t('language model', '语言模型')}</text>
          <text x="42" y="272" class="detail" fill="var(--eos)">{t('none chosen', '还没选')}</text>
          <text x="42" y="318" class="detail" fill="var(--muted)">{t('so neither a sentence nor a clean-up works yet', '所以听写和整理都还做不了')}</text>

          <line x1="328" y1="211" x2="356" y2="211" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 1 ? 'url(#sgArrow)' : 'url(#sgArrowMuted)'} />

          <rect x="360" y="76" width="336" height="270" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="378" y="102" class="boxtitle">{t('SETUP GUIDE', '设置引导')}</text>
          {#if phase >= 1}
            <text x="378" y="136" class="detail strong">{t('Step 1 of 7 · Welcome', '第 1 / 7 步 · 欢迎')}</text>
            {#each labels as _, i}
              <circle cx={386 + i * 18} cy="160" r="4" fill={i === 0 ? 'var(--accent)' : 'var(--line)'} />
            {/each}
            <text x="378" y="196" class="detail">{t('opens because setup.done is false', '打开是因为 setup.done 还是空的')}</text>
            <text x="378" y="222" class="detail" fill="var(--muted)">{t('closing it writes done = true', '关掉它会把「已完成」写成真')}</text>
            <text x="378" y="248" class="detail" fill="var(--muted)">{t('the same window, a dialog on top', '同一个窗口，上面盖一层对话框')}</text>
          {:else}
            <text x="378" y="136" class="detail" fill="var(--muted)">{t('not open yet', '还没打开')}</text>
          {/if}

          <text x="24" y="368" class="detail">{t('Welcome also promises: audio and history stay on this Mac', '欢迎页也承诺：声音和历史留在这台 Mac')}</text>
          <text x="24" y="388" class="detail" fill="var(--muted)">{t('a browser address only picks the rules; the model never sees it', '浏览器地址只用来选规则；模型看不到它')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('800 × 520 window; the guide is at most 600 × 440', '窗口 800 × 520；引导最多 600 × 440')}</text>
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
          <rect x="12" y="62" width="276" height="268" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="26" y="84" class="boxtitle">{t('TRY · TRANSCRIBE', '试用 · 转写')}</text>
          {#each [{ en: 'Start', zh: '开始' }, { en: 'Record', zh: '录音' }, { en: 'Work', zh: '处理' }, { en: 'Done', zh: '完成' }] as st, i}
            <rect x={24 + i * 66} y="98" width="58" height="30" rx="15" fill={i === Math.min(phase, 3) ? 'var(--accent)' : 'var(--bg)'} stroke={i <= Math.min(phase, 3) ? 'var(--accent)' : 'var(--line)'} />
            <text x={53 + i * 66} y="117" text-anchor="middle" class="tag" fill={i === Math.min(phase, 3) ? 'white' : 'var(--muted)'}>{t(st.en, st.zh)}</text>
          {/each}
          {#if phase === 0}
            <text x="26" y="166" class="detail">{t('press Start, or the shortcut', '按「开始」，或按快捷键')}</text>
          {:else if phase === 1}
            <text x="26" y="166" class="detail" fill="var(--gen)">{t('recording: listening', '录音：在听')}</text>
          {:else if phase === 2}
            <text x="26" y="166" class="detail" fill="var(--gen)">{t('working: the model runs', '处理：模型在跑')}</text>
          {:else}
            <text x="26" y="166" class="detail" fill="var(--accent)">{t('done: it has a result', '完成：有结果了')}</text>
          {/if}
          <rect x="26" y="186" width="248" height="58" rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="38" y="208" class="boxtitle">{t('RESULT', '结果')}</text>
          <text x="38" y="230" class="mono">{phase >= 3 ? 'hello world' : '—'}</text>
          <text x="26" y="276" class="detail" fill="var(--muted)">{t('a try keeps nothing', '试用什么都不留下')}</text>
          <text x="26" y="300" class="detail" fill="var(--muted)">{t('nothing inserted, no history', '不插入，也不写历史')}</text>

          <rect x="12" y="342" width="276" height="198" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y="364" class="boxtitle">{t('THE GUIDE · STEP 4 OF 7', '引导 · 第 4 / 7 步')}</text>
          <text x="26" y="392" class="detail">{t('Transcribe', '转写')} {phase >= 3 ? '✓' : ''}</text>
          <text x="26" y="422" class="detail" fill="var(--muted)">{t('does not count:', '不算数：')}</text>
          <text x="26" y="446" class="detail" fill="var(--eos)">{t('× a key press', '× 按一下键')}</text>
          <text x="26" y="470" class="detail" fill="var(--eos)">{t('× another feature', '× 别的功能')}</text>
          <text x="26" y="494" class="detail" fill="var(--eos)">{t('× an older session', '× 更早的会话')}</text>
          <text x="26" y="518" class="detail" fill="var(--muted)">{t('only the session Start began counts', '只认「开始」开出的那次会话')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the step controls wait while a try runs', '试用跑着时，步骤按钮按不动')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('closing the guide cancels the try', '关掉引导会取消试用')}</text>
        {:else}
          <rect x="24" y="76" width="430" height="280" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="102" class="boxtitle">{t('TRY · TRANSCRIBE', '试用 · 转写')}</text>
          {#each [{ en: 'Start', zh: '开始' }, { en: 'Recording', zh: '录音' }, { en: 'Working', zh: '处理' }, { en: 'Done', zh: '完成' }] as st, i}
            <rect x={42 + i * 100} y="120" width="86" height="34" rx="17" fill={i === Math.min(phase, 3) ? 'var(--accent)' : 'var(--bg)'} stroke={i <= Math.min(phase, 3) ? 'var(--accent)' : 'var(--line)'} />
            <text x={85 + i * 100} y="141" text-anchor="middle" class="tag" fill={i === Math.min(phase, 3) ? 'white' : 'var(--muted)'}>{t(st.en, st.zh)}</text>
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
          <text x="486" y="316" class="detail" fill="var(--muted)">{t('only the session Start began counts', '只认「开始」开出的那次会话')}</text>
          <text x="486" y="342" class="detail" fill="var(--muted)">{t('closing cancels the try', '关掉就取消试用')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the step controls wait while a try runs', '试用跑着时，步骤按钮按不动')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a key press, a selection or an older result never passes a try step', '按键、选区或更早的结果，永远不算通过试用步')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('THE MODELS STEP', '模型这一步')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('the speech pack it downloads, and models already here', '要下的语音包，和已经在这的模型')}</text>

        {#if phone}
          <rect x="12" y="62" width="276" height="250" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="26" y="84" class="boxtitle">{t('SPEECH PACK · SOUND → WORDS', '语音包 · 声音 → 文字')}</text>
          <text x="26" y="108" class="mono">{VOXT_SETUP_ASR_NAME}</text>
          <text x="26" y="128" class="mono">{VOXT_SETUP_DRAFT_NAME}</text>
          <text x="26" y="148" class="mono">{VOXT_SETUP_VAD_NAME}</text>
          <text x="26" y="176" class="detail strong">{VOXT_SETUP_PACK_GB.toFixed(2)} GB · {VOXT_SETUP_PACK_FILE_COUNT} files</text>
          <text x="26" y="198" class="detail" fill="var(--muted)">{fmt(VOXT_MODEL_TOTAL_BYTES)} + {fmt(VOXT_SETUP_DRAFT_BYTES)}</text>
          <text x="26" y="218" class="detail" fill="var(--muted)">+ {fmt(VOXT_MODEL_VAD_BYTES)} B = {fmt(VOXT_SETUP_PACK_BYTES)} B</text>
          <text x="26" y="240" class="detail">{t('about', '约')} {VOXT_SETUP_PACK_APP_RATIO.toFixed(1)}× {t('the 280 MB app', '280 MB 的 app')}</text>
          <rect x="26" y="256" width="248" height="10" rx="5" fill="var(--line)" />
          <rect x="26" y="256" width={phase === 2 ? 132 : phase >= 3 ? 248 : 0} height="10" rx="5" fill="var(--gen)" />
          <text x="26" y="278" class="detail" fill={phase === 2 ? 'var(--gen)' : phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{phase === 2 ? t('downloading in the background', '在后台下载') : phase >= 3 ? t('ready on this Mac', '这台 Mac 上已就绪') : t('not on this Mac yet', '这台 Mac 上还没有')}</text>
          <text x="26" y="298" class="detail" fill="var(--muted)">{t('a draft speeds decoding; VAD finds speech', '草稿让解码更快；VAD 找出说话声')}</text>

          <rect x="12" y="322" width="276" height="128" rx="9" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y="344" class="boxtitle">{t('ALREADY ON THIS MAC', '已经在这台 Mac 上')}</text>
          <text x="26" y="370" class="detail">{t('another ActNow app (same family) downloaded them', '同属 ActNow 家族的另一个应用下好的')}</text>
          <text x="26" y="396" class="detail strong" fill={phase === 1 ? 'var(--accent)' : 'var(--fg)'}>{t('Use them: claims the files', '用它们：认领这些文件')}</text>
          <text x="26" y="418" class="detail" fill="var(--muted)">{t('a missing VAD still downloads', '缺的 VAD 仍要下载')}</text>
          <text x="26" y="440" class="detail" fill="var(--muted)">{t('an alternative for now, only if the pack is missing', '推荐包不在时，才先用替代的')}</text>

          <rect x="12" y="458" width="276" height="132" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y="480" class="boxtitle">{t('LANGUAGE MODEL', '语言模型')}</text>
          <text x="26" y="506" class="detail">{t('remote: an API, or a server on this Mac', '远程：API，或本机的服务器')}</text>
          <text x="26" y="532" class="detail">{t('set up in Settings → Language models', '去设置 → 语言模型里配')}</text>
          <text x="26" y="558" class="detail" fill="var(--muted)">{t('the guide waits, with a way back', '引导在这里等，配好能回来')}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('13 files: 9 speech, 2 draft, 2 VAD', '13 个文件：9 个语音、2 个草稿、2 个 VAD')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('speech 1.7B at 8 bits; draft bf16', '语音 1.7B、8 位；草稿 bf16')}</text>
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
          <text x="42" y="332" class="detail" fill="var(--muted)">{t('a draft speeds decoding; the VAD finds the speech', '草稿让解码更快；VAD 找出说话声')}</text>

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

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('13 files: 9 speech model, 2 draft, 2 VAD', '13 个文件：9 个语音模型、2 个草稿、2 个 VAD')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('CLOSED OR FINISHED', '关掉还是走完')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('both mean done; closing early keeps your place', '都算完成；早关也记住走到哪')}</text>

        {#if phone}
          <rect x="12" y="62" width="276" height="190" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="26" y="84" class="boxtitle">{t('TWO WAYS OUT', '两种离开')}</text>
          <text x="26" y="112" class="detail">{t('× close it', '× 关掉')}</text>
          <text x="26" y="138" class="detail">{t('Finish', '走完')}</text>
          <text x="26" y="168" class="detail" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{t('both write setup.done = true', '都会写下 setup.done = true')}</text>
          <rect x="26" y="186" width="248" height="46" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="38" y="206" class="boxtitle">{t('SETTINGS', '设置文件')}</text>
          <text x="38" y="224" class="mono">setup {'{'} done: {phase >= 1 ? 'true' : 'false'} {'}'}</text>

          <rect x="12" y="264" width="276" height="200" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y="286" class="boxtitle">{t('NEXT START', '下次启动')}</text>
          {#if phase >= 2}
            <text x="26" y="314" class="detail strong">{t('no guide by itself', '不会自己出现')}</text>
            <text x="26" y="340" class="detail" fill="var(--muted)">{t('open it from Settings → General, Home or ⌘K', '从设置 → 通用、首页或 ⌘K 打开')}</text>
          {:else}
            <text x="26" y="314" class="detail" fill="var(--muted)">{t('the guide would open again', '引导还会自己打开')}</text>
          {/if}
          <text x="26" y="372" class="detail">{t('closed early: back at step 4 this run', '早关：这次回到第 4 步')}</text>
          {#each labels as _, i}
            <circle cx={30 + i * 36} cy="398" r="5" fill={i < 3 ? 'var(--fg)' : i === 3 ? 'var(--accent)' : 'var(--line)'} />
          {/each}
          <text x="26" y="426" class="detail" fill="var(--muted)">{t('the welcome step may offer', '欢迎那步可能提供')} {VOXT_SETUP_LEGACY} {t('data', '数据')}</text>
          <text x="26" y="448" class="detail" fill="var(--muted)">{t('the shortcut prompt waits until it closes', '快捷键冲突提示等引导关掉再问')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('finishing and closing differ only in where they take you next', '走完和关掉，只差在接下来带你去哪')}</text>
        {:else}
          <rect x="24" y="76" width="330" height="250" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="102" class="boxtitle">{t('TWO WAYS OUT', '两种离开')}</text>
          <text x="42" y="132" class="detail">{t('× close it', '× 关掉')}</text>
          <text x="42" y="158" class="detail">{t('Finish', '走完')}</text>
          <text x="42" y="190" class="detail">{t('both write', '都会写下')} <tspan class="mono">setup.done = true</tspan></text>
          <rect x="42" y="208" width="290" height="56" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="56" y="232" class="boxtitle">{t('SETTINGS', '设置文件')}</text>
          <text x="56" y="252" class="mono">setup {'{'} done: {phase >= 1 ? 'true' : 'false'} {'}'}</text>
          <text x="42" y="294" class="detail" fill="var(--muted)">{t('a first close before the end still marks it done for good', '第一次没走完就关，也算以后不再自己开')}</text>
          <text x="42" y="316" class="detail" fill="var(--muted)">{t('but this run keeps your step', '但这次运行还记得你走到哪')}</text>

          <rect x="374" y="76" width="322" height="250" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="392" y="102" class="boxtitle">{t('NEXT START', '下次启动')}</text>
          {#if phase >= 2}
            <text x="392" y="132" class="detail strong">{t('no guide by itself', '不会自己出现')}</text>
            <text x="392" y="158" class="detail" fill="var(--muted)">{t('open it from Settings → General, Home or ⌘K', '从设置 → 通用、首页或 ⌘K 打开')}</text>
          {:else}
            <text x="392" y="132" class="detail" fill="var(--muted)">{t('the guide would open again on the first start', '第一次启动时引导还会自己打开')}</text>
          {/if}
          <text x="392" y="196" class="detail">{t('closed early: back at step 4 this run', '早关：这次回到第 4 步')}</text>
          {#each labels as _, i}
            <circle cx={396 + i * 36} cy="222" r="5" fill={i < 3 ? 'var(--fg)' : i === 3 ? 'var(--accent)' : 'var(--line)'} />
          {/each}
          <text x="392" y="252" class="detail" fill="var(--muted)">{t('the welcome step may offer', '欢迎那步可能提供')} {VOXT_SETUP_LEGACY} {t('data to import', '数据来导入')}</text>
          <text x="392" y="278" class="detail" fill="var(--muted)">{t('the shortcut-conflict prompt waits until the guide closes', '快捷键冲突提示等引导关掉再问')}</text>
          <text x="392" y="304" class="detail" fill="var(--muted)">{t('closing early does not lose a passed try', '早关不会丢掉已过的试用')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('finishing takes you to the page you chose; closing just leaves', '走完带你去选的那页；关掉就只是退出')}</text>
        {/if}
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? W - 76 : 640} y={phone ? 54 : 20} />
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
