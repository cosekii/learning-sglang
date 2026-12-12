<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    BARGE_IN_REPLY_CHUNKS,
    BARGE_IN_REPLY_CHUNK_COUNT,
    BARGE_IN_HEARD_CHUNK_COUNT,
    BARGE_IN_MISSED_CHUNK_COUNT,
    BARGE_IN_GROUP_SPEECH_IDS,
    BARGE_IN_ASR_ERROR_STATUS,
  } from '../../omni/numbers';

  type FlowEvent = { at: number; title: string; titleZh: string; detail: string; detailZh: string };
  type FlowScene = {
    caption: string; captionZh: string; title: string; titleZh: string; phoneTitle: string; phoneTitleZh: string;
    example?: string; exampleZh?: string; phoneExample?: string; phoneExampleZh?: string;
    definition: string; definitionZh: string; definition2?: string; definition2Zh?: string;
    phoneDefinition: string[]; phoneDefinitionZh: string[]; legend: string; legendZh: string; phoneLegend: string; phoneLegendZh: string;
    events: FlowEvent[]; phoneEvents: { title: string; titleZh: string; detail: string; detailZh: string }[];
    heardAt: number; outputAt: number; outputState: 'not-heard' | 'held'; initialState?: 'queued' | 'held'; resumeAt?: number; groupStart?: 'single' | 'pair'; sessionClosedAt?: number; secondOutputAt?: number; workClosedAt?: number; heldTurnClearedAt?: number;
    cancelAt: number | null; costResult?: string; costResultZh?: string; costLabel: string; costLabelZh: string; costDetail: string; costDetailZh: string; costDetail2?: string; costDetail2Zh?: string;
    footnote: string; footnoteZh: string; phoneFootnote: string; phoneFootnoteZh: string; desktopH: number;
  };
  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps: FlowScene[] = [{
    caption: 'One cough interrupts reply A. Two of its three audio chunks never reach the listener.',
    captionZh: '一声咳嗽打断回答 A。三段声音里，后两段再也播不到听者。',
    title: 'A cough can throw away two sound chunks', titleZh: '一声咳嗽会丢掉两段声音',
    phoneTitle: 'Cough: 2 chunks lost', phoneTitleZh: '咳嗽：丢掉两段声音',
    definition: 'false barge-in = VAD starts, but ASR finishes with no words', definitionZh: '误打断 = VAD 检测到开始，ASR 完成时没有话语',
    phoneDefinition: ['false barge-in = VAD starts,', 'but ASR finishes with no words'], phoneDefinitionZh: ['误打断 = VAD 检测到开始，', '但 ASR 完成时没有话语'],
    legend: 'blue = playing or heard · orange = stopped output or work', legendZh: '蓝 = 播放中或已听 · 橙 = 停止的声音或工作',
    phoneLegend: 'blue = playing or heard · orange = stopped', phoneLegendZh: '蓝 = 播放或已听 · 橙 = 停止',
    events: [
      { at: 1, title: '1 · speech.started · “cough”', titleZh: '1 · speech.started ·「咳嗽」', detail: 'VAD detects a speech start', detailZh: 'VAD 检测到语音开始' },
      { at: 2, title: '2 · INTERRUPT → reply A', titleZh: '2 · INTERRUPT → 回答 A', detail: 'The old reply stops', detailZh: '旧回答停止' },
      { at: 6, title: '3 · ASR finished = “”', titleZh: '3 · ASR 完成 =「空」', detail: 'No words; the old reply stays stopped', detailZh: '没有话语，旧回答仍停止' },
    ],
    phoneEvents: [
      { title: '1 · cough', titleZh: '1 · 咳嗽', detail: 'speech.started', detailZh: 'speech.started' },
      { title: '2 · INTERRUPT', titleZh: '2 · INTERRUPT', detail: 'old stops', detailZh: '旧回答停止' },
      { title: '3 · ASR done', titleZh: '3 · ASR 完成', detail: 'no words', detailZh: '没有话语' },
    ],
    heardAt: 5, outputAt: 4, outputState: 'not-heard', cancelAt: 3,
    costLabel: 'chunks not heard', costLabelZh: '段声音没听到', costDetail: 'Empty ASR text does not restart reply A.', costDetailZh: '空转写不会让回答 A 重新播放。',
    footnote: 'Constructed mechanism example · Ch. 12 Step 3 explains the ordinary fence', footnoteZh: '构造机制例 · 原删除边界见第 12 章第 3 步',
    phoneFootnote: 'Constructed · Ch. 12 Step 3 fence', phoneFootnoteZh: '构造例 · 第 12 章第 3 步删除边界', desktopH: 560,
  }, {
    caption: 'The recovery option holds reply A instead. Its model work continues while the listener waits.',
    captionZh: '恢复选项改为暂存回答 A。听者等待时，模型工作仍继续。',
    title: 'Hold the reply before knowing the words', titleZh: '还不知道话语时，先暂存回答',
    phoneTitle: 'Hold reply A', phoneTitleZh: '暂存回答 A',
    definition: 'tentative_barge_in = an internal session-open option · off by default', definitionZh: 'tentative_barge_in = 内部 session-open 选项 · 默认关闭',
    definition2: 'yield_output = pause delivery, not model work', definition2Zh: 'yield_output = 暂停交付，不取消模型工作',
    phoneDefinition: ['tentative_barge_in = internal · default off', 'eligible cascade · yield_output = pause'], phoneDefinitionZh: ['tentative_barge_in = 内部 · 默认关闭', '合格 cascade · yield_output = 暂停'],
    legend: 'blue = playing or heard · orange = held output', legendZh: '蓝 = 播放中或已听 · 橙 = 暂存的声音',
    phoneLegend: 'blue = playing or heard · orange = held', phoneLegendZh: '蓝 = 播放或已听 · 橙 = 暂存',
    events: [
      { at: 1, title: '1 · speech.started · same cough', titleZh: '1 · speech.started · 同一声咳嗽', detail: 'The internal option is on for this eligible cascade', detailZh: '这条合格 cascade 已打开内部选项' },
      { at: 2, title: '2 · yield_output → reply A', titleZh: '2 · yield_output → 回答 A', detail: 'Pause delivery; do not cancel model work', detailZh: '暂停交付，不取消模型工作' },
      { at: 3, title: '3 · remaining audio = HELD', titleZh: '3 · 剩余声音 = 暂存', detail: 'A2 and A3 wait while model work runs', detailZh: 'A2、A3 等待，模型工作继续' },
    ],
    phoneEvents: [
      { title: '1 · cough', titleZh: '1 · 咳嗽', detail: 'speech.started', detailZh: 'speech.started' },
      { title: '2 · yield', titleZh: '2 · yield', detail: 'yield_output', detailZh: 'yield_output' },
      { title: '3 · held', titleZh: '3 · 暂存', detail: 'work runs', detailZh: '工作继续' },
    ],
    heardAt: 4, outputAt: 3, outputState: 'held', cancelAt: null,
    costLabel: 'chunks held', costLabelZh: '段声音暂存', costDetail: 'Model work keeps running.', costDetailZh: '模型工作继续运行。',
    footnote: 'Internal opt-in · graph requirements are outside this draft', footnoteZh: '内部选项 · 图要求不在本草稿展开',
    phoneFootnote: 'Internal option · graph not covered', phoneFootnoteZh: '内部选项 · 图要求未展开', desktopH: 580,
  }, {
    caption: "S2 joins S1's group. Two empty finals later, reply A resumes.",
    captionZh: 'S2 加入 S1 的组。两份空 final 后，回答 A 恢复播放。',
    title: 'Resume only after the whole group is empty', titleZh: '整组都为空，才恢复回答',
    phoneTitle: 'Empty group: resume A', phoneTitleZh: '整组为空：恢复 A',
    example: "S1, S2 = speech-start IDs · final = ASR's finished result", exampleZh: 'S1、S2 = 语音开始的 ID · final = ASR 完成的结果',
    phoneExample: 'S1/S2 = start IDs · final = ASR done', phoneExampleZh: 'S1/S2 = 开始 ID · final = ASR 完成',
    definition: 'input group = later speech starts join unfinished S1', definitionZh: 'input group = 后来的语音开始加入未完成的 S1',
    definition2: 'every final empty = the same held reply plays again', definition2Zh: '每份 final 都为空 = 同一个暂存回答重新播放',
    phoneDefinition: ['input group = later starts join S1', 'all empty = reply A plays again'], phoneDefinitionZh: ['input group = 后来开始加入 S1', '整组为空 = 回答 A 重新播放'],
    legend: 'blue = playing or heard · orange = held output', legendZh: '蓝 = 播放中或已听 · 橙 = 暂存的声音',
    phoneLegend: 'blue = playing or heard · orange = held', phoneLegendZh: '蓝 = 播放或已听 · 橙 = 暂存',
    events: [
      { at: 1, title: '1 · S2 starts', titleZh: '1 · S2 开始', detail: '{S1} → {S1, S2}; join the same group', detailZh: '{S1} → {S1, S2}；加入同一组' },
      { at: 3, title: '2 · S1 final = “”', titleZh: '2 · S1 final =「空」', detail: '{S1, S2} → {S2}; keep holding', detailZh: '{S1, S2} → {S2}；继续暂存' },
      { at: 7, title: '3 · S2 final = “” · group complete', titleZh: '3 · S2 final =「空」· 整组完成', detail: 'Reply A plays again', detailZh: '回答 A 重新播放' },
    ],
    phoneEvents: [
      { title: '1 · S2 starts', titleZh: '1 · S2 开始', detail: 'join S1', detailZh: '加入 S1' },
      { title: '2 · S1 empty', titleZh: '2 · S1 空', detail: 'S2 left', detailZh: '剩 S2' },
      { title: '3 · S2 empty', titleZh: '3 · S2 空', detail: 'resume', detailZh: '恢复' },
    ],
    heardAt: 6, outputAt: 0, outputState: 'held', resumeAt: 7, groupStart: 'single', cancelAt: null,
    costResult: `${BARGE_IN_MISSED_CHUNK_COUNT} held → ${BARGE_IN_MISSED_CHUNK_COUNT} released`, costResultZh: `${BARGE_IN_MISSED_CHUNK_COUNT} 段暂存 → ${BARGE_IN_MISSED_CHUNK_COUNT} 段释放`,
    costLabel: '· no new user message', costLabelZh: '· 没有新用户消息', costDetail: 'A2 → A3 · no words for a new user message', costDetailZh: 'A2 → A3 · 空语音不新增用户消息',
    footnote: 'Constructed successful path · every final is empty', footnoteZh: '构造的成功路径 · 每份 final 都为空',
    phoneFootnote: 'successful empty finals only', phoneFootnoteZh: '只演成功的空 final', desktopH: 600,
  }, {
    caption: 'S1 says “stop”, so reply A cannot resume. Dialog cancels old work after the sound is fenced.',
    captionZh: 'S1 的 final 是「停止」，回答 A 不再恢复。声音删除后，Dialog 取消旧工作。',
    title: 'Nonempty words stop the held reply', titleZh: '非空文本停止暂存的回答',
    phoneTitle: '“stop”: fence reply A', phoneTitleZh: '「停止」：删除回答 A',
    example: 'S1 final = “stop” · S2 final = “”', exampleZh: 'S1 final =「停止」· S2 final =「空」',
    phoneExample: 'S1 = “stop” · S2 = empty', phoneExampleZh: 'S1 =「停止」· S2 = 空',
    definition: 'nonempty final = words that confirm an interruption', definitionZh: '非空 final = 确认真实打断的文字',
    definition2: 'Dialog = turns final words into the next user message', definition2Zh: 'Dialog = 把 final 文字变成下一条用户消息',
    phoneDefinition: ['nonempty final = confirmed words', 'Dialog = makes the next user message'], phoneDefinitionZh: ['非空 final = 确认打断的文字', 'Dialog = 生成下一条用户消息'],
    legend: 'blue = playing or heard · orange = stopped output or work', legendZh: '蓝 = 播放中或已听 · 橙 = 停止的声音或工作',
    phoneLegend: 'blue = playing or heard · orange = stopped', phoneLegendZh: '蓝 = 播放或已听 · 橙 = 停止',
    events: [
      { at: 1, title: '1 · S1 final = “stop”', titleZh: '1 · S1 final =「停止」', detail: 'Discard A2/A3 before S2 finishes', detailZh: 'S2 未完成前，删除 A2/A3' },
      { at: 3, title: '2 · Dialog receives “stop”', titleZh: '2 · Dialog 收到「停止」', detail: 'Cancel old work; S2 still waits', detailZh: '取消旧工作；S2 仍等待' },
      { at: 5, title: '3 · S2 final = “” · group complete', titleZh: '3 · S2 final =「空」· 整组完成', detail: '“stop” becomes the next user message', detailZh: '「停止」成为下一条用户消息' },
    ],
    phoneEvents: [
      { title: '1 · S1: stop', titleZh: '1 · S1：停止', detail: 'fence A', detailZh: '删除 A' },
      { title: '2 · Dialog', titleZh: '2 · Dialog', detail: 'cancel work', detailZh: '取消工作' },
      { title: '3 · S2 empty', titleZh: '3 · S2 空', detail: 'user message', detailZh: '用户消息' },
    ],
    heardAt: 6, outputAt: 1, outputState: 'not-heard', initialState: 'held', groupStart: 'pair', cancelAt: 3,
    costResult: `${BARGE_IN_MISSED_CHUNK_COUNT} held → ${BARGE_IN_MISSED_CHUNK_COUNT} not heard`, costResultZh: `${BARGE_IN_MISSED_CHUNK_COUNT} 段暂存 → ${BARGE_IN_MISSED_CHUNK_COUNT} 段没听到`,
    costLabel: '· “stop” → user message', costLabelZh: '·「停止」→ 用户消息', costDetail: 'No resume · old LLM/TTS work: cancel requested', costDetailZh: '不恢复 · 旧 LLM/TTS 工作：已请求取消',
    footnote: 'Coordinator fences sound; Dialog cancels model work', footnoteZh: 'coordinator 删除声音；Dialog 取消模型工作',
    phoneFootnote: 'coordinator: fence · Dialog: cancel', phoneFootnoteZh: 'coordinator：删除 · Dialog：取消', desktopH: 580,
  }, {
    caption: "S1's empty final leaves S2 waiting. S2's ASR error gives no final, so the session closes without resuming A.",
    captionZh: 'S1 空 final 后只剩 S2。S2 识别失败，没有 final，session 关闭，A 不恢复。',
    title: 'ASR failure closes the session', titleZh: 'ASR 失败会关闭 session',
    phoneTitle: 'ASR error: no resume', phoneTitleZh: 'ASR 失败：不恢复',
    example: 'S1 = empty final · S2 = ASR error · same held reply A', exampleZh: 'S1 = 空 final · S2 = ASR 失败 · 同一个暂存回答 A',
    phoneExample: 'S1 = empty · S2 = ASR error', phoneExampleZh: 'S1 = 空 · S2 = ASR 失败',
    definition: 'ASR failure = the request errors before it can make a final', definitionZh: 'ASR 失败 = 请求出错，未能产生 final',
    definition2: 'no final = no resume or interrupt decision; the error closes the session', definition2Zh: '没有 final = 不作恢复或打断决定；错误随后关闭 session',
    phoneDefinition: ['ASR error = no final', 'session closes; A never resumes'], phoneDefinitionZh: ['ASR 失败 = 没有 final', 'session 关闭，A 不恢复'],
    legend: 'blue = playing or heard · orange = held or discarded output', legendZh: '蓝 = 播放中或已听 · 橙 = 暂存或删除的声音',
    phoneLegend: 'blue = heard · orange = held or discarded', phoneLegendZh: '蓝 = 已听 · 橙 = 暂存或删除',
    events: [
      { at: 1, title: '1 · S1 final = “”', titleZh: '1 · S1 final =「空」', detail: '{S1, S2} → {S2}; keep holding', detailZh: '{S1, S2} → {S2}；继续暂存' },
      { at: 3, title: `2 · S2 ASR = HTTP ${BARGE_IN_ASR_ERROR_STATUS}`, titleZh: `2 · S2 ASR = HTTP ${BARGE_IN_ASR_ERROR_STATUS}`, detail: 'No final; {S2} stays waiting', detailZh: '没有 final；仍等待 {S2}' },
      { at: 5, title: '3 · session close starts', titleZh: '3 · session 开始关闭', detail: 'The error reaches session cleanup', detailZh: '错误进入 session 清理' },
    ],
    phoneEvents: [
      { title: '1 · S1 empty', titleZh: '1 · S1 空', detail: 'S2 left', detailZh: '剩 S2' },
      { title: `2 · HTTP ${BARGE_IN_ASR_ERROR_STATUS}`, titleZh: `2 · HTTP ${BARGE_IN_ASR_ERROR_STATUS}`, detail: 'no final', detailZh: '无 final' },
      { title: '3 · close', titleZh: '3 · 关闭', detail: 'no resume', detailZh: '不恢复' },
    ],
    heardAt: 0, outputAt: 7, secondOutputAt: 8, outputState: 'not-heard', initialState: 'held', groupStart: 'pair', sessionClosedAt: 5, workClosedAt: 6, heldTurnClearedAt: 9, cancelAt: null,
    costResult: `${BARGE_IN_MISSED_CHUNK_COUNT} held → ${BARGE_IN_MISSED_CHUNK_COUNT} not heard`, costResultZh: `${BARGE_IN_MISSED_CHUNK_COUNT} 段暂存 → ${BARGE_IN_MISSED_CHUNK_COUNT} 段没听到`,
    costLabel: '· no resume', costLabelZh: '· 不恢复', costDetail: 'held_turn = None · no Dialog INTERRUPT', costDetailZh: 'held_turn = None · 无 Dialog INTERRUPT',
    costDetail2: 'no user message · session error', costDetail2Zh: '没有用户消息 · session 出错',
    footnote: 'Constructed failure · no retry or recovery timeout is shown', footnoteZh: '构造失败例 · 不展示重试或恢复超时',
    phoneFootnote: 'constructed · no retry or recovery timeout', phoneFootnoteZh: '构造例 · 不展示重试或恢复超时', desktopH: 600,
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

  const PHASE_COUNTS = [8, 6, 10, 8, 11];
  const PHASE_MS = 1400, REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = count - 1; return; }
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

  const W = $derived(phone ? 300 : 720);
  const phonePanelY = $derived(cur.sessionClosedAt !== undefined ? 164 : 174);
  const phonePendingY = $derived(cur.sessionClosedAt !== undefined ? 180 : 190);
  const phoneWorkY = $derived(cur.sessionClosedAt !== undefined ? 197 : cur.groupStart ? 207 : 190);
  const phoneChunkY = $derived(cur.sessionClosedAt !== undefined ? 205 : cur.groupStart ? 215 : 198);
  const phoneCostY = $derived(cur.sessionClosedAt !== undefined ? 248 : cur.groupStart ? 258 : 238);
  const H = $derived(phone ? (cur.costDetail2 ? 327 : cur.groupStart ? 324 : 304) : cur.desktopH);
  const dy = $derived(cur.definition2 ? 20 : 0);
  const finalPhase = $derived(PHASE_COUNTS[step] - 1);
  const pendingSpeechIds = $derived(cur.groupStart === undefined ? [] : cur.groupStart === 'single' && phase < cur.events[0].at ? BARGE_IN_GROUP_SPEECH_IDS.slice(0, 1) : cur.groupStart === 'single' && phase < cur.events[1].at ? [...BARGE_IN_GROUP_SPEECH_IDS] : cur.groupStart === 'pair' && phase < cur.events[0].at ? [...BARGE_IN_GROUP_SPEECH_IDS] : phase < cur.events[2].at || cur.sessionClosedAt !== undefined ? BARGE_IN_GROUP_SPEECH_IDS.slice(1) : []);
  const workState = () => cur.workClosedAt !== undefined && phase >= cur.workClosedAt ? 'session-closed' : cur.cancelAt !== null && phase >= cur.cancelAt ? 'cancel-requested' : 'running';
  const workLabel = $derived(workState() === 'session-closed' ? t('session closed', 'session 已关闭') : workState() === 'cancel-requested' ? t('cancel requested', '已请求取消') : t('running', '运行中'));
  const phoneWorkLabel = $derived(workState() === 'session-closed' ? t('session closed', 'session 已关闭') : workState() === 'cancel-requested' ? t('cancel', '取消') : t('running', '运行中'));
  const pendingLabel = $derived(cur.sessionClosedAt !== undefined ? t('before close · waiting for final', '关闭前 · 等待 final') : t(phone ? 'waiting' : 'waiting for final', phone ? '等待' : '等待 final'));
  const replyStartLabel = $derived(cur.sessionClosedAt !== undefined ? t('reply A starts held', '回答 A 起初暂存') : t('reply A is playing', '回答 A 正在播放'));
  const chunkOutputAt = (index: number) => index === 2 ? (cur.secondOutputAt ?? cur.outputAt) : cur.outputAt;
  const chunkState = (heard: boolean, index: number) => {
    if (heard) return phase >= cur.heardAt ? 'heard' : 'playing';
    if (cur.resumeAt !== undefined && phase >= cur.resumeAt) {
      if (index === 1) return phase >= finalPhase ? 'heard' : 'playing';
      if (index === 2) return phase >= finalPhase ? 'playing' : 'queued';
      return 'playing';
    }
    return phase >= chunkOutputAt(index) ? cur.outputState : (cur.initialState ?? 'queued');
  };
  const chunkLabel = (state: string) => t(
    state === 'queued' ? 'queued' : state === 'held' ? 'held' : state === 'not-heard' ? 'not heard' : state === 'heard' ? 'heard' : 'playing',
    state === 'queued' ? '排队中' : state === 'held' ? '暂存' : state === 'not-heard' ? '没听到' : state === 'heard' ? '已听完' : '播放中',
  );
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 6 : 20} label={t('loops', '循环')} />
      {#if !phone}
        <text x="30" y="28" class="title">{t(cur.title, cur.titleZh)}</text>
        <text x="30" y="53" class="small">{t(cur.example ?? 'NEW CONSTRUCTED EXAMPLE · reply A has 3 audio chunks', cur.exampleZh ?? '新构造例 · 回答 A 有三段声音')}</text>
        <text x="30" y="77" class="small">{t(cur.definition, cur.definitionZh)}</text>
        {#if cur.definition2}<text x="30" y="97" class="small">{t(cur.definition2, cur.definition2Zh ?? '')}</text>{/if}
        <text x="30" y={101 + dy} class="small">{t(cur.legend, cur.legendZh)}</text>
        <rect x="30" y={125 + dy} width="400" height="58" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x="46" y={149 + dy} class="small strong">VAD = {t('detects speech starts', '检测语音开始')} · {replyStartLabel}</text>
        <text x="46" y={172 + dy} class="small">{t('ASR = turns the sound into text', 'ASR = 把声音转成文字')}</text>
        {#each cur.events as event, i}
          {@const y = 205 + dy + i * 80}
          <g data-recovery-event={i + 1} opacity={phase >= event.at ? 1 : 0.14} style="transition: opacity 350ms">
            <rect x="30" y={y} width="400" height="62" rx="9" fill="var(--bg)" stroke={phase === event.at ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === event.at ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
            <text x="46" y={y + 23} class="small strong">{t(event.title, event.titleZh)}</text>
            <text x="46" y={y + 44} class="small">{t(event.detail, event.detailZh)}</text>
          </g>
        {/each}
        <rect x="470" y={125 + dy} width="220" height="305" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="488" y={153 + dy} class="small strong">REPLY A · {BARGE_IN_REPLY_CHUNK_COUNT} {t('CHUNKS', '段声音')}</text>
        {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
          {@const heard = i < BARGE_IN_HEARD_CHUNK_COUNT}
          {@const state = chunkState(heard, i)}
          {@const stopped = state === 'held' || state === 'not-heard'}
          {@const active = state === 'playing' || state === 'heard'}
          {@const y = 177 + dy + i * 61}
          {@const changing = cur.sessionClosedAt !== undefined && !heard && phase === chunkOutputAt(i)}
          <g data-reply-chunk={chunk} data-state={state}>
            <rect x="490" y={y} width="180" height="48" rx="8" fill={stopped ? 'var(--gen-soft)' : active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={changing ? 'var(--fg)' : stopped ? 'var(--gen)' : active ? 'var(--accent)' : 'var(--line)'} stroke-width={changing ? 3 : 1} style="transition: fill 350ms, stroke 350ms, stroke-width 350ms" />
            <text x="580" y={y + 20} text-anchor="middle" class="code">{chunk}</text>
            <text x="580" y={y + 39} text-anchor="middle" class="small">{heard ? t(state === 'heard' ? 'heard' : 'playing', state === 'heard' ? '已听完' : '播放中') : chunkLabel(state)}</text>
          </g>
        {/each}
        {#if cur.groupStart !== undefined}<text data-pending-speech-ids={pendingSpeechIds.join(',')} x="488" y="190" class="small">{pendingLabel}: {'{'}{pendingSpeechIds.join(', ')}{'}'}</text>{/if}
        <text data-model-work={workState()} x="488" y={cur.sessionClosedAt !== undefined ? 382 : cur.groupStart !== undefined ? 390 : 375 + dy} class="small" style={workState() !== 'running' ? 'fill:var(--gen)' : ''}>{t('LLM/TTS work:', 'LLM/TTS 工作：')} {workLabel}</text>
        {#if cur.sessionClosedAt !== undefined}<text data-held-turn={phase >= (cur.heldTurnClearedAt ?? cur.sessionClosedAt) ? 'none' : 'reply-A'} x="488" y="406" class="small" style={phase === cur.heldTurnClearedAt ? 'fill:var(--gen);font-weight:650' : ''}>held_turn = {phase >= (cur.heldTurnClearedAt ?? cur.sessionClosedAt) ? 'None' : 'reply A'}</text>{/if}
        <text x="488" y={cur.sessionClosedAt !== undefined ? 430 : cur.groupStart !== undefined ? 420 : 405 + dy} class="small">{t('A1 already reached the listener.', 'A1 已经播给听者。')}</text>
        <g data-cost-visible={phase >= finalPhase} visibility={phase >= finalPhase ? 'visible' : 'hidden'} opacity={phase >= finalPhase ? 1 : 0} style="transition: opacity 350ms">
          <rect x="30" y={450 + dy} width="660" height={cur.costDetail2 ? 90 : 70} rx="10" fill="var(--gen-soft)" stroke={phase >= finalPhase ? 'var(--gen)' : 'var(--line)'} />
          <text x="360" y={477 + dy} text-anchor="middle" class="result">{#if cur.costResult}{t(cur.costResult, cur.costResultZh ?? cur.costResult)}{:else}{BARGE_IN_REPLY_CHUNK_COUNT} − {BARGE_IN_HEARD_CHUNK_COUNT} = {BARGE_IN_MISSED_CHUNK_COUNT}{/if} {t(cur.costLabel, cur.costLabelZh)}</text>
          <text x="360" y={502 + dy} text-anchor="middle" class="small">{t(cur.costDetail, cur.costDetailZh)}</text>
          {#if cur.costDetail2}<text x="360" y={522 + dy} text-anchor="middle" class="small">{t(cur.costDetail2, cur.costDetail2Zh ?? cur.costDetail2)}</text>{/if}
        </g>
        <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t(cur.footnote, cur.footnoteZh)}</text>
      {:else}
        <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
        <text x="18" y="35" class="small">{t(cur.phoneExample ?? 'NEW EXAMPLE · reply A: 3 chunks', cur.phoneExampleZh ?? '新构造例 · 三段声音')}</text>
        <text x="18" y="51" class="small">{t('VAD detects starts · ASR makes text', 'VAD 检测开始 · ASR 转成文字')}</text>
        {#each cur.phoneDefinition as line, i}<text x="18" y={68 + i * 17} class="small">{t(line, cur.phoneDefinitionZh[i])}</text>{/each}
        <text x="18" y={68 + cur.phoneDefinition.length * 17} class="small">{t(cur.phoneLegend, cur.phoneLegendZh)}</text>
        {#each cur.events as event, i}
          {@const x = 18 + i * 90}
          <g data-recovery-event={i + 1} opacity={phase >= event.at ? 1 : 0.14} style="transition: opacity 350ms">
            <rect x={x} y="110" width="84" height={cur.sessionClosedAt !== undefined ? 46 : 56} rx="7" fill="var(--bg)" stroke={phase === event.at ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === event.at ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
            <text x={x + 6} y="128" class="small strong">{t(cur.phoneEvents[i].title, cur.phoneEvents[i].titleZh)}</text>
            <text x={x + 6} y="153" class="small">{t(cur.phoneEvents[i].detail, cur.phoneEvents[i].detailZh)}</text>
          </g>
        {/each}
        <rect x="18" y={phonePanelY} width="264" height={cur.groupStart ? 76 : 56} rx="8" fill="var(--bg)" stroke="var(--line)" />
        {#if cur.sessionClosedAt !== undefined}
          <text data-pending-speech-ids={pendingSpeechIds.join(',')} data-held-turn={phase >= (cur.heldTurnClearedAt ?? cur.sessionClosedAt) ? 'none' : 'reply-A'} x="30" y={phonePendingY} class="small" style={phase === cur.heldTurnClearedAt ? 'fill:var(--gen);font-weight:650' : ''}>{t('before close', '关闭前')}: {'{'}{pendingSpeechIds.join(', ')}{'}'} · held_turn = {phase >= (cur.heldTurnClearedAt ?? cur.sessionClosedAt) ? 'None' : 'reply A'}</text>
        {:else if cur.groupStart}<text data-pending-speech-ids={pendingSpeechIds.join(',')} x="30" y={phonePendingY} class="small">{pendingLabel}: {'{'}{pendingSpeechIds.join(', ')}{'}'}</text>{/if}
        <text data-model-work={workState()} x="30" y={phoneWorkY} class="small strong" style={workState() !== 'running' ? 'fill:var(--gen)' : ''}>REPLY A · LLM/TTS: {phoneWorkLabel}</text>
        {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
          {@const heard = i < BARGE_IN_HEARD_CHUNK_COUNT}
          {@const state = chunkState(heard, i)}
          {@const stopped = state === 'held' || state === 'not-heard'}
          {@const active = state === 'playing' || state === 'heard'}
          {@const x = 34 + i * 83}
          {@const changing = cur.sessionClosedAt !== undefined && !heard && phase === chunkOutputAt(i)}
          <g data-reply-chunk={chunk} data-state={state}>
            <rect x={x} y={phoneChunkY} width="72" height="28" rx="6" fill={stopped ? 'var(--gen-soft)' : active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={changing ? 'var(--fg)' : stopped ? 'var(--gen)' : active ? 'var(--accent)' : 'var(--line)'} stroke-width={changing ? 3 : 1} style="transition: fill 350ms, stroke 350ms, stroke-width 350ms" />
            <text x={x + 36} y={phoneChunkY + 9} text-anchor="middle" class="code">{chunk}</text>
            <text x={x + 36} y={phoneChunkY + 25} text-anchor="middle" class="small">{heard ? t(state === 'heard' ? 'heard' : 'playing', state === 'heard' ? '已听完' : '播放中') : chunkLabel(state)}</text>
          </g>
        {/each}
        <g data-cost-visible={phase >= finalPhase} visibility={phase >= finalPhase ? 'visible' : 'hidden'} opacity={phase >= finalPhase ? 1 : 0} style="transition: opacity 350ms">
          <rect x="18" y={phoneCostY} width="264" height={cur.costDetail2 ? 58 : 48} rx="8" fill="var(--gen-soft)" stroke={phase >= finalPhase ? 'var(--gen)' : 'var(--line)'} />
          <text x="150" y={phoneCostY + 18} text-anchor="middle" class="result">{#if cur.costResult}{t(cur.costResult, cur.costResultZh ?? cur.costResult)}{:else}{BARGE_IN_REPLY_CHUNK_COUNT} − {BARGE_IN_HEARD_CHUNK_COUNT} = {BARGE_IN_MISSED_CHUNK_COUNT}{/if} {t(cur.costLabel, cur.costLabelZh)}</text>
          <text x="150" y={phoneCostY + 37} text-anchor="middle" class="small">{t(cur.costDetail, cur.costDetailZh)}</text>
          {#if cur.costDetail2}<text x="150" y={phoneCostY + 55} text-anchor="middle" class="small">{t(cur.costDetail2, cur.costDetail2Zh ?? cur.costDetail2)}</text>{/if}
        </g>
        <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t(cur.phoneFootnote, cur.phoneFootnoteZh)}</text>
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
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 11px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
  }
</style>
