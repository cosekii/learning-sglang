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
    caption: 'A session adds the Recording dot and turns Start into Stop. A meeting alone adds the dot but leaves Start unchanged.',
    captionZh: '会话亮起录音圆点，并把「开始」变成「停止」。只有会议时也亮圆点，但「开始」不变。',
  }, {
    caption: `The menu lists the last ${VOXT_TRAY_RECENT_N} finished results with text, cut to ${VOXT_TRAY_LABEL_WIDTH} display units. Clicking one copies the whole text.`,
    captionZh: `菜单列出最近 ${VOXT_TRAY_RECENT_N} 条完成且有文字的结果，截到 ${VOXT_TRAY_LABEL_WIDTH} 个显示单位。点一下复制整段。`,
  }, {
    caption: 'The Microphone submenu checks the input a recording would use. Clicking one moves it to the front of the Settings preference list.',
    captionZh: '麦克风子菜单勾出这次录音会用的设备。点一个，就把它移到设置里首选项列表的最前面。',
  }, {
    caption: 'Closing hides the window while Keep running is on; Open Voxt brings it back. With Keep running off, the close quits.',
    captionZh: '「关窗后继续运行」开着时，关闭只是隐藏，点「打开 Voxt」能回来。关掉它，关窗就退出。',
  }];
  const ariaLabels = [{
    en: `A macOS menu bar holds one microphone. At rest it uses the Idle 36 pixel template PNG; while a session listens or works it swaps to the Recording PNG, the same microphone with a solid dot at its top right. The menu's first item reads Start transcribing while the session is not live, and Stop transcribing while it is. A meeting alone shows the dot while the label still reads Start transcribing: the dot asks whether a session is live or a meeting is active, the label asks only whether the session is live. macOS tints both template images.`,
    zh: `macOS 菜单栏里放一只麦克风。静息时用 36 像素的 Idle 模板图；会话在听或在忙时换成 Recording 图，也就是同一只麦克风右上角多一个实心圆点。菜单第一项在会话没跑时写「开始转录」，在跑时写「停止转录」。只有开会时也亮圆点，但这一项仍写「开始转录」：圆点问的是「会话在跑或者会议在开」，这一项只问「会话在不在跑」。两张模板图都由 macOS 着色。`,
  }, {
    en: `A history list has four entries: three are done and have text, one failed with no text. The menu's Recent results section lists only the three done ones, newest first, each the same entry's result. A label joins whitespace to one space and cuts at ${VOXT_TRAY_LABEL_WIDTH} display units, a Han character counting two, adding an ellipsis. The whole text goes in the tooltip, cut at ${VOXT_TRAY_TIP_CHARS} characters. One click writes the whole text. Two separate write inputs show the outcomes: a successful write shows Copied, a failed write shows Could not copy; they are not played one after the other.`,
    zh: `历史列表有四条：三条完成且有文字，一条失败没有文字。菜单的「最近结果」只列那三条完成的，最新的在前，每条就是同一条记录的结果。标签先把空白合成一个空格，再截到 ${VOXT_TRAY_LABEL_WIDTH} 个显示单位，一个汉字算两个，末尾加省略号。整段文字放进 tooltip，最多 ${VOXT_TRAY_TIP_CHARS} 个字符。点一下写入整段文字。两种分开的写入输入各显示一个结果：写成功弹「已复制」，写失败弹「无法复制」；两条不按先后演。`,
  }, {
    en: 'Settings → Audio keeps an ordered preference list; the menu Microphone submenu lists the devices the helper read last, in that read order, and checks the one a recording would use. Clicking a device moves its check to that row without reordering the submenu, and moves it to the front of the Settings preference list, adding it if it was not there. With no devices, the submenu has one disabled row, No microphone available.',
    zh: '设置 → 音频里有一份有序的首选项列表；菜单的「麦克风」子菜单按 helper 上次读到的顺序列出设备，勾出这次录音会用的那个。点一个设备只把勾移到那一行，子菜单顺序不动；设置里的首选项列表把它移到最前，不在列表里就加进去。没有设备时，子菜单只有一行灰掉的「没有可用的麦克风」。',
  }, {
    en: 'A window with a red close button sits beside two settings, Show in the menu bar and Keep running when the window closes, both on by default. Closing while Keep running is on hides the window; the menu bar icon stays, and the menu item Open Voxt calls showMainWindow to show it again. The Dock icon calls reopenWindow when the app is activated. Turning Keep running off makes the close quit the app instead, and no menu item keeps it alive. With the menu bar icon off, the Dock menu still lists the app\'s sessions and cards to reopen, not the tray actions.',
    zh: '一个带红色关闭按钮的窗口旁边有两个设置：「在菜单栏显示」和「关窗后继续运行」，默认都开着。继续运行开着时，关窗只是隐藏；菜单栏图标还在，菜单项「打开 Voxt」调用 showMainWindow 把窗口显示出来。点 Dock 图标时，应用被激活会调用 reopenWindow。把继续运行关掉，关窗就退出应用，没有任何菜单项能把它留住。菜单栏图标关掉时，Dock 菜单仍然列出应用里的会话和可重开的卡片，不是这里的菜单操作。',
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
  const H = $derived((phone ? [760, 740, 700, 780] : [560, 560, 540, 560])[step]);

  const PHASE_COUNTS = [4, 5, 4, 5];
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
  const demoLabel = $derived(trayLabel(t(VOXT_TRAY_DEMO_LABEL, '打给 Priya 谈周四的计划')));
  const demoFull = $derived(t(VOXT_TRAY_DEMO_LABEL, '打给 Priya 谈周四的计划'));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE ICON IN THE MENU BAR', '菜单栏里的图标')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('Idle and Recording · two PNGs', 'Idle 和 Recording · 两张 PNG')}</text>

        {#if phone}
          <rect x="15" y="64" width="270" height="40" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="89" class="detail muted">{t('Thu 9:41', '周四 9:41')}</text>
          <ellipse cx="248" cy="78" rx="5" ry="8" fill="none" stroke="var(--fg)" stroke-width="1.8" />
          <line x1="248" y1="86" x2="248" y2="92" stroke="var(--fg)" stroke-width="1.8" />
          <line x1="243" y1="92" x2="253" y2="92" stroke="var(--fg)" stroke-width="1.8" />
          {#if phase >= 1}<circle cx="254" cy="72" r="3.5" fill="var(--accent)" />{/if}

          <rect x="15" y="120" width="270" height="96" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="144" class="label">{t('AT REST', '静息')}</text>
          <ellipse cx="150" cy="168" rx="8" ry="13" fill="none" stroke="var(--fg)" stroke-width="2" />
          <line x1="150" y1="181" x2="150" y2="189" stroke="var(--fg)" stroke-width="2" />
          <line x1="142" y1="189" x2="158" y2="189" stroke="var(--fg)" stroke-width="2" />
          <text x="220" y="174" text-anchor="middle" class="detail">{t('Idle', 'Idle')}</text>

          <rect x="15" y="228" width="270" height="96" rx="10" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="252" class="label">{t('RECORDING', '录音中')}</text>
          <ellipse cx="150" cy="276" rx="8" ry="13" fill="none" stroke="var(--fg)" stroke-width="2" />
          <line x1="150" y1="289" x2="150" y2="297" stroke="var(--fg)" stroke-width="2" />
          <line x1="142" y1="297" x2="158" y2="297" stroke="var(--fg)" stroke-width="2" />
          {#if phase >= 1}<circle cx="159" cy="267" r="4" fill="var(--accent)" />{/if}
          <text x="220" y="282" text-anchor="middle" class="detail">{t('Recording', 'Recording')}</text>

          <rect x="15" y="336" width="270" height="96" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="360" class="label">{t('IN A MEETING', '开会中')}</text>
          <ellipse cx="150" cy="384" rx="8" ry="13" fill="none" stroke="var(--fg)" stroke-width="2" />
          <line x1="150" y1="397" x2="150" y2="405" stroke="var(--fg)" stroke-width="2" />
          <line x1="142" y1="405" x2="158" y2="405" stroke="var(--fg)" stroke-width="2" />
          {#if phase >= 2}<circle cx="159" cy="375" r="4" fill="var(--accent)" />{/if}
          <text x="220" y="390" text-anchor="middle" class="detail">{t('Recording', 'Recording')}</text>

          <rect x="15" y="456" width="270" height="240" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="480" class="label">{t('THE MENU', '菜单')}</text>
          <text x="28" y="506" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--fg)'}>{phase === 1 ? t('Stop transcribing', '停止转录') : t('Start transcribing', '开始转录')}</text>
          <text x="28" y="532" class="detail">{t('Paste the last result', '粘贴最近结果')}</text>
          <text x="28" y="558" class="detail">{t('Microphone  ›', '麦克风  ›')}</text>
          <text x="28" y="584" class="detail">{t('Open Voxt', '打开 Voxt')}</text>
          <text x="28" y="610" class="detail">{t('Settings…', '设置…')}</text>
          <text x="28" y="636" class="detail">{t('Quit Voxt', '退出 Voxt')}</text>
          {#if phase >= 3}<text x="28" y="672" class="detail">{t('dot: session or meeting', '圆点：会话或会议')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`two ${VOXT_TRAY_ICON_PX} px PNGs · shown ${VOXT_TRAY_ICON_PT} pt`, `两张 ${VOXT_TRAY_ICON_PX} 像素 PNG · 显示成 ${VOXT_TRAY_ICON_PT} pt`)}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="60" y="82" width="600" height="44" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="78" y="110" class="detail muted">{t('Thu 9:41', '周四 9:41')}</text>
          <ellipse cx="612" cy="98" rx="6" ry="10" fill="none" stroke="var(--fg)" stroke-width="2" />
          <line x1="612" y1="108" x2="612" y2="116" stroke="var(--fg)" stroke-width="2" />
          <line x1="605" y1="116" x2="619" y2="116" stroke="var(--fg)" stroke-width="2" />
          {#if phase >= 1}<circle cx="622" cy="89" r="4.5" fill="var(--accent)" />{/if}
          <text x="600" y="148" text-anchor="end" class="detail muted">{t('the menu bar, top right of the screen', '菜单栏，屏幕右上角')}</text>

          <rect x="40" y="172" width="200" height="150" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="56" y="196" class="label">{t('AT REST', '静息')}</text>
          <ellipse cx="140" cy="242" rx="10" ry="16" fill="none" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="140" y1="258" x2="140" y2="268" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="131" y1="268" x2="149" y2="268" stroke="var(--fg)" stroke-width="2.2" />
          <text x="140" y="300" text-anchor="middle" class="detail">{t('Idle · no dot', 'Idle · 没圆点')}</text>

          <rect x="260" y="172" width="200" height="150" rx="10" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="276" y="196" class="label">{t('RECORDING', '录音中')}</text>
          <ellipse cx="360" cy="242" rx="10" ry="16" fill="none" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="360" y1="258" x2="360" y2="268" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="351" y1="268" x2="369" y2="268" stroke="var(--fg)" stroke-width="2.2" />
          {#if phase >= 1}<circle cx="372" cy="228" r="5" fill="var(--accent)" />{/if}
          <text x="360" y="300" text-anchor="middle" class="detail">{t('Recording · dot', 'Recording · 圆点')}</text>

          <rect x="480" y="172" width="200" height="150" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="496" y="196" class="label">{t('IN A MEETING', '开会中')}</text>
          <ellipse cx="580" cy="242" rx="10" ry="16" fill="none" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="580" y1="258" x2="580" y2="268" stroke="var(--fg)" stroke-width="2.2" />
          <line x1="571" y1="268" x2="589" y2="268" stroke="var(--fg)" stroke-width="2.2" />
          {#if phase >= 2}<circle cx="592" cy="228" r="5" fill="var(--accent)" />{/if}
          <text x="580" y="300" text-anchor="middle" class="detail">{t('Recording · dot', 'Recording · 圆点')}</text>

          <rect x="60" y="342" width="600" height="190" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="78" y="366" class="label">{t('THE MENU', '菜单')}</text>
          <text x="78" y="392" class="detail" fill={phase === 1 ? 'var(--accent)' : 'var(--fg)'}>{phase === 1 ? t('Stop transcribing', '停止转录') : t('Start transcribing', '开始转录')}</text>
          <text x="320" y="392" class="detail">{t('Paste the last result', '粘贴最近结果')}</text>
          <text x="520" y="392" class="detail">{t('Microphone  ›', '麦克风  ›')}</text>
          <text x="78" y="418" class="detail">{t('Open Voxt', '打开 Voxt')}</text>
          <text x="320" y="418" class="detail">{t('Settings…', '设置…')}</text>
          <text x="520" y="418" class="detail">{t('Quit Voxt', '退出 Voxt')}</text>
          {#if phase >= 3}<text x="78" y="456" class="detail">{t('the dot asks session OR meeting; this label asks only the session', '圆点问的是「会话或会议」；这一项只问会话')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`Source: tray.go:69-77, 176-179, 200-203; trayicon.go:32-38 · two ${VOXT_TRAY_ICON_PX} px PNGs shown ${VOXT_TRAY_ICON_PT} pt tall`, `出处：tray.go:69-77、176-179、200-203；trayicon.go:32-38 · 两张 ${VOXT_TRAY_ICON_PX} 像素 PNG 显示成 ${VOXT_TRAY_ICON_PT} pt 高`)}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE LAST THREE RESULTS', '最近三条结果')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('only finished, delivered ones', '只要完成并且交付了的')}</text>

        {#if phone}
          <rect x="15" y="64" width="270" height="190" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="88" class="label">{t('HISTORY', '历史')}</text>
          <text x="28" y="116" class="detail">{t('1  ', '1  ')}{demoFull}</text>
          <text x="28" y="142" class="detail">{t('2  Thursday plan', '2  周四的计划')}</text>
          <text x="28" y="168" class="detail">{t('3  ship it', '3  发出去')}</text>
          <text x="28" y="194" class="detail muted">{t('4  failed · no text', '4  失败 · 没文字')}</text>
          {#if phase >= 1}<text x="28" y="224" class="detail">{t('the failed one is left out', '失败那条不列')}</text>{/if}

          <rect x="15" y="268" width="270" height="280" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="292" class="label">{t('RECENT RESULTS', '最近结果')}</text>
          {#if phase >= 1}
            <text x="28" y="322" class="detail muted">{t('Copy: ', '复制：')}{demoLabel}</text>
            <text x="28" y="348" class="detail muted">{t('Copy: Thursday plan', '复制：周四的计划')}</text>
            <text x="28" y="374" class="detail muted">{t('Copy: ship it', '复制：发出去')}</text>
          {/if}
          {#if phase >= 2}<text x="28" y="406" class="detail">{t(`cut at ${VOXT_TRAY_LABEL_WIDTH} units · ≈13 汉字`, `截到 ${VOXT_TRAY_LABEL_WIDTH} 单位 · 约 13 汉字`)}</text>{/if}
          {#if phase >= 2}<text x="28" y="424" class="detail">{t('tooltip: the whole text ≤400', 'tooltip：整段文字 ≤400')}</text>{/if}
          {#if phase >= 3 && phase < 4}<text x="28" y="446" class="detail">{t('click the first row', '点第一行')}</text>{/if}
          {#if phase >= 4}
            <text x="28" y="446" class="label">{t('TWO WRITE INPUTS', '两个写入输入')}</text>
            <rect x="28" y="458" width="244" height="30" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="478" text-anchor="middle" class="detail">{t('WRITE OK → Copied', '写成功 → 已复制')}</text>
            <rect x="28" y="496" width="244" height="30" rx="8" fill="var(--bg)" stroke="var(--eos)" />
            <text x="150" y="516" text-anchor="middle" class="detail">{t('WRITE FAILS → Could not copy', '写失败 → 无法复制')}</text>
            <text x="28" y="540" class="detail muted">{t('separate inputs, not one after another', '两条分开的输入，不按先后')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:46-47; format.go:121-153.', '出处：tray.go:46-47；format.go:121-153。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="50" y="84" width="300" height="290" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="68" y="110" class="label">{t('HISTORY', '历史')}</text>
          <line x1="68" y1="126" x2="332" y2="126" stroke="var(--line)" />
          <text x="68" y="154" class="detail">{t('done · ', '完成 · ')}{demoFull}</text>
          <text x="68" y="184" class="detail">{t('done · Thursday plan', '完成 · 周四的计划')}</text>
          <text x="68" y="214" class="detail">{t('done · ship it', '完成 · 发出去')}</text>
          <text x="68" y="244" class="detail muted">{t('failed · no text', '失败 · 没文字')}</text>
          {#if phase >= 1}<text x="68" y="286" class="detail">{t('the failed one is left out', '失败那条不列出来')}</text>{/if}
          <text x="68" y="320" class="detail muted">{t('only done, with a result', '只取完成、有结果的')}</text>

          <rect x="380" y="84" width="290" height="290" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="398" y="110" class="label">{t('RECENT RESULTS', '最近结果')}</text>
          <line x1="398" y1="126" x2="652" y2="126" stroke="var(--line)" />
          {#if phase >= 1}
            <text x="398" y="154" class="detail muted">{t('Copy: ', '复制：')}{demoLabel}</text>
            <text x="398" y="184" class="detail muted">{t('Copy: Thursday plan', '复制：周四的计划')}</text>
            <text x="398" y="214" class="detail muted">{t('Copy: ship it', '复制：发出去')}</text>
          {/if}
          {#if phase >= 2}<text x="398" y="258" class="detail">{t(`cut at ${VOXT_TRAY_LABEL_WIDTH} display units`, `截到 ${VOXT_TRAY_LABEL_WIDTH} 个显示单位`)}</text>{/if}
          {#if phase >= 2}<text x="398" y="282" class="detail">{t('a Han character counts 2, others 1', '汉字算 2，其他算 1')}</text>{/if}
          {#if phase >= 2}<text x="398" y="306" class="detail">{t('tooltip: the whole text, ≤400', 'tooltip：整段文字，≤400')}</text>{/if}
          {#if phase >= 2}<text x="398" y="330" class="detail">{t('click copies the whole text', '点一下复制整段')}</text>{/if}

          {#if phase >= 3}<text x="398" y="356" class="detail">{t('click the first row', '点第一行')}</text>{/if}
          {#if phase >= 4}
            <text x="398" y="384" class="label">{t('TWO WRITE INPUTS', '两个写入输入')}</text>
            <rect x="398" y="394" width="270" height="30" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="533" y="414" text-anchor="middle" class="detail">{t('WRITE OK → Copied', '写成功 → 已复制')}</text>
            <rect x="398" y="432" width="270" height="30" rx="8" fill="var(--bg)" stroke="var(--eos)" />
            <text x="533" y="452" text-anchor="middle" class="detail">{t('WRITE FAILS → Could not copy', '写失败 → 无法复制')}</text>
            <text x="398" y="486" class="detail muted">{t('separate inputs, not one after another', '两条分开的输入，不按先后')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:46-47, 121, 132-133, 250-253, 284-296; format.go:121-153.', '出处：tray.go:46-47、121、132-133、250-253、284-296；format.go:121-153。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE MICROPHONE SUBMENU', '麦克风子菜单')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the check moves; the menu order stays', '勾会动；菜单顺序不动')}</text>

        {#if phone}
          <rect x="15" y="64" width="270" height="200" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="88" class="label">{t('SETTINGS → AUDIO', '设置 → 音频')}</text>
          <text x="28" y="118" class="detail">{phase >= 2 ? t('1  AirPods Pro', '1  AirPods Pro') : t('1  MacBook Pro Mic', '1  MacBook Pro 麦克风')}</text>
          <text x="28" y="144" class="detail">{phase >= 2 ? t('2  MacBook Pro Mic', '2  MacBook Pro 麦克风') : t('2  AirPods Pro', '2  AirPods Pro')}</text>
          <text x="28" y="170" class="detail">{t('3  Studio Display', '3  Studio Display')}</text>
          {#if phase >= 2}<text x="28" y="204" class="detail">{t('preference list reordered', '首选项列表重排')}</text>{/if}

          <rect x="15" y="278" width="270" height="230" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="302" class="label">{t('MICROPHONE  ›', '麦克风  ›')}</text>
          <text x="28" y="336" class="detail" fill={phase >= 2 ? 'var(--fg)' : 'var(--accent)'}>{phase >= 2 ? '○ MacBook Pro Mic' : '● MacBook Pro Mic'}</text>
          <text x="28" y="362" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 2 ? '● AirPods Pro' : '○ AirPods Pro'}</text>
          <text x="28" y="388" class="detail">○ Studio Display</text>
          {#if phase >= 1 && phase < 2}<text x="28" y="420" class="detail">{t('click AirPods Pro', '点 AirPods Pro')}</text>{/if}
          {#if phase >= 2}<text x="28" y="420" class="detail muted">{t('submenu order unchanged', '子菜单顺序不变')}</text>{/if}
          {#if phase >= 3}<text x="28" y="480" class="detail muted">{t('no devices → one disabled row', '没设备 → 只有一行灰的')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:226, 267-279; tray_test.go:171-186.', '出处：tray.go:226、267-279；tray_test.go:171-186。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          <rect x="50" y="84" width="300" height="340" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="68" y="110" class="label">{t('SETTINGS → AUDIO', '设置 → 音频')}</text>
          <line x1="68" y1="126" x2="332" y2="126" stroke="var(--line)" />
          <text x="68" y="156" class="detail">{phase >= 2 ? t('1  AirPods Pro', '1  AirPods Pro') : t('1  MacBook Pro Microphone', '1  MacBook Pro 麦克风')}</text>
          <text x="68" y="186" class="detail">{phase >= 2 ? t('2  MacBook Pro Microphone', '2  MacBook Pro 麦克风') : t('2  AirPods Pro', '2  AirPods Pro')}</text>
          <text x="68" y="216" class="detail">{t('3  Studio Display', '3  Studio Display')}</text>
          {#if phase >= 2}<text x="68" y="262" class="detail">{t('the preference list is reordered', '首选项列表重排')}</text>{/if}

          <rect x="380" y="84" width="290" height="340" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="398" y="110" class="label">{t('MICROPHONE  ›', '麦克风  ›')}</text>
          <line x1="398" y1="126" x2="652" y2="126" stroke="var(--line)" />
          <text x="398" y="160" class="detail" fill={phase >= 2 ? 'var(--fg)' : 'var(--accent)'}>{phase >= 2 ? '○ MacBook Pro Microphone' : '● MacBook Pro Microphone'}</text>
          <text x="398" y="190" class="detail" fill={phase >= 2 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 2 ? '● AirPods Pro' : '○ AirPods Pro'}</text>
          <text x="398" y="220" class="detail">○ Studio Display</text>
          {#if phase >= 1 && phase < 2}<text x="398" y="268" class="detail">{t('click AirPods Pro', '点 AirPods Pro')}</text>{/if}
          {#if phase >= 2}<text x="398" y="268" class="detail muted">{t('only the check moves here', '这里只移动勾')}</text>{/if}
          {#if phase >= 3}<text x="398" y="300" class="detail muted">{t('no devices → one disabled row', '没设备 → 只有一行灰的')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:226, 267-279; settings_audio_controller.go:130-135; tray_test.go:171-186.', '出处：tray.go:226、267-279；settings_audio_controller.go:130-135；tray_test.go:171-186。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {/if}
      {:else}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('CLOSING THE WINDOW', '关掉窗口')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('hide, or quit', '隐藏，还是退出')}</text>

        {#if phone}
          {#if phase < 2 || phase >= 3}
            <rect x="15" y="64" width="270" height="160" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="35" cy="84" r="5" fill="var(--eos)" />
            <text x="48" y="89" class="detail">{t('Voxt window', 'Voxt 窗口')}</text>
            <text x="28" y="116" class="detail">{t('☑ Show in the menu bar', '☑ 在菜单栏显示')}</text>
            <text x="28" y="142" class="detail">{t('☑ Keep running', '☑ 关窗后继续运行')}</text>
            <text x="28" y="168" class="detail">{t('both on by default', '两个默认都开')}</text>
            {#if phase >= 1}<text x="28" y="198" class="detail">{t('click the close button', '点关闭按钮')}</text>{/if}
          {:else}
            <rect x="15" y="64" width="270" height="160" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 4" />
            <text x="150" y="132" text-anchor="middle" class="detail">{t('window hidden', '窗口藏起来')}</text>
            <text x="150" y="158" text-anchor="middle" class="detail muted">{t('the app is still running', '应用还在跑')}</text>
          {/if}

          <rect x="15" y="240" width="270" height="110" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="264" class="label">{t('CLOSE', '关闭')}</text>
          {#if phase >= 2}<text x="28" y="292" class="detail">{t('the icon stays, app runs', '图标还在，应用继续跑')}</text>{/if}
          {#if phase >= 2}<text x="28" y="318" class="detail">{t('shortcuts keep working', '快捷键还能用')}</text>{/if}

          <rect x="15" y="366" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="390" class="label">{t('OPEN VOXT', '打开 VOXT')}</text>
          {#if phase >= 3}<text x="28" y="420" class="detail">{t('the window shows again', '窗口又显示出来')}</text>{/if}
          {#if phase >= 4}<text x="28" y="450" class="detail muted">{t('menu off → Dock menu', '菜单栏关 → Dock 菜单')}</text>{/if}

          {#if phase >= 4}
            <rect x="15" y="502" width="270" height="180" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="28" y="526" class="label">{t('KEEP RUNNING OFF', '关掉继续运行')}</text>
            <text x="28" y="554" class="detail">{t('☐ Keep running', '☐ 关窗后继续运行')}</text>
            <text x="28" y="580" class="detail">{t('close → the app quits', '关窗 → 应用退出')}</text>
            <text x="28" y="606" class="detail">{t('no icon, no menu item', '没有图标，也没有菜单项')}</text>
            <text x="28" y="632" class="detail muted">{t('showMainWindow is never reached', '走不到 showMainWindow')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:337-359; settings.md:90-92.', '出处：tray.go:337-359；settings.md:90-92。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {:else}
          {#if phase < 2 || phase >= 3}
            <rect x="40" y="80" width="320" height="220" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="60" cy="100" r="6" fill="var(--eos)" />
            <text x="76" y="105" class="detail">{t('Voxt window', 'Voxt 窗口')}</text>
            <line x1="60" y1="120" x2="340" y2="120" stroke="var(--line)" />
            <text x="60" y="148" class="detail">{t('Settings → General', '设置 → 通用')}</text>
            <text x="60" y="178" class="detail">{t('☑ Show in the menu bar', '☑ 在菜单栏显示')}</text>
            <text x="60" y="208" class="detail">{t('☑ Keep running when the window closes', '☑ 关窗后继续运行')}</text>
            <text x="60" y="240" class="detail muted">{t('both on by default', '两个默认都开着')}</text>
            {#if phase >= 1 && phase < 2}<text x="60" y="272" class="detail">{t('click the close button', '点关闭按钮')}</text>{/if}
          {:else}
            <rect x="40" y="80" width="320" height="220" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 4" />
            <text x="200" y="178" text-anchor="middle" class="detail">{t('window hidden', '窗口藏起来')}</text>
            <text x="200" y="204" text-anchor="middle" class="detail muted">{t('the app is still running', '应用还在跑')}</text>
          {/if}

          <rect x="380" y="80" width="300" height="220" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="398" y="106" class="label">{t('CLOSE  ×', '关闭  ×')}</text>
          {#if phase >= 2 && phase < 3}<text x="398" y="142" class="detail">{t('the window hides', '窗口收起来')}</text>{/if}
          {#if phase >= 2 && phase < 3}<text x="398" y="168" class="detail">{t('the app runs in the menu bar', '应用留在菜单栏继续跑')}</text>{/if}
          {#if phase >= 3}<text x="398" y="142" class="detail">{t('Open Voxt shows the window', '点「打开 Voxt」显示窗口')}</text>{/if}
          {#if phase >= 3}<text x="398" y="168" class="detail">{t('showMainWindow, not a new app', '调用 showMainWindow，没有新开应用')}</text>{/if}
          {#if phase >= 2}<text x="398" y="206" class="detail">{t('shortcuts keep working', '快捷键还能用')}</text>{/if}

          <rect x="40" y="314" width="640" height="64" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <ellipse cx="70" cy="346" rx="6" ry="10" fill="none" stroke="var(--fg)" stroke-width="2" />
          <line x1="70" y1="356" x2="70" y2="364" stroke="var(--fg)" stroke-width="2" />
          <line x1="63" y1="364" x2="77" y2="364" stroke="var(--fg)" stroke-width="2" />

          <text x="104" y="342" class="detail">{t('the menu bar icon stays', '菜单栏图标还在')}</text>
          <text x="104" y="368" class="detail" fill={phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{t('Open Voxt  ›', '打开 Voxt  ›')}</text>
          {#if phase >= 3}<text x="400" y="368" class="detail muted">{t('click to show the window again', '点一下窗口就回来')}</text>{/if}

          {#if phase >= 4}
            <rect x="40" y="392" width="640" height="140" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="60" y="416" class="label">{t('KEEP RUNNING OFF · A SEPARATE INPUT', '关掉继续运行 · 另一个输入')}</text>
            <text x="60" y="444" class="detail">{t('☐ Keep running when the window closes', '☐ 关窗后继续运行')}</text>
            <text x="60" y="470" class="detail">{t('close → the app quits', '关窗 → 应用退出')}</text>
            <text x="60" y="496" class="detail">{t('no icon, and Open Voxt is never reached', '没有图标，也走不到「打开 Voxt」')}</text>
            <text x="60" y="522" class="detail muted">{t('windowClosing checks only the setting, the quit flag and the tray', 'windowClosing 只看设置、退出标志和托盘')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: tray.go:55-60, 296-304, 337-359; settings.md:90-92 (both defaults are true).', '出处：tray.go:55-60、296-304、337-359；settings.md:90-92（两个默认都是开）。')}</text>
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
