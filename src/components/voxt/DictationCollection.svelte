<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_COLLECT_ALIAS_MAX,
    VOXT_COLLECT_DEMO_ALIAS,
    VOXT_COLLECT_DEMO_BYTES,
    VOXT_COLLECT_DEMO_SECONDS,
    VOXT_COLLECT_DEMO_WAV_BYTES,
    VOXT_COLLECT_SKIP_REASON_COUNT,
    VOXT_HISTORY_KEEP_DAYS,
    VOXT_PCM_BYTES_PER_SECOND,
    VOXT_WAV_HEADER_BYTES,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'The benchmark needs three parts: the recording, the recognised text, and the delivered text. Default cleanup deletes the entry and its recording after 90 days, or sooner by count.',
    captionZh: '评测要三样：录音、识别原文、交付文字。默认清理 90 天后删记录和录音，按条数也可能更早。',
  }, {
    caption: 'Turn on Keep recordings; from then on history also keeps each recording. By default, cleanup removes entries after 90 days, and other retention settings change that.',
    captionZh: '打开「保存录音」，从这以后历史才留下每段录音。默认清理在 90 天后删掉条目，别的保留设置会改变它。',
  }, {
    caption: 'The export script reads the database without writing. It keeps finished Transcribe entries with text and a recording, and counts the rest.',
    captionZh: '导出脚本只读数据库，不写入。只留完成的识别条目：有文字、有录音；其他都计数。',
  }, {
    caption: 'The page lists entries; untick what you do not share, set an alias and consent. Pack one zip: where do its switches and copied prompts live?',
    captionZh: '页面列出条目，取消不要分享的，填代号、勾同意。打成一个 zip：这些开关和抄进去的提示词到底放在哪里？',
  }];
  const ariaLabels = [{
    en: 'The picture builds one benchmark item from three parts, each filling in place: the recording shows a waveform and 32,000 bytes, the recognised text fills, and the delivered text fills. A counter goes from zero to three parts, the outer card groups them into one item, and a dashed box marks that the item stays on this Mac until the person hands in a zip.',
    zh: '画面在原地把一份评测条目拼成三块：录音块画出波形和 32,000 字节，识别原文块填上文字，交付文字块再填上。计数从零走到三块，外面的大卡片把三块并成一条，一个虚线框标出这条在送 zip 之前一直留在本机。',
  }, {
    en: 'The picture builds in order: in Settings → Privacy the Keep recordings switch turns on; in the history entry the audio slot goes from empty to 32,044 bytes; a default-cleanup bar fills from day 0 to a marker at 90 days; a line says only Transcribe is collected, Translate and Rewrite stay out, and another says other retention settings change this.',
    zh: '画面按顺序形成：设置 → 隐私里的「保存录音」开关打开；历史条目的录音格从空变成 32,044 字节；一条默认清理进度条从第 0 天走到 90 天处的标记；一行说明只收 Transcribe，翻译和改写不算，另一行说别的保留设置会改变它。',
  }, {
    en: 'The picture builds in order: the database file with a read-only lock; rows queue up; each row moves to a verdict chip and a counter. One finished Transcribe row with text and a recording reads IN; four other rows read left out with reasons: not Transcribe, imported from Voxt 1.x, not done, and no saved recording. The counters show one in and four left out.',
    zh: '画面按顺序形成：带只读锁的数据库文件；一行行记录进入队列；每行走到一个判定小框并更新计数。一行完成、有文字、有录音的 Transcribe 判为「收」；另外四行判为「不收」并给出原因：不是 Transcribe、从旧版 Voxt 导入、没完成、没存录音。计数显示收 1 条、不收 4 条。',
  }, {
    en: 'The picture builds in order. The subtitle stays up from the start, before the consent box: a prompt you typed is copied as-is, so a name like `Preeya`, a web address or a key can all go. Then the local page lists three entries, each ticked; one entry is unticked; an alias is typed and the consent box is ticked, covering the recording, text and app info; Pack becomes enabled; the zip fills with audio/<id>.wav, entries.jsonl and manifest.json. The manifest holds hashes for the recordings and entries.jsonl, and the current settings, including the custom prompt and the matched scene prompts. A last line says the zip leaves out dedicated fields (selected text, Translate/Rewrite, notes, meetings, dictionary list, provider addresses, API keys and errors), then asks where those switches and the copied prompts live.',
    zh: '画面按顺序形成。字幕从一开始、勾同意之前就在：你打的提示词原样抄，名字如「Preeya」、网址或钥匙都可能进。然后本机页面列出三个条目，先都勾上；取消勾选其中一个；填上代号、勾选同意，授权范围是录音、文字和应用信息；Pack 变成可点；zip 里同时出现 audio/<id>.wav、entries.jsonl 和 manifest.json。manifest 存的是录音和 entries.jsonl 的哈希，以及当前设置，包括自定义提示词和命中的场景提示词；最后一行说 zip 不进这些专门的字段（选中的文字、翻译/改写、备注、会议、词条清单、服务地址、API key、错误信息），再问这些开关和抄进去的提示词放在哪里。',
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
  const H = $derived((phone ? [800, 800, 840, 940] : [520, 520, 540, 580])[step]);

  const PHASE_COUNTS = [6, 6, 7, 6];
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
    [{ x: 15, y: 70, w: 270, h: 360 }, { x: 28, y: 110, w: 244, h: 100 }, { x: 28, y: 220, w: 244, h: 90 }, { x: 28, y: 320, w: 244, h: 90 }, { x: 15, y: 440, w: 270, h: 24 }, { x: 15, y: 470, w: 270, h: 150 }],
    [{ x: 15, y: 64, w: 270, h: 170 }, { x: 15, y: 64, w: 270, h: 170 }, { x: 15, y: 250, w: 270, h: 200 }, { x: 15, y: 466, w: 270, h: 170 }, { x: 15, y: 466, w: 270, h: 170 }, { x: 15, y: 640, w: 270, h: 40 }],
    [{ x: 15, y: 64, w: 270, h: 80 }, { x: 15, y: 156, w: 270, h: 84 }, { x: 15, y: 156, w: 270, h: 84 }, { x: 15, y: 244, w: 270, h: 84 }, { x: 15, y: 332, w: 270, h: 84 }, { x: 15, y: 504, w: 270, h: 84 }, { x: 15, y: 598, w: 270, h: 60 }],
    [{ x: 15, y: 64, w: 270, h: 380 }, { x: 15, y: 92, w: 270, h: 80 }, { x: 15, y: 344, w: 270, h: 100 }, { x: 15, y: 344, w: 270, h: 100 }, { x: 15, y: 460, w: 270, h: 304 }, { x: 15, y: 764, w: 270, h: 116 }],
  ] : [
    [{ x: 20, y: 84, w: 680, h: 230 }, { x: 36, y: 130, w: 200, h: 96 }, { x: 256, y: 130, w: 200, h: 96 }, { x: 476, y: 130, w: 200, h: 96 }, { x: 20, y: 320, w: 680, h: 26 }, { x: 20, y: 350, w: 680, h: 104 }],
    [{ x: 20, y: 84, w: 300, h: 180 }, { x: 20, y: 84, w: 300, h: 180 }, { x: 340, y: 84, w: 360, h: 180 }, { x: 20, y: 290, w: 680, h: 120 }, { x: 20, y: 290, w: 680, h: 120 }, { x: 20, y: 424, w: 680, h: 28 }],
    [{ x: 20, y: 84, w: 190, h: 120 }, { x: 230, y: 84, w: 300, h: 56 }, { x: 230, y: 84, w: 300, h: 56 }, { x: 230, y: 146, w: 300, h: 56 }, { x: 230, y: 208, w: 300, h: 56 }, { x: 230, y: 332, w: 300, h: 56 }, { x: 550, y: 84, w: 150, h: 150 }],
    [{ x: 20, y: 80, w: 380, h: 380 }, { x: 36, y: 198, w: 348, h: 70 }, { x: 20, y: 366, w: 380, h: 46 }, { x: 20, y: 400, w: 380, h: 60 }, { x: 420, y: 80, w: 280, h: 312 }, { x: 20, y: 456, w: 680, h: 72 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);

  const waveHeights = [8, 16, 26, 14, 30, 20, 12, 24, 10, 18, 22, 9];

  const rows3 = [
    { main: 'Transcribe · done', sub: 'text + saved recording', in: true },
    { main: 'Translate entry', sub: 'not Transcribe', reason: 'not Transcribe' },
    { main: 'legacy-0007', sub: 'imported from Voxt 1.x', reason: 'legacy, no recording' },
    { main: 'Failed dictation', sub: 'status failed', reason: 'not done' },
    { main: 'No saved recording', sub: 'audio missing', reason: 'no saved recording' },
  ];
  const skipped = $derived([1, 2, 3, 4].filter((i) => phase >= i + 2).length);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('WHAT THE BENCHMARK WANTS', '评测要哪三样')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('recording + recognised text + delivered text', '录音 + 识别原文 + 交付文字')}</text>
        {#if !phone}
          <rect x="20" y="84" width="680" height="230" rx="12" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
          <text x="36" y="110" class="label">{t('ONE BENCHMARK ITEM', '一份评测条目')}</text>
          <rect x="36" y="130" width="200" height="96" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="136" y="150" text-anchor="middle" class="label">{t('RECORDING', '录音')}</text>
          {#if phase >= 1}
            {#each waveHeights as hh, i}
              <line x1={52 + i * 16} y1={196 - hh / 2} x2={52 + i * 16} y2={196 + hh / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
            <text x="136" y="218" text-anchor="middle" class="mono">{VOXT_COLLECT_DEMO_SECONDS} s = {VOXT_COLLECT_DEMO_BYTES.toLocaleString('en-US')} B</text>
          {:else}
            <text x="136" y="182" text-anchor="middle" class="detail muted">—</text>
          {/if}
          <rect x="256" y="130" width="200" height="96" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="356" y="150" text-anchor="middle" class="label">{t('RAW TEXT', '识别原文')}</text>
          {#if phase >= 2}
            <text x="356" y="184" text-anchor="middle" class="result">“Good morning”</text>
            <text x="356" y="208" text-anchor="middle" class="detail">{t('final pass · this example', '本例：final 整段识别')}</text>
          {:else}
            <text x="356" y="182" text-anchor="middle" class="detail muted">—</text>
          {/if}
          <rect x="476" y="130" width="200" height="96" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="576" y="150" text-anchor="middle" class="label">{t('DELIVERED TEXT', '交付文字')}</text>
          {#if phase >= 3}
            <text x="576" y="184" text-anchor="middle" class="result">“Good morning.”</text>
            <text x="576" y="208" text-anchor="middle" class="detail">{t('applied · this example', '本例：applied 整理')}</text>
          {:else}
            <text x="576" y="182" text-anchor="middle" class="detail muted">—</text>
          {/if}
          <text x="36" y="258" class="detail">{t(`parts filled: ${Math.min(phase, 3)} / 3`, `已填：${Math.min(phase, 3)} / 3`)}</text>
          {#if phase >= 4}
            <text x="36" y="296" class="cut">{t('one item = these three parts together', '一条 = 这三样合在一起')}</text>
          {/if}
          <text x={W / 2} y="330" text-anchor="middle" class="detail">{t('cleanup: 90 days or by count; can be off', '清理：默认 90 天或按条数；可以关掉')}</text>
          {#if phase >= 5}
            <rect x="20" y="350" width="680" height="104" rx="12" fill="none" stroke="var(--muted)" stroke-dasharray="6 5" />
            <text x="36" y="374" class="label muted">{t('STAYS ON THIS MAC', '留在这台 Mac')}</text>
            <text x="36" y="400" class="detail">{t('the script reads history; nothing is uploaded', '脚本只读历史；不会上传')}</text>
            <text x="36" y="426" class="detail">{t('you pack a zip and hand it in yourself', '你自己打包一个 zip 再交出去')}</text>
            <rect x="540" y="366" width="140" height="84" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="610" y="400" text-anchor="middle" class="label amber">{t('ONE ZIP', '一个 zip')}</text>
            <text x="610" y="426" text-anchor="middle" class="detail">{t('you send it', '由你送出')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('benchmark = a shared test set of recordings with the text a person would send', 'benchmark = 一套共享的录音测试集，配一个人会发出的文字')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('16 kHz mono 16-bit PCM = 32,000 bytes per second', '16 kHz 单声道 16 位 PCM = 每秒 32,000 字节')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Sources: docs/dictation-collection.md; scripts/collect-dictations.py.', '出处：docs/dictation-collection.md；scripts/collect-dictations.py。')}</text>
        {:else}
          <rect x="15" y="70" width="270" height="360" rx="12" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
          <text x="28" y="96" class="label">{t('ONE BENCHMARK ITEM', '一份评测条目')}</text>
          <rect x="28" y="110" width="244" height="100" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="130" text-anchor="middle" class="label">{t('RECORDING', '录音')}</text>
          {#if phase >= 1}
            {#each waveHeights.slice(0, 10) as hh, i}
              <line x1={44 + i * 22} y1={172 - hh / 2} x2={44 + i * 22} y2={172 + hh / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
            <text x="150" y="198" text-anchor="middle" class="mono">{VOXT_COLLECT_DEMO_SECONDS} s = {VOXT_COLLECT_DEMO_BYTES.toLocaleString('en-US')} B</text>
          {:else}
            <text x="150" y="166" text-anchor="middle" class="detail muted">—</text>
          {/if}
          <rect x="28" y="220" width="244" height="90" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="240" text-anchor="middle" class="label">{t('RAW TEXT', '识别原文')}</text>
          {#if phase >= 2}
            <text x="150" y="270" text-anchor="middle" class="result">“Good morning”</text>
            <text x="150" y="292" text-anchor="middle" class="detail">{t('final pass · this example', '本例：final 整段识别')}</text>
          {:else}
            <text x="150" y="270" text-anchor="middle" class="detail muted">—</text>
          {/if}
          <rect x="28" y="320" width="244" height="90" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="340" text-anchor="middle" class="label">{t('DELIVERED TEXT', '交付文字')}</text>
          {#if phase >= 3}
            <text x="150" y="370" text-anchor="middle" class="result">“Good morning.”</text>
            <text x="150" y="392" text-anchor="middle" class="detail">{t('applied · this example', '本例：applied 整理')}</text>
          {:else}
            <text x="150" y="370" text-anchor="middle" class="detail muted">—</text>
          {/if}
          <text x="28" y="426" class="detail">{t(`parts filled: ${Math.min(phase, 3)} / 3`, `已填：${Math.min(phase, 3)} / 3`)}</text>
          <text x={W / 2} y="452" text-anchor="middle" class="detail">{t('cleanup: 90 days or by count; can be off', '清理：90 天或按条数；可以关掉')}</text>
          {#if phase >= 5}
            <rect x="15" y="470" width="270" height="150" rx="12" fill="none" stroke="var(--muted)" stroke-dasharray="6 5" />
            <text x="30" y="494" class="label muted">{t('STAYS ON THIS MAC', '留在这台 Mac')}</text>
            <text x="30" y="518" class="detail">{t('nothing is uploaded', '不会上传')}</text>
            <text x="30" y="542" class="detail">{t('you hand in the zip', 'zip 由你交出去')}</text>
            <rect x="120" y="556" width="150" height="50" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="195" y="586" text-anchor="middle" class="label amber">{t('ONE ZIP', '一个 zip')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('benchmark = a shared test set', 'benchmark = 一套共享测试集')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('16 kHz mono 16-bit PCM = 32,000 B/s', '16 kHz 单声道 16 位 PCM = 每秒 32,000 字节')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: docs/dictation-collection.md.', '出处：docs/dictation-collection.md。')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('TURN ON THE RECORDINGS', '打开保存录音')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('Settings → Privacy → Keep recordings', '设置 → 隐私 → 保存录音')}</text>
        {#if !phone}
          <rect x="20" y="84" width="300" height="180" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="110" class="label">{t('SETTINGS → PRIVACY', '设置 → 隐私')}</text>
          <text x="36" y="150" class="detail">{t('Keep recordings', '保存录音')}</text>
          <rect x="236" y="136" width="52" height="26" rx="13" fill={phase >= 1 ? 'var(--accent)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <circle cx={phase >= 1 ? 273 : 249} cy="149" r="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--muted)'} />
          <text x="36" y="188" class="detail" class:muted={phase < 1}>{phase >= 1 ? t('ON · from this moment on', '开 · 从这一刻起') : t('OFF · successful entries: text only', '关 · 成功条目只留文字')}</text>
          <text x="36" y="232" class="detail muted">{t('saved recordings start here', '录音从这里开始保存')}</text>

          <rect x="340" y="84" width="360" height="180" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="356" y="110" class="label">{t('HISTORY ENTRY · TRANSCRIBE', '历史条目 · Transcribe')}</text>
          <text x="356" y="148" class="detail">{t('text · Good morning.', '文字 · Good morning.')}</text>
          <text x="356" y="178" class="detail" class:muted={phase < 2}>{phase >= 2 ? t(`audio · ${VOXT_COLLECT_DEMO_WAV_BYTES.toLocaleString('en-US')} B (WAV)`, `录音 · ${VOXT_COLLECT_DEMO_WAV_BYTES.toLocaleString('en-US')} 字节（WAV）`) : t('audio · —', '录音 · —')}</text>
          <text x="356" y="210" class="detail">{t('the recording is the benchmark audio', '这段录音就是评测要的音频')}</text>
          <text x="356" y="238" class="detail muted">{t('WAV header 44 B + 32,000 B PCM', 'WAV 头 44 字节 + PCM 32,000 字节')}</text>

          <rect x="20" y="290" width="680" height="120" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="314" class="label">{t(`DEFAULT CLEANUP · ${VOXT_HISTORY_KEEP_DAYS} DAYS`, `默认清理 · ${VOXT_HISTORY_KEEP_DAYS} 天`)}</text>
          <rect x="36" y="330" width="632" height="16" rx="8" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect x="36" y="330" width={Math.round(632 * Math.min(phase >= 3 ? (phase - 2) / 2 : 0, 1))} height="16" rx="8" fill="var(--accent)" />
          <line x1="668" y1="324" x2="668" y2="352" stroke="var(--gen)" stroke-width="2" />
          <text x="668" y="372" text-anchor="end" class="detail amber">{VOXT_HISTORY_KEEP_DAYS} {t('days', '天')}</text>
          <text x="36" y="372" class="detail">{t('day 0', '第 0 天')}</text>
          <text x="36" y="396" class="detail">{t('export before it expires · other Keep-days or count limits change this', '过期前导出 · 别的保留天数或条数上限会改变它')}</text>

          {#if phase >= 5}
            <text x={W / 2} y="440" text-anchor="middle" class="cut">{t('ONLY TRANSCRIBE · TRANSLATE AND REWRITE STAY OUT', '只收 TRANSCRIBE · 翻译和改写不算')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Before the switch: successful entries have text only.', '开关之前：成功的条目只留文字。')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Failed or cancelled ones may keep temporary retry audio; Voxt 1.x records have none.', '失败或取消的条目可能留一段临时重试录音；旧版 Voxt 1.x 的记录没有录音。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Sources: docs/dictation-collection.md; internal/session/run.go:588-596.', '出处：docs/dictation-collection.md；internal/session/run.go:588-596。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="170" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="88" class="label">{t('SETTINGS → PRIVACY', '设置 → 隐私')}</text>
          <text x="30" y="124" class="detail">{t('Keep recordings', '保存录音')}</text>
          <rect x="214" y="110" width="50" height="24" rx="12" fill={phase >= 1 ? 'var(--accent)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <circle cx={phase >= 1 ? 249 : 227} cy="122" r="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--muted)'} />
          <text x="30" y="160" class="detail" class:muted={phase < 1}>{phase >= 1 ? t('ON · from this moment on', '开 · 从这一刻起') : t('OFF · successful entries: text only', '关 · 成功条目只留文字')}</text>
          <text x="30" y="196" class="detail muted">{t('recordings start here', '录音从这里开始')}</text>

          <rect x="15" y="250" width="270" height="200" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="274" class="label">{t('HISTORY · TRANSCRIBE', '历史 · Transcribe')}</text>
          <text x="30" y="306" class="detail">{t('text · Good morning.', '文字 · Good morning.')}</text>
          <text x="30" y="336" class="detail" class:muted={phase < 2}>{phase >= 2 ? t(`audio · ${VOXT_COLLECT_DEMO_WAV_BYTES.toLocaleString('en-US')} B`, `录音 · ${VOXT_COLLECT_DEMO_WAV_BYTES.toLocaleString('en-US')} 字节`) : t('audio · —', '录音 · —')}</text>
          <text x="30" y="366" class="detail">{t('the recording is the audio', '这段录音就是音频')}</text>
          <text x="30" y="396" class="detail muted">{t('44 B header + 32,000 B PCM', '44 字节头 + PCM 32,000 字节')}</text>
          <text x="30" y="424" class="detail muted">{t('one entry per dictation', '每段听写一条')}</text>

          <rect x="15" y="466" width="270" height="170" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="490" class="label">{t(`DEFAULT CLEANUP · ${VOXT_HISTORY_KEEP_DAYS} DAYS`, `默认清理 · ${VOXT_HISTORY_KEEP_DAYS} 天`)}</text>
          <rect x="30" y="506" width="240" height="14" rx="7" fill="var(--accent-soft)" stroke="var(--line)" />
          <rect x="30" y="506" width={Math.round(240 * Math.min(phase >= 3 ? (phase - 2) / 2 : 0, 1))} height="14" rx="7" fill="var(--accent)" />
          <text x="30" y="546" class="detail">{t('day 0', '第 0 天')}</text>
          <text x="270" y="546" text-anchor="end" class="detail amber">{VOXT_HISTORY_KEEP_DAYS} {t('days', '天')}</text>
          <text x="30" y="576" class="detail">{t('export before it expires', '过期前导出')}</text>
          <text x="30" y="602" class="detail muted">{t('other Keep-days or count limits change this', '别的保留天数或条数上限会改变它')}</text>
          {#if phase >= 5}
            <text x="150" y="670" text-anchor="middle" class="cut">{t('only Transcribe', '只收 Transcribe')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Before the switch: successful entries: text only.', '开关之前：成功的条目只留文字。')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Failed or cancelled ones may keep retry audio.', '失败或取消的条目可能留重试录音。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: docs/dictation-collection.md.', '出处：docs/dictation-collection.md。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE SCRIPT READS, THEN FILTERS', '脚本只读，再过滤')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('read-only · every left-out row is counted', '只读 · 被排除的每一行都计数')}</text>
        {#if !phone}
          <rect x="20" y="84" width="190" height="120" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="112" class="label">voxtnew.db</text>
          <text x="36" y="140" class="detail">{t('read-only', '只读')}</text>
          <text x="36" y="166" class="detail muted">{t('a copy in memory', '内存中的副本')}</text>
          <text x="36" y="190" class="detail muted">{t('Voxt may be running', 'Voxt 可以开着')}</text>

          {#each rows3 as r, i}
            {@const done = i === 0 ? phase >= 2 : phase >= i + 2}
            <rect x="230" y={84 + i * 62} width="300" height="56" rx="9" fill="var(--bg)" stroke={r.in && done ? 'var(--accent)' : 'var(--line)'} />
            <text x="246" y={106 + i * 62} class="detail">{r.main}</text>
            <text x="246" y={128 + i * 62} class="detail muted">{done && !r.in ? t(r.reason, r.reason === 'not Transcribe' ? '不是 Transcribe' : r.reason === 'legacy, no recording' ? '旧版导入，无录音' : r.reason === 'not done' ? '没完成' : '没有存录音') : r.sub}</text>
            <rect x="432" y={101 + i * 62} width="84" height="22" rx="6" fill={!done ? 'var(--bg)' : r.in ? 'var(--accent-soft)' : 'var(--bg)'} stroke={!done ? 'var(--line)' : r.in ? 'var(--accent)' : 'var(--muted)'} />
            <text x="474" y={116 + i * 62} text-anchor="middle" class={!done ? 'verdict muted' : r.in ? 'verdict accent' : 'verdict'}>{!done ? '…' : r.in ? t('IN', '收') : t('skip', '不收')}</text>
          {/each}

          <rect x="550" y="84" width="150" height="150" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="566" y="108" class="label">{t('COUNTS', '计数')}</text>
          <text x="566" y="140" class="detail">{t('in', '收')} · {phase >= 2 ? 1 : 0}</text>
          <text x="566" y="168" class="detail">{t('left out', '不收')} · {skipped}</text>
          <text x="566" y="196" class="detail muted">{t(`${VOXT_COLLECT_SKIP_REASON_COUNT} reasons`, `${VOXT_COLLECT_SKIP_REASON_COUNT} 种原因`)}</text>
          <text x="566" y="220" class="detail muted">{t('all are counted', '都会计数')}</text>

          <text x="28" y="410" class="pt">·</text>
          <text x="38" y="410" class="detail">{t('also counted: no text · temporary retry audio · audio file missing', '还会计数：没有文字 · 只临时保留的重试录音 · 录音文件找不到')}</text>
          <text x="28" y="436" class="pt">·</text>
          <text x="38" y="436" class="detail">{t('the database is copied into memory, never written', '数据库只复制进内存，从不写入')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Python 3.9 from macOS; standard library only', '用 macOS 自带的 Python 3.9；只用标准库')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: scripts/collect-dictations.py:123-290.', '出处：scripts/collect-dictations.py:123-290。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="80" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="88" class="label">voxtnew.db</text>
          <text x="30" y="112" class="detail">{t('read-only', '只读')} · {t('a copy in memory', '内存中的副本')}</text>
          <text x="30" y="132" class="detail muted">{t('Voxt may be running', 'Voxt 可以开着')}</text>

          {#each rows3 as r, i}
            {@const done = i === 0 ? phase >= 2 : phase >= i + 2}
            <rect x="15" y={156 + i * 88} width="270" height="80" rx="9" fill="var(--bg)" stroke={r.in && done ? 'var(--accent)' : 'var(--line)'} />
            <text x="28" y={180 + i * 88} class="detail">{r.main}</text>
            <text x="28" y={200 + i * 88} class="detail muted">{done && !r.in ? t(r.reason, r.reason === 'not Transcribe' ? '不是 Transcribe' : r.reason === 'legacy, no recording' ? '旧版导入，无录音' : r.reason === 'not done' ? '没完成' : '没有存录音') : r.sub}</text>
            <rect x="196" y={172 + i * 88} width="76" height="22" rx="6" fill={!done ? 'var(--bg)' : r.in ? 'var(--accent-soft)' : 'var(--bg)'} stroke={!done ? 'var(--line)' : r.in ? 'var(--accent)' : 'var(--muted)'} />
            <text x="234" y={187 + i * 88} text-anchor="middle" class={!done ? 'verdict muted' : r.in ? 'verdict accent' : 'verdict'}>{!done ? '…' : r.in ? t('IN', '收') : t('skip', '不收')}</text>
          {/each}

          <rect x="15" y="598" width="270" height="60" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="620" class="detail">{t('in', '收')} · {phase >= 2 ? 1 : 0}</text>
          <text x="30" y="644" class="detail">{t('left out', '不收')} · {skipped} · {t(`${VOXT_COLLECT_SKIP_REASON_COUNT} reasons`, `${VOXT_COLLECT_SKIP_REASON_COUNT} 种原因`)}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('also skipped: no text · temporary audio · missing file', '还会计数：没文字 · 临时录音 · 找不到文件')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: collect-dictations.py:123-290.', '出处：collect-dictations.py:123-290。')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('PICK, PACK, SEND', '挑一挑，打包，送出')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{phone ? t('prompt copied as-is: "Preeya", a URL, a key go', '提示词原样抄：「Preeya」、网址、钥匙都会进') : t('a prompt you typed is copied as-is: "Preeya", a URL, a key all go', '你打的提示词原样抄：「Preeya」、网址、钥匙都会进')}</text>
        {#if !phone}
          <rect x="20" y="80" width="380" height="380" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="106" class="label">{t('LOCAL PAGE · 127.0.0.1', '本机页面 · 127.0.0.1')}</text>
          {#each [0, 1, 2] as i}
            {@const unticked = i === 1 && phase >= 1}
            <rect x="36" y={120 + i * 78} width="348" height="70" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <rect x="50" y={140 + i * 78} width="18" height="18" rx="4" fill={unticked ? 'var(--bg)' : 'var(--accent)'} stroke={unticked ? 'var(--muted)' : 'var(--accent)'} />
            {#if !unticked}
              <text x="59" y={154 + i * 78} text-anchor="middle" class="tick">✓</text>
            {:else}
              <text x="59" y={154 + i * 78} text-anchor="middle" class="detail muted">×</text>
            {/if}
            <text x="80" y={146 + i * 78} class="detail">{t(`dictation ${i + 1} · Mail`, `听写 ${i + 1} · Mail`)}</text>
            <text x="80" y={168 + i * 78} class="detail muted">{unticked ? t('left out · not packed', '没选 · 不进 zip') : t('recording + raw text + result', '录音 + 识别原文 + 结果')}</text>
          {/each}
          <text x="36" y="382" class="detail">{t('alias', '代号')}</text>
          <rect x="90" y="364" width="140" height="26" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="100" y="382" class="mono">{phase >= 2 ? VOXT_COLLECT_DEMO_ALIAS : ''}</text>
          <text x="250" y="382" class="detail muted">{t(`1–${VOXT_COLLECT_ALIAS_MAX} · A-Z a-z 0-9 - _`, `1–${VOXT_COLLECT_ALIAS_MAX} · A-Z a-z 0-9 - _`)}</text>
          <rect x="36" y="400" width="18" height="18" rx="4" data-consent-box data-ticked={phase >= 2 ? 'true' : 'false'} fill={phase >= 2 ? 'var(--accent)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--muted)'} />
          {#if phase >= 2}<text x="45" y="414" text-anchor="middle" class="tick">✓</text>{/if}
          <text x="64" y="414" class="detail">{t('I agree: recording · text · app info', '我同意：录音 · 文字 · 应用信息')}</text>
          <rect x="36" y="430" width="150" height="30" rx="8" fill={phase >= 3 ? 'var(--accent)' : 'var(--accent-soft)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="111" y="450" text-anchor="middle" class={phase >= 3 ? 'cta' : 'detail muted'}>{phase >= 1 ? t('Pack · 2 selected', '打包 · 选 2 条') : t('Pack · 3 selected', '打包 · 选 3 条')}</text>

          <rect x="420" y="80" width="280" height="312" rx="12" fill="var(--bg)" stroke={phase >= 4 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
          <text x="436" y="106" class="label amber">{t('ZIP → ~/Downloads', 'ZIP → 下载')}</text>
          {#if phase >= 4}
            <rect x="436" y="122" width="248" height="46" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="448" y="142" class="mono">audio/&lt;id&gt;.wav</text>
            <text x="448" y="160" class="detail muted">{t('16 kHz mono PCM', '16 kHz 单声道 PCM')}</text>
            <rect x="436" y="176" width="248" height="46" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="448" y="196" class="mono">entries.jsonl</text>
            <text x="448" y="214" class="detail muted">{t('one line per item', '每条一行')}</text>
            <rect x="436" y="230" width="248" height="46" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="448" y="250" class="mono">manifest.json</text>
            <text x="448" y="268" class="detail muted">{t('consent · counts · settings', '授权 · 计数 · 设置')}</text>
            <text x="436" y="300" class="detail">{t('SHA-256: recordings + entries.jsonl', 'SHA-256：录音 + entries.jsonl')}</text>
            <text x="436" y="320" class="detail muted">{t('entries: app · tab · rule · models · timings', 'entries：app · 标签 · 规则 · 模型 · 计时')}</text>
            <text x="436" y="340" class="detail">{t('settings: switches · languages · models', '设置：开关 · 语言 · 模型')}</text>
            <text x="436" y="358" class="detail">{t('custom prompt · scene prompts', '自定义提示词 · 场景提示词')}</text>
            <text x="436" y="376" class="detail muted">{t('prompts may differ from an old entry', '提示词可能和旧条目不同')}</text>
          {:else}
            <text x="436" y="150" class="detail muted">{t('nothing packed yet', '还没打包')}</text>
          {/if}

          {#if phase >= 5}
            <text x={W / 2} y="466" text-anchor="middle" class="cut">{t('THE ZIP LEAVES OUT THESE FIELDS', '这些字段不进 zip')}</text>
            <text x={W / 2} y="486" text-anchor="middle" class="detail">{t('selected text · Translate/Rewrite · notes · meetings', '选中的文字 · 翻译/改写 · 备注 · 会议')}</text>
            <text x={W / 2} y="504" text-anchor="middle" class="detail">{t('dictionary list · provider addresses · API keys · errors', '词条清单 · 服务地址 · API key · 错误信息')}</text>
            <text x={W / 2} y="522" text-anchor="middle" class="detail">{t('so where do those switches and copied prompts live?', '这些开关和抄进去的提示词，到底放在哪里？')}</text>
          {/if}
          <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('manifest = contents list · SHA-256 = file fingerprint · alias = nickname · consent = agree to share', 'manifest = 清单 · SHA-256 = 文件指纹 · alias = 昵称 · consent = 同意分享')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: scripts/collect-dictations.py:322-532; docs/dictation-collection.md.', '出处：scripts/collect-dictations.py:322-532；docs/dictation-collection.md。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="380" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="88" class="label">{t('LOCAL PAGE · 127.0.0.1', '本机页面 · 127.0.0.1')}</text>
          {#each [0, 1, 2] as i}
            {@const unticked = i === 1 && phase >= 1}
            <rect x="28" y={100 + i * 78} width="244" height="70" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <rect x="40" y={120 + i * 78} width="18" height="18" rx="4" fill={unticked ? 'var(--bg)' : 'var(--accent)'} stroke={unticked ? 'var(--muted)' : 'var(--accent)'} />
            {#if !unticked}
              <text x="49" y={134 + i * 78} text-anchor="middle" class="tick">✓</text>
            {:else}
              <text x="49" y={134 + i * 78} text-anchor="middle" class="detail muted">×</text>
            {/if}
            <text x="68" y={126 + i * 78} class="detail">{t(`dictation ${i + 1} · Mail`, `听写 ${i + 1} · Mail`)}</text>
            <text x="68" y={148 + i * 78} class="detail muted">{unticked ? t('left out', '没选') : t('recording + text', '录音 + 文字')}</text>
          {/each}
          <text x="28" y="360" class="detail">{t('alias', '代号')}</text>
          <rect x="80" y="342" width="120" height="26" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="90" y="360" class="mono">{phase >= 2 ? VOXT_COLLECT_DEMO_ALIAS : ''}</text>
          <text x="210" y="360" class="detail muted">1–{VOXT_COLLECT_ALIAS_MAX}</text>
          <rect x="28" y="378" width="18" height="18" rx="4" data-consent-box data-ticked={phase >= 2 ? 'true' : 'false'} fill={phase >= 2 ? 'var(--accent)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--muted)'} />
          {#if phase >= 2}<text x="37" y="392" text-anchor="middle" class="tick">✓</text>{/if}
          <text x="56" y="392" class="detail">{t('I agree: recording · text · app info', '我同意：录音 · 文字 · 应用信息')}</text>
          <rect x="28" y="408" width="130" height="30" rx="8" fill={phase >= 3 ? 'var(--accent)' : 'var(--accent-soft)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="93" y="428" text-anchor="middle" class={phase >= 3 ? 'cta' : 'detail muted'}>{phase >= 1 ? t('Pack 2', '打包 · 选 2 条') : t('Pack 3', '打包 · 选 3 条')}</text>

          <rect x="15" y="460" width="270" height="300" rx="12" fill="var(--bg)" stroke={phase >= 4 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
          <text x="30" y="484" class="label amber">{t('ZIP → Downloads', 'ZIP → 下载')}</text>
          {#if phase >= 4}
            <rect x="30" y="496" width="240" height="42" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="42" y="514" class="mono">audio/&lt;id&gt;.wav</text>
            <text x="42" y="530" class="detail muted">{t('16 kHz mono PCM', '16 kHz 单声道 PCM')}</text>
            <rect x="30" y="544" width="240" height="42" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="42" y="562" class="mono">entries.jsonl</text>
            <text x="42" y="578" class="detail muted">{t('one line per item', '每条一行')}</text>
            <rect x="30" y="592" width="240" height="42" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="42" y="610" class="mono">manifest.json</text>
            <text x="42" y="626" class="detail muted">{t('consent · counts · settings', '授权 · 计数 · 设置')}</text>
            <text x="30" y="656" class="detail">{t('SHA-256: recordings + entries.jsonl', 'SHA-256：录音 + entries.jsonl')}</text>
            <text x="30" y="678" class="detail muted">{t('entries: app · tab · rule · models', 'entries：app · 标签 · 规则 · 模型')}</text>
            <text x="30" y="700" class="detail">{t('settings: switches · languages · models', '设置：开关 · 语言 · 模型')}</text>
            <text x="30" y="722" class="detail">{t('custom prompt · scene prompts', '自定义提示词 · 场景提示词')}</text>
            <text x="30" y="744" class="detail muted">{t('prompts may differ from an old entry', '提示词可能和旧条目不同')}</text>
          {:else}
            <text x="30" y="520" class="detail muted">{t('nothing packed yet', '还没打包')}</text>
          {/if}
          {#if phase >= 5}
            <text x="150" y="790" text-anchor="middle" class="cut">{t('FIELDS THE ZIP LEAVES OUT', '这些字段不进 zip')}</text>
            <text x="150" y="812" text-anchor="middle" class="detail">{t('selected text · Translate/Rewrite · notes', '选中的文字 · 翻译/改写 · 备注')}</text>
            <text x="150" y="834" text-anchor="middle" class="detail">{t('meetings · dictionary list · errors', '会议 · 词条清单 · 错误')}</text>
            <text x="150" y="856" text-anchor="middle" class="detail">{t('provider addresses · API keys', '服务地址 · API key')}</text>
            <text x="150" y="878" text-anchor="middle" class="detail">{t('so where do those switches and copied prompts live?', '这些开关和抄进去的提示词，到底放在哪里？')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('manifest = zip contents · SHA-256 = fingerprint', 'manifest = zip 清单 · SHA-256 = 指纹')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('alias = 1–32 letters/digits/-_ · consent = agree', 'alias = 1–32 字母/数字/-_ · consent = 同意')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: collect-dictations.py:322-532.', '出处：collect-dictations.py:322-532。')}</text>
        {/if}
      {/if}
      {#if focus}
        <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="12" fill="none" stroke="var(--eos)" stroke-width="3" />
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? H - 44 : 20} />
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
  .result { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .verdict { font-size: 11.5px; font-weight: 700; fill: var(--fg); }
  .verdict.accent { fill: var(--accent); }
  .cta { font-size: 11px; font-weight: 700; fill: var(--bg); }
  .tick { font-size: 11px; font-weight: 700; fill: var(--bg); }
  .amber { fill: var(--gen); }
  .muted { fill: var(--muted); }
  .footnote { font-size: 11px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .mono, .result, .verdict, .cta, .tick, .footnote { font-size: 11px; }
  }
</style>
