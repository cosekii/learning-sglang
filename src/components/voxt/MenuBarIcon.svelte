<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_TRAY_RECENT_N,
    VOXT_TRAY_LABEL_WIDTH,
    VOXT_TRAY_TIP_CHARS,
    VOXT_TRAY_ICON_PX,
    VOXT_TRAY_ICON_PT,
    VOXT_TRAY_DEMO_LABEL,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'The menu bar holds one microphone. While a session runs, the same image adds a recording dot.',
    captionZh: '菜单栏里只有一只麦克风。录音进行时，同一张图多出一个录音小圆点。',
  }, {
    caption: `The menu lists the last ${VOXT_TRAY_RECENT_N} results that finished with text. Each line is cut to ${VOXT_TRAY_LABEL_WIDTH} display units.`,
    captionZh: `菜单列出最近 ${VOXT_TRAY_RECENT_N} 条完成且有文字的结果。每行截到 ${VOXT_TRAY_LABEL_WIDTH} 个显示单位。`,
  }, {
    caption: 'The Microphone submenu checks the input a recording would use. Clicking one moves it to the front.',
    captionZh: '麦克风子菜单勾出这次录音会用的设备。点一个，就把它移到最前面。',
  }, {
    caption: 'Closing the window hides it when both settings are on. The Dock icon or the menu brings it back.',
    captionZh: '两个设置都开着时，关闭窗口只是隐藏。点 Dock 图标或菜单就能再打开。',
  }];
  const ariaLabels = [{
    en: `A macOS menu bar holds one microphone icon. At rest it is only the microphone; while a session listens or works, the same ${VOXT_TRAY_ICON_PX} pixel template image shows a solid dot at its top right, in a gap. The menu's first item reads Start transcribing at rest and Stop transcribing while a session runs. macOS tints the template image for light and dark menu bars.`,
    zh: `macOS 菜单栏里放一只麦克风。静息时只有麦克风；会话在听或在忙时，同一张 ${VOXT_TRAY_ICON_PX} 像素模板图右上角多一个实心圆点，圆点周围留一圈空隙。菜单第一项静息时写「开始转录」，会话进行时写「停止转录」。模板图由 macOS 按浅色或深色菜单栏着色。`,
  }, {
    en: `A history list has four entries: three are done and have text, one failed with no text. The menu's Recent results section lists only the three done ones, newest first. Each label joins whitespace to one space and cuts at ${VOXT_TRAY_LABEL_WIDTH} display units, a Han character counting two, so about 13 Han characters or 26 Latin letters, adding an ellipsis. The whole text goes in the tooltip, cut at ${VOXT_TRAY_TIP_CHARS} characters. Clicking a row copies the whole text; a successful copy shows no toast, a failed one shows a toast.`,
    zh: `历史列表有四条：三条完成且有文字，一条失败没有文字。菜单的「最近结果」只列那三条完成的，最新的在前。每个标签先把空白合成一个空格，再截到 ${VOXT_TRAY_LABEL_WIDTH} 个显示单位，一个汉字算两个，所以大约 13 个汉字或 26 个拉丁字母，末尾加省略号。整段文字放进 tooltip，最多 ${VOXT_TRAY_TIP_CHARS} 个字符。点一行复制整段文字；复制成功不提示，失败才弹提示。`,
  }, {
    en: 'Settings → Audio keeps an ordered microphone list. The menu Microphone submenu lists the devices the helper read last, checks the one a recording would use, and clicking a device moves it to the front of the list, adding it if it was not there; the Settings list follows. With no devices, the submenu has one disabled row, No microphone available.',
    zh: '设置 → 音频里有一份按顺序排的麦克风列表。菜单的「麦克风」子菜单列出 helper 上次读到的设备，勾出这次录音会用的那个；点一个设备就把它移到最前面，不在列表里就加进去，设置里的列表跟着变。没有设备时，子菜单只有一行灰掉的「没有可用的麦克风」。',
  }, {
    en: 'A window with a red close button sits beside two settings, Show in the menu bar and Keep running when the window closes, both on by default. Closing the window while both are on hides it and the app keeps running in the menu bar. Turning Keep running off makes the close quit the app instead. The Dock icon or the menu opens the window again. With the menu bar icon off, the Dock menu still lists the actions.',
    zh: '一个带红色关闭按钮的窗口旁边有两个设置：「在菜单栏显示」和「关窗后继续运行」，默认都开着。两个都开着时，关窗只是隐藏，应用继续留在菜单栏。把「关窗后继续运行」关掉，关窗就退出应用。点 Dock 图标或菜单能再打开窗口。菜单栏图标关掉时，Dock 菜单仍然列出这些操作。',
  }];
  let step = $state(0);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [700, 720, 700, 720] : [560, 540, 540, 560])[step]);

  const PHASE_COUNTS = [4, 4, 4, 5];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = PHASE_COUNTS[s];
    if (reduced) { phase = count - 1; return; }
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

  const runeWidth = (r: string) => {
    const c = r.codePointAt(0) ?? 0;
    return (c >= 0x2e80 && c <= 0x9fff) || (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xff00 && c <= 0xffef) ? 2 : 1;
  };
  const trayLabel = (text: string) => {
    const line = text.trim().replace(/\s+/g, ' ');
    const width = [...line].reduce((w, r) => w + runeWidth(r), 0);
    if (width <= VOXT_TRAY_LABEL_WIDTH) return line;
    const room = VOXT_TRAY_LABEL_WIDTH - 1;
    let w = 0, cut = line.length;
    for (let i = 0; i < line.length; i++) {
      w += runeWidth(line[i]);
      if (w > room) { cut = i; break; }
    }
    const latin = (c: string) => /[A-Za-z0-9]/.test(c);
    if (cut > 0 && cut < line.length && latin(line[cut - 1]) && latin(line[cut])) {
      const sp = line.lastIndexOf(' ', cut - 1);
      const gapWidth = sp > 0 ? [...line.slice(sp, cut)].reduce((n, r) => n + runeWidth(r), 0) : 0;
      if (sp > 0 && gapWidth <= 10) cut = sp;
    }
    return line.slice(0, cut).replace(/[ ,.;:，。；：、]+$/, '') + '…';
  };
  const demoLabel = $derived(trayLabel(VOXT_TRAY_DEMO_LABEL));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE ICON IN THE MENU BAR', '菜单栏里的图标')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('one microphone · two states', '一只麦克风 · 两种状态')}</text>

        {#if phone}
          <rect x="15" y="64" width="270" height="40" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="89" class="detail muted">{t('Thu 9:41', '周四 9:41')}</text>
          <ellipse cx="248" cy="78" rx="5" ry="8" fill="none" stroke="var(--fg)" stroke-width="1.8" />
          <line x1="248" y1="86" x2="248" y2="92" stroke="var(--fg)" stroke-width="1.8" />
          <line x1="243" y1="92" x2="253" y2="92" stroke="var(--fg)" stroke-width="1.8" />
          {#if phase >= 1}<circle cx="254" cy="72" r="3.5" fill="var(--accent)" />{/if}

          <rect x="15" y="122" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="146" class="label">{t('AT REST', '静息')}</text>
          <ellipse cx="150" cy="178" rx="10" ry="16" fill="none" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="150" y1="194" x2="150" y2="204" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="140" y1="204" x2="160" y2="204" stroke="var(--fg)" stroke-width="2.2" />
          <text x="150" y="228" text-anchor="middle" class="detail">{t('no dot', '没有圆点')}</text>

          <rect x="15" y="258" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="28" y="282" class="label">{t('RECORDING', '录音中')}</text>
          <ellipse cx="150" cy="314" rx="10" ry="16" fill="none" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="150" y1="330" x2="150" y2="340" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="140" y1="340" x2="160" y2="340" stroke="var(--fg)" stroke-width="2.2" />
          {#if phase >= 1}<circle cx="162" cy="302" r="5" fill="var(--accent)" />{/if}
          <text x="150" y="364" text-anchor="middle" class="detail">{t('the same image + a dot', '同一张图 + 一个点')}</text>

          <rect x="15" y="394" width="270" height="196" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="420" class="label">{t('THE MENU', '菜单')}</text>
          <text x="28" y="448" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 2 ? t('Stop transcribing', '停止转录') : t('Start transcribing', '开始转录')}</text>
          <text x="28" y="474" class="detail">{t('Paste the last result', '粘贴最近结果')}</text>
          <text x="28" y="500" class="detail">{t('Microphone  ›', '麦克风  ›')}</text>
          <text x="28" y="526" class="detail">{t('Settings…', '设置…')}</text>
          <text x="28" y="552" class="detail">{t('Quit Voxt', '退出 Voxt')}</text>
          {#if phase >= 3}<text x="28" y="578" class="detail muted">{t('a meeting lights the dot too', '开会时圆点也会亮')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`${VOXT_TRAY_ICON_PX} px image · ${VOXT_TRAY_ICON_PT} pt tall · macOS tints it`, `${VOXT_TRAY_ICON_PX} 像素的图 · 高 ${VOXT_TRAY_ICON_PT} pt · macOS 负责着色`)}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="60" y="82" width="600" height="44" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="78" y="110" class="detail muted">{t('Thu 9:41', '周四 9:41')}</text>
          <ellipse cx="612" cy="98" rx="6" ry="10" fill="none" stroke="var(--fg)" stroke-width="2" />
          <line x1="612" y1="108" x2="612" y2="116" stroke="var(--fg)" stroke-width="2" />
          <line x1="605" y1="116" x2="619" y2="116" stroke="var(--fg)" stroke-width="2" />
          {#if phase >= 1}<circle cx="622" cy="89" r="4.5" fill="var(--accent)" />{/if}
          <text x="600" y="148" text-anchor="end" class="detail muted">{t('the menu bar, top right of the screen', '菜单栏，屏幕右上角')}</text>

          <rect x="60" y="172" width="280" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="78" y="196" class="label">{t('AT REST', '静息')}</text>
          <ellipse cx="200" cy="228" rx="11" ry="17" fill="none" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="200" y1="245" x2="200" y2="255" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="190" y1="255" x2="210" y2="255" stroke="var(--fg)" stroke-width="2.2" />
          <text x="200" y="290" text-anchor="middle" class="detail">{t('no dot', '没有圆点')}</text>

          <rect x="380" y="172" width="280" height="150" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="398" y="196" class="label">{t('RECORDING', '录音中')}</text>
          <ellipse cx="520" cy="228" rx="11" ry="17" fill="none" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="520" y1="245" x2="520" y2="255" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="510" y1="255" x2="530" y2="255" stroke="var(--fg)" stroke-width="2.2" />
          {#if phase >= 1}<circle cx="533" cy="214" r="5.5" fill="var(--accent)" />{/if}
          <text x="520" y="290" text-anchor="middle" class="detail">{t('the same image + a dot', '同一张图 + 一个点')}</text>

          <rect x="60" y="342" width="600" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="78" y="366" class="label">{t('THE MENU', '菜单')}</text>
          <text x="78" y="396" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 2 ? t('Stop transcribing', '停止转录') : t('Start transcribing', '开始转录')}</text>
          <text x="320" y="396" class="detail">{t('Paste the last result', '粘贴最近结果')}</text>
          <text x="504" y="396" class="detail">{t('Microphone  ›', '麦克风  ›')}</text>
          <text x="78" y="426" class="detail">{t('Settings…', '设置…')}</text>
          <text x="320" y="426" class="detail">{t('Quit Voxt', '退出 Voxt')}</text>
          {#if phase >= 3}<text x="78" y="458" class="detail muted">{t('a meeting lights the dot too; the dot is part of the image', '开会时圆点也会亮；圆点是图片的一部分')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`Source: tray.go:69-77, 195-231; trayicon.go:34-47 · ${VOXT_TRAY_ICON_PX} px image shown ${VOXT_TRAY_ICON_PT} pt tall`, `出处：tray.go:69-77、195-231；trayicon.go:34-47 · ${VOXT_TRAY_ICON_PX} 像素图高 ${VOXT_TRAY_ICON_PT} pt`)}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE LAST THREE RESULTS', '最近三条结果')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('only finished, delivered ones', '只要完成并且交付了的')}</text>

        {#if phone}
          <rect x="15" y="64" width="270" height="190" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="88" class="label">{t('HISTORY', '历史')}</text>
          <text x="28" y="116" class="detail">{t('1  call Priya', '1  打给 Priya')}</text>
          <text x="28" y="142" class="detail">{t('2  Thursday plan', '2  周四的计划')}</text>
          <text x="28" y="168" class="detail">{t('3  ship it', '3  发出去')}</text>
          <text x="28" y="194" class="detail muted">{t('4  failed · no text', '4  失败 · 没文字')}</text>
          {#if phase >= 1}<text x="28" y="224" class="detail">{t('the failed one is left out', '失败那条不列')}</text>{/if}

          <rect x="15" y="268" width="270" height="230" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="292" class="label">{t('RECENT RESULTS', '最近结果')}</text>
          {#if phase >= 1}
            <text x="28" y="322" class="detail muted">{t('Copy: ', '复制：')}{demoLabel}</text>
            <text x="28" y="348" class="detail muted">{t('Copy: Thursday plan', '复制：周四的计划')}</text>
            <text x="28" y="374" class="detail muted">{t('Copy: ship it', '复制：发出去')}</text>
          {/if}
          {#if phase >= 2}<text x="28" y="406" class="detail">{t(`cut at ${VOXT_TRAY_LABEL_WIDTH} units · ≈13 汉字`, `截到 ${VOXT_TRAY_LABEL_WIDTH} 单位 · 约 13 汉字`)}</text>{/if}
          {#if phase >= 3}
            <text x="28" y="432" class="detail">{t('tooltip: the whole text ≤400', 'tooltip：整段文字 ≤400')}</text>
            <text x="28" y="458" class="detail">{t('click copies · no toast', '点一下复制 · 不弹提示')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:46-47; format.go:126-160.', '出处：tray.go:46-47；format.go:126-160。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="50" y="84" width="300" height="360" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="68" y="110" class="label">{t('HISTORY', '历史')}</text>
          <line x1="68" y1="126" x2="332" y2="126" stroke="var(--line)" />
          <text x="68" y="154" class="detail">{t('done · call Priya', '完成 · 打给 Priya')}</text>
          <text x="68" y="184" class="detail">{t('done · Thursday plan', '完成 · 周四的计划')}</text>
          <text x="68" y="214" class="detail">{t('done · ship it', '完成 · 发出去')}</text>
          <text x="68" y="244" class="detail muted">{t('failed · no text', '失败 · 没文字')}</text>
          {#if phase >= 1}<text x="68" y="300" class="detail">{t('the failed one is left out', '失败那条不列出来')}</text>{/if}
          <text x="68" y="330" class="detail muted">{t('only done, with a result', '只取完成、有结果的')}</text>

          <rect x="380" y="84" width="290" height="360" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="398" y="110" class="label">{t('RECENT RESULTS', '最近结果')}</text>
          <line x1="398" y1="126" x2="652" y2="126" stroke="var(--line)" />
          {#if phase >= 1}
            <text x="398" y="154" class="detail muted">{t('Copy: ', '复制：')}{demoLabel}</text>
            <text x="398" y="184" class="detail muted">{t('Copy: Thursday plan', '复制：周四的计划')}</text>
            <text x="398" y="214" class="detail muted">{t('Copy: ship it', '复制：发出去')}</text>
          {/if}
          {#if phase >= 2}<text x="398" y="258" class="detail">{t(`cut at ${VOXT_TRAY_LABEL_WIDTH} display units`, `截到 ${VOXT_TRAY_LABEL_WIDTH} 个显示单位`)}</text>{/if}
          {#if phase >= 3}
            <text x="398" y="282" class="detail">{t('a Han character counts 2, others 1', '汉字算 2，其他算 1')}</text>
            <text x="398" y="306" class="detail">{t('tooltip: the whole text, ≤400', 'tooltip：整段文字，≤400')}</text>
            <text x="398" y="330" class="detail">{t('click copies; no toast on success', '点一下复制；成功不弹提示')}</text>
            <text x="398" y="354" class="detail muted">{t('a failed copy shows a toast', '复制失败才弹提示')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:46-47, 121, 132-133, 250-253; format.go:126-160.', '出处：tray.go:46-47、121、132-133、250-253；format.go:126-160。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE MICROPHONE SUBMENU', '麦克风子菜单')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('click one to move it first', '点一个，把它移到最前')}</text>

        {#if phone}
          <rect x="15" y="64" width="270" height="200" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="88" class="label">{t('SETTINGS → AUDIO', '设置 → 音频')}</text>
          <text x="28" y="118" class="detail">{phase >= 2 ? t('1  AirPods Pro', '1  AirPods Pro') : t('1  MacBook Pro Mic', '1  MacBook Pro 麦克风')}</text>
          <text x="28" y="144" class="detail">{phase >= 2 ? t('2  MacBook Pro Mic', '2  MacBook Pro 麦克风') : t('2  AirPods Pro', '2  AirPods Pro')}</text>
          <text x="28" y="170" class="detail">{t('3  Studio Display', '3  Studio Display')}</text>
          {#if phase >= 3}<text x="28" y="204" class="detail">{t('the same order as the menu', '和菜单同一个顺序')}</text>{/if}

          <rect x="15" y="278" width="270" height="230" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="302" class="label">{t('MICROPHONE  ›', '麦克风  ›')}</text>
          <text x="28" y="336" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 2 ? '● AirPods Pro' : '● MacBook Pro Mic'}</text>
          <text x="28" y="362" class="detail">{phase >= 2 ? '○ MacBook Pro Mic' : '○ AirPods Pro'}</text>
          <text x="28" y="388" class="detail">○ Studio Display</text>
          {#if phase >= 1 && phase < 2}<text x="28" y="420" class="detail">{t('click AirPods Pro', '点 AirPods Pro')}</text>{/if}
          {#if phase >= 2 && phase < 3}<text x="28" y="420" class="detail">{t('it moves to the front', '它移到了最前')}</text>{/if}
          {#if phase >= 3}<text x="28" y="480" class="detail muted">{t('no devices → one disabled row', '没设备 → 只有一行灰的')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:226, 267-284; behavior.md §9.1.', '出处：tray.go:226、267-284；behavior.md §9.1。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="50" y="84" width="300" height="340" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="68" y="110" class="label">{t('SETTINGS → AUDIO', '设置 → 音频')}</text>
          <line x1="68" y1="126" x2="332" y2="126" stroke="var(--line)" />
          <text x="68" y="156" class="detail">{phase >= 2 ? t('1  AirPods Pro', '1  AirPods Pro') : t('1  MacBook Pro Microphone', '1  MacBook Pro 麦克风')}</text>
          <text x="68" y="186" class="detail">{phase >= 2 ? t('2  MacBook Pro Microphone', '2  MacBook Pro 麦克风') : t('2  AirPods Pro', '2  AirPods Pro')}</text>
          <text x="68" y="216" class="detail">{t('3  Studio Display', '3  Studio Display')}</text>
          {#if phase >= 3}<text x="68" y="262" class="detail">{t('the Settings list follows the click', '设置里的列表跟着变')}</text>{/if}

          <rect x="380" y="84" width="290" height="340" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="398" y="110" class="label">{t('MICROPHONE  ›', '麦克风  ›')}</text>
          <line x1="398" y1="126" x2="652" y2="126" stroke="var(--line)" />
          <text x="398" y="160" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 2 ? '● AirPods Pro' : '● MacBook Pro Microphone'}</text>
          <text x="398" y="190" class="detail">{phase >= 2 ? '○ MacBook Pro Microphone' : '○ AirPods Pro'}</text>
          <text x="398" y="220" class="detail">○ Studio Display</text>
          {#if phase >= 1 && phase < 2}<text x="398" y="268" class="detail">{t('click AirPods Pro', '点 AirPods Pro')}</text>{/if}
          {#if phase >= 2 && phase < 3}<text x="398" y="268" class="detail">{t('moved to the front, now checked', '移到最前，现在打着勾')}</text>{/if}
          {#if phase >= 3}<text x="398" y="300" class="detail muted">{t('no devices → one disabled row', '没设备 → 只有一行灰的')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:226, 267-284; behavior.md §9.1.', '出处：tray.go:226、267-284；behavior.md §9.1。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('CLOSING THE WINDOW', '关掉窗口')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('hide, or quit', '隐藏，还是退出')}</text>

        {#if phone}
          <rect x="15" y="64" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <circle cx="35" cy="84" r="5" fill="var(--eos)" />
          <text x="48" y="89" class="detail">{t('the window', '窗口')}</text>
          <text x="28" y="118" class="detail">{t('☑ Show in the menu bar', '☑ 在菜单栏显示')}</text>
          <text x="28" y="144" class="detail">{t('☑ Keep running', '☑ 关窗后继续运行')}</text>
          <text x="28" y="170" class="detail muted">{t('both on by default', '两个默认都开')}</text>

          <rect x="15" y="198" width="270" height="200" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="222" class="label">{t('CLOSE', '关闭')}</text>
          {#if phase >= 1 && phase < 2}<text x="28" y="252" class="detail">{t('click the close button', '点关闭按钮')}</text>{/if}
          {#if phase >= 2}
            <text x="28" y="252" class="detail">{t('hide the window', '把窗口收起来')}</text>
            <text x="28" y="278" class="detail">{t('the icon stays, app runs', '图标还在，应用继续跑')}</text>
          {/if}
          {#if phase >= 2}<text x="28" y="310" class="detail">{t('shortcuts keep working', '快捷键还能用')}</text>{/if}
          {#if phase >= 4}<text x="28" y="346" class="detail muted">{t('Keep running off → close quits', '关掉继续运行 → 关窗就退出')}</text>{/if}

          <rect x="15" y="392" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="416" class="label">{t('BACK', '再打开')}</text>
          {#if phase >= 3}<text x="28" y="446" class="detail">{t('click the Dock icon', '点 Dock 图标')}</text>{/if}
          {#if phase >= 3}<text x="28" y="472" class="detail">{t('or the menu bar icon', '或菜单栏图标')}</text>{/if}
          {#if phase >= 4}<text x="28" y="498" class="detail muted">{t('menu off → Dock menu', '菜单栏关 → Dock 菜单')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:337-359; settings.md:90-92.', '出处：tray.go:337-359；settings.md:90-92。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="50" y="84" width="300" height="240" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <circle cx="70" cy="104" r="6" fill="var(--eos)" />
          <text x="86" y="109" class="detail">{t('Voxt window', 'Voxt 窗口')}</text>
          <line x1="70" y1="124" x2="330" y2="124" stroke="var(--line)" />
          <text x="70" y="154" class="detail">{t('Settings → General', '设置 → 通用')}</text>
          <text x="70" y="184" class="detail">{t('☑ Show in the menu bar', '☑ 在菜单栏显示')}</text>
          <text x="70" y="214" class="detail">{t('☑ Keep running when the window closes', '☑ 关窗后继续运行')}</text>
          <text x="70" y="248" class="detail muted">{t('both on by default', '两个默认都开着')}</text>

          <rect x="380" y="84" width="290" height="240" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="398" y="110" class="label">{t('CLOSE  ×', '关闭  ×')}</text>
          {#if phase >= 1 && phase < 2}<text x="398" y="142" class="detail">{t('click the close button', '点关闭按钮')}</text>{/if}
          {#if phase >= 2}
            <text x="398" y="142" class="detail">{t('the window hides', '窗口收起来')}</text>
            <text x="398" y="168" class="detail">{t('the app runs in the menu bar', '应用留在菜单栏继续跑')}</text>
          {/if}
          {#if phase >= 2}<text x="398" y="206" class="detail">{t('shortcuts keep working', '快捷键还能用')}</text>{/if}
          {#if phase >= 4}<text x="398" y="246" class="detail muted">{t('Keep running off → the close quits', '关掉继续运行 → 关窗就退出')}</text>{:else}<text x="398" y="246" class="detail muted">{t('a meeting keeps it running too', '开会时也会继续跑')}</text>{/if}

          <rect x="50" y="352" width="620" height="110" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="70" y="378" class="label">{t('COME BACK', '再打开')}</text>
          {#if phase >= 3}
            <text x="70" y="406" class="detail">{t('the Dock icon, or the menu bar icon, shows the window again', '点 Dock 图标或菜单栏图标，窗口就回来')}</text>
          {/if}
          {#if phase >= 4}
            <text x="70" y="434" class="detail muted">{t('with the menu bar icon off, the Dock right-click menu still lists the actions', '菜单栏图标关掉时，右键 Dock 图标仍然列出这些操作')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:55-60, 337-359; settings.md:90-92 (both defaults are true).', '出处：tray.go:55-60、337-359；settings.md:90-92（两个默认都是开）。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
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
  .footnote { font-size: 11.5px; }
  .muted { fill: var(--muted); }
  .pt { font-size: 11px; fill: var(--muted); }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .footnote { font-size: 11px; }
    .pt { font-size: 11px; }
  }
</style>
