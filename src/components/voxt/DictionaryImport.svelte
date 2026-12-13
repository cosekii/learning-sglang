<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_DICT_IMPORT_KNOWN_TERM,
    VOXT_DICT_IMPORT_KNOWN_ALIAS,
    VOXT_DICT_IMPORT_KNOWN_NOTE,
    VOXT_DICT_IMPORT_UNCHANGED_TERM,
    VOXT_DICT_IMPORT_NEW_TERM,
    VOXT_DICT_IMPORT_NEW_ALIAS,
    VOXT_DICT_IMPORT_ALIAS,
    VOXT_DICT_IMPORT_NOTE,
    VOXT_DICT_IMPORT_ADDED,
    VOXT_DICT_IMPORT_UPDATED,
    VOXT_DICT_IMPORT_SKIPPED,
    VOXT_DICT_IMPORT_FILE_MAX_MB,
    VOXT_DICT_IMPORT_MAX_ROWS,
    VOXT_DICT_IMPORT_SOCKET,
    VOXT_DICT_IMPORT_MAX_TERM_CHARS,
    VOXT_DICT_IMPORT_MAX_ALIASES,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'You keep names and terms in a file. This command merges them into the dictionary, like Dictionary → Import…, with no retyping.',
    captionZh: '你把名字和术语存成一个文件。这条命令把它们并进词典，和「导入…」一样，不用重打。',
  }, {
    caption: 'The extension picks the reader: .txt, a Voxt 1.x .json export, or CSV. Each gives the same term and aliases; CSV can also carry a note.',
    captionZh: '扩展名决定怎么读：.txt、Voxt 1.x 的 .json 导出，或者 CSV。三种给出同样的词条和别名；CSV 还能带备注。',
  }, {
    caption: 'A spelling you lack is added. A known spelling gains missing aliases and keeps its note; nothing is removed.',
    captionZh: '词典里没有的词就新增。已有的词补上缺的别名、保留原备注，不删也不关。',
  }, {
    caption: 'The command reads the file itself. It sends name and bytes over a local socket; Voxt merges them, then replies counts.',
    captionZh: '命令自己读文件。它把名字和字节通过本机 socket 送过去，Voxt 合并后只回计数。',
  }, {
    caption: '--dry-run counts only. --json prints one object; exit codes name the four failures.',
    captionZh: '--dry-run 只数不存。--json 打一个对象；退出码说明四种失败。',
  }];

  const ariaLabels = [{
    en: 'A terms.csv file with three rows appears, then the command Voxt dictionary import terms.csv runs, then the running Voxt shows the three terms in its dictionary and says the next dictation will use them.',
    zh: '先出现一个三行的 terms.csv 文件，再运行命令 Voxt dictionary import terms.csv，然后运行中的 Voxt 在词典里显示这三个词，并说明下一次听写就会用上。',
  }, {
    en: 'One record for Ascend NPU with alias AscendVC appears three ways: a CSV row with note a friend, a text line, and a Voxt 1.x JSON export whose entries carry term and replacementTerms. A reader turns it into term Ascend NPU, aliases AscendVC, and the CSV note a friend.',
    zh: 'Ascend NPU（别名 AscendVC）这条记录以三种出现：带备注 a friend 的 CSV 行、文本行，以及 entries 数组里写着 term 和 replacementTerms 的 Voxt 1.x JSON 导出。读取把它变成词条 Ascend NPU、别名 AscendVC，以及 CSV 的备注 a friend。',
  }, {
    en: 'The file lists Ascend NPU with a new alias and a note, PostgreSQL with an alias, Sam, and one blank row. The dictionary shows Ascend NPU keeping its old note and gaining the alias, PostgreSQL added, Sam unchanged, the blank row counted as skipped, and the totals one added, one updated, one skipped.',
    zh: '文件里列出带新别名和新备注的 Ascend NPU、带别名的 PostgreSQL、Sam，以及一条空行。词典里 Ascend NPU 保留旧备注并补上新别名，PostgreSQL 新增，Sam 不变，空行记为跳过，合计新增一、更新一、跳过一。',
  }, {
    en: 'The command card reads the file name and bytes, an arrow crosses a local socket, a private pipe between two programs on this Mac, named dictionary.sock with mode 0600 in the Application Support folder, and Voxt merges the file with the page importer and answers only the counts. A card lists the 8 MB file limit, 10,000 terms, one import at a time, and a log that keeps counts but never the file name or terms.',
    zh: '命令卡自己读文件名和字节，箭头穿过一个本机 socket，也就是同一台 Mac 上两个程序之间的私有管道，名字叫 dictionary.sock，放在 Application Support 文件夹里、权限 0600，Voxt 用词典页的导入逻辑合并，只回答三个数。另一张卡列出 8 MB 文件上限、一万个词条、同一时间只处理一次导入，以及日志只留计数、从不留文件名或词条。',
  }, {
    en: 'Two commands appear: a dry run that prints would import one new, one updated, one skipped and saves nothing, and a JSON run that prints one object with added one, updated one, skipped one, no dry_run. Then an exit-code table: 0 done, 2 wrong arguments, 3 Voxt not running, 4 import stopped or a bad file, 5 the file does not exist or cannot be read.',
    zh: '先出现两条命令：一条 dry-run 打印「将新增一、更新一、跳过一」但不保存，一条 JSON 打印带新增一、更新一、跳过一、无 dry_run 的一个对象。然后是一张退出码表：0 完成、2 参数不对、3 Voxt 没开、4 导入停下或文件格式不对、5 文件不存在或读不到。',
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
  const H = $derived((phone ? [520, 640, 640, 600, 620] : [420, 490, 470, 430, 470])[step]);

  const PHASE_COUNTS = [3, 4, 4, 4, 3];
  const PHASE_MS = 1100;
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-step0-app={step === 0 && phase >= 2 ? 'has-terms' : 'n/a'}
  data-step1-format={step === 1 ? ['csv', 'parsed', 'txt', 'json'][Math.min(phase, 3)] : 'n/a'}
  data-step2-known-alias={step === 2 ? (phase >= 1 ? 'added' : 'missing') : 'n/a'}
  data-step2-new-term={step === 2 ? (phase >= 2 ? 'added' : 'absent') : 'n/a'}
  data-step3-socket={step === 3 ? (phase >= 1 ? 'open' : 'closed') : 'n/a'}
  data-step3-active={step === 3 ? ['command', 'socket', 'merge', 'limits'][Math.min(phase, 3)] : 'n/a'}
  data-step3-term={step === 3 ? (phone ? 'omitted' : 'drawn') : 'n/a'}
  data-step4-mode={step === 4 ? ['dry-run', 'json', 'codes'][Math.min(phase, 2)] : 'n/a'}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="diArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
        <marker id="diArrowMuted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE LIST, ONE COMMAND', '一份词表，一条命令')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('the same import as the Dictionary page', '和词典页的导入做同一件事')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="120" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="86" class="boxtitle">{t('YOUR FILE', '你的文件')}</text>
          <text x="24" y="110" class="mono strong">terms.csv</text>
          <text x="24" y="136" class="detail">{VOXT_DICT_IMPORT_KNOWN_TERM}</text>
          <text x="24" y="156" class="detail">{VOXT_DICT_IMPORT_NEW_TERM} · {VOXT_DICT_IMPORT_UNCHANGED_TERM}</text>
          <text x="24" y="176" class="detail" fill="var(--muted)">{t('names and terms you keep', '你攒下的名字和术语')}</text>

          <rect x="12" y="200" width="276" height="80" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="222" class="boxtitle">{t('THE COMMAND', '这条命令')}</text>
          {#if phase >= 1}
            <text x="24" y="246" class="mono">Voxt dictionary import</text>
            <text x="24" y="266" class="mono">terms.csv</text>
          {/if}

          <rect x="12" y="298" width="276" height="120" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="320" class="boxtitle">{t('VOXT · RUNNING', 'VOXT · 正在运行')}</text>
          {#if phase >= 2}
            <text x="24" y="344" class="detail" fill="var(--accent)">{t('its dictionary now has them', '词典里现在有了')}</text>
            <text x="24" y="366" class="detail">{t('the page refreshes', '词典页自动刷新')}</text>
            <text x="24" y="388" class="detail" fill="var(--muted)">{t('the next dictation uses them', '下一次听写就用上')}</text>
          {:else}
            <text x="24" y="344" class="detail" fill="var(--muted)">{t('the app must be open', 'app 必须先打开')}</text>
          {/if}

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('the executable is the app itself', '这个可执行文件就是 app 本身')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('so Voxt has to be running', '所以 Voxt 必须开着')}</text>
        {:else}
          <rect x="24" y="80" width="220" height="250" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="40" y="104" class="boxtitle">{t('YOUR FILE', '你的文件')}</text>
          <text x="40" y="132" class="mono strong">terms.csv</text>
          <text x="40" y="164" class="detail">{VOXT_DICT_IMPORT_KNOWN_TERM} · {VOXT_DICT_IMPORT_ALIAS}</text>
          <text x="40" y="188" class="detail">{VOXT_DICT_IMPORT_NEW_TERM} · {VOXT_DICT_IMPORT_NEW_ALIAS}</text>
          <text x="40" y="212" class="detail">{VOXT_DICT_IMPORT_UNCHANGED_TERM}</text>
          <text x="40" y="246" class="detail" fill="var(--muted)">{t('names and terms you keep', '你攒下的名字和术语')}</text>
          <text x="40" y="270" class="detail" fill="var(--muted)">{t('edit it, import it again', '改一改，再导入一次')}</text>
          <text x="40" y="304" class="detail" fill="var(--muted)">{t('no retyping on the page', '不用在页面里重打')}</text>

          <line x1="244" y1="205" x2="298" y2="205" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 1 ? 'url(#diArrow)' : 'url(#diArrowMuted)'} />

          <rect x="298" y="80" width="190" height="250" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="314" y="104" class="boxtitle">{t('THE COMMAND', '这条命令')}</text>
          {#if phase >= 1}
            <text x="314" y="136" class="mono">Voxt dictionary</text>
            <text x="314" y="158" class="mono">import terms.csv</text>
            <text x="314" y="192" class="detail">{t('reads the file', '读这个文件')}</text>
            <text x="314" y="214" class="detail">{t('asks the open app', '交给开着的 app')}</text>
          {/if}

          <line x1="488" y1="205" x2="524" y2="205" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 2 ? 'url(#diArrow)' : 'url(#diArrowMuted)'} />

          <rect x="524" y="80" width="172" height="250" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="540" y="104" class="boxtitle">{t('VOXT · RUNNING', 'VOXT · 正在运行')}</text>
          {#if phase >= 2}
            <text x="540" y="136" class="detail" fill="var(--accent)">{t('merges the terms', '合并这些词')}</text>
            <text x="540" y="158" class="detail">{t('into the dictionary', '进词典')}</text>
            <text x="540" y="192" class="detail">{t('refreshes the page', '刷新词典页')}</text>
            <text x="540" y="214" class="detail" fill="var(--muted)">{t('next dictation uses them', '下次听写用上')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the executable is the app itself, so Voxt has to be running', '这个可执行文件就是 app 本身，所以 Voxt 必须开着')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE RECORD, READ INTO FIELDS', '一条记录读成字段')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('one record from the file, three shapes', '文件里的一条记录，三种文件')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="100" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="86" class="boxtitle">{t('CSV · ANY OTHER ENDING', 'CSV · 其他后缀')}</text>
          {#if phase >= 0}
            <text x="24" y="110" class="mono">{VOXT_DICT_IMPORT_KNOWN_TERM}, {VOXT_DICT_IMPORT_ALIAS},</text>
            <text x="24" y="132" class="mono">{VOXT_DICT_IMPORT_NOTE}</text>
            <text x="24" y="156" class="detail" fill="var(--muted)">{t('term, aliases, note', '词条, 别名, 备注')}</text>
          {/if}

          <rect x="12" y="172" width="276" height="84" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="194" class="boxtitle">{t('TEXT · .txt', '文本 · .txt')}</text>
          {#if phase >= 2}
            <text x="24" y="218" class="mono">{VOXT_DICT_IMPORT_KNOWN_TERM} = {VOXT_DICT_IMPORT_ALIAS}</text>
            <text x="24" y="242" class="detail" fill="var(--muted)">{t('term = aliases, no note', '词 = 别名，没有备注')}</text>
          {/if}

          <rect x="12" y="264" width="276" height="128" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="288" class="boxtitle">{t('VOXT 1.X · .json', 'VOXT 1.X · .json')}</text>
          {#if phase >= 3}
            <text x="24" y="312" class="mono">{`{"version":3,"entries":`}</text>
            <text x="24" y="334" class="mono">{`[{"term":"${VOXT_DICT_IMPORT_KNOWN_TERM}",`}</text>
            <text x="24" y="356" class="mono">"replacementTerms":</text>
            <text x="24" y="378" class="mono">{`["${VOXT_DICT_IMPORT_ALIAS}"]}]}`}</text>
          {/if}

          <line x1="150" y1="396" x2="150" y2="418" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#diArrow)" />

          <rect x="12" y="422" width="276" height="158" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="446" class="boxtitle">{t('THE TERM LIST', '读出的词条')}</text>
          {#if phase >= 1}
            <text x="24" y="480" class="detail">{t('term: ', '词条：')}{VOXT_DICT_IMPORT_KNOWN_TERM}</text>
            <text x="24" y="504" class="detail">{t('aliases: ', '别名：')}{VOXT_DICT_IMPORT_ALIAS}</text>
            <text x="24" y="532" class="detail" fill="var(--muted)">{t('note: ', '备注：')}{VOXT_DICT_IMPORT_NOTE}{t(' · CSV only', ' · 只 CSV 有')}</text>
          {:else}
            <text x="24" y="480" class="detail" fill="var(--muted)">{t('reading the file…', '正在读文件…')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('.json = Voxt 1.x · .txt = text · else CSV', '.json = Voxt 1.x · .txt = 文本 · 其他是 CSV')}</text>
        {:else}
          <rect x="24" y="74" width="212" height="138" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="40" y="98" class="boxtitle">{t('CSV · ANY OTHER ENDING', 'CSV · 其他后缀')}</text>
          {#if phase >= 0}
            <text x="40" y="124" class="mono">{VOXT_DICT_IMPORT_KNOWN_TERM}, {VOXT_DICT_IMPORT_ALIAS},</text>
            <text x="40" y="146" class="mono">{VOXT_DICT_IMPORT_NOTE}</text>
            <text x="40" y="172" class="detail" fill="var(--muted)">{t('term, aliases, note', '词条, 别名, 备注')}</text>
          {/if}

          <rect x="254" y="74" width="212" height="138" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="270" y="98" class="boxtitle">{t('TEXT · .txt', '文本 · .txt')}</text>
          {#if phase >= 2}
            <text x="270" y="124" class="mono">{VOXT_DICT_IMPORT_KNOWN_TERM} = {VOXT_DICT_IMPORT_ALIAS}</text>
            <text x="270" y="150" class="detail" fill="var(--muted)">{t('term = aliases, no note', '词 = 别名，没有备注')}</text>
          {/if}

          <rect x="484" y="74" width="212" height="138" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="500" y="98" class="boxtitle">{t('VOXT 1.X · .json', 'VOXT 1.X · .json')}</text>
          {#if phase >= 3}
            <text x="500" y="120" class="mono">{`{"version":3,"entries":`}</text>
            <text x="500" y="142" class="mono">{`[{"term":"${VOXT_DICT_IMPORT_KNOWN_TERM}",`}</text>
            <text x="500" y="164" class="mono">"replacementTerms":</text>
            <text x="500" y="186" class="mono">{`["${VOXT_DICT_IMPORT_ALIAS}"]}]}`}</text>
          {/if}

          <line x1="130" y1="216" x2="130" y2="240" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#diArrow)" />
          <line x1="360" y1="216" x2="360" y2="240" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#diArrow)" />
          <line x1="590" y1="216" x2="590" y2="240" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#diArrow)" />

          <rect x="120" y="244" width="480" height="150" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="136" y="270" class="boxtitle">{t('THE TERM LIST', '读出的词条')}</text>
          {#if phase >= 1}
            <text x="136" y="304" class="detail">{t('term: ', '词条：')}{VOXT_DICT_IMPORT_KNOWN_TERM}</text>
            <text x="136" y="330" class="detail">{t('aliases: ', '别名：')}{VOXT_DICT_IMPORT_ALIAS}</text>
            <text x="136" y="360" class="detail" fill="var(--muted)">{t('note: ', '备注：')}{VOXT_DICT_IMPORT_NOTE}{t(' · CSV only', ' · 只 CSV 有')}</text>
          {:else}
            <text x="136" y="304" class="detail" fill="var(--muted)">{t('reading the file…', '正在读文件…')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('.json = Voxt 1.x · .txt = a text list · else CSV', '.json = Voxt 1.x · .txt = 文本列表 · 其他是 CSV')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHAT THE MERGE CHANGES', '合并改了什么')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('added · updated · skipped', '新增 · 更新 · 跳过')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="196" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="86" class="boxtitle">{t('YOUR FILE', '你的文件')}</text>
          <text x="24" y="112" class="detail">{VOXT_DICT_IMPORT_KNOWN_TERM} = {VOXT_DICT_IMPORT_ALIAS}</text>
          <text x="24" y="132" class="detail" fill="var(--muted)">{t('note: ', '备注：')}{VOXT_DICT_IMPORT_NOTE}</text>
          <text x="24" y="158" class="detail">{VOXT_DICT_IMPORT_NEW_TERM} = {VOXT_DICT_IMPORT_NEW_ALIAS}</text>
          <text x="24" y="184" class="detail" fill="var(--muted)">{VOXT_DICT_IMPORT_UNCHANGED_TERM}</text>
          <text x="24" y="210" class="detail" fill="var(--muted)">{t('(one row with no term)', '（还有一行没有词）')}</text>
          <text x="24" y="238" class="detail" fill="var(--muted)">{t('file is merged, not copied', '文件是合并进去，不是覆盖')}</text>

          <rect x="12" y="276" width="276" height="222" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="298" class="boxtitle">{t('THE DICTIONARY', '词典')}</text>
          <text x="24" y="322" class="detail" fill="var(--accent)">{VOXT_DICT_IMPORT_KNOWN_TERM}</text>
          <text x="24" y="342" class="detail">{t('aliases: ', '别名：')}{VOXT_DICT_IMPORT_KNOWN_ALIAS}{phase >= 1 ? `, ${VOXT_DICT_IMPORT_ALIAS}` : ''}</text>
          <text x="24" y="362" class="detail">{t('note: ', '备注：')}{VOXT_DICT_IMPORT_KNOWN_NOTE}{phase >= 1 ? t(' · kept', ' · 保留') : ''}</text>
          <text x="24" y="386" class="detail" fill={phase >= 2 ? 'var(--gen)' : 'var(--muted)'}>{VOXT_DICT_IMPORT_NEW_TERM}</text>
          <text x="24" y="406" class="detail">{phase >= 2 ? `${t('alias: ', '别名：')}${VOXT_DICT_IMPORT_NEW_ALIAS}` : t('not here yet', '还没有')}</text>
          <text x="24" y="430" class="detail" fill="var(--muted)">{VOXT_DICT_IMPORT_UNCHANGED_TERM} · {t('unchanged', '不变')}</text>
          <text x="24" y="454" class="detail">{t('new ', '新增 ')}{phase >= 2 ? VOXT_DICT_IMPORT_ADDED : 0} · {t('updated ', '更新 ')}{phase >= 1 ? VOXT_DICT_IMPORT_UPDATED : 0} · {t('skipped ', '跳过 ')}{phase >= 3 ? VOXT_DICT_IMPORT_SKIPPED : 0}</text>

          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('nothing is removed or switched off', '不会删掉或关掉')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the same file again changes nothing', '同一个文件再导一次，什么也不变')}</text>
        {:else}
          <rect x="24" y="80" width="300" height="310" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="40" y="104" class="boxtitle">{t('YOUR FILE', '你的文件')}</text>
          <text x="40" y="134" class="detail">{VOXT_DICT_IMPORT_KNOWN_TERM} = {VOXT_DICT_IMPORT_ALIAS}</text>
          <text x="40" y="154" class="detail" fill="var(--muted)">{t('note: ', '备注：')}{VOXT_DICT_IMPORT_NOTE}</text>
          <text x="40" y="184" class="detail">{VOXT_DICT_IMPORT_NEW_TERM} = {VOXT_DICT_IMPORT_NEW_ALIAS}</text>
          <text x="40" y="214" class="detail">{VOXT_DICT_IMPORT_UNCHANGED_TERM}</text>
          <text x="40" y="244" class="detail" fill="var(--muted)">{t('(a row with no term)', '（一行没有词）')}</text>
          <text x="40" y="280" class="detail" fill="var(--muted)">{t('this file is merged in, not copied over', '这个文件是合并进去，不是整份覆盖')}</text>
          <text x="40" y="304" class="detail" fill="var(--muted)">{t('the page shows the same result', '词典页显示同样的结果')}</text>
          <text x="40" y="340" class="detail" fill="var(--muted)">{t('counts, then the new words', '先是三个数，再是新词')}</text>

          <rect x="344" y="80" width="352" height="310" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="360" y="104" class="boxtitle">{t('THE DICTIONARY', '词典')}</text>
          <text x="360" y="134" class="detail" fill="var(--accent)">{VOXT_DICT_IMPORT_KNOWN_TERM}</text>
          <text x="360" y="156" class="detail">{t('aliases: ', '别名：')}{VOXT_DICT_IMPORT_KNOWN_ALIAS}{phase >= 1 ? `, ${VOXT_DICT_IMPORT_ALIAS}` : ''}</text>
          <text x="360" y="178" class="detail">{t('note: ', '备注：')}{VOXT_DICT_IMPORT_KNOWN_NOTE}{phase >= 1 ? t(' · kept (file note ignored)', ' · 保留（文件里的备注不用）') : ''}</text>
          <text x="360" y="212" class="detail" fill={phase >= 2 ? 'var(--gen)' : 'var(--muted)'}>{VOXT_DICT_IMPORT_NEW_TERM}</text>
          <text x="360" y="234" class="detail">{phase >= 2 ? `${t('alias: ', '别名：')}${VOXT_DICT_IMPORT_NEW_ALIAS}` : t('not here yet', '还没有')}</text>
          <text x="360" y="268" class="detail" fill="var(--muted)">{VOXT_DICT_IMPORT_UNCHANGED_TERM} · {t('unchanged', '不变')}</text>
          <text x="360" y="302" class="detail" fill="var(--muted)">{t('the blank row never enters', '空行不会进来')}</text>
          <text x="360" y="338" class="detail">{t('new ', '新增 ')}{phase >= 2 ? VOXT_DICT_IMPORT_ADDED : 0} · {t('updated ', '更新 ')}{phase >= 1 ? VOXT_DICT_IMPORT_UPDATED : 0} · {t('skipped ', '跳过 ')}{phase >= 3 ? VOXT_DICT_IMPORT_SKIPPED : 0}</text>
          <text x="360" y="366" class="detail" fill="var(--muted)">{t('the same counts the toast shows', '和弹出提示里的三个数一致')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a known term gains the aliases it lacked and a note only when it had none; nothing is removed or switched off', '已有的词只补缺的别名；备注只在原来没有时填；不会删掉或关掉任何词条')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('HOW IT REACHES VOXT', '怎么送到 VOXT')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('a pipe between two programs on this Mac', '同一台 Mac 上两个程序之间的管道')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="96" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="86" class="boxtitle">{t('1 · THE COMMAND', '1 · 命令')}</text>
          <text x="24" y="112" class="detail">{t('opens the file itself', '自己打开文件')}</text>
          <text x="24" y="134" class="detail" fill="var(--muted)">{t('sends the base name + bytes', '送出文件名 + 字节')}</text>

          <rect x="12" y="176" width="276" height="96" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="198" class="boxtitle">{t('2 · A LOCAL SOCKET', '2 · 本机 SOCKET')}</text>
          {#if phase >= 1}
            <text x="24" y="224" class="mono">{VOXT_DICT_IMPORT_SOCKET}</text>
            <text x="24" y="246" class="detail">{t('mode 0600 · no network port', '权限 0600 · 没有网络端口')}</text>
          {/if}

          <rect x="12" y="288" width="276" height="96" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="310" class="boxtitle">{t('3 · VOXT MERGES', '3 · VOXT 合并')}</text>
          {#if phase >= 2}
            <text x="24" y="336" class="detail">{t('the page’s own importer', '用的就是词典页的导入')}</text>
            <text x="24" y="358" class="detail">{t('answers only the counts', '只回答三个数')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="12" y="400" width="276" height="130" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="24" y="424" class="detail">{t(`file ≤ ${VOXT_DICT_IMPORT_FILE_MAX_MB} MB`, `文件 ≤ ${VOXT_DICT_IMPORT_FILE_MAX_MB} MB`)}</text>
            <text x="24" y="446" class="detail">{t(`≤ ${VOXT_DICT_IMPORT_MAX_ROWS.toLocaleString('en-US')} terms`, `≤ ${VOXT_DICT_IMPORT_MAX_ROWS.toLocaleString('en-US')} 个词条`)}</text>
            <text x="24" y="468" class="detail">{t('one import at a time', '一次只处理一个导入')}</text>
            <text x="24" y="490" class="detail">{t('the log keeps counts, not words', '日志只留计数，不留词')}</text>
            <text x="24" y="512" class="detail" fill="var(--muted)">{t('the app log never gets the file name', 'app 日志拿不到文件名')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('only your account can open it · no network port', '只有你的账号能打开 · 没有网络端口')}</text>
        {:else}
          <rect x="24" y="80" width="204" height="170" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="40" y="104" class="boxtitle">{t('1 · THE COMMAND', '1 · 命令')}</text>
          <text x="40" y="132" class="detail">{t('opens the file itself', '自己打开文件')}</text>
          <text x="40" y="156" class="detail">{t('so Voxt needs no', '所以 Voxt 不需要')}</text>
          <text x="40" y="176" class="detail">{t('access to your folders', '访问你的文件夹')}</text>
          <text x="40" y="208" class="detail" fill="var(--muted)">{t('sends base name + bytes', '送出文件名 + 字节')}</text>

          <line x1="228" y1="165" x2="330" y2="165" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.5" marker-end={phase >= 1 ? 'url(#diArrow)' : 'url(#diArrowMuted)'} />
          <text x="279" y="146" text-anchor="middle" class="rowlabel">{VOXT_DICT_IMPORT_SOCKET}</text>
          <text x="279" y="188" text-anchor="middle" class="rowlabel">{t('0600 · local only', '0600 · 只在本机')}</text>

          <rect x="330" y="80" width="204" height="170" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="346" y="104" class="boxtitle">{t('2 · VOXT MERGES', '2 · VOXT 合并')}</text>
          <text x="346" y="132" class="detail">{t('the page’s own importer', '用的就是词典页的导入')}</text>
          <text x="346" y="156" class="detail">{t('same parser, same merge', '同一套解析和合并')}</text>
          <text x="346" y="188" class="detail" fill="var(--muted)">{t('answers only the counts', '只回答三个数')}</text>

          <rect x="558" y="80" width="138" height="170" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="574" y="104" class="boxtitle">{t('NOT THIS', '不是这样')}</text>
          <text x="574" y="132" class="detail" fill="var(--muted)">{t('no network port', '没有网络端口')}</text>
          <text x="574" y="154" class="detail" fill="var(--muted)">{t('no folder scan', '不扫文件夹')}</text>
          <text x="574" y="176" class="detail" fill="var(--muted)">{t('no service to start', '不用起服务')}</text>

          {#if phase >= 3}
            <rect x="24" y="284" width="672" height="86" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="308" class="detail">{t(`file ≤ ${VOXT_DICT_IMPORT_FILE_MAX_MB} MB · ≤ ${VOXT_DICT_IMPORT_MAX_ROWS.toLocaleString('en-US')} terms · one import at a time`, `文件 ≤ ${VOXT_DICT_IMPORT_FILE_MAX_MB} MB · ≤ ${VOXT_DICT_IMPORT_MAX_ROWS.toLocaleString('en-US')} 个词条 · 一次只处理一个导入`)}</text>
            <text x="40" y="332" class="detail">{t('the app log gets the counts, never the file name, the terms or the error', 'app 日志只拿到计数，从不拿文件名、词条或错误')}</text>
            <text x="40" y="356" class="detail" fill="var(--muted)">{t(`a term over ${VOXT_DICT_IMPORT_MAX_TERM_CHARS} characters is skipped · only ${VOXT_DICT_IMPORT_MAX_ALIASES} aliases kept`, `词超过 ${VOXT_DICT_IMPORT_MAX_TERM_CHARS} 个字就跳过 · 最多留 ${VOXT_DICT_IMPORT_MAX_ALIASES} 个别名`)}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the socket lives in the app’s data folder, mode 0600, and has no network port; only your account can open it', 'socket 在 app 的数据文件夹里，权限 0600，没有网络端口；只有你的账号能打开')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('COUNT FIRST, THEN RUN', '先数一数，再真跑')}</text>
        <text x={W / 2} y={phone ? 44 : 52} text-anchor="middle" class="subtitle">{t('flags change the answer, not the merge', '参数只改回答，不改合并规则')}</text>

        {#if phone}
          <rect x="12" y="64" width="276" height="120" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="86" class="boxtitle">{t('--DRY-RUN', '--DRY-RUN')}</text>
          {#if phase >= 0}
            <text x="24" y="110" class="mono">import --dry-run terms.csv</text>
            <text x="24" y="134" class="detail">Would import: {VOXT_DICT_IMPORT_ADDED} new,</text>
            <text x="24" y="154" class="detail">{VOXT_DICT_IMPORT_UPDATED} updated, {VOXT_DICT_IMPORT_SKIPPED} skipped.</text>
            <text x="24" y="174" class="detail" fill="var(--muted)">{t('counts, saves nothing', '只数，不保存')}</text>
          {/if}

          <rect x="12" y="204" width="276" height="120" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="226" class="boxtitle">{t('--JSON', '--JSON')}</text>
          {#if phase >= 1}
            <text x="24" y="250" class="detail">{t('one JSON object', '一个 JSON 对象')}</text>
            <text x="24" y="274" class="mono">{`{"added":${VOXT_DICT_IMPORT_ADDED},"updated":${VOXT_DICT_IMPORT_UPDATED},`}</text>
            <text x="24" y="294" class="mono">{`"skipped":${VOXT_DICT_IMPORT_SKIPPED}}`}</text>
            <text x="24" y="314" class="detail" fill="var(--muted)">{t('for a script to read', '给脚本读')}</text>
          {/if}

          {#if phase >= 2}
            <rect x="12" y="344" width="276" height="220" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="24" y="368" class="boxtitle">{t('EXIT CODE', '退出码')}</text>
            <text x="24" y="394" class="detail">0 · {t('done (or counted)', '完成（或只数完）')}</text>
            <text x="24" y="418" class="detail">2 · {t('wrong arguments', '参数不对')}</text>
            <text x="24" y="442" class="detail">3 · {t('Voxt is not running', 'Voxt 没开')}</text>
            <text x="24" y="466" class="detail">4 · {t('import stopped', '导入停下')}</text>
            <text x="24" y="490" class="detail">5 · {t('file missing or unreadable', '文件不在或读不到')}</text>
            <text x="24" y="518" class="detail" fill="var(--muted)">{t('4 also covers a bad file', '4 也包括文件格式不对')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('--dry-run and --json can come before or after FILE', '--dry-run 和 --json 放 FILE 前后都行')}</text>
        {:else}
          <rect x="24" y="80" width="330" height="150" rx="9" fill="var(--bg)" stroke={phase >= 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="40" y="104" class="boxtitle">{t('--DRY-RUN', '--DRY-RUN')}</text>
          {#if phase >= 0}
            <text x="40" y="132" class="mono">Voxt dictionary import --dry-run terms.csv</text>
            <text x="40" y="156" class="detail">Would import: {VOXT_DICT_IMPORT_ADDED} new, {VOXT_DICT_IMPORT_UPDATED} updated,</text>
            <text x="40" y="176" class="detail">{VOXT_DICT_IMPORT_SKIPPED} rows skipped.</text>
            <text x="40" y="200" class="detail" fill="var(--muted)">{t('this only counts; nothing is saved', '这一步只数；什么都不保存')}</text>
            <text x="40" y="220" class="detail" fill="var(--muted)">{t('run it again without the flag to save', '去掉参数再跑一次才保存')}</text>
          {/if}

          <rect x="366" y="80" width="330" height="150" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="382" y="104" class="boxtitle">{t('--JSON', '--JSON')}</text>
          {#if phase >= 1}
            <text x="382" y="132" class="mono">Voxt dictionary import terms.csv --json</text>
            <text x="382" y="160" class="mono">{`{"added":${VOXT_DICT_IMPORT_ADDED},"updated":${VOXT_DICT_IMPORT_UPDATED},"skipped":${VOXT_DICT_IMPORT_SKIPPED}}`}</text>
            <text x="382" y="184" class="detail" fill="var(--muted)">{t('one object instead of a sentence', '一个对象，不是一句话')}</text>
            <text x="382" y="208" class="detail" fill="var(--muted)">{t('dry_run appears only with --dry-run', '只有 --dry-run 才多 dry_run')}</text>
          {/if}

          {#if phase >= 2}
            <rect x="24" y="254" width="672" height="180" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="40" y="278" class="boxtitle">{t('WHAT THE EXIT CODE SAYS', '退出码说什么')}</text>
            <text x="40" y="306" class="detail">0 · {t('done, or counted with --dry-run', '完成，或用 --dry-run 数完')}</text>
            <text x="40" y="330" class="detail">2 · {t('wrong arguments: no FILE, two FILEs, an unknown flag', '参数不对：没有文件、两个文件、不认识的参数')}</text>
            <text x="40" y="354" class="detail">3 · {t('Voxt is not running, so there is no socket to reach', 'Voxt 没开，没有 socket 可连')}</text>
            <text x="40" y="378" class="detail">4 · {t('the import stopped: a bad file, a save failure, or stdout failed', '导入停下：文件格式不对、保存失败，或标准输出失败')}</text>
            <text x="40" y="402" class="detail">5 · {t('the file does not exist or cannot be read', '文件不存在或读不到')}</text>
            <text x="40" y="426" class="detail" fill="var(--muted)">{t('stderr names the reason; the app log keeps only the counts', 'stderr 写原因；app 日志只留计数')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('--dry-run and --json can come before or after FILE', '--dry-run 和 --json 放在 FILE 前后都行')}</text>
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
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .detail, .mono, .footnote { font-size: 11px; }
  }
</style>
