<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    HISTORY_ITEM_ID,
    HISTORY_REPLY_TURN,
    HISTORY_CONTENT_INDEX,
    HISTORY_INTERRUPT_TEXT,
    HISTORY_EARLIER_USER_TEXT,
    HISTORY_NEXT_USER_TEXT,
    HISTORY_SYSTEM_PROMPT,
    HISTORY_CUT_REPLY_NOTE,
    HISTORY_REPLY_FIRST_SENTENCE,
    HISTORY_REPLY_UNFINISHED_SENTENCE,
    HISTORY_REPLY_FULL_TEXT,
    HISTORY_REPLY_WORDS,
    HISTORY_REPLY_CHAR_COUNT,
    HISTORY_DELIVERED_MS,
    HISTORY_INITIAL_HEARD_MS,
    HISTORY_INITIAL_CUT,
    HISTORY_INITIAL_UNCERTAIN_MS,
    HISTORY_LATE_HEARD_MS,
    HISTORY_LATE_CUT,
    HISTORY_LATE_UNCERTAIN_MS,
    HISTORY_LATE_ADDED_CHAR_COUNT,
    HISTORY_WORD_ENDS,
    HISTORY_TIME_SCALE_MAX_MS,
  } from '../../omni/numbers';

  type Scene = 'position' | 'route' | 'cut' | 'recut' | 'prompt';
  type Step = {
    scene: Scene;
    caption: string;
    captionZh: string;
    title: string;
    titleZh: string;
    phoneTitle: string;
    phoneTitleZh: string;
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const wrapWords = (value: string, limit: number) => value.split(' ').reduce((lines: string[], word: string) => {
    const current = lines.at(-1);
    if (current === undefined || `${current} ${word}`.length > limit) lines.push(word);
    else lines[lines.length - 1] = `${current} ${word}`;
    return lines;
  }, []);
  const steps: Step[] = [{
    scene: 'position',
    caption: 'Reply A generated 29 characters. A later answer needs a cut position; D = 2,300 ms supplies one.',
    captionZh: '回答 A 生成了 29 个字符。以后的回答需要切点，D = 2,300 ms 提供一个。',
    title: 'A later answer needs an audio cut',
    titleZh: '以后的回答需要声音切点',
    phoneTitle: 'A later answer needs a cut',
    phoneTitleZh: '以后的回答需要切点',
  }, {
    scene: 'route',
    caption: 'The client names item_1 and 1,600 ms. The bridge routes that report to turn 1.',
    captionZh: '客户端报来 item_1 和 1,600 ms。bridge 把它路由到 turn 1。',
    title: 'Route the client report by item name',
    titleZh: '按 item 名字路由客户端报告',
    phoneTitle: 'Route item_1 to turn 1',
    phoneTitleZh: '把 item_1 路由到 turn 1',
  }, {
    scene: 'cut',
    caption: 'The 1,600 ms cut keeps the last completed word end at 1,500 ms. History retains 13 characters.',
    captionZh: '1,600 ms 的切点选在 1,500 ms 的词尾。历史保留 13 个字符。',
    title: 'Cut at the last completed word end',
    titleZh: '切在最后一个完整词尾',
    phoneTitle: 'Keep 13 characters',
    phoneTitleZh: '保留 13 个字符',
  }, {
    scene: 'recut',
    caption: 'A later report raises H to 2,100 ms. The same reply grows from 13 to 19 characters.',
    captionZh: '迟到的报告把 H 改为 2,100 ms。同一回答从 13 个字符增至 19 个。',
    title: 'A late report recuts the same reply',
    titleZh: '迟到的报告重算同一回答',
    phoneTitle: 'Grow from 13 to 19',
    phoneTitleZh: '从 13 个增至 19 个',
  }, {
    scene: 'prompt',
    caption: 'The next prompt keeps 19 characters and adds a cut note. When do three settings apply?',
    captionZh: '下一次 prompt 保留 19 个字符并加裁切说明。三项设置何时生效？',
    title: 'Build the next prompt from repaired history',
    titleZh: '用修复后的历史生成下一次 prompt',
    phoneTitle: 'Repair → settings',
    phoneTitleZh: '修复 → 设置',
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_COUNTS = [5, 5, 8, 6, 7];
  const NO_LOOP_BADGE_STEPS = new Set<number>();
  const PHASE_MS = 1400, REST_MS = 2200;
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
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

  const finalPhase = $derived(PHASE_COUNTS[step] - 1);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? (cur.scene === 'prompt' ? 310 : cur.scene === 'position' || cur.scene === 'cut' ? 360 : 350) : cur.scene === 'prompt' ? 650 : cur.scene === 'cut' || cur.scene === 'recut' ? 610 : 570);
  const delivered = $derived(cur.scene === 'position' && phase < 3 ? null : HISTORY_DELIVERED_MS);
  const heard = $derived(cur.scene === 'prompt' ? HISTORY_LATE_HEARD_MS : cur.scene === 'recut' ? (phase >= 1 ? HISTORY_LATE_HEARD_MS : HISTORY_INITIAL_HEARD_MS) : cur.scene === 'cut' || (cur.scene === 'route' && phase >= 4) ? HISTORY_INITIAL_HEARD_MS : null);
  const positionReady = $derived(delivered !== null || heard !== null);
  const cutPosition = $derived(cur.scene === 'prompt' ? HISTORY_LATE_CUT.cMs : cur.scene === 'recut' ? (phase >= 2 ? HISTORY_LATE_CUT.cMs : HISTORY_INITIAL_CUT.cMs) : cur.scene === 'cut' && phase >= 1 ? HISTORY_INITIAL_CUT.cMs : null);
  const activeCut = $derived(cur.scene === 'prompt' || (cur.scene === 'recut' && phase >= 4) ? HISTORY_LATE_CUT : HISTORY_INITIAL_CUT);
  const noteLines = $derived(wrapWords(HISTORY_CUT_REPLY_NOTE, phone ? 38 : 46));
  const nextUserArrived = $derived(cur.scene === 'prompt' && phase >= 1);
  const oldPublicationOpen = $derived(cur.scene !== 'prompt' || phase < 2);
  const boundaryState = (index: number) => {
    if (phase < index + 2) return 'waiting';
    if (index === 3) return 'rejected';
    if (phase >= 6 && index === 2) return 'selected';
    return 'eligible';
  };
  const timeX = (ms: number, x: number, width: number) => x + (ms / HISTORY_TIME_SCALE_MAX_MS) * width;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 6 : 20} label={t('loops', '循环')} />
      {#if cur.scene === 'position' && !phone}
        <text x="30" y="28" class="title">{t(cur.title, cur.titleZh)}</text>
        <text x="30" y="52" class="small">{t('NEW CONSTRUCTED EXAMPLE · bridge named A item_1 / turn 1 · response.cancel interrupts A', '新构造例 · bridge 把 A 命名为 item_1 / turn 1 · response.cancel 打断 A')}</text>
        <text x="30" y="77" class="small">{t('REPLY A AUDIO → D/H CUT → NEXT LLM PROMPT · without a cut, unheard words look spoken', '回答 A 声音 → D/H 切点 → 下一次 LLM prompt · 不裁切会把没播的文字当成已说过')}</text>
        <text x="30" y="98" class="small">{t('cut = audio time for old text · D = connection handoff · H = client played', '切点 = 旧文本的声音边界 · D = 交给连接 · H = 客户端已播')}</text>

        <g data-reply-item={HISTORY_ITEM_ID} data-reply-turn={HISTORY_REPLY_TURN}>
          <rect x="30" y="126" width="330" height="278" rx="11" fill="var(--bg)" stroke={phase === 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} style="transition:stroke 250ms,stroke-width 250ms" />
          <text x="48" y="153" class="small strong">A · {HISTORY_ITEM_ID} = {t('public name', '公开名字')} · turn {HISTORY_REPLY_TURN} = {t('reply #', '回答编号')}</text>
          <text x="48" y="184" class="small">user: {HISTORY_EARLIER_USER_TEXT}</text>
          <text x="48" y="214" class="small">assistant:</text>
          <text x="48" y="240" class="code">{HISTORY_REPLY_FIRST_SENTENCE}</text>
          <text x="48" y="263" class="code">{HISTORY_REPLY_UNFINISHED_SENTENCE}</text>
          <text x="48" y="296" class="result">{HISTORY_REPLY_CHAR_COUNT} {t('characters generated', '个字符已生成')}</text>
          <text x="48" y="326" class="small">{phase >= 2 ? t('full text + (prefix chars, audio-end ms) pairs saved', '全文和（前缀字符数，声音终点）记录已保存') : t('reply A is playing', '回答 A 正在播放')}</text>
          <text data-heard-ms="unknown" x="48" y="354" class="small">H = ? · {t('no client playback report yet', '客户端还未报告播放位置')}</text>
          <text x="48" y="383" class="small">{t('later user:', '稍后的用户消息：')} {HISTORY_NEXT_USER_TEXT}</text>
        </g>

        <rect x="390" y="126" width="300" height="278" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="408" y="153" class="small strong">{t('WHAT CHANGES AFTER CANCEL', '取消之后发生什么')}</text>
        <g opacity={phase >= 1 ? 1 : 0.18} style="transition:opacity 300ms">
          <rect x="408" y="174" width="264" height="52" rx="8" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="422" y="195" class="small strong">1 · {HISTORY_INTERRUPT_TEXT} → INTERRUPT</text>
          <text x="422" y="216" class="small">{t('the old reply stops', '旧回答停止')}</text>
        </g>
        <g data-delivered-ms={delivered ?? 'unknown'} opacity={phase >= 3 ? 1 : 0.18} style="transition:opacity 300ms">
          <rect x="408" y="240" width="264" height="68" rx="8" fill="var(--accent-soft)" stroke={phase === 3 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 3 ? 3 : 1} />
          <text x="422" y="262" class="small strong">2 · reply.delivered</text>
          <text x="422" y="286" class="result">D = {delivered ?? '?'} ms</text>
        </g>
        <g data-position-ready={positionReady} opacity={phase >= 4 ? 1 : 0.18} style="transition:opacity 300ms">
          <rect x="408" y="322" width="264" height="64" rx="8" fill="var(--accent-soft)" stroke={phase === 4 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 4 ? 3 : 1} />
          <text x="422" y="345" class="small strong">{t('future answer: position ready', '以后的回答：已有切点')}</text>
          <text x="422" y="369" class="small">{t('no next user is queued yet', '下一次用户消息尚未排队')}</text>
        </g>

        <g data-final-record={phase >= 4} opacity={phase >= 4 ? 1 : 0} visibility={phase >= 4 ? 'visible' : 'hidden'} style="transition:opacity 300ms">
          <rect x="30" y="430" width="660" height="94" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="456" class="small strong">{t('FINAL RECORD', '最终记录')}</text>
          <text x="48" y="482" class="small">{HISTORY_REPLY_CHAR_COUNT} {t('characters saved', '个字符已保存')} · D = {delivered ?? '?'} ms · H = ?</text>
          <text x="48" y="507" class="small">{t('A later answer has a position, but no new user has started it.', '以后的回答已有切点，但新用户消息还未启动它。')}</text>
        </g>
        <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t('Constructed values · no session or latency measured', '构造数值 · 未运行 session，未测量延迟')}</text>
      {:else if cur.scene === 'route' && !phone}
        <text x="30" y="28" class="title">{t(cur.title, cur.titleZh)}</text>
        <text x="30" y="52" class="small">{t('SAME REPLY A · D = 2,300 ms · H is still unknown', '同一回答 A · D = 2,300 ms · H 仍未知')}</text>
        <text x="30" y="77" class="small">{t('item_id = public response name · audio_end_ms = client playback end', 'item_id = 公开 response 名字 · audio_end_ms = 客户端播放终点')}</text>
        <text x="30" y="98" class="small">{t('content_index = required first content part; it is not this cascade’s routing key', 'content_index = 必填的第一部分内容，不是这条 cascade 的路由键')}</text>

        <g data-public-truncate opacity={phase >= 1 ? 1 : 0.18} style="transition:opacity 300ms">
          <rect x="30" y="126" width="300" height="220" rx="11" fill="var(--bg)" stroke={phase === 1 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="48" y="153" class="small strong">conversation.item.truncate</text>
          <text x="48" y="187" class="code">item_id: “{HISTORY_ITEM_ID}”</text>
          <text x="48" y="218" class="code">content_index: {HISTORY_CONTENT_INDEX}</text>
          <text x="48" y="249" class="code">audio_end_ms: {HISTORY_INITIAL_HEARD_MS}</text>
          <text x="48" y="286" class="small">{t('the client reports where playback ended', '客户端报告播放到哪里')}</text>
          <text x="48" y="316" class="small">{t('all three fields arrive together', '三个字段一起到达')}</text>
        </g>

        <g data-route-map>
          <rect x="370" y="126" width="320" height="220" rx="11" fill="var(--bg)" stroke={phase === 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
          <text x="388" y="153" class="small strong">SESSION BRIDGE · {t('NAME TO TURN', '名字到 turn')}</text>
          <text x="388" y="187" class="code">item_turns[“{HISTORY_ITEM_ID}”] = {HISTORY_REPLY_TURN}</text>
          <text x="388" y="216" class="small">{phase >= 2 ? t('lookup selects reply A', '查找选中回答 A') : t('map saved when item_1 opened', 'item_1 打开时保存的映射')}</text>
          <g data-internal-truncate opacity={phase >= 3 ? 1 : 0.12} style="transition:opacity 300ms">
            <rect x="388" y="238" width="284" height="88" rx="8" fill="var(--accent-soft)" stroke={phase === 3 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 3 ? 3 : 1} />
            <text x="402" y="261" class="code">{`{ type: “truncate”, turn: ${HISTORY_REPLY_TURN},`}</text>
            <text x="402" y="285" class="code">{`t_ms: ${HISTORY_INITIAL_HEARD_MS} }`}</text>
            <text x="402" y="310" class="small">{t('internal record; no content_index', '内部记录，不带 content_index')}</text>
          </g>
        </g>

        <g data-heard-ms={heard ?? 'unknown'}>
          <rect x="30" y="378" width="660" height="116" rx="11" fill="var(--accent-soft)" stroke={phase === 4 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 4 ? 3 : 1} />
          <text x="48" y="406" class="small strong">REPLY A · {HISTORY_ITEM_ID} · turn={HISTORY_REPLY_TURN}</text>
          <text x="48" y="438" class="result">D = {HISTORY_DELIVERED_MS} ms · H = {heard ?? '?'} ms</text>
          <text x="48" y="469" class="small">{phase >= 4 ? t('the client position now belongs to the same reply', '客户端位置现已写入同一回答') : t('waiting for the routed client position', '等待路由后的客户端位置')}</text>
        </g>
        <text x="360" y="526" text-anchor="middle" class="small strong">{t('item_1 + 1,600 ms → turn 1 → H = 1,600 ms', 'item_1 + 1,600 ms → turn 1 → H = 1,600 ms')}</text>
        <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t('Unknown item IDs fail; they never select the newest reply', '未知 item ID 会报错，不会改选最新回答')}</text>
      {:else if cur.scene === 'cut' && !phone}
        <text x="30" y="28" class="title">{t(cur.title, cur.titleZh)}</text>
        <text x="30" y="52" class="small">D = {HISTORY_DELIVERED_MS} ms · H = {HISTORY_INITIAL_HEARD_MS} ms · {t('same reply A', '同一回答 A')}</text>
        <text x="30" y="77" class="small">{t('forced alignment = optional worker reporting word ends for completed sentences', 'forced 对齐 = 可选 worker，报告已完成句子的词尾')}</text>
        <text x="30" y="98" class="small">{t('the second sentence’s text is complete; its unfinished audio has no boundary here', '第二句文本已完整；本例未完成的声音没有边界点')}</text>

        <rect x="30" y="122" width="405" height="322" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="48" y="148" class="small strong">{t('WORD-END CANDIDATES · ONE AUDIO SCALE', '词尾候选 · 同一时间尺')}</text>
        <line x1="60" y1="177" x2="405" y2="177" stroke="var(--line)" stroke-width="3" />
        {#each HISTORY_WORD_ENDS as point}
          <line x1={timeX(point.audioMs, 60, 345)} y1="170" x2={timeX(point.audioMs, 60, 345)} y2="184" stroke="var(--fg)" />
          <text x={timeX(point.audioMs, 60, 345)} y="198" text-anchor="middle" class="tag">{point.audioMs}</text>
        {/each}
        {#if cutPosition !== null}
          <line data-cut-position-ms={cutPosition} x1={timeX(cutPosition, 60, 345)} y1="174" x2={timeX(cutPosition, 60, 345)} y2="187" stroke="var(--gen)" stroke-width="3" />
          <text x={timeX(cutPosition, 60, 345)} y="168" text-anchor="middle" class="tag strong">C = {cutPosition}</text>
        {/if}
        {#each HISTORY_WORD_ENDS as point, i}
          {@const state = boundaryState(i)}
          {@const y = 214 + i * 54}
          <g data-boundary-index={i} data-state={state}>
            <rect x="48" y={y} width="369" height="44" rx="7" fill={state === 'selected' ? 'var(--accent-soft)' : state === 'rejected' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={state === 'waiting' ? 'var(--line)' : state === 'rejected' ? 'var(--gen)' : 'var(--accent)'} stroke-width={state === 'selected' || (phase === i + 2) ? 3 : 1} style="transition:fill 250ms,stroke 250ms" />
            <text x="58" y={y + 19} class="code">{HISTORY_REPLY_WORDS.slice(0, i + 1).join(' ')}</text>
            <text x="58" y={y + 36} class="tag">{point.textEnd} chars · {point.audioMs} ms</text>
            <text x="405" y={y + 28} text-anchor="end" class="tag strong">{state === 'selected' ? t('KEEP', '选中') : state === 'eligible' ? t('≤ C', '≤ C') : state === 'rejected' ? t('> C', '> C') : '…'}</text>
          </g>
        {/each}

        <rect x="460" y="122" width="230" height="322" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="478" y="148" class="small strong">{t('CUT RECORD', '切点记录')}</text>
        <text x="478" y="180" class="code">C = min(D, H)</text>
        <text data-cut-position-ms={cutPosition ?? 'unknown'} x="478" y="209" class="result">= {cutPosition ?? '?'} ms</text>
        <text x="478" y="244" class="small">{t('last eligible word end', '最后一个合格词尾')}</text>
        <text x="478" y="271" class="result">{phase >= 4 ? `${HISTORY_INITIAL_CUT.textEnd} chars` : '?'}</text>
        <text x="478" y="296" class="result">{phase >= 4 ? `${HISTORY_INITIAL_CUT.boundaryMs} ms` : '?'}</text>
        <g data-reply-heard={phase >= 7 ? HISTORY_INITIAL_CUT.textEnd : 'not-emitted'} opacity={phase >= 7 ? 1 : 0.14} style="transition:opacity 300ms">
          <rect x="478" y="326" width="194" height="80" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="490" y="351" class="small strong">reply.heard</text>
          <text x="490" y="380" class="code">text_end = {phase >= 7 ? HISTORY_INITIAL_CUT.textEnd : '?'}</text>
          <text x="490" y="399" class="tag">{t('kept-prefix report', '保留前缀报告')}</text>
        </g>

        <g data-history-cut={phase >= 6 ? HISTORY_INITIAL_CUT.textEnd : 'not-written'}>
          <rect x="30" y="466" width="660" height="104" rx="11" fill="var(--bg)" stroke={phase === 6 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 6 ? 3 : 1} />
          <text x="48" y="491" class="code">
            {#if phase >= 6}<tspan fill="var(--accent)">One two three</tspan><tspan fill="var(--gen)">{' four.'}</tspan><tspan fill="var(--muted)">{' Five six.'}</tspan>{:else}{HISTORY_REPLY_FULL_TEXT}{/if}
          </text>
          <text x="48" y="519" class="small">slice(0, {HISTORY_INITIAL_CUT.textEnd}).trimEnd() = “{phase >= 6 ? HISTORY_INITIAL_CUT.keptText : '?'}”</text>
          <text x="48" y="546" class="small">{phase >= 6 ? `${HISTORY_INITIAL_HEARD_MS} − ${HISTORY_INITIAL_CUT.boundaryMs} = ${HISTORY_INITIAL_UNCERTAIN_MS} ms ${t('into “four.” · uncertain = true', '进入「four.」· uncertain = true')}` : t('cut and uncertainty are not written yet', '切点和不确定标记尚未写入')}</text>
        </g>
        <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t('Blue = kept · orange = heard fragment without a completed word end · grey = dropped', '蓝 = 保留 · 橙 = 听过但没有完整词尾的片段 · 灰 = 删除')}</text>
      {:else if cur.scene === 'recut' && !phone}
        <text x="30" y="28" class="title">{t(cur.title, cur.titleZh)}</text>
        <text x="30" y="52" class="small">{t('SAME item_1 / turn=1 · full text + timing pairs survived the Step 3 client cut', '同一 item_1 / turn=1 · 全文和时间记录在第 3 步客户端裁切后仍保留')}</text>
        <text x="30" y="77" class="small">{t('A later client position can grow the prefix, but never beyond D', '迟到的客户端位置可以增长前缀，但不能超过 D')}</text>
        <text x="30" y="98" class="small">ended_response = {HISTORY_ITEM_ID} · {t('public heard updates are still open', '公开 heard 更新仍开放')}</text>

        <rect x="30" y="122" width="405" height="342" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="48" y="148" class="small strong">{t('CURRENT RECORD · CHANGES IN PLACE', '当前记录 · 原地变化')}</text>
        <text x="48" y="182" class="small">D = {HISTORY_DELIVERED_MS} ms</text>
        <text data-heard-ms={heard} x="48" y="214" class="result">H: {HISTORY_INITIAL_HEARD_MS} → {phase >= 1 ? HISTORY_LATE_HEARD_MS : '?'} ms</text>
        <text data-cut-position-ms={cutPosition} x="48" y="248" class="result">C: {HISTORY_INITIAL_CUT.cMs} → {phase >= 2 ? HISTORY_LATE_CUT.cMs : '?'} ms</text>
        <text x="48" y="281" class="small">{t('selected word end', '选中的词尾')}</text>
        <text x="48" y="309" class="result">{phase >= 3 ? `${HISTORY_LATE_CUT.textEnd} chars / ${HISTORY_LATE_CUT.boundaryMs} ms` : `${HISTORY_INITIAL_CUT.textEnd} chars / ${HISTORY_INITIAL_CUT.boundaryMs} ms`}</text>
        <g data-selected-boundary={phase >= 3 ? HISTORY_LATE_CUT.textEnd : HISTORY_INITIAL_CUT.textEnd}>
          <rect x="48" y="330" width="172" height="46" rx="7" fill={phase < 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase < 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase < 3 ? 2 : 1} />
          <text x="58" y="358" class="code">13 / 1,500 ms</text>
          <rect x="242" y="330" width="172" height="46" rx="7" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 3 ? 2 : 1} />
          <text x="252" y="358" class="code">19 / 2,000 ms</text>
        </g>
        <text data-history-cut={activeCut.textEnd} x="48" y="410" class="result">text_end: {HISTORY_INITIAL_CUT.textEnd} → {phase >= 4 ? HISTORY_LATE_CUT.textEnd : '?'} {t('chars', '字符')}</text>
        <text x="48" y="438" class="small">{phase >= 4 ? `${HISTORY_INITIAL_CUT.textEnd} + ${HISTORY_LATE_ADDED_CHAR_COUNT} = ${HISTORY_LATE_CUT.textEnd}` : t('waiting for the new prefix', '等待新前缀')}</text>

        <rect x="460" y="122" width="230" height="342" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="478" y="148" class="small strong">{t('MUTATION RECEIPTS', '变化凭据')}</text>
        <rect x="478" y="168" width="194" height="104" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="490" y="192" class="small strong">{t('FIRST REPORT', '第一次报告')}</text>
        <text x="490" y="218" class="code">H = {HISTORY_INITIAL_HEARD_MS}</text>
        <text x="490" y="242" class="code">text_end = {HISTORY_INITIAL_CUT.textEnd}</text>
        <text x="490" y="263" class="tag">reply.heard({HISTORY_INITIAL_CUT.textEnd})</text>
        <g data-reply-heard={phase >= 5 ? HISTORY_LATE_CUT.textEnd : 'not-emitted'} opacity={phase >= 5 ? 1 : 0.14} style="transition:opacity 300ms">
          <rect x="478" y="292" width="194" height="144" rx="8" fill="var(--accent-soft)" stroke={phase === 5 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 5 ? 3 : 1} />
          <text x="490" y="317" class="small strong">{t('LATE REPORT', '迟到报告')}</text>
          <text x="490" y="344" class="code">H = {phase >= 1 ? HISTORY_LATE_HEARD_MS : '?'}</text>
          <text x="490" y="370" class="code">text_end = {phase >= 4 ? HISTORY_LATE_CUT.textEnd : '?'}</text>
          <text x="490" y="397" class="code">reply.heard({phase >= 5 ? HISTORY_LATE_CUT.textEnd : '?'})</text>
          <text x="490" y="422" class="tag">{phase >= 5 ? t('event 13 stays; event 19 is added', '事件 13 保留，新增事件 19') : t('event 19 is not emitted yet', '事件 19 尚未发出')}</text>
        </g>

        <g data-late-prefix={phase >= 4 ? HISTORY_LATE_CUT.textEnd : HISTORY_INITIAL_CUT.textEnd}>
          <rect x="30" y="486" width="660" height="84" rx="11" fill="var(--bg)" stroke={phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 4 ? 3 : 1} />
          <text x="48" y="513" class="code">
            {#if phase >= 4}<tspan fill="var(--accent)">One two three four.</tspan><tspan fill="var(--gen)">{' Five'}</tspan><tspan fill="var(--muted)">{' six.'}</tspan>{:else}<tspan fill="var(--accent)">One two three</tspan><tspan fill="var(--gen)">{' four.'}</tspan><tspan fill="var(--muted)">{' Five six.'}</tspan>{/if}
          </text>
          <text x="48" y="543" class="small">{phase >= 4 ? `${HISTORY_LATE_HEARD_MS} − ${HISTORY_LATE_CUT.boundaryMs} = ${HISTORY_LATE_UNCERTAIN_MS} ms ${t('into unfinished “Five”', '进入未完成的「Five」')}` : t('initial cut: 100 ms into “four.”', '第一次裁切：进入「four.」100 ms')}</text>
        </g>
        <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t('Blue = kept · orange = dropped region entered by heard audio · grey = later dropped text', '蓝 = 保留 · 橙 = 被听过的声音进入的删除区 · 灰 = 后续删除文本')}</text>
      {:else if cur.scene === 'prompt' && !phone}
        <text x="30" y="28" class="title">{t(cur.title, cur.titleZh)}</text>
        <text x="30" y="52" class="small">{t('SAME 19-character history · the next user now arrives', '同一 19 字符历史 · 下一用户现在到来')}</text>
        <text x="30" y="77" class="small">{t('The cut note joins the first system message; it is not a separate prompt row', '裁切说明并入第一条 system 消息，不是独立的 prompt 行')}</text>
        <text x="30" y="98" class="small">{t('The stored history keeps its text; the prompt adds the ellipsis', '存储历史保留原文，prompt 才添加省略号')}</text>

        <rect x="30" y="126" width="255" height="394" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="48" y="153" class="small strong">{t('REPAIRED RECORD', '修复后的记录')}</text>
        <text x="48" y="184" class="code">D = {HISTORY_DELIVERED_MS} ms</text>
        <text data-heard-ms={heard} x="48" y="211" class="code">H = {HISTORY_LATE_HEARD_MS} ms</text>
        <text data-cut-position-ms={cutPosition} x="48" y="238" class="code">C = {HISTORY_LATE_CUT.cMs} ms</text>
        <text data-history-cut={activeCut.textEnd} x="48" y="265" class="code">text_end = {HISTORY_LATE_CUT.textEnd}</text>
        <text x="48" y="300" class="small">assistant: {HISTORY_LATE_CUT.keptText}</text>
        <text x="48" y="331" class="small">{nextUserArrived ? `user: ${HISTORY_NEXT_USER_TEXT}` : t('next user: not arrived', '下一用户：尚未到来')}</text>
        <g data-position-ready={phase >= 2}>
          <rect x="48" y="353" width="219" height="62" rx="8" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
          <text x="60" y="377" class="small strong">{phase >= 2 ? t('position known · audio ready', '位置已知：下一语音回答就绪') : t('check known(D) OR known(H)', '检查 known(D) 或 known(H)')}</text>
          <text x="60" y="400" class="small">{phase >= 2 ? t('position check passes; turn starts', '位置检查通过；turn 开始') : t('waiting for the check', '等待检查')}</text>
        </g>
        <text data-old-publication-open={oldPublicationOpen} x="48" y="448" class="small">{t('old public heard updates:', '旧回答公开 heard 更新：')} {oldPublicationOpen ? t('open', '开放') : t('closed', '关闭')}</text>
        <text x="48" y="480" class="small">{t('history stays stored', '历史继续保存')}</text>
        <text x="48" y="504" class="tag">{t('closing the event slot does not delete it', '关闭事件位置不会删除历史')}</text>

        <rect x="310" y="126" width="380" height="394" rx="11" fill={phase >= 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 6 ? 3 : 1} style="transition:fill 250ms,stroke 250ms" />
        <text x="328" y="153" class="small strong">LLM PROMPT · {t('ORDERED MESSAGES', '有序消息')}</text>
        <g data-prompt-role="system">
          <rect x="328" y="169" width="344" height="126" rx="8" fill="var(--bg)" stroke={phase === 3 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 3 ? 3 : 1} />
          <text x="340" y="191" class="small">system: {HISTORY_SYSTEM_PROMPT}</text>
          {#if phase >= 3}
            {#each noteLines as line, i}<text x="340" y={216 + i * 20} class="tag">{line}</text>{/each}
            <text x="340" y="282" class="tag strong">{t('cut note joined this same row', '裁切说明并入同一行')}</text>
          {:else}
            <text x="340" y="226" class="tag">{t('cut note not added yet', '裁切说明尚未加入')}</text>
          {/if}
        </g>
        <g data-prompt-role="user-earlier">
          <rect x="328" y="307" width="344" height="40" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="340" y="332" class="small">user: {HISTORY_EARLIER_USER_TEXT}</text>
        </g>
        <g data-prompt-role="assistant" data-ellipsis={phase >= 4}>
          <rect x="328" y="359" width="344" height="40" rx="7" fill="var(--bg)" stroke={phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 4 ? 3 : 1} />
          <text x="340" y="384" class="small">assistant: {HISTORY_LATE_CUT.keptText}{phase >= 4 ? '…' : ''}</text>
        </g>
        <g data-prompt-role="user-latest" data-arrived={phase >= 5}>
          <rect x="328" y="411" width="344" height="40" rx="7" fill="var(--bg)" stroke={phase === 5 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 5 ? 3 : 1} />
          <text x="340" y="436" class="small">user: {phase >= 5 ? HISTORY_NEXT_USER_TEXT : t('pending', '等待')}</text>
        </g>
        <text x="500" y="488" text-anchor="middle" class="result">{phase >= 6 ? t('LLM reads this prompt', 'LLM 读取这份 prompt') : t('prompt assembly in progress', 'prompt 正在生成')}</text>

        <g data-final-recap={phase >= 6} data-settings-question={phase >= 6} opacity={phase >= 6 ? 1 : 0} visibility={phase >= 6 ? 'visible' : 'hidden'}>
          <rect x="30" y="546" width="660" height="74" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="567" class="pt">·</text>
          <text x="60" y="567" class="small strong">item_1 → turn 1 · H 1,600 → 2,100 · text_end 13 → 19 · prompt → LLM</text>
          <text x="48" y="590" class="pt">·</text>
          <text x="60" y="590" class="small">{t('Candidates: instructions = system text · temperature = random text-piece choices', '候选设置：instructions = system 说明 · temperature = 随机选择文本片段')}</text>
          <text x="48" y="613" class="pt">·</text>
          <text x="60" y="613" class="small strong">{t('max_new_tokens_per_unit = new-text limit · this prompt, next reply, or restart? Ch. 18 Step 1.', 'max_new_tokens_per_unit = 新文本上限 · 这次 prompt、下一回答还是重启？Ch. 18 Step 1。')}</text>
        </g>
        <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t('Constructed prompt · the exact cut note comes from dialog.py:95', '构造 prompt · 裁切说明原文来自 dialog.py:95')}</text>
      {:else if cur.scene === 'position'}
        <text x="18" y="20" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
        <text x="18" y="42" class="small">{t('CONSTRUCTED · A audio → D/H cut → LLM prompt', '构造例 · A 声音 → D/H 切点 → LLM prompt')}</text>
        <text x="18" y="64" class="small">{t('cut = audio time that drops unheard text', '切点 = 按声音时间去掉没播的文字')}</text>
        <text x="18" y="85" class="small">D = {t('connection handoff', '交给连接')} · H = {t('client played', '客户端已播')}</text>

        <g data-reply-item={HISTORY_ITEM_ID} data-reply-turn={HISTORY_REPLY_TURN}>
          <rect x="18" y="96" width="264" height="138" rx="9" fill="var(--bg)" stroke={phase === 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
          <text x="30" y="116" class="small strong">A · {HISTORY_ITEM_ID} = {t('public name', '公开名字')} · turn {HISTORY_REPLY_TURN} = {t('reply #', '回答编号')}</text>
          <text x="30" y="136" class="small">user: {HISTORY_EARLIER_USER_TEXT}</text>
          <text x="30" y="156" class="code">{HISTORY_REPLY_FULL_TEXT}</text>
          <text x="30" y="178" class="result">{HISTORY_REPLY_CHAR_COUNT} {t('characters generated', '个字符已生成')}</text>
          <text x="30" y="200" class="small">{phase >= 2 ? t('full text + (prefix chars, audio-end ms) pairs saved', '全文和（前缀字符数，声音终点）记录已保存') : t('reply A is playing', '回答 A 正在播放')}</text>
          <text data-heard-ms="unknown" x="30" y="220" class="small">H = ? · {t('later:', '稍后：')} {HISTORY_NEXT_USER_TEXT}</text>
        </g>

        <g data-delivered-ms={delivered ?? 'unknown'}>
          <rect x="18" y="244" width="264" height="52" rx="8" fill="var(--accent-soft)" stroke={phase === 3 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 3 ? 3 : 1} />
          <text x="30" y="265" class="small strong">{HISTORY_INTERRUPT_TEXT} → INTERRUPT</text>
          <text x="30" y="287" class="result">reply.delivered · D = {delivered ?? '?'} ms</text>
        </g>
        <g data-position-ready={positionReady}>
          <rect x="18" y="306" width="264" height="34" rx="8" fill="var(--accent-soft)" stroke={phase === 4 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 4 ? 3 : 1} />
          <text x="30" y="328" class="small strong">{positionReady ? t('position ready · no next user', '已有切点 · 下一用户未排队') : t('needs D or H · no next user', '需要 D 或 H · 下一用户未排队')}</text>
        </g>
        <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('Constructed · no session or timing measured', '构造例 · 未运行 session 或计时')}</text>
      {:else if cur.scene === 'route'}
        <text x="18" y="20" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
        <text x="18" y="42" class="small">D = {HISTORY_DELIVERED_MS} ms · H = ? · {t('same reply A', '同一回答 A')}</text>
        <text x="18" y="64" class="small">item_id = {t('public name', '公开名字')} · audio_end_ms = {t('played end', '播放终点')}</text>

        <g data-public-truncate opacity={phase >= 1 ? 1 : 0.18} style="transition:opacity 300ms">
          <rect x="18" y="80" width="264" height="90" rx="9" fill="var(--bg)" stroke={phase === 1 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="30" y="100" class="small strong">conversation.item.truncate</text>
          <text x="30" y="122" class="code">item_id: “{HISTORY_ITEM_ID}”</text>
          <text x="30" y="144" class="tag">content_index: {HISTORY_CONTENT_INDEX} · {t('first part, required · not routed', '第一部分，必填 · 不用于路由')}</text>
          <text x="30" y="166" class="code">audio_end_ms: {HISTORY_INITIAL_HEARD_MS}</text>
        </g>

        <g data-route-map>
          <rect x="18" y="180" width="264" height="82" rx="9" fill="var(--bg)" stroke={phase === 2 || phase === 3 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 2 || phase === 3 ? 3 : 1} />
          <text x="30" y="202" class="code">item_turns[“{HISTORY_ITEM_ID}”] = {HISTORY_REPLY_TURN}</text>
          <g data-internal-truncate opacity={phase >= 3 ? 1 : 0.12} style="transition:opacity 300ms">
            <text x="30" y="224" class="code">{`{ type: “truncate”, turn: ${HISTORY_REPLY_TURN},`}</text>
            <text x="30" y="246" class="code">{`t_ms: ${HISTORY_INITIAL_HEARD_MS} }`}</text>
            <text x="30" y="260" class="tag">{t('internal · no content_index', '内部 · 无 content_index')}</text>
          </g>
        </g>

        <g data-heard-ms={heard ?? 'unknown'}>
          <rect x="18" y="272" width="264" height="54" rx="9" fill="var(--accent-soft)" stroke={phase === 4 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 4 ? 3 : 1} />
          <text x="30" y="294" class="result">D = {HISTORY_DELIVERED_MS} · H = {heard ?? '?'} ms</text>
          <text x="30" y="316" class="small">{HISTORY_ITEM_ID} → turn={HISTORY_REPLY_TURN} → {t('same reply A', '同一回答 A')}</text>
        </g>
        <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('Unknown items fail; no newest-reply fallback', '未知 item 报错，不改选最新回答')}</text>
      {:else if cur.scene === 'cut'}
        <text x="18" y="20" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
        <text x="18" y="42" class="small">D = {HISTORY_DELIVERED_MS} · H = {HISTORY_INITIAL_HEARD_MS} ms</text>
        <text x="18" y="64" class="small">{t('forced alignment = optional word-end worker', 'forced 对齐 = 可选词尾 worker')}</text>
        <text data-cut-position-ms={cutPosition ?? 'unknown'} x="18" y="88" class="result">C = min(D,H) = {cutPosition ?? '?'} ms</text>

        {#each HISTORY_WORD_ENDS as point, i}
          {@const state = boundaryState(i)}
          {@const y = 104 + i * 36}
          <g data-boundary-index={i} data-state={state}>
            <rect x="18" y={y} width="264" height="30" rx="6" fill={state === 'selected' ? 'var(--accent-soft)' : state === 'rejected' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={state === 'waiting' ? 'var(--line)' : state === 'rejected' ? 'var(--gen)' : 'var(--accent)'} stroke-width={state === 'selected' || phase === i + 2 ? 2 : 1} />
            <text x="28" y={y + 11} class="code">{HISTORY_REPLY_WORDS.slice(0, i + 1).join(' ')}</text>
            <text x="28" y={y + 27} class="tag">{point.textEnd} chars · {point.audioMs} ms</text>
            <text x="272" y={y + 14} text-anchor="end" class="tag strong">{state === 'selected' ? t('KEEP', '选中') : state === 'eligible' ? '≤ C' : state === 'rejected' ? '> C' : '…'}</text>
          </g>
        {/each}

        <g data-history-cut={phase >= 6 ? HISTORY_INITIAL_CUT.textEnd : 'not-written'}>
          <rect x="18" y="252" width="264" height="82" rx="8" fill="var(--bg)" stroke={phase === 6 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 6 ? 3 : 1} />
          <text x="28" y="272" class="code">
            {#if phase >= 6}<tspan fill="var(--accent)">One two three</tspan><tspan fill="var(--gen)">{' four.'}</tspan>{:else}{HISTORY_REPLY_FIRST_SENTENCE}{/if}
          </text>
          <text x="28" y="292" class="code" fill={phase >= 6 ? 'var(--muted)' : 'var(--fg)'}>{HISTORY_REPLY_UNFINISHED_SENTENCE}</text>
          <text x="28" y="308" class="small">{phase >= 6 ? `text_end = ${HISTORY_INITIAL_CUT.textEnd} · ${HISTORY_INITIAL_UNCERTAIN_MS} ms ${t('into “four.” · uncertain = true', '进入「four.」· uncertain = true')}` : t('cut and uncertainty not written', '切点和不确定标记尚未写入')}</text>
          <text x="28" y="324" class="small">{phase >= 7 ? t('kept: One two three · reply.heard(13)', '保留：One two three · reply.heard(13)') : phase === 6 ? t('history written · reply.heard not emitted', '历史已写入 · reply.heard 尚未发出') : t('history and reply.heard not written', '历史和 reply.heard 尚未写入')}</text>
        </g>
        <g data-reply-heard={phase >= 7 ? HISTORY_INITIAL_CUT.textEnd : 'not-emitted'} />
        <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('Blue kept · orange fragment · grey dropped', '蓝保留 · 橙片段 · 灰删除')}</text>
      {:else if cur.scene === 'recut'}
        <text x="18" y="20" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
        <text x="18" y="42" class="small">{t('item_1 / turn=1 · full text + timings kept', 'item_1 / turn=1 · 全文和时间记录仍在')}</text>
        <text x="18" y="64" class="small">{t('late H can grow the prefix, capped by D', '迟到的 H 可增长前缀，上限为 D')}</text>
        <text x="18" y="85" class="small">ended_response = {HISTORY_ITEM_ID} · {t('updates open', '更新开放')}</text>

        <rect x="18" y="96" width="264" height="128" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="116" class="small">D = {HISTORY_DELIVERED_MS} ms</text>
        <text data-heard-ms={heard} x="28" y="136" class="result">H: {HISTORY_INITIAL_HEARD_MS} → {phase >= 1 ? HISTORY_LATE_HEARD_MS : '?'}</text>
        <text data-cut-position-ms={cutPosition} x="28" y="156" class="result">C: {HISTORY_INITIAL_CUT.cMs} → {phase >= 2 ? HISTORY_LATE_CUT.cMs : '?'}</text>
        <text data-history-cut={activeCut.textEnd} x="28" y="176" class="result">text_end: {HISTORY_INITIAL_CUT.textEnd} → {phase >= 4 ? HISTORY_LATE_CUT.textEnd : '?'}</text>
        <text x="28" y="196" class="small">{phase >= 4 ? `${HISTORY_INITIAL_CUT.textEnd} + ${HISTORY_LATE_ADDED_CHAR_COUNT} = ${HISTORY_LATE_CUT.textEnd}` : t('waiting for the new prefix', '等待新前缀')}</text>
        <g data-selected-boundary={phase >= 3 ? HISTORY_LATE_CUT.textEnd : HISTORY_INITIAL_CUT.textEnd}>
          <text x="28" y="216" class="tag">{t('selected end:', '选中词尾：')} {phase >= 3 ? HISTORY_LATE_CUT.boundaryMs : HISTORY_INITIAL_CUT.boundaryMs} ms</text>
        </g>

        <g data-late-prefix={phase >= 4 ? HISTORY_LATE_CUT.textEnd : HISTORY_INITIAL_CUT.textEnd}>
          <rect x="18" y="234" width="264" height="66" rx="8" fill="var(--bg)" stroke={phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 4 ? 3 : 1} />
          <text x="28" y="254" class="code">
            {#if phase >= 4}<tspan fill="var(--accent)">One two three four.</tspan>{:else}<tspan fill="var(--accent)">One two three</tspan><tspan fill="var(--gen)">{' four.'}</tspan>{/if}
          </text>
          <text x="28" y="274" class="code">
            {#if phase >= 4}<tspan fill="var(--gen)">Five</tspan><tspan fill="var(--muted)">{' six.'}</tspan>{:else}<tspan fill="var(--muted)">Five six.</tspan>{/if}
          </text>
          <text x="28" y="294" class="small">{phase >= 4 ? `${HISTORY_LATE_UNCERTAIN_MS} ms ${t('into unfinished “Five”', '进入未完成「Five」')}` : `${HISTORY_INITIAL_UNCERTAIN_MS} ms ${t('into “four.”', '进入「four.」')}`}</text>
        </g>
        <g data-reply-heard={phase >= 5 ? HISTORY_LATE_CUT.textEnd : 'not-emitted'}>
          <text x="150" y="322" text-anchor="middle" class="small">{phase >= 5 ? t('reply.heard(13) kept · reply.heard(19) added', 'reply.heard(13) 保留 · reply.heard(19) 新增') : t('reply.heard(13) kept · 19 not emitted', 'reply.heard(13) 保留 · 19 尚未发出')}</text>
        </g>
        <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('Blue kept · orange entered dropped region · grey dropped', '蓝保留 · 橙进入删除区 · 灰删除')}</text>
      {:else if cur.scene === 'prompt'}
        <text x="18" y="20" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
        <text x="18" y="42" class="small">{nextUserArrived ? t('next user: queued · same 19-character history', '下一用户已排队 · 同一 19 字符历史') : t('next user: waiting · same 19-character history', '下一用户未到 · 同一 19 字符历史')}</text>
        <text x="18" y="64" class="small">{t('cut note joins system · stored history keeps text', '说明并入 system · 存储历史保留原文')}</text>
        <text x="18" y="86" class="code">D={HISTORY_DELIVERED_MS} H={HISTORY_LATE_HEARD_MS} C={HISTORY_LATE_CUT.cMs} text_end={HISTORY_LATE_CUT.textEnd}</text>
        <g data-cut-position-ms={cutPosition} data-history-cut={activeCut.textEnd} />

        {#if phase < 6}
          <g data-prompt-role="system">
            <rect x="18" y="96" width="264" height="96" rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 3 ? 3 : 1} />
            <text x="28" y="116" class="small">system: {HISTORY_SYSTEM_PROMPT}</text>
            {#if phase >= 3}
              {#each noteLines as line, i}<text x="28" y={136 + i * 20} class="tag">{line}</text>{/each}
            {:else}
              <text x="28" y="146" class="tag">{t('cut note not added yet', '裁切说明尚未加入')}</text>
            {/if}
          </g>
          <g data-prompt-role="user-earlier">
            <rect x="18" y="196" width="264" height="24" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="213" class="small">user: {HISTORY_EARLIER_USER_TEXT}</text>
          </g>
          <g data-prompt-role="assistant" data-ellipsis={phase >= 4}>
            <rect x="18" y="222" width="264" height="24" rx="6" fill="var(--bg)" stroke={phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 4 ? 3 : 1} />
            <text x="28" y="239" class="small">assistant: {HISTORY_LATE_CUT.keptText}{phase >= 4 ? '…' : ''}</text>
          </g>
          <g data-prompt-role="user-latest" data-arrived={phase >= 5}>
            <rect x="18" y="248" width="264" height="24" rx="6" fill="var(--bg)" stroke={phase === 5 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 5 ? 3 : 1} />
            <text x="28" y="265" class="small">user: {phase >= 5 ? HISTORY_NEXT_USER_TEXT : t('pending', '等待')}</text>
          </g>
          <text data-position-ready={phase >= 2} data-old-publication-open={oldPublicationOpen} x="150" y="284" text-anchor="middle" class="small">{phase >= 2 ? t('check passes · turn starts · updates closed', '检查通过 · turn 开始 · heard 更新关闭') : t('known(D) OR known(H) · updates open', '检查 D/H · heard 更新开放')}</text>
        {:else}
          <g data-final-recap="true" data-settings-question="true" data-position-ready="true" data-old-publication-open="false">
            <rect x="18" y="96" width="264" height="192" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="120" text-anchor="middle" class="small strong">prompt → LLM · item_1 → turn 1 · text_end 13→19</text>
            <text data-prompt-role="system" x="28" y="142" class="small">system + cut note</text>
            <text data-prompt-role="assistant" data-ellipsis="true" x="28" y="162" class="small">assistant: {HISTORY_LATE_CUT.keptText}…</text>
            <text data-prompt-role="user-latest" data-arrived="true" x="28" y="182" class="small">user: {HISTORY_NEXT_USER_TEXT}</text>
            <text x="28" y="208" class="small">{t('instructions = system text', 'instructions = system 说明')}</text>
            <text x="28" y="228" class="small">{t('temperature = random text-piece choices', 'temperature = 随机选择文本片段')}</text>
            <text x="28" y="248" class="small">max_new_tokens_per_unit = {t('new-text limit', '新文本上限')}</text>
            <text x="150" y="264" text-anchor="middle" class="small strong">{t('This prompt, next reply, or restart?', '这次 prompt、下一回答还是重启？')}</text>
            <text x="150" y="284" text-anchor="middle" class="small strong">Ch. 18 Step 1 {t('answers', '回答')}</text>
          </g>
        {/if}
        <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('Exact cut note: dialog.py:95', '裁切说明原文：dialog.py:95')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .pt { font-size: 13px; }
  .tag { font-size: 13px; }
  .footnote { font-size: 13px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 11px; }
    .tag { font-size: 11px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
  }
</style>
