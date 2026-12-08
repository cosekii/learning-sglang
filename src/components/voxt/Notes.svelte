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
    caption: 'A note starts with one key: a single tap of right ⌘. It uses the same microphone and cleanup as a dictation.',
    captionZh: '笔记从一次按键开始：单按右 ⌘。它用的麦克风和整理和听写一样。',
  }, {
    caption: 'A dictation types its words where the cursor is. A note is saved to its own list instead, with no History row.',
    captionZh: '听写把文字打在光标处。笔记不这样做，它存进自己的一张表，也不写历史。',
  }, {
    caption: 'If recognition fails or you cancel, the note becomes a History row with its recording. Retry fixes that row, never the note.',
    captionZh: '识别失败或你取消时，这条笔记变成一条带录音的历史。重试改的是那条历史，不是笔记。',
  }, {
    caption: 'The Notes page lists newest first, each with Copy, Edit and Delete. Edit writes back into the same note; clearing History keeps notes.',
    captionZh: '笔记页从新到旧列出每一条，带复制、编辑和删除。编辑写回同一条笔记；清空历史不会删笔记。',
  }];

  const ariaLabels = [{
    en: 'A large right Command key is tapped once and opens a note session, a Transcribe session marked note. A side card says that in an older settings document that already used right Command for another shortcut, the note key starts off, and the Notes page shows how to set one.',
    zh: '一枚大大的右 Command 键被单按一次，打开一个笔记会话，也就是标了 note 的听写会话。旁边一张卡说，如果一份旧设置里别的快捷键已经单按右 Command，升级后笔记键一开始是关的，笔记页会告诉你怎么设。',
  }, {
    en: 'One spoken sentence, buy oat milk, has two destinations. On the left Transcribe types it at the cursor. On the right the same words are written as one row in the notes table, with id, text, created time and source app, and the side note says a saved note writes no History row and keeps no recording.',
    zh: '一句话 buy oat milk 有两个去向。左边听写把它打进光标处。右边同样的话写成笔记表里的一行，带 id、正文、创建时间和来源 App；旁边说明存好的笔记不写历史，也不留录音。',
  }, {
    en: 'Two labelled panels compare a saved note with a failed or cancelled one. In SAVED the note row appears and History stays empty. In FAILED OR CANCELLED the note is only a dashed outline while a History row appears with a recording, and its Retry chip is shown. A footer says clearing History keeps notes.',
    zh: '两个标好名字的面板对照一条存好的笔记和一条失败或取消的笔记。SAVED 里笔记行出现，历史是空的。FAILED OR CANCELLED 里笔记只剩虚线框，同时出现一条带录音的历史，历史行上有重试。页脚说清空历史不会删笔记。',
  }, {
    en: 'The Notes page lists three notes newest first, each with its time, source app, and Copy, Edit and Delete. The first row opens its edit box, Save writes the new text back into the same note with its time and app, then a second note is deleted. A footer says History can be cleared and these notes stay.',
    zh: '笔记页从新到旧列出三条笔记，每条带时间、来源 App，以及复制、编辑、删除。第一行打开编辑框，保存把新文字写回同一条笔记，时间和 App 不变；随后第二条被删掉。页脚说历史可以清空，这些笔记留着。',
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
  const H = $derived((phone ? [470, 490, 540, 590] : [380, 420, 440, 440])[step]);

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

  const noteText = ['buy oat milk', 'call the plumber', 'book a table for four'];
  const noteWhen = ['2 min ago', 'today', 'yesterday'];
  const noteApp = ['Notes', 'Mail', 'Safari'];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-step0-recording={step === 0 ? (phase >= 2 ? 'yes' : 'no') : 'n/a'}
  data-step1-saved={step === 1 ? (phase >= 2 ? 'yes' : 'no') : 'n/a'}
  data-step2-history={step === 2 ? (phase >= 2 ? 'yes' : 'no') : 'n/a'}
  data-step3-edited={step === 3 ? (phase >= 2 ? 'yes' : 'no') : 'n/a'}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="ntArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('ONE KEY STARTS A NOTE', '一个键开始一条笔记')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('a single tap, not a chord', '单按一下，不是组合键')}</text>

        {#if phone}
          <rect x="72" y="66" width="156" height="72" rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" stroke-width={phase >= 1 ? 2 : 1} />
          <text x="150" y="96" text-anchor="middle" class="mono strong">{t('right ⌘', '右 ⌘')}</text>
          <text x="150" y="118" text-anchor="middle" class="detail">{t('tap once', '单按一次')}</text>

          <line x1="150" y1="142" x2="150" y2="162" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ntArrow)" />

          <rect x="20" y="168" width="260" height="128" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="34" y="190" class="boxtitle">{t('NOTE SESSION', '笔记会话')}</text>
          <text x="34" y="214" class="detail">{t('same microphone', '同一支麦克风')}</text>
          <text x="34" y="236" class="detail">{t('same cleanup', '同样的整理')}</text>
          <text x="34" y="258" class="mono">{t('note: true', 'note：true')}</text>
          {#if phase >= 2}
            <circle cx="40" cy="280" r="4" fill="var(--accent)" />
            <text x="52" y="284" class="detail accent">{t('recording; tap again to stop', '录音中；再按一次停下')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="20" y="310" width="260" height="96" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y="332" class="boxtitle">{t('OLDER SETTINGS: RIGHT ⌘ TAKEN', '旧设置：右 ⌘ 被占用')}</text>
            <text x="34" y="356" class="detail">{t('note starts Off', '笔记一开始是关的')}</text>
            <text x="34" y="378" class="detail" fill="var(--muted)">{t('set a key on the Notes page', '去笔记页设一个键')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('the key starts and stops the same session', '同一个键开始，也结束这个会话')}</text>
        {:else}
          <rect x="60" y="104" width="190" height="104" rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" stroke-width={phase >= 1 ? 2 : 1} />
          <text x="155" y="146" text-anchor="middle" class="mono strong" style="font-size:15px">{t('right ⌘', '右 ⌘')}</text>
          <text x="155" y="172" text-anchor="middle" class="detail">{t('single tap', '单按一次')}</text>

          <line x1="254" y1="156" x2="304" y2="156" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ntArrow)" />

          <rect x="308" y="88" width="250" height="150" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="324" y="112" class="boxtitle">{t('NOTE SESSION', '笔记会话')}</text>
          <text x="324" y="140" class="detail">{t('same microphone and cleanup', '同一支麦克风、同样的整理')}</text>
          <text x="324" y="164" class="mono">{t('note: true', 'note：true')}</text>
          {#if phase >= 2}
            <circle cx="330" cy="198" r="4" fill="var(--accent)" />
            <text x="342" y="202" class="detail accent">{t('recording; tap it again to stop', '录音中；再按一次停下')}</text>
          {/if}

          <rect x="578" y="88" width="118" height="150" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="590" y="110" class="boxtitle">{t('OLDER: TAKEN?', '旧设置被占？')}</text>
          <text x="590" y="140" class="detail" fill={phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{t('note starts Off', '笔记关着')}</text>
          <text x="590" y="164" class="detail" fill="var(--muted)">{t('set a key on', '去笔记页')}</text>
          <text x="590" y="182" class="detail" fill="var(--muted)">{t('the Notes page', '设一个键')}</text>

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('one tap starts the same session; another tap stops it', '单按一次开始同一个会话；再按一次停下')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('WHERE THE WORDS GO', '文字去了哪里')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('same sentence, two destinations', '同一句话，两个去向')}</text>

        {#if phone}
          <rect x="20" y="64" width="260" height="46" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="34" y="84" class="boxtitle">{t('YOU SAY', '你说')}</text>
          <text x="34" y="102" class="detail strong">{noteText[0]}</text>

          <rect x="20" y="124" width="260" height="88" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="34" y="146" class="boxtitle">{t('TRANSCRIBE', '听写')}</text>
          {#if phase >= 1}
            <text x="34" y="172" class="mono">{noteText[0]}▌</text>
            <text x="34" y="194" class="detail" fill="var(--muted)">{t('typed at the cursor', '打进光标处')}</text>
          {/if}

          <rect x="20" y="226" width="260" height="158" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="34" y="248" class="boxtitle">{t('SAVE A NOTE', '存成笔记')}</text>
          {#if phase >= 2}
            <text x="34" y="270" class="mono">{t('notes · one row', 'notes 表 · 一行')}</text>
            <text x="34" y="292" class="mono">id · note</text>
            <text x="34" y="312" class="mono">when · now</text>
            <text x="34" y="332" class="mono">from · Notes</text>
          {/if}
          {#if phase >= 3}
            <text x="34" y="358" class="detail" fill="var(--eos)">{t('no History row · no recording', '不写历史 · 不留录音')}</text>
            <text x="34" y="376" class="detail" fill="var(--muted)">{t('the note itself is the copy', '笔记本身就是那份记录')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a saved note is kept by the Notes page, not by History', '存好的笔记由笔记页保管，不在历史里')}</text>
        {:else}
          <rect x="240" y="72" width="240" height="52" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="256" y="94" class="boxtitle">{t('YOU SAY', '你说')}</text>
          <text x="256" y="114" class="detail strong">{noteText[0]}</text>

          <line x1="292" y1="126" x2="292" y2="170" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ntArrow)" />
          <line x1="428" y1="126" x2="428" y2="170" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#ntArrow)" />

          <rect x="40" y="178" width="306" height="150" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="56" y="202" class="boxtitle">{t('TRANSCRIBE', '听写')}</text>
          {#if phase >= 1}
            <rect x="56" y="216" width="254" height="34" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="68" y="239" class="mono">{noteText[0]}▌</text>
            <text x="56" y="272" class="detail">{t('typed where the cursor is', '打在光标所在的地方')}</text>
            <text x="56" y="296" class="detail" fill="var(--muted)">{t('the app gets the words', '文字进了那个 app')}</text>
          {/if}

          <rect x="374" y="178" width="306" height="188" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="390" y="202" class="boxtitle">{t('SAVE A NOTE', '存成笔记')}</text>
          {#if phase >= 2}
            <text x="390" y="226" class="mono">{t('notes · one row', 'notes 表 · 一行')}</text>
            <text x="390" y="248" class="mono">id · note</text>
            <text x="390" y="268" class="mono">text · {noteText[0]}</text>
            <text x="390" y="288" class="mono">when · now</text>
            <text x="390" y="308" class="mono">from · Notes</text>
          {/if}
          {#if phase >= 3}
            <text x="390" y="336" class="detail" fill="var(--eos)">{t('no History row · no recording', '不写历史 · 不留录音')}</text>
            <text x="390" y="356" class="detail" fill="var(--muted)">{t('the note itself is the copy', '笔记本身就是那份记录')}</text>
          {/if}

          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('a saved note is kept by the Notes page, not by History; retry, clearing and export are Ch. 9', '存好的笔记由笔记页保管，不在历史里；重试、清空和导出看第 9 章')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('SAVED, OR LEFT FOR RETRY', '存下来，还是留给重试')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('the successful note and the failed one are different', '成功的笔记和失败的那条不是一回事')}</text>

        {#if phone}
          <rect x="16" y="62" width="268" height="206" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="32" y="84" class="boxtitle">{t('SAVED', '存好了')}</text>
          {#if phase >= 1}
            <rect x="32" y="96" width="236" height="42" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="44" y="122" class="mono">{noteText[0]}</text>
            <text x="32" y="160" class="detail" fill="var(--muted)">{t('History · empty', '历史 · 空')}</text>
            <rect x="32" y="172" width="236" height="34" rx="6" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="3 3" />
            <text x="44" y="194" class="detail" fill="var(--muted)">{t('no recording kept', '不留录音')}</text>
            <text x="32" y="228" class="detail">{t('Saved to Notes', '已存到笔记')}</text>
            <text x="32" y="250" class="detail" fill="var(--muted)">{t('the page reloads itself', '笔记页会重新读一遍')}</text>
          {/if}

          <rect x="16" y="280" width="268" height="238" rx="9" fill="var(--bg)" stroke="var(--eos)" />
          <text x="32" y="302" class="boxtitle">{t('FAILED OR CANCELLED', '失败或取消')}</text>
          {#if phase >= 2}
            <rect x="32" y="314" width="236" height="38" rx="6" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="4 4" />
            <text x="44" y="338" class="detail" fill="var(--muted)">{t('no note saved', '没有存下笔记')}</text>
            <rect x="32" y="364" width="236" height="62" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="44" y="384" class="mono">{t('History · 1 row', '历史 · 一条')}</text>
            <text x="44" y="404" class="detail" fill="var(--muted)">{t('recording kept for retry', '为了重试留着录音')}</text>
            {#if phase >= 3}
              <text x="44" y="444" class="detail accent">{t('Retry fixes this row', '重试改的是这一条')}</text>
              <text x="44" y="466" class="detail" fill="var(--muted)">{t('the note stays absent', '笔记还是不在')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('clearing History keeps notes', '清空历史不删笔记')}</text>
        {:else}
          <rect x="26" y="76" width="330" height="270" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x="42" y="100" class="boxtitle">{t('SAVED', '存好了')}</text>
          {#if phase >= 1}
            <rect x="42" y="116" width="298" height="46" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="56" y="144" class="mono">{noteText[0]}</text>
            <text x="42" y="188" class="detail">{t('History · empty', '历史 · 空')}</text>
            <rect x="42" y="202" width="298" height="40" rx="6" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="3 3" />
            <text x="56" y="227" class="detail" fill="var(--muted)">{t('no recording kept', '不留录音')}</text>
            <text x="42" y="270" class="detail accent">{t('Saved to Notes', '已存到笔记')}</text>
            <text x="42" y="294" class="detail" fill="var(--muted)">{t('the Notes page reloads itself', '笔记页会重新读一遍')}</text>
            <text x="42" y="322" class="detail" fill="var(--muted)">{t('no History row is written', '不写历史记录')}</text>
          {/if}

          <rect x="382" y="76" width="312" height="270" rx="9" fill="var(--bg)" stroke="var(--eos)" />
          <text x="398" y="100" class="boxtitle">{t('FAILED OR CANCELLED', '失败或取消')}</text>
          {#if phase >= 2}
            <rect x="398" y="116" width="280" height="40" rx="6" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="4 4" />
            <text x="412" y="141" class="detail" fill="var(--muted)">{t('no note saved', '没有存下笔记')}</text>
            <rect x="398" y="172" width="280" height="74" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="412" y="194" class="mono">{t('History · 1 row', '历史 · 一条')}</text>
            <text x="412" y="216" class="detail" fill="var(--muted)">{t('recording kept for retry', '为了重试留着录音')}</text>
            {#if phase >= 3}
              <text x="412" y="270" class="detail accent">{t('Retry fixes this History row', '重试改的是这条历史')}</text>
              <text x="412" y="294" class="detail" fill="var(--muted)">{t('the note stays absent', '笔记还是不在')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('two labelled examples: one ends saved, the other ends in History; clearing History keeps notes', '两个标好的例子：一个存成笔记，一个落进历史；清空历史不删笔记')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t('THE NOTES PAGE', '笔记页')}</text>
        <text x={W / 2} y={phone ? 44 : 50} text-anchor="middle" class="subtitle">{t('newest first; edit in place', '从新到旧；就在原位改')}</text>

        {#if phone}
          <text x="20" y="72" class="boxtitle">{t('NOTES · 3', '笔记 · 3')}</text>
          <text x="20" y="94" class="detail" fill="var(--muted)">{t('Shortcut: right ⌘', '快捷键：右 ⌘')}</text>
          {#each noteText as text, i}
            {#if !(phase >= 3 && i === 1)}
              <rect x="16" y={112 + i * 116} width="268" height="104" rx="8" fill="var(--bg)" stroke={i === 0 && phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
              {#if i === 0 && phase >= 1 && phase < 2}
                <rect x="28" y={122 + i * 116} width="200" height="44" rx="4" fill="var(--bg)" stroke="var(--line)" />
                <text x="34" y={145 + i * 116} class="detail">{text}</text>
                <text x="28" y={186 + i * 116} class="detail accent">{t('Save', '保存')}</text>
                <text x="78" y={186 + i * 116} class="detail" fill="var(--muted)">{t('Cancel', '取消')}</text>
              {:else}
                <text x="28" y={140 + i * 116} class="mono">{i === 0 && phase >= 2 ? t('buy oat milk soon', 'buy oat milk soon') : text}</text>
                <text x="28" y={162 + i * 116} class="detail" fill="var(--muted)">{noteWhen[i]} · {noteApp[i]}</text>
                <text x="28" y={196 + i * 116} class="detail" fill="var(--accent)">{t('Copy', '复制')}</text>
                <text x="84" y={196 + i * 116} class="detail">{t('Edit', '编辑')}</text>
                <text x="136" y={196 + i * 116} class="detail" fill="var(--eos)">{t('Delete', '删除')}</text>
              {/if}
            {/if}
          {/each}
          {#if phase >= 3}
            <text x="20" y="466" class="detail">{t('one note deleted: 2 notes', '删掉一条：剩 2 条')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('clearing History keeps these notes', '清空历史会留下这些笔记')}</text>
        {:else}
          <text x="40" y="86" class="boxtitle">{t('NOTES · 3', '笔记 · 3')}</text>
          <text x="40" y="110" class="detail" fill="var(--muted)">{t('Shortcut: right ⌘', '快捷键：右 ⌘')}</text>
          <text x="680" y="86" text-anchor="end" class="detail" fill="var(--muted)">{t('newest first', '从新到旧')}</text>

          {#each noteText as text, i}
            {#if !(phase >= 3 && i === 1)}
              <g>
                <rect x="30" y={128 + i * 92} width="660" height="80" rx="8" fill="var(--bg)" stroke={i === 0 && phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
                {#if i === 0 && phase >= 1 && phase < 2}
                  <rect x="44" y={138 + i * 92} width="430" height="40" rx="4" fill="var(--bg)" stroke="var(--line)" />
                  <text x="54" y={163 + i * 92} class="detail">{text}</text>
                  <text x="490" y={163 + i * 92} class="detail accent">{t('Save', '保存')}</text>
                  <text x="548" y={163 + i * 92} class="detail" fill="var(--muted)">{t('Cancel', '取消')}</text>
                  <text x="44" y={196 + i * 92} class="detail" fill="var(--muted)">{t('time and source app stay', '时间和来源 App 不变')}</text>
                {:else}
                  <text x="44" y={158 + i * 92} class="mono">{i === 0 && phase >= 2 ? t('buy oat milk soon', 'buy oat milk soon') : text}</text>
                  <text x="44" y={184 + i * 92} class="detail" fill="var(--muted)">{noteWhen[i]} · {noteApp[i]}</text>
                  <text x="520" y={172 + i * 92} class="detail accent">{t('Copy', '复制')}</text>
                  <text x="574" y={172 + i * 92} class="detail">{t('Edit', '编辑')}</text>
                  <text x="626" y={172 + i * 92} class="detail" fill="var(--eos)">{t('Delete', '删除')}</text>
                {/if}
              </g>
            {/if}
          {/each}
          {#if phase >= 3}
            <text x="40" y="416" class="detail">{t('one note deleted: 2 notes left', '删掉一条：剩 2 条')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('edit saves back into the same note; clearing History keeps notes', '编辑写回同一条笔记；清空历史不删笔记')}</text>
        {/if}
      {/if}

      <LoopProgress ms={lapMs} {lap} x={phone ? W - 84 : 640} y={phone ? 14 : 20} minPx={10} />
    </svg>
  </div>
  <StepControls bind:step total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} {prev} {next} />
</figure>

<style>
  :global(.viz) .title { font-size: 13px; font-weight: 650; fill: var(--fg); }
  :global(.viz) .subtitle { font-size: 10.5px; fill: var(--muted); }
  :global(.viz) .detail { font-size: 10px; fill: var(--fg); }
  :global(.viz) .detail.accent { fill: var(--accent); }
  :global(.viz) .detail.muted { fill: var(--muted); }
</style>
