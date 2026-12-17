<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_SETTINGS_DEMO,
    VOXT_SETTINGS_DEFAULT,
    VOXT_SETTINGS_TRANSPARENCY_MIN,
    VOXT_SETTINGS_TRANSPARENCY_MAX,
    VOXT_SETTINGS_SCALES,
    VOXT_SETTINGS_OPENING_MS,
    VOXT_SETTINGS_BAD_TRANSPARENCY,
    VOXT_SETTINGS_BAD_SCALE,
    VOXT_SETTINGS_BAD_OPENING_MS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Every switch is one slot on one settings page, and so is the copied prompt. The page sits in the database as the row settings:app.',
    captionZh: '每个开关是同一张纸上的一格，抄进去的提示词也在。这张纸放在数据库里，叫 settings:app。',
  }, {
    caption: 'At start Voxt reads the page once and keeps it in memory. Every change writes the whole page back, so a database edit made meanwhile is overwritten.',
    captionZh: '启动时 Voxt 把这张纸读一遍，放进内存。每次改动都把整张纸写回去，直接改的数据库会被盖掉。',
  }, {
    caption: 'A page is read as a whole. One wrong type makes Voxt start from the defaults; the next change saves them.',
    captionZh: '整张纸一起读。一个类型错了，整张纸就换成默认值，下次改动存回去。',
  }, {
    caption: 'Voxt drops unknown names at save; a missing name takes its default. A misspelled name makes a second slot; which one Voxt reads is unclear.',
    captionZh: '保存时不认识的格子会被丢掉，缺的格子用默认值。拼错的格子会多出一个，读哪一个说不准。',
  }, {
    caption: 'At start Voxt puts some values back in range: clamped, snapped or a default. Most others are unchecked; a bad shortcut or service id just breaks that feature.',
    captionZh: '启动时 Voxt 把某些值放回范围：夹到边界、取最近档或默认值。别的多数不检查；快捷键或服务名写错，功能就用不了。',
  }, {
    caption: 'Keys stay in the Keychain, not on the page. Four values can follow a shared file until Voxt is told to use its own.',
    captionZh: '钥匙放在钥匙串里，不在设置纸上。四个值可以跟着共享文件，直到 Voxt 改用自己的。',
  }, {
    caption: 'Restore brings back the page and its model setups; Reset or Delete forget them. All three keep keys in the Keychain; what small program owns the microphone?',
    captionZh: '备份恢复整张纸和模型设置；恢复全部或删行会忘掉。三条路钥匙都在钥匙串；谁在应用背后管着麦克风？',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: a Settings window with five switches and a Shortcuts row. A second panel shows the same five values as one page, settings:app, and a database row labelled documents points at that page. The same page also holds the transcribe prompt that the zip copies. The point: every switch is a slot on this one page, not a key of its own.',
    zh: '画面按顺序形成：一个设置窗口，里面有五个开关和一行「快捷键」。第二块面板把同样的五个值画成一张纸 settings:app，一块数据库行「documents」指向这张纸。同一张纸也装着 zip 抄走的 Transcribe 提示词。要点：每个开关都是这张纸上的格子，不是各自单独的键。',
  }, {
    en: 'The picture builds in order: the database page shows its five values and is read once into a memory copy. A switch changes in memory, then the whole page and every field are written back, not one field. Then someone edits the database mainLanguage to "en" while Voxt runs; Voxt does not see it, and the next save writes "zh" back over it.',
    zh: '画面按顺序形成：数据库那张纸显示五个值，被读一次变成内存里的副本。一个开关在内存里改动，然后把整张纸、所有格子都写回去，不是只写一个。接着有人在运行期间把数据库的 mainLanguage 改成 "en"；Voxt 看不到这个改动，下一次保存把 "zh" 写回去盖掉它。',
  }, {
    en: 'The picture builds in order: one page with six typed slots, each named with its type. A decoder reads the whole page. One slot holds "false" as text where a switch needs true or false; it turns red, the whole decode fails, and a fresh page of defaults replaces it. The next save writes those defaults back. A note says the model setups and the finished setup guide are lost, while their keys stay in the Keychain.',
    zh: '画面按顺序形成：一张纸有六个带类型的格子，每个都标了类型。一个读取器把整张纸一起读。其中一个格子把「false」写成了文字，而开关要的是真或假；它变红，整张纸读取失败，换成一张全新的默认值。下一次保存把默认值写回去。说明：模型设置和做完的设置向导会丢，钥匙仍在钥匙串里。',
  }, {
    en: 'The picture builds in order: three name problems side by side. An unknown name, colour, is crossed out and dropped at the next save. A missing name, keepAudio, shows its default false in grey. A misspelled keephistory sits beside keepHistory and makes a second slot, with a question mark over which one is read.',
    zh: '画面按顺序形成：三个名字问题并排。不认识的名字 colour 被打叉，保存时丢掉。缺少的名字 keepAudio 用灰色显示默认值 false。拼错的 keephistory 和 keepHistory 并排，多出一个格子，用问号标出读哪一个说不准。',
  }, {
    en: 'The picture builds in order: three values outside their range are put back at start. Window transparency, how see-through the transparent-theme window is, 20 is clamped to 15, between 5 and 15. Interface size, how big text and controls are, 0.97 snaps to the nearest offered size, 1. Opening length, the length of the start-up mark animation, 1400 is not one of 3000, 2000 or 1000; it is nearer 1000, yet it still becomes the default 2000, not the nearest size. A last line says most other values are not checked. A shortcut is keys you press, for example RightOption; keys like Option+Banana will not parse. A service id is the id of a model service you set up, for example the language model id openai; if no such service is set up, the feature has no working shortcut or model, and it stays broken until you fix it on its page.',
    zh: '画面按顺序形成：三个超出范围的值在启动时被放回去。窗口透明度（透明主题窗口有多透）20 夹到 15（范围 5 到 15）。界面大小（文字和控件有多大）0.97 取最近的档位 1。开场长度（启动时播放的标志动画有多长）1400 不在 3000、2000、1000 里；它离 1000 更近，却仍换成默认 2000，不是最近的档位。最后一行说别的多数不检查。快捷键是你按的键，例如 RightOption；像 Option+Banana 这样的键读不懂。服务 id 是你设好的模型服务的编号，例如语言模型 id openai；如果没设好这个服务，那个功能就没有可用的快捷键或模型，直到你在它的页面上改好。',
  }, {
    en: 'The picture builds in order: the page holds Voxt\'s own general.language "en" and its per-key switch family.follow["general.language"], true at first, so Voxt uses the shared value. Then the Keychain, holding the keys under llm.<id> and asr.<id>, never on the page. Then the shared ActNow settings.json, which the other apps on this Mac, not people, read; it holds general.language "zh-Hans". Last the switch on the page flips to false, so Voxt uses its own "en".',
    zh: '画面按顺序形成：这张纸上有 Voxt 自己的 general.language「en」，还有它自己的按每个键的开关 family.follow["general.language"]，先是 true，所以 Voxt 用共享值。然后是钥匙串，钥匙存在 llm.<id> 和 asr.<id> 下，从不写在纸上。然后是共享的 ActNow settings.json，同一台 Mac 上别的应用（不是人）也读它；里面有 general.language「zh-Hans」。最后纸上的开关翻成 false，Voxt 改用自己的「en」。',
  }, {
    en: 'The picture builds in order: three ways back, each with its own result. A backup copied over the database returns the page as it was, including the model setups the backup held. Reset all settings returns the page to defaults, so the model setups are forgotten. Deleting the settings:app row makes the setup guide run again from empty, so the model setups are gone too. In all three the keys stay in the Keychain. The chapter closes on the one page behind every switch the book met.',
    zh: '画面按顺序形成：三条退路，各有各的结果。把备份复制回数据库，整张纸连同备份里的模型设置原样回来。恢复全部设置把纸变回默认，模型设置就忘掉了。删掉 settings:app 那一行，设置向导从空白的纸重跑，模型设置也没了。三条路都把钥匙留在钥匙串。本章收尾：这本书见过的每个开关，背后都是这一张纸。',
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
  const W = $derived(phone ? (step === 6 ? 320 : step === 4 ? 312 : 300) : 720);
  const HEIGHTS = [620, 700, 680, 660, 316, 310, 325];
  const H = $derived(phone ? HEIGHTS[step] : 560);
  const LP_PHONE = HEIGHTS.map((h) => h - 44);

  const PHASE_COUNTS = [4, 6, 6, 4, 5, 4, 5];
  const PHASE_MS = 900;
  const REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { phase = PHASE_COUNTS[s] - 1; return; }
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

  const clampTransparency = (v: number) => Math.min(Math.max(v, VOXT_SETTINGS_TRANSPARENCY_MIN), VOXT_SETTINGS_TRANSPARENCY_MAX);
  const snapScale = (v: number) => VOXT_SETTINGS_SCALES.reduce((best, s) => (Math.abs(s - v) < Math.abs(best - v) ? s : best), 1);
  const normOpening = (v: number) => (VOXT_SETTINGS_OPENING_MS.includes(v) ? v : VOXT_SETTINGS_DEFAULT.openingMillis);
  const clampedBad = clampTransparency(VOXT_SETTINGS_BAD_TRANSPARENCY);
  const snappedBad = snapScale(VOXT_SETTINGS_BAD_SCALE);
  const openedBad = normOpening(VOXT_SETTINGS_BAD_OPENING_MS);

  const switches = [
    { key: 'keepHistory', on: VOXT_SETTINGS_DEMO.keepHistory, en: 'Keep history', zh: '保留历史' },
    { key: 'keepAudio', on: VOXT_SETTINGS_DEMO.keepAudio, en: 'Keep audio', zh: '保留录音' },
    { key: 'size', on: true, en: 'Interface size', zh: '界面大小' },
    { key: 'opening', on: true, en: 'Opening', zh: '开场动画' },
    { key: 'language', on: true, en: 'Language', zh: '语言' },
  ];
  const pageLines = [
    ['keepHistory', 'false'],
    ['keepAudio', 'true'],
    ['scale', '1.1'],
    ['openingMillis', '3000'],
    ['mainLanguage', '"zh"'],
  ];
  const SETTINGS_TYPES: Record<string, string> = {
    keepHistory: 'bool',
    keepAudio: 'bool',
    scale: 'number',
    windowTransparency: 'integer',
    openingMillis: 'integer',
    mainLanguage: 'string',
  };
  const showValue = (v: unknown) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
  const pageSlots = Object.entries(VOXT_SETTINGS_DEMO).map(([k, v]) => [k, showValue(v), SETTINGS_TYPES[k]] as [string, string, string]);
  const defaults = Object.entries(VOXT_SETTINGS_DEFAULT).map(([k, v]) => [k, showValue(v)] as [string, string]);
  const memoryPage = $derived(
    pageLines.map(([k, v]) => [k, k === 'keepAudio' && phase >= 2 ? 'false' : v] as [string, string]),
  );
  const dbPage = $derived(
    pageLines.map(([k, v]) => {
      let value = v;
      if (k === 'keepAudio' && phase >= 3) value = 'false';
      if (k === 'mainLanguage' && phase >= 4) value = '"en"';
      if (k === 'mainLanguage' && phase >= 5) value = '"zh"';
      return [k, value] as [string, string];
    }),
  );
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="sp-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="sp-arrow-a" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('ONE PAGE · EVERY SWITCH', '一张纸 · 所有开关')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('switches are slots, not separate keys', '开关是格子，不是各自的键')}</text>
        {#if !phone}
          <rect x="16" y="70" width="310" height="370" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="34" y="94" class="label">{t('SETTINGS', '设置')}</text>
          {#each switches as s, i}
            <text x="34" y={128 + i * 38} class="detail">{t(s.en, s.zh)}</text>
            <rect x="230" y={116 + i * 38} width="60" height="20" rx="10" fill={s.on ? 'var(--accent)' : 'var(--line)'} />
            <circle cx={s.on ? 278 : 242} cy={126 + i * 38} r="7" fill="var(--bg)" />
          {/each}
          <text x="34" y="338" class="detail">{t('Shortcuts…', '快捷键…')}</text>
          {#if phase >= 0}
            <text x="34" y="410" class="tag">{t('all of these are settings', '这些全是设置')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="342" y="70" width="362" height="370" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="94" class="label blue">{t('ONE PAGE · settings:app', '一张纸 · settings:app')}</text>
            {#each pageLines as [k, v], i}
              <text x="360" y={128 + i * 30} class="mono">{k}: {v}</text>
            {/each}
            <text x="360" y="310" class="detail">{t('each switch is one slot here', '每个开关在这里是一个格子')}</text>
            <text x="360" y="330" class="detail">{t('+ the copied prompt lives here too', '+ 抄进去的提示词也在')}</text>
          {/if}
          {#if phase >= 2}
            <line x1="326" y1="255" x2="342" y2="255" stroke="var(--muted)" stroke-width="2" marker-end="url(#sp-arrow)" />
          {/if}
          {#if phase >= 3}
            <rect x="360" y="340" width="326" height="78" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="376" y="364" class="label">{t('voxtnew.db · documents', 'voxtnew.db · documents')}</text>
            <text x="376" y="392" class="mono">{t('key = settings:app', 'key = settings:app')}</text>
            <text x="376" y="410" class="tag">{t('the row that holds the page', '装这张纸的那一行')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/settings/service.go (Key).', '出处：internal/settings/service.go（Key）。')}</text>
        {:else}
          <rect x="12" y="58" width="276" height="230" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="82" class="label">{t('SETTINGS', '设置')}</text>
          {#each switches as s, i}
            <text x="28" y={112 + i * 32} class="detail">{t(s.en, s.zh)}</text>
            <rect x="216" y={100 + i * 32} width="52" height="18" rx="9" fill={s.on ? 'var(--accent)' : 'var(--line)'} />
            <circle cx={s.on ? 258 : 226} cy={109 + i * 32} r="6" fill="var(--bg)" />
          {/each}
          {#if phase >= 1}
            <rect x="12" y="300" width="276" height="220" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="324" class="label blue">{t('ONE PAGE · settings:app', '一张纸 · settings:app')}</text>
            {#each pageLines as [k, v], i}
              <text x="28" y={356 + i * 28} class="mono">{k}: {v}</text>
            {/each}
            <text x="28" y="488" class="detail">{t('+ the copied prompt lives here too', '+ 抄进去的提示词也在')}</text>
            <text x="28" y="508" class="tag">{t('every switch is a slot here', '每个开关都是这里的格子')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="284" class="tag">{t('stored in voxtnew.db · documents', '存在 voxtnew.db · documents')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings/service.go (Key).', '出处：settings/service.go（Key）。')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('READ ONCE · WRITE IT ALL', '读一次 · 整张写回')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('memory holds the page between changes', '两次改动之间，纸在内存里')}</text>
        {#if !phone}
          <rect x="16" y="66" width="300" height="160" rx="8" fill="var(--bg)" stroke="var(--fg)" />
          <text x="32" y="90" class="label">{t('DATABASE · settings:app', '数据库 · settings:app')}</text>
          {#each dbPage as [k, v], i}
            <text x="32" y={118 + i * 20} class="mono" id={k === 'mainLanguage' ? 'sp-db-mainLanguage' : undefined} fill={k === 'mainLanguage' && phase === 4 ? 'var(--eos)' : k === 'mainLanguage' && phase >= 5 ? 'var(--accent)' : k === 'keepAudio' && phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{k}: {v}</text>
          {/each}
          {#if phase >= 0}
            <line x1="320" y1="106" x2="400" y2="106" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#sp-arrow)" />
            <text x="360" y="94" text-anchor="middle" class="tag">{t('read once', '读一次')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="404" y="66" width="300" height="160" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="420" y="90" class="label blue">{t('IN MEMORY · a copy of the page', '在内存里 · 整张纸的副本')}</text>
            {#each memoryPage as [k, v], i}
              <text x="420" y={118 + i * 20} class="mono" id={k === 'keepAudio' ? 'sp-mem-keepAudio' : undefined} fill={phase >= 2 && k === 'keepAudio' ? 'var(--accent)' : 'var(--fg)'}>{k}: {v}</text>
            {/each}
          {/if}
          {#if phase >= 2}
            <rect x="16" y="284" width="330" height="66" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="32" y="310" class="label">{t('YOU FLIP A SWITCH', '你拨一个开关')}</text>
            <text x="330" y="310" text-anchor="end" class="tag">{t('in memory', '在内存里')}</text>
            <text x="32" y="336" class="mono">keepAudio: true → false</text>
          {/if}
          {#if phase >= 3}
            <path d="M554,226 L554,246 L154,246 L154,228" fill="none" stroke="var(--muted)" stroke-width="2" marker-end="url(#sp-arrow)" />
            <text x="360" y="272" text-anchor="middle" class="label">{t('WRITE BACK · ALL FIELDS', '写回去 · 所有格子')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="16" y="372" width="688" height="104" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
            {#if phase < 5}
              <text x="34" y="398" class="label">{t('EDIT THE DATABASE WHILE IT RUNS', '运行期间直接改数据库')}</text>
              <text x="34" y="424" class="mono" fill="var(--eos)">{t('someone edits it: mainLanguage "en"', '有人直接改：mainLanguage "en"')}</text>
              <text x="34" y="450" class="detail">{t('"en" is English; Voxt read the page only at start, so it never sees it.', '“en”是英语；Voxt 只在启动时读过这张纸，看不到这个改动。')}</text>
            {:else}
              <text x="34" y="398" class="label">{t('THE NEXT SAVE WRITES THE WHOLE PAGE', '下一次保存写回整张纸')}</text>
              <text x="34" y="424" class="mono" fill="var(--accent)">{t('mainLanguage: "zh"', 'mainLanguage: "zh"')}</text>
              <text x="34" y="450" class="detail">{t('The whole page is saved again, so the next save writes Chinese, "zh", back over it.', '整张纸再存一遍，下一次保存写回中文 “zh”，把 “en” 盖掉。')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings/service.go (Open, Update).', '出处：settings/service.go（Open、Update）。')}</text>
        {:else}
          <rect x="12" y="58" width="276" height="170" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="82" class="label">{t('DATABASE · settings:app', '数据库 · settings:app')}</text>
          <text x="278" y="82" text-anchor="end" class="tag">{t('read once', '读一次')}</text>
          {#each dbPage as [k, v], i}
            <text x="28" y={112 + i * 22} class="mono" id={k === 'mainLanguage' ? 'sp-db-mainLanguage' : undefined} fill={k === 'mainLanguage' && phase === 4 ? 'var(--eos)' : k === 'mainLanguage' && phase >= 5 ? 'var(--accent)' : k === 'keepAudio' && phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{k}: {v}</text>
          {/each}
          {#if phase >= 1}
            <rect x="12" y="242" width="276" height="170" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="266" class="label blue">{t('IN MEMORY · A COPY', '在内存里 · 副本')}</text>
            {#each memoryPage as [k, v], i}
              <text x="28" y={296 + i * 22} class="mono" id={k === 'keepAudio' ? 'sp-mem-keepAudio' : undefined} fill={phase >= 2 && k === 'keepAudio' ? 'var(--accent)' : 'var(--fg)'}>{k}: {v}</text>
            {/each}
          {/if}
          {#if phase >= 2}
            <text x="28" y="442" class="label">{t('YOU FLIP A SWITCH', '你拨一个开关')}</text>
            <text x="278" y="442" text-anchor="end" class="tag">{t('in memory', '在内存里')}</text>
            <text x="28" y="466" class="mono">keepAudio: true → false</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="500" class="label">{t('WRITE BACK · ALL FIELDS', '写回去 · 所有格子')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="12" y="516" width="276" height="110" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
            {#if phase < 5}
              <text x="28" y="540" class="label">{t('EDIT THE DATABASE WHILE IT RUNS', '运行期间直接改数据库')}</text>
              <text x="28" y="566" class="mono" fill="var(--eos)">{t('someone edits it: mainLanguage "en"', '有人直接改：mainLanguage "en"')}</text>
              <text x="28" y="592" class="detail">{t('"en" is English; it never sees it.', '“en”是英语；它看不到这个改动。')}</text>
            {:else}
              <text x="28" y="540" class="label">{t('THE NEXT SAVE WRITES THE PAGE', '下一次保存写回整张纸')}</text>
              <text x="28" y="566" class="mono" fill="var(--accent)">{t('mainLanguage: "zh"', 'mainLanguage: "zh"')}</text>
              <text x="28" y="592" class="detail">{t('The save writes Chinese, "zh", back.', '保存写回中文 “zh”，盖掉它。')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: Open, Update.', '出处：Open、Update。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('READ AS A WHOLE · ONE BAD TYPE', '整张一起读 · 一个类型错')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('a type is what kind of value a slot takes', '类型就是这一格要的是哪种值')}</text>
        {#if !phone}
          <rect x="16" y="70" width="360" height="310" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="34" y="94" class="label">{t('THE PAGE · six typed slots', '这张纸 · 六个带类型的格子')}</text>
          <g id="sp-page-slots">
          {#each pageSlots as [k, v, ty], i}
            {#if i === 0 && phase >= 2}
              <rect x="30" y="112" width="330" height="24" rx="5" fill="var(--eos-soft)" stroke="var(--eos)" />
              <text x="34" y={128 + i * 34} class="mono" fill="var(--eos)">keepHistory: "false"</text>
              <text x="330" y={128 + i * 34} text-anchor="end" class="tag" fill="var(--eos)">{t('wrong type', '类型错')}</text>
            {:else}
              <text x="34" y={128 + i * 34} class="mono">{k}: {v}</text>
              <text x="330" y={128 + i * 34} text-anchor="end" class="tag">{ty}</text>
            {/if}
          {/each}
          </g>
          <rect x="400" y="70" width="304" height="96" rx="8" fill="var(--bg)" stroke="var(--fg)" />
          <text x="418" y="96" class="label">{t('DECODE THE WHOLE PAGE', '整张纸一起读')}</text>
          <text x="418" y="124" class="detail">{t('one value of the wrong type', '一个值的类型不对')}</text>
          <text x="418" y="146" class="detail">{t('fails the whole read', '整张读取就失败')}</text>
          {#if phase >= 3}
            <rect x="400" y="182" width="304" height="198" rx="8" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="418" y="206" class="label red">{t('DEFAULTS · A FRESH PAGE', '默认值 · 一张新纸')}</text>
            <g id="sp-defaults">
            {#each defaults as [k, v], i}
              <text x="418" y={236 + i * 22} class="mono">{k}: {v}</text>
            {/each}
            </g>
            <line x1="552" y1="166" x2="552" y2="180" stroke="var(--eos)" stroke-width="2" marker-end="url(#sp-arrow)" />
          {/if}
          {#if phase >= 4}
            <text x="418" y="362" class="detail">{t('next save writes these defaults back', '下次保存把默认值写回去')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="420" text-anchor="middle" class="detail">{t('model setups and the finished guide are lost; their keys stay in the Keychain', '模型设置和做完的向导会丢；钥匙仍留在钥匙串')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings/settings.go (Migrate); docs/settings.md.', '出处：settings/settings.go（Migrate）；docs/settings.md。')}</text>
        {:else}
          <rect x="12" y="58" width="276" height="270" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="82" class="label">{t('THE PAGE · SIX TYPED SLOTS', '这张纸 · 六个带类型的格子')}</text>
          <g id="sp-page-slots">
          {#each pageSlots as [k, v, ty], i}
            {#if i === 0 && phase >= 2}
              <rect x="24" y="96" width="252" height="24" rx="5" fill="var(--eos-soft)" stroke="var(--eos)" />
              <text x="28" y={112 + i * 30} class="mono" fill="var(--eos)">keepHistory: "false"</text>
              <text x="270" y={112 + i * 30} text-anchor="end" class="tag" fill="var(--eos)">{t('type!', '类型错')}</text>
            {:else}
              <text x="28" y={112 + i * 30} class="mono">{k}: {v}</text>
              <text x="270" y={112 + i * 30} text-anchor="end" class="tag">{ty}</text>
            {/if}
          {/each}
          </g>
          {#if phase >= 3}
            <rect x="12" y="342" width="276" height="128" rx="8" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="28" y="364" class="label red">{t('READ FAILS · DEFAULTS', '读取失败 · 默认值')}</text>
            <g id="sp-defaults">
            {#each defaults as [k, v], i}
              <text x="28" y={386 + i * 15} class="mono">{k}: {v}</text>
            {/each}
            </g>
          {/if}
          {#if phase >= 4}
            <text x="28" y="500" class="detail">{t('the next save keeps these defaults', '下次保存留着这些默认值')}</text>
          {/if}
          {#if phase >= 5}
            <text x="28" y="526" class="detail">{t('model setups and the finished guide are lost;', '模型设置和做完的向导会丢；')}</text>
            <text x="28" y="546" class="detail">{t('their keys stay in the Keychain', '钥匙仍留在钥匙串')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings.go (Migrate).', '出处：settings.go（Migrate）。')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('NAMES: UNKNOWN · MISSING · MISSED', '名字：不认识 · 缺了 · 拼错')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the page is read by exact names', '这张纸按准确的名字来读')}</text>
        {#if !phone}
          <rect x="16" y="70" width="218" height="400" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="32" y="94" class="label">{t('UNKNOWN', '不认识')}</text>
          <text x="32" y="128" class="mono">colour: "red"</text>
          {#if phase >= 1}
            <text x="32" y="160" class="detail" fill="var(--eos)">{t('dropped at next save', '保存时丢掉')}</text>
            <line x1="30" y1="124" x2="170" y2="124" stroke="var(--eos)" stroke-width="2" />
          {/if}
          <rect x="250" y="70" width="218" height="400" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="266" y="94" class="label">{t('MISSING', '缺了')}</text>
          <text x="266" y="128" class="mono" fill="var(--muted)">{t('keepAudio: —', 'keepAudio: —')}</text>
          {#if phase >= 2}
            <text x="266" y="160" class="detail" fill="var(--muted)">{t('takes its default: false', '用默认值：false')}</text>
          {/if}
          <rect x="484" y="70" width="220" height="400" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="500" y="94" class="label">{t('MISSPELLED', '拼错')}</text>
          <text x="500" y="128" class="mono">keephistory: false</text>
          <text x="500" y="152" class="mono">keepHistory: true</text>
          {#if phase >= 3}
            <text x="500" y="184" class="detail" fill="var(--eos)">{t('a second slot; which is read?', '多一个格子；读哪个？')}</text>
            <text x="690" y="144" text-anchor="end" class="tag" fill="var(--eos)">?</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: docs/settings.md (what Voxt does with what it reads).', '出处：docs/settings.md（Voxt 怎样读）。')}</text>
        {:else}
          <rect x="12" y="58" width="276" height="168" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="82" class="label">{t('UNKNOWN', '不认识')}</text>
          <text x="28" y="112" class="mono">colour: "red"</text>
          {#if phase >= 1}
            <text x="28" y="144" class="detail" fill="var(--eos)">{t('dropped at next save', '保存时丢掉')}</text>
            <line x1="26" y1="108" x2="150" y2="108" stroke="var(--eos)" stroke-width="2" />
          {/if}
          {#if phase >= 2}
            <rect x="12" y="240" width="276" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="28" y="264" class="label">{t('MISSING', '缺了')}</text>
            <text x="28" y="294" class="mono" fill="var(--muted)">{t('keepAudio: —', 'keepAudio: —')}</text>
            <text x="28" y="326" class="detail" fill="var(--muted)">{t('takes its default: false', '用默认值：false')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="12" y="404" width="276" height="170" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="28" y="428" class="label">{t('MISSPELLED', '拼错')}</text>
            <text x="28" y="458" class="mono">keephistory: false</text>
            <text x="28" y="482" class="mono">keepHistory: true</text>
            <text x="28" y="514" class="detail" fill="var(--eos)">{t('a second slot; which is read?', '多一个格子；读哪个？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: docs/settings.md.', '出处：docs/settings.md。')}</text>
        {/if}
      {:else if step === 4}
        <text x={phone ? 10 : W / 2} y={phone ? 18 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{t('PUT BACK IN RANGE', '放回范围里')}</text>
        <text x={phone ? 10 : W / 2} y={phone ? 35 : 50} text-anchor={phone ? 'start' : 'middle'} class="subtitle">{t('clamped, snapped or a default at start', '启动时夹边界、取档位或换默认')}</text>
        {#if !phone}
          {#if phase >= 0}
            <rect x="16" y="70" width="688" height="72" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="34" y="96" class="label">{t('TRANSPARENCY · how see-through the window is · 5–15%', '透明度 · 透明主题窗口有多透 · 5–15%')}</text>
            <text x="34" y="124" class="mono">{VOXT_SETTINGS_BAD_TRANSPARENCY} → {clampedBad}</text>
            <text x="688" y="110" text-anchor="end" class="detail">{t('clamped to the nearest bound', '夹到最近的边界')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="16" y="154" width="688" height="72" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="34" y="180" class="label">{t('INTERFACE SIZE · how big text and controls are · 0.9 / 1 / 1.1 / 1.25', '界面大小 · 文字和控件多大 · 0.9 / 1 / 1.1 / 1.25')}</text>
            <text x="34" y="208" class="mono">{VOXT_SETTINGS_BAD_SCALE} → {snappedBad}</text>
            <text x="688" y="194" text-anchor="end" class="detail">{t('snapped to the nearest offered size', '取最近的档位')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="16" y="238" width="688" height="72" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="34" y="264" class="label">{t('OPENING · the start-up mark animation · 3000 / 2000 / 1000 ms', '开场 · 启动时播放的标志动画 · 3000 / 2000 / 1000 毫秒')}</text>
            <text x="34" y="292" class="mono">{VOXT_SETTINGS_BAD_OPENING_MS} → {openedBad}</text>
            <text x="688" y="278" text-anchor="end" class="detail">{t('nearer 1000, still default 2000', '离 1000 更近，仍用默认 2000')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="16" y="322" width="688" height="150" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
            <text x="34" y="348" class="label">{t('MOST OTHERS ARE NOT CHECKED', '别的多数不检查')}</text>
            <text x="34" y="378" class="detail">{t('a shortcut = keys you press, e.g. RightOption; Option+Banana does not parse', '快捷键 = 你按的键，例如 RightOption；Option+Banana 读不懂')}</text>
            <text x="34" y="402" class="detail">{t('a service id = a set-up service, e.g. openai; if not set up, no model', '服务 id = 设好的模型服务，例如 openai；没设好就没有模型')}</text>
            <text x="34" y="430" class="mono" fill="var(--eos)">{t('⌘⌥? → no shortcut · unknown service id → no model', '⌘⌥? → 没有快捷键 · 服务 id 不认识 → 没有模型')}</text>
            <text x="34" y="456" class="detail">{t('leaves that feature broken until you fix it on its page', '那个功能就坏了，直到你在它的页面上改好')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="500" text-anchor="middle" class="tag">{t('these happen when Voxt starts, not when you type', '这些发生在 Voxt 启动时，不是你输入时')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings/service.go (normalize).', '出处：settings/service.go（normalize）。')}</text>
        {:else}
          {#if phase >= 0}
            <rect x="8" y="44" width="296" height="46" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="20" y="60" class="label">{t('TRANSPARENCY · window see-through · 5–15%', '透明度 · 窗口多透 · 5–15%')}</text>
            <text x="20" y="78" class="mono">{VOXT_SETTINGS_BAD_TRANSPARENCY} → {clampedBad}</text>
            <text x="292" y="78" text-anchor="end" class="detail">{t('clamped to the nearest bound', '夹到最近的边界')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="8" y="96" width="296" height="46" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="20" y="112" class="label">{t('SIZE · text/controls scale · 0.9/1/1.1/1.25', '大小 · 文字控件多大 · 0.9/1/1.1/1.25')}</text>
            <text x="20" y="130" class="mono">{VOXT_SETTINGS_BAD_SCALE} → {snappedBad}</text>
            <text x="292" y="130" text-anchor="end" class="detail">{t('snapped to the nearest size', '取最近的档位')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="8" y="148" width="296" height="46" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="20" y="164" class="label">{t('OPENING · start-up animation · 3000/2000/1000', '开场 · 启动动画 · 3000/2000/1000')}</text>
            <text x="20" y="182" class="mono">{VOXT_SETTINGS_BAD_OPENING_MS} → {openedBad}</text>
            <text x="292" y="182" text-anchor="end" class="detail">{t('nearer 1000, still default 2000', '离 1000 更近，仍用默认 2000')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="8" y="200" width="296" height="68" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
            <text x="20" y="216" class="label">{t('MOST OTHERS UNCHECKED', '别的多数不检查')}</text>
            <text x="292" y="216" text-anchor="end" class="mono" fill="var(--eos)">{t('⌘⌥? → no shortcut', '⌘⌥? → 没有快捷键')}</text>
            <text x="20" y="231" class="detail">{t('shortcut = keys pressed; Option+Banana fails', '快捷键 = 按的键；Option+Banana 读不懂')}</text>
            <text x="20" y="246" class="detail">{t('service id = set-up service, e.g. openai', '服务 id = 设好的服务，例如 openai')}</text>
            <text x="20" y="261" class="detail">{t('unknown id → no model · fix on its page', '不认识 → 没模型 · 到它的页面改')}</text>
          {/if}
          {#if phase >= 4}
            <text x="10" y="286" class="tag">{t('at start, not when you type', '在启动时，不是你输入时')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: normalize().', '出处：normalize()。')}</text>
        {/if}
      {:else if step === 5}
        <text x={phone ? 14 : W / 2} y={phone ? 14 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{t('NOT ON THE PAGE', '不在这张纸上')}</text>
        <text x={phone ? 14 : W / 2} y={phone ? 28 : 50} text-anchor={phone ? 'start' : 'middle'} class="subtitle">{t('four values follow; one key shown', '四个值能跟随；一个键为例')}</text>
        {#if !phone}
          <g data-panel="page">
            <rect x="16" y="70" width="330" height="350" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="34" y="94" class="label blue">{t('THE PAGE · settings:app', '这张纸 · settings:app')}</text>
            <text x="34" y="118" class="mono">voxtnew.db · documents</text>
            <text x="34" y="140" class="mono">settings:app</text>
            <text x="34" y="168" class="mono" style={`fill: ${phase >= 3 ? 'var(--accent)' : 'var(--fg)'}`} data-role="own-value">general.language: "en"</text>
            <text x="34" y="192" class="mono" style={`fill: ${phase >= 3 ? 'var(--accent)' : 'var(--fg)'}`} data-role="follow">family.follow["general.language"]: {phase >= 3 ? 'false' : 'true'}</text>
            <text x="34" y="216" class="detail">{t('a per-key switch: on = shared, off = own value', '每个键各自的开关：开 = 共享值，关 = 自己的值')}</text>
            <text x="34" y="238" class="detail">{t('every switch and its own value', '每个开关和它自己的值')}</text>
            <text x="34" y="260" class="tag">{t('constructed key values', '键值属构造例')}</text>
          </g>
          {#if phase >= 1}
            <g data-panel="keychain">
              <rect x="374" y="70" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
              <text x="392" y="94" class="label">{t('KEYCHAIN · VoxtNew', '钥匙串 · VoxtNew')}</text>
              <text x="392" y="120" class="mono">llm.&lt;id&gt;</text>
              <text x="392" y="142" class="mono">asr.&lt;id&gt;</text>
              <text x="392" y="170" class="detail">{t('keys, never on the page or in the log', '钥匙，从不写在纸上或日志里')}</text>
            </g>
          {/if}
          {#if phase >= 2}
            <g data-panel="shared">
              <rect x="374" y="232" width="330" height="178" rx="10" fill="var(--bg)" stroke="var(--fg)" />
              <text x="392" y="256" class="label">{t('SHARED · ActNow/settings.json', '共享 · ActNow/settings.json')}</text>
              <text x="392" y="278" class="detail">{t('the other apps on this Mac, not people', '这台 Mac 上别的应用，不是人')}</text>
              <text x="392" y="302" class="mono" style={`fill: ${phase >= 3 ? 'var(--fg)' : 'var(--accent)'}`} data-role="shared-value">general.language: "zh-Hans"</text>
              <text x="392" y="326" class="detail">{t('also: proxy, Hub, model folder', '还有：代理、Hub、模型目录')}</text>
              <text x="392" y="348" class="detail">{t('this value is used while follow is on', 'follow 开着时用这个值')}</text>
            </g>
            <g data-panel="effective">
              <rect data-role="effective-box" x="16" y="430" width="688" height="60" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--fg)'} stroke-width={phase >= 3 ? 2.5 : 1} />
              <text x="34" y="454" class="label">{t('VOXT USES', 'VOXT 用')}</text>
              <text x="170" y="478" class="eff" style={`fill: ${phase >= 3 ? 'var(--accent)' : 'var(--fg)'}`} data-role="effective">{phase >= 3 ? '"en"' : '"zh-Hans"'}</text>
              <text x="360" y="478" class="tag">{t(`follow ${phase >= 3 ? 'false' : 'true'}`, `follow ${phase >= 3 ? 'false' : 'true'}`)}</text>
            </g>
            <line x1="346" y1="150" x2="374" y2="150" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#sp-arrow)" />
            <line x1="346" y1="320" x2="374" y2="320" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#sp-arrow)" />
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/secrets/secrets.go; settings/family.go (Follows); docs/settings.md:60-69.', '出处：internal/secrets/secrets.go；settings/family.go（Follows）；docs/settings.md:60-69。')}</text>
        {:else}
          <g data-panel="page">
            <rect x="10" y="34" width="280" height="100" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="22" y="48" class="label blue">{t('THE PAGE · settings:app', '这张纸 · settings:app')}</text>
            <text x="22" y="63" class="mono">voxtnew.db · documents</text>
            <text x="22" y="78" class="mono" style={`fill: ${phase >= 3 ? 'var(--accent)' : 'var(--fg)'}`} data-role="own-value">general.language: "en"</text>
            <text x="170" y="78" class="tag">{t('constructed key values', '键值属构造例')}</text>
            <text x="22" y="93" class="mono" style={`fill: ${phase >= 3 ? 'var(--accent)' : 'var(--fg)'}`} data-role="follow">family.follow["general.language"]: {phase >= 3 ? 'false' : 'true'}</text>
            <text x="22" y="108" class="detail">{t('every switch and its own value', '每个开关和它自己的值')}</text>
            <text x="22" y="123" class="detail">{t('per-key switch: off = own value', '每个键各自的开关：关 = 用自己的值')}</text>
          </g>
          {#if phase >= 1}
            <g data-panel="keychain">
              <rect x="10" y="140" width="280" height="42" rx="8" fill="var(--bg)" stroke="var(--fg)" />
              <text x="22" y="155" class="label">{t('KEYCHAIN · VoxtNew · llm.<id> / asr.<id>', '钥匙串 · VoxtNew · llm.<id> / asr.<id>')}</text>
              <text x="22" y="170" class="detail">{t('keys, never on the page or in the log', '钥匙，从不写在纸上或日志里')}</text>
            </g>
          {/if}
          {#if phase >= 2}
            <g data-panel="shared">
              <rect x="10" y="188" width="280" height="64" rx="8" fill="var(--bg)" stroke="var(--fg)" />
              <text x="22" y="203" class="label">{t('SHARED · ActNow/settings.json', '共享 · ActNow/settings.json')}</text>
              <text x="22" y="218" class="detail">{t('the other apps on this Mac, not people', '这台 Mac 上别的应用，不是人')}</text>
              <text x="22" y="233" class="mono" style={`fill: ${phase >= 3 ? 'var(--fg)' : 'var(--accent)'}`} data-role="shared-value">general.language: "zh-Hans"</text>
              <text x="22" y="248" class="detail">{t('also proxy · Hub · model folder', '还有代理 · Hub · 模型目录')}</text>
            </g>
            <g data-panel="effective">
              <rect data-role="effective-box" x="10" y="258" width="280" height="24" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--fg)'} stroke-width={phase >= 3 ? 2.5 : 1} />
              <text x="22" y="274" class="label">{t('VOXT USES', 'VOXT 用')}</text>
              <text x="100" y="274" class="eff" style={`fill: ${phase >= 3 ? 'var(--accent)' : 'var(--fg)'}`} data-role="effective">{phase >= 3 ? '"en"' : '"zh-Hans"'}</text>
              <text x="172" y="274" class="tag">{t('on = shared, off = own', '开 = 共享，关 = 自己')}</text>
            </g>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: secrets.go; family.go; docs/settings.md:60-69.', '出处：secrets.go；family.go；docs/settings.md:60-69。')}</text>
        {/if}
      {:else if step === 6}
        <text x={W / 2} y={phone ? 22 : 27} text-anchor="middle" class="title">{t('GETTING THE PAGE BACK', '把这张纸找回来')}</text>
        <text x={W / 2} y={phone ? 40 : 50} text-anchor="middle" class="subtitle">{t('What small program owns the microphone?', '哪个小程序管着麦克风？')}</text>
        {#if !phone}
          <text x="16" y="66" class="tag">{t('THREE SEPARATE PAGES · ONE ROW EACH; “modelSetups” IS THE COUNT OF SAVED MODEL SETUPS', '三张各自独立的纸 · 每行一张；modelSetups 是保存的模型设置个数')}</text>
          {#if phase >= 0}
            <rect x="16" y="74" width="688" height="96" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="32" y="100" class="label">{t('1 · RESTORE A BACKUP', '1 · 用备份恢复')}</text>
            <text x="32" y="124" class="detail">{t('page lost → quit Voxt, copy the backup back', '纸丢了 → 先退出 Voxt，把备份复制回去')}</text>
            <text x="32" y="146" class="detail" fill="var(--muted)">{t('before: the page is gone', '之前：整张纸没了')}</text>
            <rect x="430" y="84" width="258" height="76" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="446" y="106" class="tag">settings:app</text>
            <text x="446" y="130" class="mono">modelSetups: <tspan id="sp-r1" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '2' : '—'}</tspan></text>
            {#if phase >= 1}
              <text x="446" y="150" class="tag blue">{t('from the backup (it held 2)', '来自备份（备份里有 2 个）')}</text>
            {/if}
          {/if}
          {#if phase >= 1}
            <rect x="16" y="182" width="688" height="96" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="32" y="208" class="label">{t('2 · RESET ALL', '2 · 恢复全部')}</text>
            <text x="32" y="232" class="detail">{t('Settings → Storage → Reset all settings', '设置 → 存储 → 恢复全部设置')}</text>
            <text x="32" y="254" class="detail" fill="var(--muted)">{t('before: the page as it is now', '之前：现在这张纸')}</text>
            <rect x="430" y="192" width="258" height="76" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="446" y="214" class="tag">settings:app</text>
            <text x="446" y="238" class="mono">modelSetups: <tspan id="sp-r2" fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 2 ? '0' : '2'}</tspan></text>
            {#if phase >= 2}
              <text x="446" y="258" class="tag red">{t('defaults replace the page', '默认值替换整张纸')}</text>
            {/if}
          {/if}
          {#if phase >= 2}
            <rect x="16" y="290" width="688" height="96" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="32" y="316" class="label">{t('3 · DELETE THE ROW', '3 · 删掉那一行')}</text>
            <text x="32" y="340" class="mono">DELETE FROM documents WHERE key='settings:app'</text>
            <text x="32" y="362" class="detail" fill="var(--muted)">{t('before: the page as it is now', '之前：现在这张纸')}</text>
            <g id="sp-r3-record" data-row-state={phase >= 3 ? 'removed' : 'present'}>
              <rect x="430" y="300" width="258" height="76" rx="6" fill={phase >= 3 ? 'var(--eos-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} stroke-dasharray={phase >= 3 ? '5 4' : 'none'} />
              <text x="446" y="322" class="tag" fill={phase >= 3 ? 'var(--eos)' : 'var(--fg)'}>settings:app</text>
              {#if phase >= 3}
                <line x1="444" y1="317" x2="524" y2="317" stroke="var(--eos)" stroke-width="2" />
              {/if}
              <text x="446" y="346" class="mono">modelSetups: <tspan id="sp-r3" fill={phase >= 3 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 3 ? '0' : '2'}</tspan></text>
              {#if phase >= 3}
                <text x="446" y="366" class="tag red">{t('row removed · guide makes a fresh page', '那一行删了 · 向导生成一张新纸')}</text>
              {:else}
                <text x="446" y="366" class="tag">{t('row: present', '那一行：在')}</text>
              {/if}
            </g>
          {/if}
          <rect x="16" y="398" width="688" height="56" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="422" class="label">{t('KEYCHAIN · VoxtNew', '钥匙串 · VoxtNew')}</text>
          <text x="32" y="444" class="mono">llm.openai · asr.whisper</text>
          <text x="688" y="430" text-anchor="end" class="tag" fill="var(--accent)">{t('keys: 2 · unchanged by all three', 'keys: 2 · 三种办法都不变')}</text>
          {#if phase >= 4}
            <text x={W / 2} y="486" text-anchor="middle" class="detail">{t('In all three, the keys stay in the Keychain.', '三条路都把钥匙留在钥匙串。')}</text>
            <text x={W / 2} y="512" text-anchor="middle" class="detail">{t('That is the one page behind every switch this book met.', '这本书见过的每个开关，背后都是这一张纸。')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: docs/settings.md (Rolling back). Values are constructed.', '出处：docs/settings.md（Rolling back）。数值是构造的。')}</text>
        {:else}
          <text x="12" y="54" class="tag">{t('settings:app · modelSetups = saved model setups count', 'settings:app · modelSetups 是保存的模型设置个数')}</text>
          {#if phase >= 0}
            <rect x="8" y="60" width="304" height="60" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="20" y="78" class="label">{t('1 · RESTORE A BACKUP', '1 · 用备份恢复')}</text>
            <text x="20" y="96" class="detail">{t('quit Voxt, copy the backup back', '先退出 Voxt，把备份复制回去')}</text>
            <text x="20" y="114" class="mono">settings:app · modelSetups: <tspan id="sp-r1" fill={phase >= 1 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 1 ? '2' : '—'}</tspan></text>
          {/if}
          {#if phase >= 1}
            <rect x="8" y="124" width="304" height="76" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="20" y="142" class="label">{t('2 · RESET ALL', '2 · 恢复全部')}</text>
            <text x="20" y="160" class="detail">{t('Settings → Storage → Reset all', '设置 → 存储 → 恢复全部')}</text>
            <text x="20" y="178" class="mono">settings:app · modelSetups: <tspan id="sp-r2" fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 2 ? '0' : '2'}</tspan></text>
            <text x="20" y="196" class="tag" fill={phase >= 2 ? 'var(--eos)' : 'var(--muted)'}>{t('defaults replace the page', '默认值替换整张纸')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="8" y="204" width="304" height="80" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="20" y="222" class="label">{t('3 · DELETE THE ROW', '3 · 删掉那一行')}</text>
            <text x="20" y="240" class="mono">DELETE FROM documents WHERE key='settings:app'</text>
            <g id="sp-r3-record" data-row-state={phase >= 3 ? 'removed' : 'present'}>
              <text x="20" y="258" class="mono" fill={phase >= 3 ? 'var(--eos)' : 'var(--fg)'}>settings:app · modelSetups: <tspan id="sp-r3" fill={phase >= 3 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 3 ? '0' : '2'}</tspan></text>
              {#if phase >= 3}
                <line x1="18" y1="254" x2="82" y2="254" stroke="var(--eos)" stroke-width="2" />
                <text x="20" y="276" class="tag red">{t('row removed · guide makes a fresh page', '那一行删了 · 向导生成一张新纸')}</text>
              {:else}
                <text x="20" y="276" class="tag">{t('row: present', '那一行：在')}</text>
              {/if}
            </g>
          {/if}
          <rect x="8" y="288" width="304" height="26" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="20" y="306" class="mono">{t('keys: 2 · llm.openai · asr.whisper · unchanged', 'keys: 2 · llm.openai · asr.whisper · 不变')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: docs/settings.md. Values constructed.', '出处：docs/settings.md。数值构造。')}</text>
        {/if}
      {/if}
      {#if !reduced}
        <LoopProgress ms={lapMs} {lap} x={phone ? (step === 6 ? 256 : step === 4 ? 240 : 236) : 640} y={phone ? (step === 4 || step === 5 || step === 6 ? 8 : LP_PHONE[step]) : 20} />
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
  .detail { font-size: 11px; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .tag { font-size: 11px; fill: var(--muted); }
  .footnote { font-size: 11px; }
  .eff { font-family: var(--mono); font-size: 15px; font-weight: 700; fill: var(--fg); }
  .blue { fill: var(--accent); }
  .red { fill: var(--eos); }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
    .tag { font-size: 10px; }
    .eff { font-size: 12px; }
  }
</style>
