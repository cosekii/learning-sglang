<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_BROWSER_MAX_NODES,
    VOXT_BROWSER_RETRY_MS,
    VOXT_BROWSER_ELEMENT_TIMEOUT_MS,
    VOXT_BROWSER_DETECT_READ_MS,
    VOXT_BROWSER_TAB_AGAIN_SEC,
    VOXT_BROWSER_TAB_SECOND_SEC,
    VOXT_BROWSER_TAB_STEADY_SEC,
    VOXT_BROWSER_DEMO_HOST,
    VOXT_BROWSER_COST_CPU_OFF_PCT,
    VOXT_BROWSER_COST_CPU_ON_PCT,
    VOXT_BROWSER_COST_MEM_OFF_MIB,
    VOXT_BROWSER_COST_MEM_ON_MIB,
    VOXT_BROWSER_COST_FRAME_MS,
    VOXT_BROWSER_TREE_BUILD_OBSERVED_MS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: "A browser's address tells Voxt whether a tab is a meeting page. Chrome hides it in a page tree it builds only when asked.",
    captionZh: '浏览器地址能说明这个标签是不是会议网页。Chrome 把它藏在「问了才建」的页面树里。',
  }, {
    caption: 'A browser coming to the front gets one ask to build its page tree. Chrome rejects the first name, so the helper asks with a second.',
    captionZh: '浏览器切到前台时，请它建一次页面树。Chrome 不认第一个名字，换第二个名字再问。',
  }, {
    caption: 'To read the address, the helper tries three places in order. If all miss, it asks again, waits, and reads once more.',
    captionZh: '读地址时，helper 按顺序找三个地方。都没找到，就再请它建一次树，等一小会儿，再读一次。',
  }, {
    caption: `While recording, an unreadable or non-meeting tab re-reads at ${VOXT_BROWSER_TAB_AGAIN_SEC} s, ${VOXT_BROWSER_TAB_SECOND_SEC} s, ${VOXT_BROWSER_TAB_STEADY_SEC} s. Coming back reads at once; leaving restores the switch only if it was off.`,
    captionZh: '录音时，读不到或非会议页就按 1、2、5 秒重读。切回前台马上读；离开名单只在之前关着时才恢复开关。',
  }];
  const ariaLabels = [{
    en: "The picture builds a browser window whose address bar fills with meet.google.com and a page whose tree is marked a map, built when asked. A card on the right says app rules compare host and path, while the meeting check compares the host alone; the address is not kept and never sent to a model. A cost panel compares the browser with the tree off and then on with URL retries: CPU on one core goes from 71 to 79 percent and memory from 1,592 to 1,599 mebibytes, while 19 of 20 frames are at or under 17.5 milliseconds; CPU and memory are the middle of three runs.",
    zh: '画面形成一个浏览器窗口：地址栏填上 meet.google.com，页面上标出树在被要求前是藏着的。右边一张卡片说应用规则比较域名和路径，会议检查只比域名；地址不留下来，也从不发给模型。下面一张代价表对照树关着和开着（开着时同时有地址重试）：一个核心的 CPU 从 71% 到 79%，内存从 1,592 到 1,599 MiB，而 20 帧里有 19 帧不超过 17.5 毫秒。',
  }, {
    en: 'The picture builds in order: the switch is off with no page tree; the helper asks for AXManualAccessibility; Chrome rejects it; the helper asks for AXEnhancedUserInterface; the tree is on. A side note says Electron apps accept the first ask, Chromium browsers need the second, and the helper activates once and retries once per process.',
    zh: '画面按顺序形成：开关关着，没有页面树；helper 请求 AXManualAccessibility；Chrome 拒绝；helper 再请求 AXEnhancedUserInterface；树开了。旁边说明 Electron 应用接受第一种请求，Chromium 浏览器需要第二种，helper 每个进程切前台一次、重试一次。',
  }, {
    en: 'The picture lists three probes in order: the address on the focused page box (ax-focus), the focused window document (ax-document), and the first page box found breadth first up to 400 nodes (ax-weburl). For this tab all three miss; then the helper asks for the tree again, waits 150 milliseconds, and reads once more, marked retried.',
    zh: '画面按顺序列出三个探针：焦点所在页面框上的地址（ax-focus）、焦点窗口的文档（ax-document）、广度优先找到的第一个页面框，最多 400 个节点（ax-weburl）。这个标签三处都没找到；随后 helper 再请它建一次树，等 150 毫秒，再读一次，标上 retried。',
  }, {
    en: 'The picture shows a retry timeline while the browser records a tab that is unreadable or not a meeting page: one second, then two seconds, then every five seconds, on one cumulative scale of 0, 1, 3, 8 and 13 seconds. Bringing the browser back to the front jumps to a read at once and resets the spacing. A restore panel appears at the end and says that when the browser leaves the list, the enhanced attribute is set back to false only if it was read false before, and a crash cannot restore it. A closing line scopes the address: the meeting check compares the host only, app rules compare host and path, it is not kept and never sent to a model.',
    zh: '画面画出一条重试时间线：浏览器在录音、标签读不到或不是会议网页时，先 1 秒、再 2 秒、之后每 5 秒读一次。把浏览器切回前台会马上读，并把间隔清零。恢复面板在最后出现：浏览器离开名单时，只有之前读到它是关的，才把增强开关设回 false；helper 崩溃则收不回来。收尾一行把地址说清楚：会议检查只比域名，应用规则比较域名和路径，不留、不发送。',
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
  const H = $derived((phone ? [900, 780, 760, 800] : [560, 520, 520, 540])[step]);

  const PHASE_COUNTS = [5, 5, 5, 5];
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

  const probes = [
    { n: '1', en: 'focus page box · its AXURL', zh: '焦点页面框 · 它的 AXURL', via: 'ax-focus' },
    { n: '2', en: 'window document · AXDocument', zh: '窗口文档 · AXDocument', via: 'ax-document' },
    { n: '3', en: `first page box · ≤ ${VOXT_BROWSER_MAX_NODES} nodes`, zh: `第一个页面框 · ≤ ${VOXT_BROWSER_MAX_NODES} 个节点`, via: 'ax-weburl' },
  ];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE ADDRESS BEHIND THE TAB', '标签背后的地址')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('two readers · app rules, meetings', '两个读者 · 应用规则、会议')}</text>
        {#if !phone}
          <rect x="20" y="84" width="340" height="240" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="110" class="label">{t('BROWSER', '浏览器')}</text>
          <rect x="36" y="124" width="308" height="34" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="50" y="146" class="mono">{phase >= 1 ? VOXT_BROWSER_DEMO_HOST : '—'}</text>
          <rect x="36" y="172" width="308" height="120" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="50" y="196" class="detail">{t('the page you are on', '你正打开的网页')}</text>
          {#if phase >= 2}
            <text x="50" y="224" class="detail accentText">{t('page tree: a map, built when asked', '页面树：一张地图，问了才建')}</text>
            <text x="50" y="248" class="detail muted">{t(`may take about ${VOXT_BROWSER_TREE_BUILD_OBSERVED_MS / 1000} s after asking`, `被要求后大约 ${VOXT_BROWSER_TREE_BUILD_OBSERVED_MS / 1000} 秒才建好`)}</text>
          {:else}
            <text x="50" y="224" class="detail muted">—</text>
          {/if}

          <rect x="380" y="84" width="320" height="240" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="396" y="110" class="label">{t('WHY READ IT', '为什么读它')}</text>
          <text x="396" y="140" class="detail">{t('app rules: host + path', '应用规则：域名 + 路径')}</text>
          {#if phase >= 3}
            <text x="396" y="166" class="detail">{t('meeting check: host only', '会议检查：只比域名')}</text>
            <text x="396" y="192" class="detail">{t('not kept', '不存下来')}</text>
            <text x="396" y="218" class="detail">{t('never sent to a model', '从不发给模型')}</text>
            <text x="396" y="250" class="mono">{VOXT_BROWSER_DEMO_HOST}</text>
          {:else}
            <text x="396" y="166" class="detail muted">—</text>
          {/if}

          {#if phase >= 4}
            <rect x="20" y="344" width="680" height="170" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="36" y="368" class="label">{t('OFF vs ON + URL RETRIES · 10,000-row page', '关着 vs 开着+地址重试 · 一万行页面')}</text>
            <rect x="36" y="382" width="300" height="96" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="52" y="404" class="detail">{t('OFF', '关着')}</text>
            <text x="52" y="426" class="detail">{t(`CPU ${VOXT_BROWSER_COST_CPU_OFF_PCT}% of one core`, `CPU ${VOXT_BROWSER_COST_CPU_OFF_PCT}%，占一个核心`)}</text>
            <text x="52" y="448" class="detail">{t(`memory ${VOXT_BROWSER_COST_MEM_OFF_MIB.toLocaleString('en-US')} MiB · about 1.6 GB`, `内存 ${VOXT_BROWSER_COST_MEM_OFF_MIB.toLocaleString('en-US')} MiB · 约 1.6 GB`)}</text>
            <text x="52" y="470" class="detail muted">{t(`19 of 20 frames ≤ ${VOXT_BROWSER_COST_FRAME_MS} ms`, `20 帧里 19 帧 ≤ ${VOXT_BROWSER_COST_FRAME_MS} 毫秒`)}</text>
            <rect x="384" y="382" width="300" height="96" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="400" y="404" class="detail">{t('ON + URL RETRIES', '开着 + 地址重试')}</text>
            <text x="400" y="426" class="detail">{t(`CPU ${VOXT_BROWSER_COST_CPU_ON_PCT}% of one core`, `CPU ${VOXT_BROWSER_COST_CPU_ON_PCT}%，占一个核心`)}</text>
            <text x="400" y="448" class="detail">{t(`memory ${VOXT_BROWSER_COST_MEM_ON_MIB.toLocaleString('en-US')} MiB · about 1.6 GB`, `内存 ${VOXT_BROWSER_COST_MEM_ON_MIB.toLocaleString('en-US')} MiB · 约 1.6 GB`)}</text>
            <text x="400" y="470" class="detail muted">{t(`19 of 20 frames ≤ ${VOXT_BROWSER_COST_FRAME_MS} ms · unchanged`, `20 帧里 19 帧 ≤ ${VOXT_BROWSER_COST_FRAME_MS} 毫秒 · 不变`)}</text>
            <text x="36" y="500" class="detail muted">{t('the right column also reads the URL; the difference covers both', '右边一列还读了地址；差是两者一起')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Chrome 158 · 10,000 rows · middle of three runs · one core = 100%.', 'Chrome 158 · 一万行 · 三次里取中间那次 · 一个核心算 100%。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: docs/chrome-accessibility-validation.md.', '出处：docs/chrome-accessibility-validation.md。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="200" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="88" class="label">{t('BROWSER', '浏览器')}</text>
          <rect x="30" y="100" width="240" height="30" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="120" class="mono">{phase >= 1 ? VOXT_BROWSER_DEMO_HOST : '—'}</text>
          <text x="30" y="156" class="detail">{t('the page you are on', '你正打开的网页')}</text>
          {#if phase >= 2}
            <text x="30" y="184" class="detail accentText">{t('page tree: a map, built when asked', '页面树：一张地图，问了才建')}</text>
            <text x="30" y="208" class="detail muted">{t(`may take about ${VOXT_BROWSER_TREE_BUILD_OBSERVED_MS / 1000} s`, `大约 ${VOXT_BROWSER_TREE_BUILD_OBSERVED_MS / 1000} 秒才建好`)}</text>
          {:else}
            <text x="30" y="184" class="detail muted">—</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="276" width="270" height="150" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="30" y="300" class="label">{t('WHY READ IT', '为什么读它')}</text>
            <text x="30" y="326" class="detail">{t('app rules: host + path', '应用规则：域名 + 路径')}</text>
            <text x="30" y="350" class="detail">{t('meeting check: host only', '会议检查：只比域名')}</text>
            <text x="30" y="374" class="detail">{t('not kept · never sent to a model', '不存 · 从不发给模型')}</text>
            <text x="30" y="402" class="mono">{VOXT_BROWSER_DEMO_HOST}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="438" width="270" height="290" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="30" y="462" class="label">{t('OFF vs ON + URL RETRIES', '关着 vs 开着+地址重试')}</text>
            <text x="30" y="486" class="detail">{t('10,000-row page', '一万行页面')}</text>
            <text x="30" y="512" class="detail">{t('OFF', '关着')}</text>
            <text x="30" y="536" class="detail">{t(`CPU ${VOXT_BROWSER_COST_CPU_OFF_PCT}% of one core`, `CPU ${VOXT_BROWSER_COST_CPU_OFF_PCT}%，占一个核心`)}</text>
            <text x="30" y="560" class="detail">{t(`memory ${VOXT_BROWSER_COST_MEM_OFF_MIB.toLocaleString('en-US')} MiB · about 1.6 GB`, `内存 ${VOXT_BROWSER_COST_MEM_OFF_MIB.toLocaleString('en-US')} MiB · 约 1.6 GB`)}</text>
            <text x="30" y="588" class="detail accentText">{t('ON + URL RETRIES', '开着 + 地址重试')}</text>
            <text x="30" y="612" class="detail">{t(`CPU ${VOXT_BROWSER_COST_CPU_ON_PCT}% of one core`, `CPU ${VOXT_BROWSER_COST_CPU_ON_PCT}%，占一个核心`)}</text>
            <text x="30" y="636" class="detail">{t(`memory ${VOXT_BROWSER_COST_MEM_ON_MIB.toLocaleString('en-US')} MiB · about 1.6 GB`, `内存 ${VOXT_BROWSER_COST_MEM_ON_MIB.toLocaleString('en-US')} MiB · 约 1.6 GB`)}</text>
            <text x="30" y="660" class="detail muted">{t(`19 of 20 frames ≤ ${VOXT_BROWSER_COST_FRAME_MS} ms`, `20 帧里 19 帧 ≤ ${VOXT_BROWSER_COST_FRAME_MS} 毫秒`)}</text>
            <text x="30" y="684" class="detail muted">{t('middle of three runs · one core = 100%', '三次里取中间 · 一个核心算 100%')}</text>
            <text x="30" y="714" class="detail muted">{t('right column also reads the URL', '右边还读了地址')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Chrome 158 · 10,000 rows · middle of 3 · one core = 100%', 'Chrome 158 · 一万行 · 三次取中间 · 一个核心 100%')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: chrome-accessibility-validation.md', '出处：chrome-accessibility-validation.md')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ASK FOR THE PAGE TREE', '请它建页面树')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('activate once, retry once · per process', '切前台一次、重试一次 · 每进程')}</text>
        {#if !phone}
          <rect x="20" y="90" width="210" height="90" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="116" class="label">{t('SWITCH OFF', '开关关着')}</text>
          <text x="34" y="144" class="detail muted">{t('no page tree yet', '还没有页面树')}</text>
          <rect x="250" y="90" width="210" height="90" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="264" y="116" class="label">{t('ASK', '请求')}</text>
          <text x="264" y="144" class="mono">AXManualAccessibility</text>
          <rect x="480" y="90" width="220" height="90" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="494" y="116" class="label">{t('CHROME', 'CHROME')}</text>
          <text x="494" y="144" class="detail">{phase >= 2 ? t('rejects this one', '拒绝了这种请求') : t('—', '—')}</text>
          <rect x="250" y="230" width="210" height="90" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="264" y="256" class="label">{t('ASK AGAIN', '再请求一次')}</text>
          <text x="264" y="284" class="mono">AXEnhancedUserInterface</text>
          <rect x="480" y="230" width="220" height="90" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.2} />
          <text x="494" y="256" class="label">{t('TREE ON', '树建好了')}</text>
          <text x="494" y="284" class="detail">{phase >= 4 ? t('address can be read', '现在能读地址了') : t('—', '—')}</text>
          <rect x="20" y="230" width="210" height="160" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="256" class="label">{t('WHO NEEDS WHICH', '谁要哪一种')}</text>
          <text x="34" y="284" class="detail">{t('Electron apps: first ask', 'Electron 应用：第一种就行')}</text>
          <text x="34" y="310" class="detail">{t('Chromium/Chrome: second', 'Chromium/Chrome：要第二种')}</text>
          <text x="34" y="344" class="detail muted">{t('activate once, retry once', '切前台一次、重试一次')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('The switch is a hidden preference inside the browser, not a Voxt setting.', '这道开关是浏览器内部的隐藏偏好，不是 Voxt 的设置。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §4; FrontApps.swift:70-97; behavior.md §4.4.', '出处：helper-protocol.md §4；FrontApps.swift:70-97；behavior.md §4.4。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="80" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="88" class="label">{t('SWITCH OFF', '开关关着')}</text>
          <text x="30" y="112" class="detail muted">{t('no page tree yet', '还没有页面树')}</text>
          <rect x="15" y="156" width="270" height="80" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="30" y="180" class="label">{t('ASK', '请求')}</text>
          <text x="30" y="208" class="mono">AXManualAccessibility</text>
          <rect x="15" y="248" width="270" height="70" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="30" y="272" class="label">{t('CHROME', 'CHROME')}</text>
          <text x="30" y="296" class="detail">{phase >= 2 ? t('rejects this one', '拒绝了这种请求') : t('—', '—')}</text>
          <rect x="15" y="330" width="270" height="80" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="30" y="354" class="label">{t('ASK AGAIN', '再请求一次')}</text>
          <text x="30" y="382" class="mono">AXEnhancedUserInterface</text>
          <rect x="15" y="422" width="270" height="80" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.2} />
          <text x="30" y="446" class="label">{t('TREE ON', '树建好了')}</text>
          <text x="30" y="474" class="detail">{phase >= 4 ? t('address can be read', '现在能读地址了') : t('—', '—')}</text>
          <rect x="15" y="514" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="538" class="label">{t('WHO NEEDS WHICH', '谁要哪一种')}</text>
          <text x="30" y="564" class="detail">{t('Electron: first ask', 'Electron：第一种')}</text>
          <text x="30" y="588" class="detail">{t('Chromium/Chrome: second', 'Chromium/Chrome：第二种')}</text>
          <text x="30" y="618" class="detail muted">{t('activate once, retries once', '切前台一次、重试一次')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('The switch is inside the browser, not a Voxt setting.', '开关在浏览器里，不是 Voxt 设置。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §4; FrontApps.swift:70-97.', '出处：helper-protocol.md §4；FrontApps.swift:70-97。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('FIND THE ADDRESS', '找到地址')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('three places, then one retry', '先找三处，再重试一次')}</text>
        {#if !phone}
          {#each probes as p, i}
            {@const miss = phase >= i + 1}
            <rect x="20" y={95 + i * 78} width="680" height="64" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="44" cy={127 + i * 78} r="13" fill="var(--bg)" stroke="var(--muted)" />
            <text x="44" y={131 + i * 78} text-anchor="middle" class="detail">{p.n}</text>
            <text x="68" y={131 + i * 78} class="detail">{t(p.en, p.zh)}</text>
            <text x="560" y={131 + i * 78} class="mono">{p.via}</text>
            <rect x="628" y={113 + i * 78} width="60" height="28" rx="7" fill="var(--bg)" stroke={miss ? 'var(--eos)' : 'var(--line)'} />
            <text x="658" y={131 + i * 78} text-anchor="middle" class="verdict" class:accentText={!miss}>{miss ? t('miss', '没找到') : '…'}</text>
          {/each}
          {#if phase >= 4}
            <rect x="20" y="335" width="680" height="90" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="36" y="361" class="label">{t('NONE FOUND → ASK, WAIT, READ AGAIN', '三处都没有 → 再请求、等一等、再读')}</text>
            <text x="36" y="389" class="detail">{t(`set the attribute · wait ${VOXT_BROWSER_RETRY_MS} ms · read once more`, `设开关 · 等 ${VOXT_BROWSER_RETRY_MS} 毫秒 · 再读一次`)}</text>
            <text x="36" y="413" class="detail accentText">{t('result: retried · true', '结果：retried · true')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('AXWebArea = the box that holds a page; AXURL = the address on it; AXDocument = the window’s address.', 'AXWebArea = 装网页的那个框；AXURL = 框上的地址；AXDocument = 窗口的地址。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: Browser.swift:33,102-155; behavior.md §4.6.', '出处：Browser.swift:33,102-155；behavior.md §4.6。')}</text>
        {:else}
          {#each probes as p, i}
            {@const miss = phase >= i + 1}
            <rect x="15" y={64 + i * 96} width="270" height="82" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="36" cy={94 + i * 96} r="12" fill="var(--bg)" stroke="var(--muted)" />
            <text x="36" y={98 + i * 96} text-anchor="middle" class="detail">{p.n}</text>
            <text x="58" y={88 + i * 96} class="detail">{t(p.en, p.zh)}</text>
            <text x="58" y={112 + i * 96} class="mono">{p.via}</text>
            <text x="58" y={134 + i * 96} class="verdict" class:accentText={!miss}>{miss ? t('miss', '没找到') : '…'}</text>
          {/each}
          {#if phase >= 4}
            <rect x="15" y="356" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="30" y="382" class="label">{t('NONE → ASK, WAIT, READ', '都没 → 请求、等、再读')}</text>
            <text x="30" y="408" class="detail">{t(`wait ${VOXT_BROWSER_RETRY_MS} ms, read once more`, `等 ${VOXT_BROWSER_RETRY_MS} 毫秒，再读一次`)}</text>
            <text x="30" y="434" class="detail accentText">{t('retried · true', 'retried · true')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('AXWebArea = the page box; AXURL = its address.', 'AXWebArea = 装网页的框；AXURL = 框上的地址。')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: Browser.swift:33,102-155.', '出处：Browser.swift:33,102-155。')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('SPACE THE READS, SWITCH OFF', '拉开重试，再关掉')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t(`while it records · ${VOXT_BROWSER_TAB_AGAIN_SEC} s → ${VOXT_BROWSER_TAB_SECOND_SEC} s → ${VOXT_BROWSER_TAB_STEADY_SEC} s`, `录音时 · ${VOXT_BROWSER_TAB_AGAIN_SEC} 秒 → ${VOXT_BROWSER_TAB_SECOND_SEC} 秒 → ${VOXT_BROWSER_TAB_STEADY_SEC} 秒`)}</text>
        {#if !phone}
          <rect x="20" y="90" width="420" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="116" class="label">{t('RETRY SPACING · RECORDING, UNREADABLE OR NON-MEETING', '重试间隔 · 录音中、读不到或非会议页')}</text>
          <line x1="50" y1="200" x2="410" y2="200" stroke="var(--line)" stroke-width="2" />
          <line x1="50" y1="184" x2="50" y2="216" stroke="var(--muted)" stroke-width="2" />
          <line x1="78" y1="184" x2="78" y2="216" stroke="var(--muted)" stroke-width="2" />
          <line x1="133" y1="184" x2="133" y2="216" stroke="var(--muted)" stroke-width="2" />
          <line x1="272" y1="184" x2="272" y2="216" stroke="var(--muted)" stroke-width="2" />
          <line x1="410" y1="184" x2="410" y2="216" stroke="var(--muted)" stroke-width="2" />
          <text x="50" y="236" text-anchor="middle" class="detail muted">0 s</text>
          <text x="78" y="236" text-anchor="middle" class="detail muted">1 s</text>
          <text x="133" y="236" text-anchor="middle" class="detail muted">3 s</text>
          <text x="272" y="236" text-anchor="middle" class="detail muted">8 s</text>
          <text x="410" y="236" text-anchor="middle" class="detail muted">13 s</text>
          {#if phase >= 1}
            <line x1="78" y1="184" x2="78" y2="216" stroke="var(--accent)" stroke-width="3" />
            <text x="78" y="176" text-anchor="middle" class="detail accentText">+{VOXT_BROWSER_TAB_AGAIN_SEC} s</text>
          {/if}
          {#if phase >= 2}
            <line x1="133" y1="184" x2="133" y2="216" stroke="var(--accent)" stroke-width="3" />
            <text x="133" y="176" text-anchor="middle" class="detail accentText">+{VOXT_BROWSER_TAB_SECOND_SEC} s</text>
          {/if}
          {#if phase >= 3}
            <line x1="272" y1="184" x2="272" y2="216" stroke="var(--accent)" stroke-width="3" />
            <line x1="410" y1="184" x2="410" y2="216" stroke="var(--accent)" stroke-width="3" />
            <text x="272" y="176" text-anchor="middle" class="detail accentText">+{VOXT_BROWSER_TAB_STEADY_SEC} s</text>
            <text x="410" y="176" text-anchor="middle" class="detail accentText">+{VOXT_BROWSER_TAB_STEADY_SEC} s</text>
          {/if}
          {#if phase >= 4}
            <line x1="390" y1="146" x2="62" y2="146" stroke="var(--eos)" stroke-width="2" />
            <text x="226" y="138" text-anchor="middle" class="detail">{t('back to the front → read now, reset', '切回前台 → 马上读，清零')}</text>
          {/if}

          <rect x="460" y="90" width="240" height="190" rx="12" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="476" y="116" class="label">{t('WHEN IT LEAVES THE LIST', '离开名单时')}</text>
          {#if phase >= 4}
            <text x="476" y="146" class="detail">{t('set the switch back to false', '把开关设回 false')}</text>
            <text x="476" y="172" class="detail muted">{t('only if it was off before', '只在之前读到它是关的时')}</text>
            <text x="476" y="198" class="detail muted">{t('already on / unreadable: leave', '本来就开 / 读不到：不动')}</text>
            <text x="476" y="230" class="detail">{t('a crash cannot restore it', 'helper 崩溃就收不回')}</text>
            <text x="476" y="256" class="detail muted">{t('restoration is best effort', '恢复只能尽力而为')}</text>
          {/if}

          <text x={W / 2} y="312" text-anchor="middle" class="cut">{t('MEETING: HOST ONLY · APP RULES: HOST + PATH · NOT KEPT · NEVER SENT', '会议：只比域名 · 应用规则：域名+路径 · 不留 · 不发')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`Each element answers within ${VOXT_BROWSER_ELEMENT_TIMEOUT_MS / 1000} s; meeting detection reads with a ${VOXT_BROWSER_DETECT_READ_MS / 1000} s timeout.`, `每个元素 ${VOXT_BROWSER_ELEMENT_TIMEOUT_MS / 1000} 秒内应答；发现会议用 ${VOXT_BROWSER_DETECT_READ_MS / 1000} 秒超时。`)}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: meeting_detect.go:228-286; FrontApps.swift:100-113; helper-protocol.md §4.', '出处：meeting_detect.go:228-286；FrontApps.swift:100-113；helper-protocol.md §4。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="180" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="84" class="label">{t('RECORDING · UNREADABLE OR NOT A MEETING', '录音中 · 读不到或非会议页')}</text>
          <line x1="36" y1="152" x2="264" y2="152" stroke="var(--line)" stroke-width="2" />
          <line x1="36" y1="140" x2="36" y2="164" stroke="var(--muted)" stroke-width="2" />
          <line x1="54" y1="140" x2="54" y2="164" stroke="var(--muted)" stroke-width="2" />
          <line x1="89" y1="140" x2="89" y2="164" stroke="var(--muted)" stroke-width="2" />
          <line x1="176" y1="140" x2="176" y2="164" stroke="var(--muted)" stroke-width="2" />
          <line x1="264" y1="140" x2="264" y2="164" stroke="var(--muted)" stroke-width="2" />
          <text x="36" y="184" text-anchor="middle" class="detail muted">0 s</text>
          <text x="54" y="184" text-anchor="middle" class="detail muted">1 s</text>
          <text x="89" y="184" text-anchor="middle" class="detail muted">3 s</text>
          <text x="176" y="184" text-anchor="middle" class="detail muted">8 s</text>
          <text x="264" y="184" text-anchor="middle" class="detail muted">13 s</text>
          {#if phase >= 1}
            <line x1="54" y1="140" x2="54" y2="164" stroke="var(--accent)" stroke-width="3" />
            <text x="54" y="132" text-anchor="middle" class="detail accentText">+{VOXT_BROWSER_TAB_AGAIN_SEC} s</text>
          {/if}
          {#if phase >= 2}
            <line x1="89" y1="140" x2="89" y2="164" stroke="var(--accent)" stroke-width="3" />
            <text x="89" y="132" text-anchor="middle" class="detail accentText">+{VOXT_BROWSER_TAB_SECOND_SEC} s</text>
          {/if}
          {#if phase >= 3}
            <line x1="176" y1="140" x2="176" y2="164" stroke="var(--accent)" stroke-width="3" />
            <line x1="264" y1="140" x2="264" y2="164" stroke="var(--accent)" stroke-width="3" />
            <text x="176" y="132" text-anchor="middle" class="detail accentText">+{VOXT_BROWSER_TAB_STEADY_SEC} s</text>
            <text x="264" y="132" text-anchor="middle" class="detail accentText">+{VOXT_BROWSER_TAB_STEADY_SEC} s</text>
          {/if}
          {#if phase >= 4}
            <line x1="250" y1="106" x2="46" y2="106" stroke="var(--eos)" stroke-width="2" />
            <text x="150" y="98" text-anchor="middle" class="detail">{t('front → read now, reset', '前台 → 马上读，清零')}</text>
          {/if}
          <rect x="15" y="266" width="270" height="160" rx="12" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="30" y="290" class="label">{t('WHEN IT LEAVES THE LIST', '离开名单时')}</text>
          {#if phase >= 4}
            <text x="30" y="318" class="detail">{t('switch back to false', '开关设回 false')}</text>
            <text x="30" y="344" class="detail muted">{t('only if it was off before', '只在之前是关的时')}</text>
            <text x="30" y="370" class="detail muted">{t('already on: leave it', '本来就开：不动')}</text>
            <text x="30" y="400" class="detail">{t('a crash cannot restore', '崩溃就收不回')}</text>
          {/if}
          <text x={W / 2} y={H - 70} text-anchor="middle" class="cut">{t('meeting: host only · app rules: host + path', '会议只比域名 · 应用规则域名+路径')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('element reply ≤ 0.3 s; detect read 2 s', '元素应答 ≤ 0.3 秒；发现会议读 2 秒')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: meeting_detect.go:228-286.', '出处：meeting_detect.go:228-286。')}</text>
        {/if}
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
  .verdict { font-size: 11px; font-weight: 700; fill: var(--muted); }
  .accentText { fill: var(--accent); }
  .muted { fill: var(--muted); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .mono, .verdict, .footnote { font-size: 11px; }
  }
</style>
