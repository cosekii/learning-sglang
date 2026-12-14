<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'A note starts with one key: a single tap of right ⌘ when nothing is running. It uses the same microphone and cleanup as a dictation.',
    captionZh: '没在忙的时候单按右 ⌘，就开始一条笔记。它用的麦克风和整理和听写一样。',
  }, {
    caption: 'History is on by default: a dictation writes one History row, a clean note none. Clean means speech-to-text did not fail; the words can still be wrong.',
    captionZh: '历史默认开着：听写写一条历史，干净笔记不写。干净表示语音识别没有失败，文字仍可能不对。',
  }, {
    caption: 'A clean note writes no History row. A failed Final can save live text and keep a History row, which Retry updates.',
    captionZh: '干净识别时笔记不写历史。Final 失败时，笔记和历史都可能留下。',
  }, {
    caption: 'The Notes page lists newest first, each with Copy, Edit and Delete. Edit writes back into the same note; clearing History keeps notes.',
    captionZh: '笔记页从新到旧列出每一条，带复制、编辑和删除。编辑写回同一条笔记；清空历史不会删笔记。',
  }];

  const ariaLabels = [{
    en: 'From idle, a tap of right Command opens a note session with the same microphone and cleanup as a dictation and the flag note true; a second tap stops that same session. A footnote says an older settings document that already used right Command for another shortcut leaves no note key.',
    zh: '空闲时单按右 Command，打开一个笔记会话，用同一支麦克风、同样的整理，并标着 note。再按一次同一个键，这个会话停下。页脚说，旧设置里别的快捷键已经单按右 Command 时，没有笔记键。',
  }, {
    en: 'The same sentence is used in two separate runs, with History on by default. Run 1 is a dictation, not a note: it types the sentence at the cursor and writes one row in History, the list of past dictations. Run 2 is a clean note, where clean means the speech-to-text did not fail (the words can still be wrong): it writes one row with id (the note\'s unique name), text, when and from (the source app), writes no History row, and keeps no recording. A footnote says each run takes one path.',
    zh: '同一句话分两次单独的运行，历史默认开着。第 1 次是听写，不是笔记，把它打在光标处，并在历史（过去的听写）里写一条；第 2 次是干净的笔记，干净表示语音识别没有失败（文字仍可能不对），写成一行，带 id（这条笔记唯一的编号）、text、when 和 from（它来自哪个 app），不写历史，也不留录音。页脚说每次运行只走一条路。',
  }, {
    en: 'Two labelled runs. Run 1 is a clean recognition: one note row, History empty, no recording, and the Saved to Notes notice. Run 2 is a Final that failed while live text was kept: the note is saved from that live text, and one History row keeps the recording; Retry updates that row while the note stays. Two footnotes say History off keeps no row or recording, and Retry can fail again.',
    zh: '两次标好的运行。第 1 次识别干净：一条笔记，历史空着，不留录音，并提示已存到笔记。第 2 次 Final 失败但保住了实时文字：笔记由这段文字存下，同时一条历史留着录音；重试更新这条历史，笔记不动。两个页脚说，历史关着时不留记录和录音；重试也可能再失败。',
  }, {
    en: 'The Notes page lists three notes newest first. The first row opens its edit box; Save changes it to buy oat milk soon and marks it edited. Delete removes call the plumber, the header becomes NOTES 2, the other rows move up, and a struck deleted line keeps the old text. A footer says clearing History keeps notes.',
    zh: '笔记页从新到旧列出三条笔记。第一行打开编辑框；保存把它改成 buy oat milk soon，并标成已编辑。删除移走 call the plumber，页头变成 NOTES 2，其余行上移，一条划掉的已删除线留着原来的字。页脚说清空历史会留下笔记。',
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
  const H = $derived((phone ? [470, 286, 590, 610] : [380, 420, 470, 460])[step]);

  const PHASE_COUNTS = [4, 4, 4, 4];
  const PHASE_MS = 1150;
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

  const noteBase = [
    { text: 'buy oat milk', when: '2 min ago', app: 'Notes' },
    { text: 'call the plumber', when: 'today', app: 'Mail' },
    { text: 'book a table for four', when: 'yesterday', app: 'Safari' },
  ];
  const rows = $derived(phase >= 3 ? [noteBase[0], noteBase[2]] : noteBase);
  const editedText = 'buy oat milk soon';
  const noteRecord = { text: noteBase[0].text, when: 'now', id: 'note', from: 'Notes' };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-step0-session={step === 0 ? ['none', 'open', 'open', 'stopped'][phase] : 'n/a'}
  data-step1-note={step === 1 ? (phase >= 2 ? 'saved' : 'none') : 'n/a'}
  data-step2-note={step === 2 ? (phase >= 2 ? 'saved-live-text' : 'none') : 'n/a'}
  data-step2-history={step === 2 ? (phase >= 2 ? 'yes' : 'none') : 'n/a'}
  data-step2-retry={step === 2 ? (phase >= 3 ? 'updated' : 'none') : 'n/a'}
  data-step3-count={step === 3 ? String(rows.length) : 'n/a'}
  data-step3-edited={step === 3 ? (phase >= 2 ? 'yes' : 'no') : 'n/a'}
  data-step3-deleted={step === 3 ? (phase >= 3 ? 'call the plumber' : 'none') : 'n/a'}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="ntArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('ONE KEY STARTS A NOTE', '一个键开始一条笔记')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('one tap, not two keys at once', '单按，不是两个键一起按')}</text>

        {#if phone}
          <rect x="72" y="66" width="156" height="72" rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" stroke-width={phase >= 1 ? 2 : 1} />
          <text x="150" y="96" text-anchor="middle" class="mono strong">{t('right ⌘ (Command)', '右 ⌘（Command）')}</text>
          <text x="150" y="118" text-anchor="middle" class="detail">{phase >= 3 ? t('tap 2: stop', '第 2 下：停') : t('tap once', '单按一次')}</text>

          {#if phase >= 1}
            <line x1="150" y1="142" x2="150" y2="162" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ntArrow)" />

            <rect x="20" y="168" width="260" height="128" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="34" y="190" class="boxtitle">{t('NOTE SESSION', '笔记会话')}</text>
            <text x="34" y="214" class="detail">{t('same microphone', '同一支麦克风')}</text>
            <text x="34" y="236" class="detail">{t('same cleanup (tidying the words)', '同样的整理（把文字理顺）')}</text>
            <text x="34" y="258" class="mono">{t('note: true (this is a note)', 'note：true（这是一条笔记）')}</text>
            {#if phase === 2}
              <circle cx="40" cy="280" r="4" fill="var(--accent)" />
              <text x="52" y="284" class="detail accent">{t('recording; tap again to stop', '录音中；再按一次停下')}</text>
            {/if}
            {#if phase >= 3}
              <text x="34" y="284" class="detail accent">{t('stopped; the same session ends', '停下；同一个会话结束')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('older settings: right ⌘ taken → no note key', '旧设置里右 ⌘ 被占用：没有笔记键')}</text>
        {:else}
          <rect x="60" y="104" width="190" height="104" rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" stroke-width={phase >= 1 ? 2 : 1} />
          <text x="155" y="146" text-anchor="middle" class="mono strong" style="font-size:15px">{t('right ⌘ (Command)', '右 ⌘（Command）')}</text>
          <text x="155" y="172" text-anchor="middle" class="detail">{phase >= 3 ? t('tap 2: stop', '第 2 下：停') : t('tap 1: start', '第 1 下：开始')}</text>

          {#if phase >= 1}
            <line x1="254" y1="156" x2="304" y2="156" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ntArrow)" />

            <rect x="308" y="88" width="250" height="150" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="324" y="112" class="boxtitle">{t('NOTE SESSION', '笔记会话')}</text>
            <text x="324" y="140" class="detail">{t('same microphone and cleanup (tidying the words)', '同一支麦克风、同样的整理（把文字理顺）')}</text>
            <text x="324" y="164" class="mono">{t('note: true (this is a note)', 'note：true（这是一条笔记）')}</text>
            {#if phase === 2}
              <circle cx="330" cy="198" r="4" fill="var(--accent)" />
              <text x="342" y="202" class="detail accent">{t('recording; tap it again to stop', '录音中；再按一次停下')}</text>
            {/if}
            {#if phase >= 3}
              <text x="324" y="202" class="detail accent">{t('stopped; the same session ends', '停下；同一个会话结束')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('older settings: right ⌘ taken → no note key', '旧设置里右 ⌘ 被占用：没有笔记键')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('WHERE THE WORDS GO', '文字去了哪里')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('same sentence, two runs', '同一句话，两次运行')}</text>

        {#if phone}
          {#if phase >= 1}
            <rect x="16" y="50" width="268" height="68" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="32" y="68" class="boxtitle">{t('RUN 1 · DICTATION (not a note)', '第 1 次 · 听写（不是笔记）')}</text>
            <text x="32" y="90" class="mono">{noteBase[0].text}▌ <tspan class="detail" fill="var(--muted)">{t('typed at the cursor', '打在光标处')}</tspan></text>
            <text x="32" y="110" class="detail">{t('History (past dictations): on → 1 row, off → none', '历史（过去的听写）：开 → 一条，关 → 没有')}</text>
          {/if}

          {#if phase >= 2}
            <rect x="16" y="124" width="268" height="138" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="32" y="142" class="boxtitle">{t('RUN 2 · CLEAN NOTE', '第 2 次 · 干净的笔记')}</text>
            <text x="32" y="159" class="detail">{t('clean = speech-to-text (voice→words) did not fail', '干净 = 语音识别（声音→文字）没有失败')}</text>
            <text x="32" y="175" class="detail">{t('the words may still be wrong', '文字仍可能不对')}</text>
            <text x="32" y="193" class="mono">text · {noteRecord.text} · when · {noteRecord.when} (time)</text>
            <text x="32" y="210" class="mono">{t(`id · ${noteRecord.id} (this note's unique name)`, `id · ${noteRecord.id}（这条笔记唯一的编号）`)}</text>
            <text x="32" y="226" class="mono">{t(`from · ${noteRecord.from} (the app it came from)`, `from · ${noteRecord.from}（它来自哪个 app）`)}</text>
            {#if phase >= 3}
              <text x="32" y="244" class="detail" fill="var(--eos)">{t('History · no row · no recording kept', '不写历史 · 不留录音')}</text>
              <text x="32" y="258" class="detail" fill="var(--muted)">{t('the note itself is the copy', '笔记本身就是那份记录')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('two separate runs; each run takes one path', '两次单独的运行；每次只走一条路')}</text>
        {:else}
          <rect x="240" y="72" width="240" height="52" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="256" y="94" class="boxtitle">{t('YOU SAY', '你说')}</text>
          <text x="256" y="114" class="detail strong">{noteBase[0].text}</text>

          {#if phase >= 1}
            <line x1="292" y1="126" x2="292" y2="170" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ntArrow)" />
            <rect x="40" y="178" width="306" height="150" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="56" y="202" class="boxtitle">{t('RUN 1 · DICTATION (not a note)', '第 1 次 · 听写（不是笔记）')}</text>
            <rect x="56" y="216" width="254" height="34" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="68" y="239" class="mono">{noteBase[0].text}▌</text>
            <text x="56" y="272" class="detail">{t('typed where the cursor is', '打在光标处')}</text>
            <text x="56" y="296" class="detail">{t('History (past dictations): on → 1 row, off → none', '历史（过去的听写）：开 → 一条，关 → 没有')}</text>
          {/if}

          {#if phase >= 2}
            <line x1="428" y1="126" x2="428" y2="170" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ntArrow)" />
            <rect x="374" y="178" width="306" height="200" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="390" y="202" class="boxtitle">{t('RUN 2 · CLEAN NOTE', '第 2 次 · 干净的笔记')}</text>
            <text x="390" y="220" class="detail">{t('clean = speech-to-text (voice→words) did not fail', '干净 = 语音识别（声音→文字）没有失败')}</text>
            <text x="390" y="238" class="detail">{t('the words may still be wrong', '文字仍可能不对')}</text>
            <text x="390" y="260" class="mono">{t(`id · ${noteRecord.id} (this note's unique name)`, `id · ${noteRecord.id}（这条笔记唯一的编号）`)}</text>
            <text x="390" y="278" class="mono">text · {noteRecord.text}</text>
            <text x="390" y="296" class="mono">{t(`when · ${noteRecord.when} (time saved)`, `when · ${noteRecord.when}（保存的时间）`)}</text>
            <text x="390" y="314" class="mono">{t(`from · ${noteRecord.from} (the app it came from)`, `from · ${noteRecord.from}（它来自哪个 app）`)}</text>
            {#if phase >= 3}
              <text x="390" y="338" class="detail" fill="var(--eos)">{t('History · no row · no recording kept', '不写历史 · 不留录音')}</text>
              <text x="390" y="358" class="detail" fill="var(--muted)">{t('the note itself is the copy', '笔记本身就是那份记录')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('same sentence, two separate runs; each run takes one path', '同一句话，两次单独的运行；每次只走一条路')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('SAVED, OR SAVED AND IN HISTORY', '存下来，或者存下还留历史')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('clean recognition against a failed Final that kept live text', '干净识别，对比保住实时文字的失败 Final')}</text>

        {#if phone}
          <rect x="16" y="62" width="268" height="200" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="32" y="84" class="boxtitle">{t('RUN 1 · CLEAN RECOGNITION', '第 1 次 · 干净识别')}</text>
          {#if phase >= 1}
            <rect x="32" y="96" width="236" height="42" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="44" y="122" class="mono">{noteBase[0].text}</text>
            <text x="32" y="160" class="detail" fill="var(--muted)">{t('History · empty', '历史 · 空')}</text>
            <rect x="32" y="172" width="236" height="34" rx="6" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="3 3" />
            <text x="44" y="194" class="detail" fill="var(--muted)">{t('no recording kept', '不留录音')}</text>
            <text x="32" y="234" class="detail">{t('Saved to Notes', '已存到笔记')}</text>
            <text x="32" y="254" class="detail" fill="var(--muted)">{t('the page reloads itself', '笔记页会重新读一遍')}</text>
          {/if}

          <rect x="16" y="272" width="268" height="244" rx="9" fill="var(--bg)" stroke="var(--eos)" />
          <text x="32" y="294" class="boxtitle">{t('RUN 2 · FINAL FAILED, LIVE TEXT KEPT', '第 2 次 · FINAL 失败，保住实时文字')}</text>
          {#if phase >= 2}
            <rect x="32" y="306" width="236" height="42" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="44" y="332" class="mono">{noteBase[0].text}</text>
            <text x="32" y="366" class="detail" fill="var(--muted)">{t('saved from the live text', '由实时文字存下')}</text>
            <rect x="32" y="380" width="236" height="92" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="44" y="400" class="mono">{t('History · 1 row', '历史 · 一条')}</text>
            <text x="44" y="420" class="detail" fill="var(--muted)">{t('recording kept for retry', '为了重试留着录音')}</text>
            {#if phase >= 3}
              <text x="44" y="448" class="detail accent">{t('Retry · recognised again', '重试 · 又识别了一次')}</text>
            {/if}
            {#if phase >= 3}
              <text x="32" y="494" class="detail" fill="var(--accent)">{t('the note stays as saved', '笔记仍是存下的那条')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('History off keeps no row or recording', '历史关着就不留记录和录音')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Retry can fail again; the note stays', '重试也可能再失败；笔记不变')}</text>
        {:else}
          <rect x="26" y="76" width="330" height="300" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="42" y="100" class="boxtitle">{t('RUN 1 · CLEAN RECOGNITION', '第 1 次 · 干净识别')}</text>
          {#if phase >= 1}
            <rect x="42" y="116" width="298" height="46" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="56" y="144" class="mono">{noteBase[0].text}</text>
            <text x="42" y="190" class="detail">{t('History · empty', '历史 · 空')}</text>
            <rect x="42" y="204" width="298" height="40" rx="6" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="3 3" />
            <text x="56" y="229" class="detail" fill="var(--muted)">{t('no recording kept', '不留录音')}</text>
            <text x="42" y="276" class="detail accent">{t('Saved to Notes', '已存到笔记')}</text>
            <text x="42" y="300" class="detail" fill="var(--muted)">{t('the Notes page reloads itself', '笔记页会重新读一遍')}</text>
            <text x="42" y="324" class="detail" fill="var(--muted)">{t('no History row is written', '不写历史记录')}</text>
          {/if}

          <rect x="382" y="76" width="312" height="300" rx="9" fill="var(--bg)" stroke="var(--eos)" />
          <text x="398" y="100" class="boxtitle">{t('RUN 2 · FINAL FAILED, LIVE TEXT KEPT', '第 2 次 · FINAL 失败，保住实时文字')}</text>
          {#if phase >= 2}
            <rect x="398" y="116" width="280" height="46" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="412" y="144" class="mono">{noteBase[0].text}</text>
            <text x="398" y="180" class="detail" fill="var(--muted)">{t('saved from the live text', '由实时文字存下')}</text>
            <rect x="398" y="196" width="280" height="104" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="412" y="218" class="mono">{t('History · 1 row', '历史 · 一条')}</text>
            <text x="412" y="240" class="detail" fill="var(--muted)">{t('recording kept for retry', '为了重试留着录音')}</text>
            {#if phase >= 3}
              <text x="412" y="272" class="detail accent">{t('Retry · recognised again', '重试 · 又识别了一次')}</text>
            {/if}
            {#if phase >= 3}
              <text x="412" y="326" class="detail" fill="var(--accent)">{t('the note stays as saved', '笔记仍是存下的那条')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('two separate runs; History off keeps no row or recording', '两次单独的运行；历史关着就不留记录和录音')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Retry can fail again; the note stays', '重试也可能再失败；笔记不变')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('THE NOTES PAGE', '笔记页')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('newest first; edit in place', '从新到旧；就在原位改')}</text>

        {#if phone}
          <text x="20" y="72" class="boxtitle">{t(`NOTES · ${rows.length}`, `笔记 · ${rows.length}`)}</text>
          <text x="20" y="94" class="detail" fill="var(--muted)">{t('Shortcut: right ⌘', '快捷键：右 ⌘')}</text>
          {#each rows as row, i}
            <rect x="16" y={112 + i * 114} width="268" height="104" rx="8" fill="var(--bg)" stroke={i === 0 && phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            {#if i === 0 && phase >= 1 && phase < 2}
              <rect x="28" y={122 + i * 114} width="200" height="44" rx="4" fill="var(--bg)" stroke="var(--line)" />
              <text x="34" y={145 + i * 114} class="detail">{row.text}</text>
              <text x="28" y={186 + i * 114} class="detail accent">{t('Save', '保存')}</text>
              <text x="78" y={186 + i * 114} class="detail" fill="var(--muted)">{t('Cancel', '取消')}</text>
            {:else}
              <text x="28" y={140 + i * 114} class="mono">{i === 0 && phase >= 2 ? editedText : row.text}</text>
              <text x="28" y={162 + i * 114} class="detail" fill="var(--muted)">{row.when} · {row.app}{i === 0 && phase >= 2 ? t(' · edited', ' · 已编辑') : ''}</text>
              <text x="28" y={196 + i * 114} class="detail" fill="var(--accent)">{t('Copy', '复制')}</text>
              <text x="84" y={196 + i * 114} class="detail">{t('Edit', '编辑')}</text>
              <text x="136" y={196 + i * 114} class="detail" fill="var(--eos)">{t('Delete', '删除')}</text>
            {/if}
          {/each}
          {#if phase >= 3}
            <text x="20" y="356" class="detail" fill="var(--muted)" text-decoration="line-through">{t('deleted · call the plumber', '已删除 · call the plumber')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('clearing History keeps these notes', '清空历史会留下这些笔记')}</text>
        {:else}
          <text x="40" y="86" class="boxtitle">{t(`NOTES · ${rows.length}`, `笔记 · ${rows.length}`)}</text>
          <text x="40" y="110" class="detail" fill="var(--muted)">{t('Shortcut: right ⌘', '快捷键：右 ⌘')}</text>
          <text x="680" y="86" text-anchor="end" class="detail" fill="var(--muted)">{t('newest first', '从新到旧')}</text>

          {#each rows as row, i}
            <g>
              <rect x="30" y={128 + i * 90} width="660" height="80" rx="8" fill="var(--bg)" stroke={i === 0 && phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
              {#if i === 0 && phase >= 1 && phase < 2}
                <rect x="44" y={138 + i * 90} width="430" height="40" rx="4" fill="var(--bg)" stroke="var(--line)" />
                <text x="54" y={163 + i * 90} class="detail">{row.text}</text>
                <text x="490" y={163 + i * 90} class="detail accent">{t('Save', '保存')}</text>
                <text x="548" y={163 + i * 90} class="detail" fill="var(--muted)">{t('Cancel', '取消')}</text>
                <text x="44" y={196 + i * 90} class="detail" fill="var(--muted)">{t('time and source app stay', '时间和来源 App 不变')}</text>
              {:else}
                <text x="44" y={158 + i * 90} class="mono">{i === 0 && phase >= 2 ? editedText : row.text}</text>
                <text x="44" y={184 + i * 90} class="detail" fill="var(--muted)">{row.when} · {row.app}{i === 0 && phase >= 2 ? t(' · edited', ' · 已编辑') : ''}</text>
                <text x="520" y={172 + i * 90} class="detail accent">{t('Copy', '复制')}</text>
                <text x="574" y={172 + i * 90} class="detail">{t('Edit', '编辑')}</text>
                <text x="626" y={172 + i * 90} class="detail" fill="var(--eos)">{t('Delete', '删除')}</text>
              {/if}
            </g>
          {/each}
          {#if phase >= 3}
            <text x="40" y="326" class="detail" fill="var(--muted)" text-decoration="line-through">{t('deleted · call the plumber', '已删除 · call the plumber')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('edit saves back into the same note; clearing History keeps notes', '编辑写回同一条笔记；清空历史不删笔记')}</text>
        {/if}
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? W - 72 : 640} y={phone ? 14 : 20} label="" minPx={10} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  :global(.viz) .title { font-size: 13px; font-weight: 650; fill: var(--fg); }
  :global(.viz) .subtitle { font-size: 10.5px; fill: var(--muted); }
  :global(.viz) .detail { font-size: 10px; fill: var(--fg); }
  :global(.viz) .detail.accent { fill: var(--accent); }
  :global(.viz) .detail.muted { fill: var(--muted); }
</style>
