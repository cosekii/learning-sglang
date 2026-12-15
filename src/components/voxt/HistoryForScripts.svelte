<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_HISTORY_SOCKET,
    VOXT_HISTORY_SCHEMA,
    VOXT_HISTORY_WRITE_TIMEOUT_S,
    VOXT_HISTORY_PAGE_SIZE,
    VOXT_HISTORY_KEEP_DAYS,
    VOXT_HISTORY_DEMO_ENTRIES,
    VOXT_HISTORY_DEMO_OLDEST,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'Off: no local pipe, and the command stops with exit 3. On: one pipe in your home folder, mode 0600, no network.',
    captionZh: '关着：没有本机管子，命令以 3 退出。开着：主文件夹里多一根管子，0600，不走网络。',
  }, {
    caption: 'The switch covers this command, not the data file. A non-sandboxed program running as you can read voxtnew.db directly; that is not logged.',
    captionZh: '开关只管这条命令，不管数据文件。以你身份运行的非沙盒程序能直接读 voxtnew.db，不留记录。',
  }, {
    caption: 'A range includes its start and stops before its end. export needs --day or --since; status needs neither.',
    captionZh: '范围算开始，不算结束。export 要给 --day 或 --since，status 不用。',
  }, {
    caption: 'Each finished entry becomes one JSON object, or a Markdown entry under its day. Failed or cancelled entries are not listed.',
    captionZh: '每条做完的记录变成一行 JSON，或当天 Markdown 里的一条。失败或取消的不列出。',
  }, {
    caption: 'The log has no dedicated history-text field. A script can write history text into the name it gives with --as.',
    captionZh: '记录里没有专门存原话的字段。脚本可以把原话写进它用 --as 起的名字里。',
  }];

  const ariaLabels = [{
    en: 'A switch in Settings, Privacy, "Let programs on this Mac read the history", is off at first: no socket exists, and Voxt history exits 3. Turning it on makes one Unix socket, history.sock, in the VoxtNew folder under Application Support, mode 0600, with no network port. The command then sends its request through that socket and receives the rows.',
    zh: '设置里隐私页的「让本机程序读历史」开关一开始是关的：没有小门，Voxt history 以 3 退出。打开后，Application Support 的 VoxtNew 文件夹里出现一根 Unix socket，叫 history.sock，权限 0600，没有网络端口。命令通过这根管子发请求，拿回记录。',
  }, {
    en: 'Two ways to reach the same history. The documented door is the switch plus the command and its socket: opt-in, each accepted export or status through it logged, exit 3 when off. The data file, voxtnew.db in the same VoxtNew folder, has no door: any non-sandboxed program running under your account can open it directly, with the switch on or off, and that read is not logged. Other macOS accounts cannot enter your home folder or the 0600 socket, and there is no network port. The switch is a visible door, not a security boundary.',
    zh: '同一个历史有两条路。有记录的门是开关加命令和它的 socket：要你打开，每次被接受的导出或 status 都记录，关着就以 3 退出。数据文件 voxtnew.db 就在同一个 VoxtNew 文件夹里，它没有门：以你账号运行的非沙盒程序，不管开关开不开，都能直接打开它，这种读不留记录。别的 macOS 账号进不了你的主文件夹，也连不上 0600 的 socket，而且没有网络端口。开关是一道看得见的门，不是一堵墙。',
  }, {
    en: 'A range is half-open: its start is included and its end is not. --day 2026-11-08 is the calendar day from 00:00 to the next 00:00, 23 or 25 hours long when the clocks change. --since 2026-11-01 --until 2026-11-08 covers November 1 through 7. Rows come oldest first. An export with no range refuses with exit 2; status needs no range. --kind keeps one feature. status prints schema, keep_history, keep_days, entries and oldest as one JSON line.',
    zh: '范围是半开的：开始算，结束不算。--day 2026-11-08 是那天 00:00 到第二天 00:00 的一个日历日，改钟时是 23 或 25 小时。--since 2026-11-01 --until 2026-11-08 覆盖 11 月 1 日到 7 日。记录从最老的开始。export 不给范围就以 2 退出；status 不用范围。--kind 只留一种功能。status 用一行 JSON 打印 schema、keep_history、keep_days、entries 和 oldest。',
  }, {
    en: 'The same finished entry in two shapes. JSONL writes one object a line: id, created_at, kind, text and heard always; app, instruction and target_lang when they exist; selection, and typed for a rewrite with an instruction, only when the selected-text setting is on. heard is empty on a rewrite that carried an instruction. Markdown writes a "## YYYY-MM-DD" section a day and "- HH:MM · App: text" a row. Neither format carries recordings, the URL host, error messages, rule names, model names or timings, and failed or cancelled entries are not listed.',
    zh: '同一条做完的记录有两种样子。JSONL 一行一个对象：id、created_at、kind、text、heard 一直有；app、instruction、target_lang 有时才有；selection 和带指令改写的 typed，只在「同时包含选中的文字」打开时才有。带指令的改写，heard 是空的。Markdown 一天一个「## YYYY-MM-DD」小节，一行「- HH:MM · App: text」。两种都不带录音、网址主机、错误消息、规则名、模型名和耗时；失败或取消的记录也不列。',
  }, {
    en: 'Each accepted export or status request becomes a log record: time, op, row count, the program name from the process tree and the name given with --as. The record has no dedicated history-text field, but its As name is free text, cleaned to one line of at most 64 runes, so the script can pass a history sentence like Send the report. as that name and it lands in the log and in the notice title. A name the log has not seen before adds a notice card to the sidebar notification centre; names are best effort and can be forged. The server answers one connection at a time, pages the store 500 entries at a time so a cleanup cannot make it skip one, and gives each reply line back to the command 30 seconds. The command opens no database and leaves Voxt windows alone.',
    zh: '每次被接受的 export 或 status 都变成一条记录：时间、操作、行数、从进程树读到的程序名，以及 --as 给的名字。记录里没有专门存原话的字段；可 As 那个名字是自由文字，只去掉控制字符、最多留 64 个字符，所以脚本可以把像「Send the report.」这样的原话当作名字递进来，写进记录和通知标题。记录里第一次见的名字会在侧边栏的通知中心加一张通知卡；名字只是尽力识别，可以伪造。服务器一次答一个连接，每页从数据库读 500 条，所以清理旧记录也不会让它漏掉一条；回给命令的每一行最多 30 秒。命令不打开数据库，也不动 Voxt 的窗口。',
  }];

  const demoRow = { id: '01JCC5Q7ZK3N8V2W4X6Y9A0B1D', created_at: '2026-11-08T14:37:00+08:00', kind: 'rewrite', app: 'Notes', text: 'Send the report.', heard: '', instruction: 'polite' };
  const demoJson = JSON.stringify(demoRow);
  const jsonLines = (json: string, max: number) => {
    const cuts: number[] = [];
    let inStr = false, esc = false;
    for (let i = 0; i < json.length; i++) {
      const c = json[i];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === ',' || c === ':') cuts.push(i + 1);
    }
    cuts.push(json.length);
    const lines: string[] = [];
    let start = 0, prev = 0;
    for (const cut of cuts) {
      if (cut - start > max && prev > start) { lines.push(json.slice(start, prev)); start = prev; }
      prev = cut;
    }
    lines.push(json.slice(start));
    return lines;
  };
  const deskJsonLines = jsonLines(demoJson, 42);
  const phoneJsonLines = jsonLines(demoJson, 34);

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
  const H = $derived((phone ? [560, 680, 700, 820, 470] : [470, 510, 520, 610, 560])[step]);

  const PHASE_COUNTS = [4, 5, 5, 5, 5];
  const PHASE_MS = 1000;
  const REST_MS = 2400;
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

  const gate = $derived(phase >= 1 ? 'on' : 'off');
  const socket = $derived(phase >= 2 ? 'present' : 'none');
  const command = $derived(phase >= 3 ? 'rows' : 'exit3');
  const direct = $derived(phase >= 2 ? 'read' : 'idle');
  const other = $derived(phase >= 3 ? 'blocked' : 'idle');
  const bracketSince = $derived(phase >= 1);
  const bracketDay = $derived(phase >= 3);
  const recordMode = $derived(phase >= 2 ? 'md' : phase >= 1 ? 'json' : 'entry');
  const log = $derived(phase >= 3 ? 'written' : 'none');
  const notice = $derived(phase >= 4 ? 'sent' : 'none');

  const axisX = (i: number) => 90 + i * 68;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('THE SWITCH IS THE DOOR', '开关就是那道门')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('off: no pipe · on: 0600, no network', '关：没有管子 · 开：0600，不走网络')}</text>
        {#if phone}
          <rect data-gate={gate} x="15" y="62" width="270" height="98" rx="9" fill="var(--bg)" stroke={gate === 'on' ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="86" class="label">{t('SETTINGS → PRIVACY', '设置 → 隐私')}</text>
          <text x="28" y="110" class="detail">{t('Let programs read the history', '让程序读历史')}</text>
          <rect x="28" y="126" width="52" height="22" rx="11" fill={gate === 'on' ? 'var(--accent)' : 'var(--line)'} />
          <circle cx={gate === 'on' ? 70 : 40} cy="137" r="8" fill="var(--bg)" />
          <text x="92" y="141" class="detail">{gate === 'on' ? t('on', '开') : t('off (default)', '关（默认）')}</text>
          {#if phase >= 2}
            <g data-socket={socket}>
              <rect x="15" y="172" width="270" height="108" rx="9" fill="var(--bg)" stroke="var(--gen)" />
              <text x="28" y="196" class="label">{t('ONE LOCAL PIPE', '一根本机管子')}</text>
              <text x="28" y="220" class="mono">VoxtNew/{VOXT_HISTORY_SOCKET}</text>
              <text x="28" y="244" class="detail">{t('mode 0600 · no network port', '权限 0600 · 没有网络端口')}</text>
              <text x="28" y="266" class="detail muted">{t('in your home folder', '在你的主文件夹里')}</text>
            </g>
          {/if}
          <g data-command={command}>
            <rect x="15" y="292" width="270" height="92" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="316" class="label">{t('THE COMMAND', '这条命令')}</text>
            <text x="28" y="340" class="mono">Voxt history export</text>
            <text x="28" y="360" class="mono">--day 2026-11-08</text>
            {#if command === 'rows'}
              <text x="28" y="380" class="cut">{t('reads 1 row', '读到 1 条')}</text>
            {:else}
              <text x="28" y="380" class="detail eos">{t('exit 3: no answer', '退出 3：没人应答')}</text>
            {/if}
          </g>
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Source: docs/history-access.md', '出处：docs/history-access.md')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('history_access_controller.go:78-118', 'history_access_controller.go:78-118')}</text>
        {:else}
          <rect data-gate={gate} x="20" y="76" width="220" height="196" rx="10" fill="var(--bg)" stroke={gate === 'on' ? 'var(--accent)' : 'var(--line)'} />
          <text x="36" y="102" class="label">{t('SETTINGS → PRIVACY', '设置 → 隐私')}</text>
          <text x="36" y="130" class="detail">{t('Let programs on this', '让本机的程序')}</text>
          <text x="36" y="150" class="detail">{t('Mac read the history', '读历史')}</text>
          <rect x="36" y="170" width="64" height="26" rx="13" fill={gate === 'on' ? 'var(--accent)' : 'var(--line)'} />
          <circle cx={gate === 'on' ? 86 : 50} cy="183" r="9" fill="var(--bg)" />
          <text x="112" y="188" class="detail">{gate === 'on' ? t('on', '开') : t('off (default)', '关（默认）')}</text>
          <text x="36" y="226" class="detail muted">{t('turning it on asks once', '打开时会先问一次')}</text>
          {#if phase >= 2}
            <g data-socket={socket}>
              <rect x="260" y="76" width="220" height="196" rx="10" fill="var(--bg)" stroke="var(--gen)" />
              <text x="276" y="102" class="label">{t('ONE LOCAL PIPE', '一根本机管子')}</text>
              <text x="276" y="130" class="mono">VoxtNew/{VOXT_HISTORY_SOCKET}</text>
              <text x="276" y="160" class="detail">{t('mode 0600', '权限 0600')}</text>
              <text x="276" y="186" class="detail">{t('no network port', '没有网络端口')}</text>
              <text x="276" y="214" class="detail muted">{t('inside your home folder', '在你的主文件夹里')}</text>
            </g>
          {/if}
          <g data-command={command}>
            <rect x="500" y="76" width="200" height="196" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="516" y="102" class="label">{t('THE COMMAND', '这条命令')}</text>
            <text x="516" y="130" class="mono">Voxt history</text>
            <text x="516" y="150" class="mono">export --day</text>
            <text x="516" y="170" class="mono">2026-11-08</text>
            {#if command === 'rows'}
              <text x="516" y="204" class="cut">{t('reads 1 row', '读到 1 条')}</text>
            {:else}
              <text x="516" y="204" class="detail eos">{t('exit 3: no answer', '退出 3：没人应答')}</text>
            {/if}
          </g>
          <rect x="20" y="292" width="680" height="116" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="318" class="label">{t('A SCRIPT ON THIS MAC', '这台 Mac 上的一个脚本')}</text>
          <text x="36" y="344" class="mono">$VOXT history export --day 2026-11-08 --format md</text>
          {#if command === 'rows'}
            <text x="36" y="374" class="cut">{t('1 row arrives on stdout', '1 条记录从 stdout 出来')}</text>
            <text x="36" y="396" class="detail muted">{t('a person-facing message would go to stderr', '给人看的话会走 stderr')}</text>
          {:else}
            <text x="36" y="374" class="detail eos">{t('nothing arrives: the switch is off or Voxt is not running', '什么都收不到：开关关着，或 Voxt 没在跑')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: docs/history-access.md · history_access_controller.go:78-118', '出处：docs/history-access.md · history_access_controller.go:78-118')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('A DOOR, NOT A WALL', '是门，不是墙')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('the switch covers this command, not the data file', '开关只管这条命令，不管数据文件')}</text>
        {#if phone}
          <rect x="15" y="62" width="270" height="150" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="28" y="86" class="label">{t('THE DOCUMENTED DOOR', '有记录的门')}</text>
          <text x="28" y="110" class="detail">{t('switch + command + socket', '开关 + 命令 + 管子')}</text>
          <text x="28" y="134" class="detail">{t('opt-in · each accepted request logged', '要你打开 · 每次被接受的请求都记')}</text>
          <text x="28" y="158" class="detail">{t('off → exit 3', '关着 → 退出 3')}</text>
          <rect data-direct={direct} x="15" y="224" width="270" height="150" rx="9" fill="var(--bg)" stroke={direct === 'read' ? 'var(--eos)' : 'var(--line)'} />
          <text x="28" y="248" class="label">{t('THE FILE ON DISK', '磁盘上的文件')}</text>
          <text x="28" y="272" class="mono">VoxtNew/voxtnew.db</text>
          <text x="28" y="296" class="detail">{t('any non-sandboxed program running as you', '以你身份运行的非沙盒程序')}</text>
          {#if direct === 'read'}
            <text x="28" y="320" class="detail eos">{t('opens it directly', '能直接打开')}</text>
            <text x="28" y="344" class="cut">{t('not logged · switch does not matter', '不留记录 · 开关无关')}</text>
          {/if}
          <rect data-other={other} x="15" y="386" width="270" height="118" rx="9" fill="var(--bg)" stroke={other === 'blocked' ? 'var(--gen)' : 'var(--line)'} />
          <text x="28" y="410" class="label">{t('OTHER MACOS ACCOUNTS', '别的 macOS 账号')}</text>
          <text x="28" y="434" class="detail">{t('cannot enter your home folder', '进不了你的主文件夹')}</text>
          <text x="28" y="456" class="detail">{t('cannot reach the 0600 socket', '连不上 0600 的管子')}</text>
          {#if other === 'blocked'}
            <text x="28" y="482" class="cut">{t('no network port either', '也没有网络端口')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="528" text-anchor="middle" class="cut">{t('a visible door, not a boundary', '一道看得见的门，不是墙')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Source: docs/history-access.md', '出处：docs/history-access.md')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('historyapi/server.go:101-115', 'historyapi/server.go:101-115')}</text>
        {:else}
          <rect x="20" y="76" width="330" height="236" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="36" y="102" class="label">{t('THE DOCUMENTED DOOR', '有记录的门')}</text>
          <text x="36" y="130" class="detail">{t('the switch + the command + one socket', '开关 + 命令 + 一根管子')}</text>
          <text x="36" y="156" class="detail">{t('opt-in: turning it on asks once', '要你打开：打开前问一次')}</text>
          <text x="36" y="182" class="detail">{t('each accepted request is logged', '每次被接受的请求都记录')}</text>
          <text x="36" y="208" class="detail">{t('off → the command exits 3', '关着 → 命令以 3 退出')}</text>
          <text x="36" y="286" class="detail muted">{t('the switch creates this door', '开关造出这道门')}</text>
          <rect data-direct={direct} x="370" y="76" width="330" height="236" rx="10" fill="var(--bg)" stroke={direct === 'read' ? 'var(--eos)' : 'var(--line)'} />
          <text x="386" y="102" class="label">{t('THE FILE ON DISK', '磁盘上的文件')}</text>
          <text x="386" y="130" class="mono">VoxtNew/voxtnew.db</text>
          <text x="386" y="156" class="detail">{t('any non-sandboxed program', '任何非沙盒的程序')}</text>
          <text x="386" y="180" class="detail">{t('running under your account', '以你的账号运行')}</text>
          {#if direct === 'read'}
            <text x="386" y="214" class="detail eos">{t('opens it directly, no socket', '直接打开，不用管子')}</text>
            <text x="386" y="240" class="cut">{t('not logged · the switch changes nothing', '不留记录 · 开关不改变它')}</text>
          {/if}
          <text x="386" y="286" class="detail muted">{t('no socket and no log on this path', '这条路没有管子和记录')}</text>
          <rect data-other={other} x="20" y="326" width="680" height="104" rx="10" fill="var(--bg)" stroke={other === 'blocked' ? 'var(--gen)' : 'var(--line)'} />
          <text x="36" y="352" class="label">{t('OTHER MACOS ACCOUNTS', '别的 macOS 账号')}</text>
          <text x="36" y="378" class="detail">{t('cannot enter your home folder; the socket is inside it', '进不了你的主文件夹；管子就在里面')}</text>
          <text x="36" y="402" class="detail">{t('mode 0600 · no network port · nothing to connect to', '权限 0600 · 没有网络端口 · 无处可连')}</text>
          {#if phase >= 4}
            <text x={W / 2} y="466" text-anchor="middle" class="cut">{t('a visible door, not a security boundary', '一道看得见的门，不是安全边界')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: docs/history-access.md · historyapi/server.go:101-115', '出处：docs/history-access.md · historyapi/server.go:101-115')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('SAY WHICH ENTRIES', '说要哪些记录')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('start counts · end does not', '开始算 · 结束不算')}</text>
        {#if phone}
          <rect x="15" y="62" width="270" height="74" rx="9" fill="var(--bg)" stroke={phase === 0 ? 'var(--eos)' : 'var(--line)'} />
          <text x="28" y="86" class="label">{t('NO RANGE FOR EXPORT', 'export 没给范围')}</text>
          <text x="28" y="110" class="detail eos">{t('export exits 2 · status needs no range', 'export 退出 2 · status 不用范围')}</text>
          {#if bracketSince}
            <g data-bracket="since">
              <rect x="15" y="148" width="270" height="92" rx="9" fill="var(--bg)" stroke="var(--accent)" />
              <text x="28" y="172" class="mono">{t('--since 2026-11-01', '--since 2026-11-01')}</text>
              <text x="28" y="192" class="mono">{t('--until 2026-11-08', '--until 2026-11-08')}</text>
              <line x1="28" y1="210" x2="240" y2="210" stroke="var(--accent)" stroke-width="3" />
              <line x1="240" y1="202" x2="240" y2="218" stroke="var(--line)" stroke-width="2" stroke-dasharray="3 3" />
              {#if phase >= 2}
                <text x="246" y="214" class="cut">{t('2 rows', '2 条')}</text>
                <text x="28" y="230" class="detail">{t('Nov 1–7, not Nov 8', '11 月 1–7 日，不含 8 日')}</text>
              {/if}
            </g>
          {/if}
          {#if bracketDay}
            <g data-bracket="day">
              <rect x="15" y="252" width="270" height="84" rx="9" fill="var(--bg)" stroke="var(--gen)" />
              <text x="28" y="276" class="mono">--day 2026-11-08</text>
              <line x1="28" y1="296" x2="120" y2="296" stroke="var(--gen)" stroke-width="3" />
              <line x1="120" y1="288" x2="120" y2="304" stroke="var(--line)" stroke-width="2" stroke-dasharray="3 3" />
              <text x="128" y="300" class="cut">{t('1 row', '1 条')}</text>
              <text x="28" y="322" class="detail">{t('00:00 to next 00:00', '当天 00:00 到第二天 00:00')}</text>
            </g>
          {/if}
          <rect x="15" y="348" width="270" height="128" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="372" class="label">{t('THREE FINISHED ENTRIES', '三条做完的记录')}</text>
          <text x="28" y="396" class="mono">{t('Nov 1 09:14 Mail', '11-01 09:14 Mail')}</text>
          <text x="28" y="418" class="mono">{t('Nov 4 11:02 Slack', '11-04 11:02 Slack')}</text>
          <text x="28" y="440" class="mono">{t('Nov 8 14:37 Notes', '11-08 14:37 Notes')}</text>
          <text x="28" y="464" class="detail muted">{t('oldest first', '最老的在前')}</text>
          {#if phase >= 4}
            <g data-status="shown">
              <rect x="15" y="488" width="270" height="96" rx="9" fill="var(--bg)" stroke="var(--line)" />
              <text x="28" y="512" class="label">{t('STATUS · ONE JSON LINE', 'STATUS · 一行 JSON')}</text>
              <text x="28" y="536" class="mono json">{`{"schema":${VOXT_HISTORY_SCHEMA},"keep_history":true,`}</text>
              <text x="28" y="554" class="mono json">{`"keep_days":${VOXT_HISTORY_KEEP_DAYS},"entries":${VOXT_HISTORY_DEMO_ENTRIES},`}</text>
              <text x="28" y="572" class="mono json">{`"oldest":"${VOXT_HISTORY_DEMO_OLDEST}"}`}</text>
            </g>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Source: docs/history-access.md', '出处：docs/history-access.md')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('history_cli.go:116-156', 'history_cli.go:116-156')}</text>
        {:else}
          <rect x="20" y="72" width="680" height="50" rx="9" fill="var(--bg)" stroke={phase === 0 ? 'var(--eos)' : 'var(--line)'} />
          <text x="36" y="94" class="label">{t('NO RANGE FOR EXPORT', 'export 没给范围')}</text>
          <text x="36" y="112" class="detail eos">{t('export refuses with exit 2 · status needs no range', 'export 以 2 退出 · status 不用范围')}</text>
          {#if bracketSince}
            <g data-bracket="since">
              <rect x="20" y="134" width="680" height="104" rx="9" fill="var(--bg)" stroke="var(--accent)" />
              <text x="36" y="158" class="mono">--since 2026-11-01 --until 2026-11-08</text>
              <line x1={axisX(0)} y1="184" x2={axisX(7)} y2="184" stroke="var(--accent)" stroke-width="3" />
              <line x1={axisX(0)} y1="176" x2={axisX(0)} y2="192" stroke="var(--accent)" stroke-width="2" />
              <line x1={axisX(7)} y1="176" x2={axisX(7)} y2="192" stroke="var(--line)" stroke-width="2" stroke-dasharray="3 3" />
              <text x={axisX(0)} y="212" text-anchor="middle" class="detail">11-01</text>
              <text x={axisX(7)} y="212" text-anchor="middle" class="detail">11-08</text>
              {#if phase >= 2}
                <text x={W - 36} y="184" text-anchor="end" class="cut">{t('2 rows', '2 条')}</text>
              {/if}
            </g>
          {/if}
          {#if bracketDay}
            <g data-bracket="day">
              <rect x="20" y="250" width="680" height="84" rx="9" fill="var(--bg)" stroke="var(--gen)" />
              <text x="36" y="274" class="mono">--day 2026-11-08</text>
              <line x1={axisX(7)} y1="298" x2={axisX(8)} y2="298" stroke="var(--gen)" stroke-width="3" />
              <line x1={axisX(7)} y1="290" x2={axisX(7)} y2="306" stroke="var(--gen)" stroke-width="2" />
              <line x1={axisX(8)} y1="290" x2={axisX(8)} y2="306" stroke="var(--line)" stroke-width="2" stroke-dasharray="3 3" />
              <text x={axisX(7)} y="322" text-anchor="middle" class="detail">11-08</text>
              <text x={axisX(8)} y="322" text-anchor="middle" class="detail">11-09</text>
              <text x={W - 36} y="298" text-anchor="end" class="cut">{t('1 row', '1 条')}</text>
            </g>
          {/if}
          <rect x="20" y="346" width="400" height="104" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="370" class="label">{t('THREE FINISHED ENTRIES', '三条做完的记录')}</text>
          <text x="36" y="394" class="mono">{t('Nov 1 09:14 · Mail · transcribe', '11-01 09:14 · Mail · transcribe')}</text>
          <text x="36" y="416" class="mono">{t('Nov 4 11:02 · Slack · translate', '11-04 11:02 · Slack · translate')}</text>
          <text x="36" y="438" class="mono">{t('Nov 8 14:37 · Notes · rewrite', '11-08 14:37 · Notes · rewrite')}</text>
          {#if phase >= 4}
            <g data-status="shown">
              <rect x="440" y="346" width="260" height="104" rx="9" fill="var(--bg)" stroke="var(--line)" />
              <text x="456" y="370" class="label">{t('STATUS · ONE JSON LINE', 'STATUS · 一行 JSON')}</text>
              <text x="456" y="394" class="mono json">{`{"schema":${VOXT_HISTORY_SCHEMA},"keep_history":true,`}</text>
              <text x="456" y="414" class="mono json">{`"keep_days":${VOXT_HISTORY_KEEP_DAYS},"entries":${VOXT_HISTORY_DEMO_ENTRIES},`}</text>
              <text x="456" y="434" class="mono json">{`"oldest":"${VOXT_HISTORY_DEMO_OLDEST}"}`}</text>
            </g>
          {/if}
          <text x="20" y="476" class="detail muted">{t('--kind transcribe keeps one feature · rows come oldest first', '--kind transcribe 只留一种功能 · 记录从最老的开始')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: docs/history-access.md · history_cli.go:116-156', '出处：docs/history-access.md · history_cli.go:116-156')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE ROW, TWO SHAPES', '一行记录，两种样子')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('the same entry, JSONL then Markdown', '同一条记录，先 JSONL 再 Markdown')}</text>
        {#if phone}
          <g data-record data-json={demoJson} data-record-mode={recordMode}>
            <rect x="15" y="62" width="270" height="230" rx="9" fill="var(--bg)" stroke={recordMode === 'md' ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="86" class="label">{recordMode === 'md' ? t('MARKDOWN', 'MARKDOWN') : recordMode === 'json' ? t('JSONL (DEFAULT)', 'JSONL（默认）') : t('ONE FINISHED ENTRY', '一条做完的记录')}</text>
          {#if recordMode === 'entry'}
            <text x="28" y="114" class="detail">{t('Nov 8 14:37 · Notes · rewrite', '11-08 14:37 · Notes · 改写')}</text>
            <text x="28" y="138" class="detail">{t('text: Send the report.', '文字：Send the report.')}</text>
            <text x="28" y="164" class="detail muted">{t('the entry Step 3 selected', '第 3 步选中的那条')}</text>
          {:else if recordMode === 'json'}
            {#each phoneJsonLines as line, i}
              <text data-json-line x="28" y={112 + i * 18} class="mono">{line}</text>
            {/each}
            <text x="28" y="252" class="detail muted">{t('one object per line (wrapped here)', '一行一个对象（这里为宽度折行）')}</text>
          {:else}
            <text x="28" y="116" class="mono">## 2026-11-08</text>
            <text x="28" y="142" class="mono">{t('- 14:37 · Notes: Send the report.', '- 14:37 · Notes: Send the report.')}</text>
            <text x="28" y="174" class="cut">{t('same entry; Markdown keeps time, app, text', '同一条记录；Markdown 只留时间、app、文字')}</text>
            <text x="28" y="200" class="detail muted">{t('an embedded newline gets two spaces', '文字里的换行会缩进两个空格')}</text>
            <text x="28" y="226" class="detail muted">{t('no id, kind or heard in this shape', '这种样子没有 id、kind 或 heard')}</text>
          {/if}
          </g>
          <rect x="15" y="310" width="270" height="200" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="334" class="label">{t('WHAT A ROW CARRIES', '一行记录带什么')}</text>
          {#if phase >= 3}
            <text x="28" y="360" class="detail">{t('always: id, created_at, kind, text, heard', '一直有：id、created_at、kind、text、heard')}</text>
            <text x="28" y="384" class="detail">{t('when present: app, instruction, target_lang', '有时有：app、instruction、target_lang')}</text>
            <text x="28" y="408" class="detail">{t('only with the selected-text setting:', '只在「包含选中的文字」打开时：')}</text>
            <text x="28" y="432" class="detail">{t('selection, and typed for a rewrite', 'selection，以及改写的 typed')}</text>
          {:else}
            <text x="28" y="360" class="detail muted">{t('the JSONL fields and their rules', 'JSONL 的字段和规则')}</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="464" class="cut">{t('finished rows only', '只列做完的记录')}</text>
            <text x="28" y="488" class="detail">{t('never: recordings, URL host, errors, rule names, model names, timings', '不带：录音、网址主机、错误、规则名、模型名、耗时')}</text>
          {/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('Source: docs/history-access.md', '出处：docs/history-access.md')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('historyapi/row.go:22-75', 'historyapi/row.go:22-75')}</text>
        {:else}
          <g data-record data-json={demoJson} data-record-mode={recordMode}>
            <rect x="20" y="76" width="680" height="250" rx="10" fill="var(--bg)" stroke={recordMode === 'md' ? 'var(--accent)' : 'var(--line)'} />
          <text x="36" y="102" class="label">{recordMode === 'md' ? t('MARKDOWN', 'MARKDOWN') : recordMode === 'json' ? t('JSONL (DEFAULT)', 'JSONL（默认）') : t('ONE FINISHED ENTRY', '一条做完的记录')}</text>
          {#if recordMode === 'entry'}
            <text x="36" y="134" class="detail">{t('Nov 8 14:37 · Notes · rewrite', '11-08 14:37 · Notes · 改写')}</text>
            <text x="36" y="162" class="detail">{t('text: Send the report.', '文字：Send the report.')}</text>
            <text x="36" y="194" class="detail muted">{t('the entry Step 3 selected', '第 3 步选中的那条')}</text>
          {:else if recordMode === 'json'}
            {#each deskJsonLines as line, i}
              <text data-json-line x="36" y={134 + i * 22} class="mono">{line}</text>
            {/each}
            <text x="36" y="260" class="detail muted">{t('one object per line; wrapped here to fit', '一行一个对象；这里为宽度折行')}</text>
          {:else}
            <text x="36" y="134" class="mono">## 2026-11-08</text>
            <text x="36" y="162" class="mono">{t('- 14:37 · Notes: Send the report.', '- 14:37 · Notes: Send the report.')}</text>
            <text x="36" y="194" class="cut">{t('same entry; Markdown keeps time, app, text', '同一条记录；Markdown 只留时间、app、文字')}</text>
            <text x="36" y="220" class="detail muted">{t('an embedded newline gets two spaces', '文字里的换行会缩进两个空格')}</text>
            <text x="36" y="246" class="detail muted">{t('no id, kind or heard in this shape', '这种样子没有 id、kind 或 heard')}</text>
          {/if}
          </g>
          <rect x="20" y="346" width="680" height="160" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="372" class="label">{t('WHAT A ROW CARRIES', '一行记录带什么')}</text>
          {#if phase >= 3}
            <text x="36" y="398" class="detail">{t('always: id · created_at · kind · text · heard', '一直有：id · created_at · kind · text · heard')}</text>
            <text x="36" y="422" class="detail">{t('when present: app · instruction · target_lang', '有时有：app · instruction · target_lang')}</text>
            <text x="36" y="446" class="detail">{t('only with "Also include the text you selected": selection · typed', '只在「同时包含选中的文字」打开时：selection · typed')}</text>
          {:else}
            <text x="36" y="398" class="detail muted">{t('the JSONL fields and their rules', 'JSONL 的字段和规则')}</text>
          {/if}
          {#if phase >= 4}
            <text x="36" y="474" class="cut">{t('finished only · never recordings, URL host, errors, rule names, model names or timings', '只列做完的记录 · 不带录音、网址主机、错误、规则名、模型名或耗时')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: docs/history-access.md · historyapi/row.go:22-75', '出处：docs/history-access.md · historyapi/row.go:22-75')}</text>
        {/if}
      {:else if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('EACH ACCEPTED REQUEST IS RECORDED', '每次被接受的请求都记录')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('time, rows, and the name it gave', '时间、行数、它给的名字')}</text>
        {#if phone}
          <rect x="15" y="56" width="270" height="62" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="78" class="label">{t('1 SCRIPT', '1 脚本')}</text>
          <text x="28" y="98" class="mono">export --day …</text>
          <text x="28" y="114" class="mono">--as "Send the report."</text>
          <rect x="15" y="120" width="270" height="74" rx="9" fill="var(--bg)" stroke="var(--gen)" />
          <text x="28" y="142" class="label">{t('2 THE SERVER READS', '2 服务器来读')}</text>
          <text x="28" y="162" class="detail">{t('one connection at a time', '一次答一个连接')}</text>
          <text x="28" y="182" class="detail">{t(`${VOXT_HISTORY_PAGE_SIZE} entries a page`, `每页从数据库读 ${VOXT_HISTORY_PAGE_SIZE} 条`)}</text>
          {#if phase >= 2}
            <text x="28" y="200" class="cut">{t('3 the row goes back', '3 记录送回去')}</text>
          {/if}
          {#if log === 'written'}
            <g data-log="written">
              <rect x="15" y="206" width="270" height="88" rx="9" fill="var(--bg)" stroke="var(--accent)" />
              <text x="28" y="230" class="label">{t('4 LOG LINE · ACCEPTED', '4 一行记录 · 被接受')}</text>
              <text x="28" y="250" class="mono">{t('07:00 · export · zsh(program) · 1 row', '07:00 · export · zsh（程序）· 1 条')}</text>
              <text x="28" y="268" class="mono">{t('as: Send the report.', 'as：Send the report.')}</text>
              <text x="28" y="286" class="cut">{t('no dedicated history-text field', '没有专门存原话的字段')}</text>
            </g>
          {/if}
          {#if notice === 'sent'}
            <g data-notice="sent">
              <rect x="15" y="300" width="270" height="78" rx="9" fill="var(--bg)" stroke="var(--eos)" />
              <text x="28" y="324" class="label">{t('5 FIRST NAME → NOTICE', '5 新名字 → 通知')}</text>
              <text x="28" y="346" class="detail">{t('"Send the report. (zsh) read the history"', 'Send the report.（zsh）读了历史')}</text>
              <text x="28" y="368" class="detail muted">{t('names are best effort, can be forged', '名字只是尽力猜，能伪造')}</text>
            </g>
          {/if}
          <text x={W / 2} y={H - 56} text-anchor="middle" class="footnote">{t(`server: ${VOXT_HISTORY_PAGE_SIZE} rows a page · ${VOXT_HISTORY_WRITE_TIMEOUT_S} s per reply line`, `服务器：每页读 ${VOXT_HISTORY_PAGE_SIZE} 条 · 每行回复最多 ${VOXT_HISTORY_WRITE_TIMEOUT_S} 秒`)}</text>
          <text x={W / 2} y={H - 40} text-anchor="middle" class="footnote">{t('command: opens no database · leaves windows alone', '命令：不打开数据库 · 不动 Voxt 的窗口')}</text>
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t('Source: history_access_controller.go:175-195', '出处：history_access_controller.go:175-195')}</text>
        {:else}
          <rect x="20" y="76" width="200" height="112" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="102" class="label">{t('1 A SCRIPT', '1 一个脚本')}</text>
          <text x="36" y="126" class="detail">{t('history: Send the report.', '历史：Send the report.')}</text>
          <text x="36" y="148" class="mono">export --day …</text>
          <text x="36" y="170" class="mono">--as "Send the report."</text>
          <line x1="220" y1="132" x2="260" y2="132" stroke="var(--accent)" stroke-width="2" />
          <polygon points="258,126 268,132 258,138" fill="var(--accent)" />
          <rect x="270" y="76" width="180" height="112" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="286" y="102" class="label">{t('2 THE SERVER', '2 服务器')}</text>
          <text x="286" y="130" class="detail">{t('one connection at a time', '一次答一个连接')}</text>
          <text x="286" y="154" class="detail">{t(`${VOXT_HISTORY_PAGE_SIZE} entries a page`, `每页从数据库读 ${VOXT_HISTORY_PAGE_SIZE} 条`)}</text>
          <line x1="450" y1="132" x2="490" y2="132" stroke="var(--accent)" stroke-width="2" />
          <polygon points="488,126 498,132 488,138" fill="var(--accent)" />
          <rect x="500" y="76" width="200" height="112" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="516" y="102" class="label">{t('3 ROWS BACK', '3 记录送回')}</text>
          {#if phase >= 2}
            <text x="516" y="130" class="detail">{t('1 finished row', '1 条做完的记录')}</text>
            <text x="516" y="154" class="detail muted">{t('on stdout, data only', '走 stdout，只有数据')}</text>
          {:else}
            <text x="516" y="130" class="detail muted">{t('waiting for the read', '等这次读')}</text>
          {/if}
          {#if log === 'written'}
            <g data-log="written">
              <rect x="20" y="212" width="330" height="160" rx="10" fill="var(--bg)" stroke="var(--accent)" />
              <text x="36" y="238" class="label">{t('4 LOG LINE · ACCEPTED', '4 一行记录 · 被接受')}</text>
              <text x="36" y="260" class="mono">{t('at 07:00 · export · 1 row', '07:00 · export · 1 条')}</text>
              <text x="36" y="282" class="mono">{t('program: zsh (ran the command)', '程序：zsh（跑命令的程序）')}</text>
              <text x="36" y="304" class="mono">{t('as: Send the report.', 'as：Send the report.')}</text>
              <text x="36" y="326" class="cut">{t('no dedicated history-text field', '没有专门存原话的字段')}</text>
              <text x="36" y="348" class="detail">{t('--as is free text (≤64 runes), so words land here', '--as 是自由文字（最多 64 字），原话写进这里')}</text>
            </g>
          {/if}
          {#if notice === 'sent'}
            <g data-notice="sent">
              <rect x="370" y="212" width="330" height="160" rx="10" fill="var(--bg)" stroke="var(--eos)" />
              <text x="386" y="238" class="label">{t('5 A NEW NAME → NOTICE', '5 新名字 → 通知')}</text>
              <text x="386" y="260" class="detail">{t('"Send the report. (zsh) read the history"', 'Send the report.（zsh）读了历史')}</text>
              <text x="386" y="290" class="detail muted">{t('programs that read are listed in Settings → Privacy', '读过历史的程序列在设置 → 隐私')}</text>
              <text x="386" y="318" class="detail muted">{t('names are best effort and can be forged', '名字只是尽力猜，能伪造')}</text>
            </g>
          {/if}
          <rect x="20" y="384" width="680" height="110" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="410" class="label">{t('WHO DOES WHAT', '谁做什么')}</text>
          <text x="36" y="436" class="detail">{t(`SERVER: ${VOXT_HISTORY_PAGE_SIZE} rows a page · ${VOXT_HISTORY_WRITE_TIMEOUT_S} s per reply line`, `服务器：每页读 ${VOXT_HISTORY_PAGE_SIZE} 条 · 每行回复最多 ${VOXT_HISTORY_WRITE_TIMEOUT_S} 秒`)}</text>
          <text x="36" y="458" class="detail">{t('COMMAND: opens no database · leaves Voxt windows alone', '命令：不打开数据库 · 不动 Voxt 的窗口')}</text>
          <text x="36" y="480" class="detail muted">{t('exports list no failed or cancelled entries', '导出不列失败或取消的记录')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: history_access_controller.go:175-195 · historyapi/server.go:21-32 · docs/history-access.md', '出处：history_access_controller.go:175-195 · historyapi/server.go:21-32 · docs/history-access.md')}</text>
        {/if}
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? (step === 4 ? H - 78 : H - 70) : 20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 13px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 13px; fill: var(--fg); }
  .cut { font-size: 13px; font-weight: 650; fill: var(--accent); }
  .mono { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .mono.json { font-size: 11px; }
  .eos { fill: var(--eos); }
  .muted { fill: var(--muted); }
  .footnote { font-size: 13px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .mono, .footnote { font-size: 11px; }
  }
</style>
