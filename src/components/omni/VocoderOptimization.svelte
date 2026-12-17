<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    OPT_VOCODER_CHUNK_MS,
    OPT_VOCODER_FRAME_MS,
    VOC_LEFT_CONTEXT_FRAMES,
    VOC_NEW_FRAMES,
    VOC_STATELESS_INPUT_FRAMES,
    VOC_BATCH_REQUEST_COUNT,
    VOC_BATCH_CALLS_BEFORE,
    VOC_BATCH_CALLS_AFTER,
    VOC_STATE_FIRST_MAIN_US,
    VOC_STATE_FIRST_SLOT_US,
    VOC_STATE_LATER_MAIN_US,
    VOC_STATE_LATER_SLOT_US,
    VOC_STATE_FIRST_CHANGE_PERCENT,
    VOC_STATE_LATER_REDUCTION_PERCENT,
    VOC_STATE_C64_CONCURRENCY,
    VOC_STATE_CORPUS_REQUESTS,
    VOC_STATE_C64_MAIN_QPS,
    VOC_STATE_C64_SLOT_QPS,
    VOC_STATE_C64_QPS_GAIN_PERCENT,
    VOC_STATE_C64_FIRST_AUDIO_MAIN_MS,
    VOC_STATE_C64_FIRST_AUDIO_SLOT_MS,
    VOC_STATE_C64_FIRST_AUDIO_REDUCTION_PERCENT,
    VOC_GRAPH_CONCURRENCY,
    VOC_GRAPH_CONTROL_QPS,
    VOC_GRAPH_REPLAY_QPS,
    VOC_GRAPH_MEAN_QPS_GAIN_PERCENT,
    VOC_GRAPH_H200_PAIR_COUNT,
    VOC_GRAPH_H200_C16_TTFA_P50_PAIRED_MEAN_CHANGE_PERCENT,
    VOC_GRAPH_H100_CONCURRENCY,
    VOC_GRAPH_H100_PAIR_COUNT,
    VOC_GRAPH_H100_C8_TTFA_P50_PAIRED_MEAN_CHANGE_PERCENT,
    VOC_TALKER_TOKEN_CAP,
    VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT,
    VOC_FISH_CODEBOOK_ROWS,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'The vocoder rereads 25 old frames but keeps only 10 new outputs. The next 800 ms chunk is due at the red line.',
    captionZh: 'vocoder 重算 25 帧旧内容，只留下 10 帧新输出。下段 800 ms 声音须在红线前就绪。',
  }, {
    caption: 'Three matching windows share one model call. Each request still gets its own sound chunk.',
    captionZh: '三个匹配窗口共用一次模型调用。每个请求仍拿到自己的声音 chunk。',
  }, {
    caption: 'A codec-state slot saves decoder work. Later windows read 10 new frames instead of 35.',
    captionZh: 'codec-state slot 保存解码工作。后续窗口只读 10 帧新内容，不再读 35 帧。',
  }, {
    caption: 'After abort, the codec slot returns first. Chunks await GPU reads; the copy buffer awaits its copy.',
    captionZh: '中止后，codec slot 先归还。chunks 等 GPU 读完，复制缓冲等复制完。',
  }, {
    caption: 'Later windows speed up; first windows slow down. The c64 corpus gains 2.8% QPS.',
    captionZh: '后续窗口更快，首窗口写状态更慢。c64 全语料的 QPS 提升 2.8%。',
  }, {
    caption: 'Record launches once, then replay them when the graph key matches. A missing key runs eagerly.',
    captionZh: '先录 launches，key 匹配时重放。找不到匹配 key 就 eager 运行。',
  }, {
    caption: 'Graph replay raises c16 mean QPS by 10.4%. Chunk stalls are not reported.',
    captionZh: 'c16 平均 QPS 提升 10.4%。首音随配置而异，chunk 停顿未报告。',
  }, {
    caption: 'Execution state skips recomputation; Fish streaming re-decodes old codes and crossfades the sound tail.',
    captionZh: '执行状态省去重算；Fish 流式重算旧 codes，并 crossfade 声音尾巴。',
  }, {
    caption: 'Chunk stalls are not reported. Which loops choose Fish’s ten entries?',
    captionZh: '来源未报告 chunk 停顿。哪些循环选出 Fish 的十个条目？',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [11, 8, 7, 8, 7, 8, 5, 7, 5];
  const NO_LOOP_BADGE_STEPS = new Set([5, 7]);
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    const beat = step === 2 || step === 3 ? 1200 : 1400;
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * beat));
      const ms = count * beat + 1800;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const show = (at: number) => (phase >= at ? 1 : 0);
  let phone = $state(false), viewportWidth = $state(1440);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => { phone = query.matches; viewportWidth = window.innerWidth; };
    update();
    query.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => { query.removeEventListener('change', update); window.removeEventListener('resize', update); };
  });
  const fmt = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [305, viewportWidth >= 430 ? 310 : 320, 340, 345, 310, 320, 310, 340, 310][step] : [570, 630, 640, 500, 570, 640, 650, 560, 600][step]);
  const roadmap = $derived([
    { title: 'ready windows', body: 'decode them together', titleZh: '准备好的窗口', bodyZh: '放在一起解码' },
    { title: 'earlier decoder work', body: 'keep it for next time', titleZh: '之前算过的内容', bodyZh: '留给下个窗口' },
    { title: 'recorded kernels', body: 'replay the same shape', titleZh: '录下的 kernels', bodyZh: '重放相同形状' },
  ]);
  const modelRows = $derived([
    { name: 'Qwen3-Omni', batch: 'ready windows', keptType: 'EXECUTION STATE', kept: 'codec-state slots', keptPurpose: 'skips recomputation', keptPurposeDetail: '', graph: 'exact Code2Wav shapes', batchZh: '准备好的窗口', keptTypeZh: '执行状态', keptZh: 'codec-state slots', keptPurposeZh: '省去重算', keptPurposeDetailZh: '', graphZh: '精确 Code2Wav 形状' },
    { name: 'MiniCPM-o · full duplex', batch: 'next chunk per session', keptType: 'EXECUTION STATE', kept: 'saved decoder work', keptPurpose: 'skips recomputation', keptPurposeDetail: '', graph: 'one chunk-making loop', batchZh: '每个 session 的下个 chunk', keptTypeZh: '执行状态', keptZh: '已存的解码工作', keptPurposeZh: '省去重算', keptPurposeDetailZh: '', graphZh: '一个生成 chunk 的循环' },
    { name: 'Fish S2 Pro', batch: 'offline: completed requests', keptType: 'RETAINED INPUTS', kept: 'codes + sound tail', keptPurpose: 're-decode + crossfade', keptPurposeDetail: 'crossfade: tail out, new sound in', graph: 'not connected here', batchZh: '离线：已完成的请求', keptTypeZh: '保留的输入', keptZh: 'codes + 声音尾巴', keptPurposeZh: '重算 + crossfade', keptPurposeDetailZh: 'crossfade：旧尾巴淡出，新声音淡入', graphZh: '这里没有接入' },
  ]);
  const PLAYBACK_CHUNK = 3;
  const firstOldFrame = PLAYBACK_CHUNK * VOC_NEW_FRAMES - VOC_LEFT_CONTEXT_FRAMES + 1;
  const firstNewFrame = PLAYBACK_CHUNK * VOC_NEW_FRAMES + 1;
  const lastNewFrame = firstNewFrame + VOC_NEW_FRAMES - 1;
  const windowFrames = Array.from({ length: VOC_STATELESS_INPUT_FRAMES }, (_, i) => firstOldFrame + i);
  const statelessVocoder = $derived(phase < 3 ? t('waiting', '等待') : `${VOC_STATELESS_INPUT_FRAMES} ${t('in', '帧入')}`);
  const sharedCount = $derived(Math.max(0, Math.min(VOC_BATCH_REQUEST_COUNT, phase - 3)));
  const sharedMember = (index: number, id: string) => phase >= 7 ? `→ ${id} ${t('sound', '声音')}` : sharedCount > index ? t('joined the group', '已加入共享组') : t('waiting', '等待');
  const slotTitle = $derived(phase < 1 ? t('empty slot', '空 slot') : t('saved work', '已存工作'));
  const slotState = $derived(phase < 1 ? t('no saved work', '没有已存工作') : phase === 1 ? t('first window writes', '首窗口写入') : phase === 2 ? t('saved in the slot', '已存入 slot') : t('later window reads', '后续窗口读取'));
  const slotNewState = $derived(phase < 3 ? t('waiting', '等待') : phase === 3 ? t('decode', '解码') : t('decode + emit', '解码并输出'));
  const slotVocoder = $derived(phase < 3 ? `vocoder · ${t('waiting', '等待')}` : phase === 3 ? `vocoder · ${VOC_NEW_FRAMES} ${t('in', '帧入')}` : `vocoder · ${VOC_NEW_FRAMES} ${t('out', '帧出')}`);
  const stageLegend = $derived(step === 2
    ? t(phone ? 'blue new · orange held · grey repeated' : 'blue = new frames · orange = saved decoder work · grey = old frames decoded again', phone ? '蓝新帧 · 橙保留 · 灰重算' : '蓝 = 新帧 · 橙 = 已存解码工作 · 灰 = 再次解码的旧帧')
    : phase < 7
      ? t(phone ? 'orange = held · red = unsafe reuse' : 'orange = saved or not yet released · red = unsafe immediate reuse', phone ? '橙 = 保留 · 红 = 危险复用' : '橙 = 已存或暂未释放 · 红 = 立即复用不安全')
      : t('all four cards finished · red = unsafe immediate reuse', '四张卡都完成 · 红 = 立即复用不安全'));
  const retirementCards = $derived([
    {
      key: 'slots', label: 'copy buffer', at: 1, doneAt: 7,
      value: phase >= 7 ? 'query = true' : phase >= 1 ? t('copy → retired', '复制 → 已退役') : t('copy running', '复制中'),
      note: phase >= 7 ? t('copy complete · reusable', '复制完成 · 可复用') : phase >= 1 ? t('copy retired', '复制已退役') : t('copy active', '复制进行中'),
      tone: phase < 7 ? 'held' : 'done', state: phase >= 7 ? 'free' : phase >= 1 ? 'retired' : 'active',
    },
    {
      key: 'codec', label: 'codec-state slot', at: 2, doneAt: 2,
      value: phase >= 2 ? '0 → None' : 'codec slot 0',
      note: t('state slot only', '只还状态 slot'),
      tone: phase < 2 ? 'held' : 'done', state: phase >= 2 ? 'released' : 'held',
    },
    {
      key: 'event', label: 'read-done flag', at: 3, doneAt: 5,
      value: phase >= 5 ? 'false → true' : phase >= 3 ? 'false' : t('not recorded', '尚未记录'),
      note: phase >= 5 ? t('last read complete', '最后读取完成') : t('checks last read', '检查最后读取'),
      tone: 'neutral', state: phase >= 5 ? 'done' : phase >= 3 ? 'waiting' : 'not-recorded',
    },
    {
      key: 'chunks', label: 'chunks held', at: 4, doneAt: 6,
      value: phase >= 6 ? '[A] → []' : phase >= 4 ? t('[A] → held', '[A] → 保留') : t('not retired', '尚未退役'),
      note: phase >= 6 ? t('memory released', '内存真正释放') : phase >= 4 ? t('reader active', '旧读者未停') : t('chunks owned by A', 'chunks 仍属 A'),
      tone: phase < 6 ? 'held' : 'done', state: phase >= 6 ? 'released' : phase >= 4 ? 'held' : 'not-retired',
    },
  ]);
  const retirementFill = (tone: string) => tone === 'held' ? 'var(--gen-soft)' : 'white';
  const retirementStroke = (tone: string) => tone === 'held' ? 'var(--gen)' : 'var(--line)';
  const fishVocoder = $derived(phase < 2 ? t('waiting', '等待') : phase === 2 ? `${VOC_FISH_CODEBOOK_ROWS} ${t('in', '条入')}` : `1 ${t('frame out', '帧出')}`);
  const playbackX = $derived(phone ? 18 : step === 0 ? 30 : 330);
  const playbackY = $derived(phone ? (step === 0 ? 206 : 198) : (step === 0 ? 426 : 325));
  const playbackW = $derived(phone ? 264 : step === 0 ? 660 : 360);
  const playbackH = $derived(phone ? (step === 8 ? 90 : 82) : (step === 8 ? 120 : 110));
  const playbackChunkW = $derived((playbackW - 24) / 2);
  const playbackProgress = $derived(step === 8 ? 1 : Math.max(0, Math.min(1, (phase - 7) / 3)));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} class:small-text-13={[0, 1, 2, 3, 4, 5, 6, 7, 8].includes(step)}>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <defs>
        <marker id="voc-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
      </defs>
      {#if step === 0}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Old frames in; new sound out' : 'Old frames go in again; only new sound leaves', phone ? '旧帧重算，只留新声' : '旧帧再次输入，只把新声音留下')}</text>
        <text x={phone ? 18 : 30} y={phone ? 48 : 55} class="label">{t(phone ? '1 codec frame = 80 ms · blue = new' : 'after chunks 1–3 · one codec frame = 80 ms · blue = new', phone ? '1 帧 = 80 ms · 蓝 = 新帧' : '前 3 段已输出 · 1 个 codec 帧 = 80 ms · 蓝 = 新帧')}</text>
        {@const stripX = phone ? 24 : 48}
        {@const cellW = phone ? 7.2 : 17.6}
        {@const oldW = cellW * VOC_LEFT_CONTEXT_FRAMES}
        {@const newW = cellW * VOC_NEW_FRAMES}
        {#if !phone}<rect x="30" y="82" width="660" height="204" rx="12" fill="var(--bg)" stroke="var(--line)" />{/if}
        <g data-window-frames={VOC_STATELESS_INPUT_FRAMES}>
          {#each windowFrames as frame, i}
            <rect data-frame-index={frame} data-old-frame={i < VOC_LEFT_CONTEXT_FRAMES ? 'true' : undefined} data-new-frame={i >= VOC_LEFT_CONTEXT_FRAMES ? 'true' : undefined}
              x={stripX + i * cellW} y={phone ? 72 : 110} width={cellW - 0.6} height={phone ? 18 : 26} rx="1.5"
              fill={i >= VOC_LEFT_CONTEXT_FRAMES ? 'var(--accent-soft)' : phase >= 3 ? 'var(--faint)' : 'white'}
              stroke={i >= VOC_LEFT_CONTEXT_FRAMES ? 'var(--accent)' : 'var(--faint)'} />
          {/each}
        </g>
        <g opacity={show(1)} style="transition: opacity 300ms">
          <rect x={stripX - 3} y={phone ? 58 : 86} width={oldW + 6} height={phone ? 38 : 58} rx="5" fill="none" stroke="var(--faint)" />
          <rect x={stripX + oldW - 3} y={phone ? 58 : 86} width={newW + 6} height={phone ? 38 : 58} rx="5" fill="none" stroke="var(--accent)" />
          <text x={stripX + oldW / 2} y={phone ? 68 : 102} text-anchor="middle" class="small strong">{firstOldFrame}–{firstNewFrame - 1} · {VOC_LEFT_CONTEXT_FRAMES} {t('old', '帧旧内容')}</text>
          <text x={stripX + oldW + newW / 2} y={phone ? 68 : 102} text-anchor="middle" class="small strong">{firstNewFrame}–{lastNewFrame} · {VOC_NEW_FRAMES} {t('new', '帧新内容')}</text>
        </g>
        <text data-window-definition x={W / 2} y={phone ? 108 : 158} text-anchor="middle" class={phone ? 'small strong' : 'result'} opacity={show(2)} style="transition: opacity 300ms">
          {t(phone ? `window = one pass · ${VOC_LEFT_CONTEXT_FRAMES} old + ${VOC_NEW_FRAMES} new = ${VOC_STATELESS_INPUT_FRAMES}` : `window = one decode pass · ${VOC_LEFT_CONTEXT_FRAMES} old + ${VOC_NEW_FRAMES} new = ${VOC_STATELESS_INPUT_FRAMES} input frames`, phone ? `window = 一次解码 · ${VOC_LEFT_CONTEXT_FRAMES} 旧 + ${VOC_NEW_FRAMES} 新 = ${VOC_STATELESS_INPUT_FRAMES} 帧` : `window = 一次解码 · ${VOC_LEFT_CONTEXT_FRAMES} 帧旧 + ${VOC_NEW_FRAMES} 帧新 = ${VOC_STATELESS_INPUT_FRAMES} 帧输入`)}
        </text>
        <g data-stateless-definition opacity={show(3)} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 126 : 182} text-anchor="middle" class="small">{t('stateless = no saved decoder work between windows', 'stateless = 窗口之间没有保存解码工作')}</text>
          {#if phone}<text x={W / 2} y="144" text-anchor="middle" class="small">{t(`→ frames ${firstOldFrame}–${firstNewFrame - 1} go in again`, `→ 第 ${firstOldFrame}–${firstNewFrame - 1} 帧再次输入`)}</text>
          {:else}<text x={W / 2} y="202" text-anchor="middle" class="small">{t(`→ frames ${firstOldFrame}–${firstNewFrame - 1} go in again`, `→ 第 ${firstOldFrame}–${firstNewFrame - 1} 帧再次输入`)}</text>{/if}
        </g>
        {#if !phone}
          <g opacity={show(3)} style="transition: opacity 300ms">
            <rect x="275" y="216" width="170" height="28" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="235" text-anchor="middle" class="small strong" data-stateless-vocoder>vocoder · {statelessVocoder}</text>
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x="48" y="250" width="290" height="28" rx="7" fill="white" stroke="var(--faint)" />
            <text x="193" y="269" text-anchor="middle" class="small" data-old-output>{VOC_LEFT_CONTEXT_FRAMES} {t('old outputs → discarded', '帧旧输出 → 丢弃')}</text>
            <rect x="382" y="250" width="290" height="28" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="527" y="269" text-anchor="middle" class="small strong" data-new-output>{VOC_NEW_FRAMES} {t(`new outputs → chunk ${PLAYBACK_CHUNK + 1} · ${OPT_VOCODER_CHUNK_MS} ms`, `帧新输出 → 第 ${PLAYBACK_CHUNK + 1} 段 · ${OPT_VOCODER_CHUNK_MS} ms`)}</text>
          </g>
        {:else}
          <text x={W / 2} y="164" text-anchor="middle" class="small strong" data-stateless-vocoder opacity={show(3)} style="transition: opacity 300ms">vocoder · {statelessVocoder}</text>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <text x="18" y="182" class="small" data-old-output>{VOC_LEFT_CONTEXT_FRAMES} {t('old out discarded', '帧旧输出丢弃')}</text>
            <text x="282" y="182" text-anchor="end" class="small strong" data-new-output>{VOC_NEW_FRAMES} {t(`new out → chunk ${PLAYBACK_CHUNK + 1}`, `帧新输出 → 第 ${PLAYBACK_CHUNK + 1} 段`)}</text>
          </g>
        {/if}
        {#if !phone}
          {#each roadmap as item, i}
            {@const x = 30 + i * 225}
            <g opacity={show(5 + i)} style="transition: opacity 300ms">
              {#if i === 0}<text x="30" y="310" class="small strong">{t('THIS CHAPTER · THREE WAYS TO CHANGE THE WORK', '本章地图 · 三种改变工作的方式')}</text>{/if}
              <rect x={x} y="326" width="210" height="86" rx="10" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 15} y="350" class="result">{i + 1}</text>
              <text x={x + 15} y="374" class="small strong">{t(item.title, item.titleZh)}</text>
              <text x={x + 15} y="398" class="small">{t(item.body, item.bodyZh)}</text>
            </g>
          {/each}
        {:else}
          {#each ['batch', 'keep', 'replay'] as item, i}
            <text x={18 + i * 93} y="196" class="small strong" opacity={show(5 + i)} style="transition: opacity 300ms">{i + 1} {t(item, ['合并', '保留', '重放'][i])}</text>
          {/each}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed frame numbers · 800 ms is playback time' : 'Constructed frame numbers; 800 ms is playback time, not compute time.', phone ? '帧号为构造示例 · 800 ms 是播放时长' : '帧号为构造示例；800 ms 是播放时长，不是计算耗时。')}</text>
      {:else if step === 1}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Batch windows · 1/3' : 'Batch matching windows · 1 of 3', phone ? '合并匹配窗口 · 1/3' : '合并匹配窗口 · 1 / 3')}</text>
        <text x={phone ? 18 : 30} y="48" class="label" data-shape-definitions>{t('B = requests per call · T = frames per request', 'B = 每次调用的请求数 · T = 每请求的帧数')}</text>
        <text x={phone ? 18 : 30} y="66" class="label" data-first-later-definition>{t(phone ? 'first = first pass · later = after it' : 'first = request’s first pass · later = a pass after it', phone ? 'first = 第一次解码 · later = 之后解码' : 'first = 请求的第一次解码 · later = 之后的解码')}</text>
        <text x={phone ? 18 : 30} y="84" class="label" data-stateless-slot-definitions>{t(phone ? 'window = stateless · slot = saved decoder work' : 'window = stateless · slot = storage for saved decoder work', phone ? 'window = 无状态 · slot = 已存解码工作' : 'window = 无状态 · slot = 已存解码工作的存储位置')}</text>
        <text x={phone ? 18 : 30} y="102" class="label" data-window-kind-definitions>{t(phone ? 'first = first + slot · next = later + slot' : 'first = first window with a slot · next = later window with a slot', phone ? 'first = 首个有 slot · next = 后续有 slot' : 'first = 有 slot 的首窗口 · next = 有 slot 的后续窗口')}</text>
        <text x={phone ? 18 : 30} y="120" class="label" data-window-match-rule>{t(phone ? 'match = same T + first/later + slot use' : 'match = same T + first/later position + slot usage', phone ? '匹配 = 同帧数 + 同首/后续 + 同 slot 使用' : '匹配 = 帧数、首个或后续的位置、slot 的使用都相同')}</text>
        {#if phone}
          {#if phase < 7}
            {@const isShared = phase >= 4}
            <rect x="18" y="134" width="264" height={H - 162} rx="12" fill="var(--bg)" stroke={isShared ? 'var(--accent)' : 'var(--line)'} />
            <text x="33" y="157" class="small strong">{isShared ? t('BUILDING A SHARED GROUP', '正在组成共享组') : t('SEPARATE CALLS', '独立调用')}</text>
            <text x="33" y="177" class="small">{VOC_BATCH_REQUEST_COUNT} {t('stateless firsts · 10 new frames each', '个无状态首窗口 · 各 10 帧新内容')}</text>
            {#if !isShared}
              {#each ['A', 'B', 'C'] as id, i}
                <g opacity={show(1 + i)} style="transition: opacity 300ms">
                  <text x="33" y={200 + i * 25} class="small strong">{id}</text>
                  <text x="58" y={200 + i * 25} class="code">[B=1,T=10]</text>
                  <text x="174" y={200 + i * 25} class="small">→ {id} {t('sound', '声音')}</text>
                </g>
              {/each}
              <text x="33" y={H - 41} class="small strong" opacity={show(1)} style="transition: opacity 300ms">{t('calls', '调用')} = {Math.min(phase, VOC_BATCH_CALLS_BEFORE)} · {t('sound chunks', '声音 chunks')} = {Math.min(phase, VOC_BATCH_REQUEST_COUNT)}</text>
            {:else}
              <text x="33" y="202" class="code">[B={sharedCount},T=10]</text>
              {#each ['A', 'B', 'C'] as id, i}
                <text x="33" y={H - 93 + i * 24} class="small strong">{id}</text>
                <text x="58" y={H - 93 + i * 24} class="small">{sharedCount > i ? t('joined the group', '已加入共享组') : t('waiting', '等待')}</text>
              {/each}
            {/if}
          {:else}
            <rect x="18" y="134" width="264" height="66" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="33" y="153" class="small strong">{t('SEPARATE · 3 calls', '独立 · 3 次调用')}</text>
            <text x="33" y="171" class="code">A/B/C · [B=1,T=10] each</text>
            <text x="33" y="190" class="small">→ A/B/C {t('sound', '声音')} · 3 {t('chunks', 'chunks')}</text>
            <rect x="18" y="208" width="264" height="66" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="33" y="227" class="small strong">{t('SHARED · 1 call', '共享 · 1 次调用')}</text>
            <text x="33" y="245" class="code">A+B+C · [B=3,T=10]</text>
            <text x="33" y="264" class="small">→ A/B/C {t('sound', '声音')} · 3 {t('chunks', 'chunks')}</text>
            <text x="150" y={H - 26} text-anchor="middle" class="result">{VOC_BATCH_CALLS_BEFORE} {t('calls', '次')} → {VOC_BATCH_CALLS_AFTER} {t('call', '次')} · {VOC_BATCH_REQUEST_COUNT} {t('outputs', '份输出')}</text>
          {/if}
        {:else}
        {#each [false, true] as shared}
          {@const x = shared ? 375 : 30}
          {@const y = phone ? shared ? 474 : 134 : 134}
          {@const pw = phone ? 264 : 315}
          {@const ph = phone ? 330 : 395}
          <rect x={x} y={y} width={pw} height={ph} rx="12" fill="var(--bg)" stroke={shared ? 'var(--accent)' : 'var(--line)'} />
          <text x={x + 15} y={y + 27} class="small strong">{shared ? t(phase >= 7 ? 'ONE SHARED CALL' : 'BUILDING A SHARED GROUP', phase >= 7 ? '一次共享调用' : '正在组成共享组') : t('THREE SEPARATE CALLS', '三次独立调用')}</text>
          <text x={x + 15} y={y + 51} class="small">{VOC_BATCH_REQUEST_COUNT} {t(phone ? 'stateless firsts · 10 new frames each' : 'stateless first windows · 10 new frames each', '个无状态首窗口 · 各 10 帧新内容')}</text>
          {#if shared}
            <rect x={x + 91} y={y + 75} width={pw - 108} height="194" rx="9" fill={sharedCount ? 'var(--accent-soft)' : 'white'} stroke="var(--accent)" />
            <text x={x + 107} y={y + 98} class="code">[B={sharedCount}, T=10]</text>
          {/if}
          {#each ['A', 'B', 'C'] as id, i}
            {@const ry = y + 77 + i * 65}
            {@const rowAt = 1 + i}
            <g opacity={shared ? 1 : show(rowAt)} style="transition: opacity 300ms">
              <text x={x + 15} y={ry + 23} class="small strong">{id}</text>
              <line x1={x + 37} y1={ry + 19} x2={x + 78} y2={ry + 19} stroke={!shared || sharedCount > i ? 'var(--accent)' : 'var(--faint)'} stroke-width="2" marker-end="url(#voc-arrow)" />
              {#if !shared}
                <rect x={x + 91} y={ry} width={pw - 108} height="42" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + 102} y={ry + 18} class="code">[B=1, T=10]</text>
                <text x={x + 102} y={ry + 35} class="small">→ {id} {t('sound', '声音')}</text>
              {:else}
                <text x={x + 107} y={ry + 42} class="small">{sharedMember(i, id)}</text>
              {/if}
            </g>
          {/each}
          <g opacity={shared ? 1 : show(3)} style="transition: opacity 300ms">
            <text x={x + 15} y={y + 292} class="result">{t('model calls', '模型调用')} = {shared ? (phase >= 7 ? VOC_BATCH_CALLS_AFTER : 0) : VOC_BATCH_CALLS_BEFORE}</text>
            <text x={x + 15} y={y + 321} class="small strong">{t('sound chunks', '声音 chunks')} = {shared ? (phase >= 7 ? VOC_BATCH_REQUEST_COUNT : 0) : VOC_BATCH_REQUEST_COUNT}</text>
            {#if !phone}
              <text x={x + 15} y={y + 360} class="small">{shared ? t(`${sharedCount} rows in the group`, `共享组已有 ${sharedCount} 行`) : t('one row inside each call', '每次调用里的一行')}</text>
            {/if}
          </g>
        {/each}
        {/if}
        {#if !phone}
          <g opacity={show(7)} style="transition: opacity 300ms">
            <text x="360" y="548" text-anchor="middle" class="result">{VOC_BATCH_CALLS_BEFORE} {t('calls', '次调用')} → {VOC_BATCH_CALLS_AFTER} {t('call', '次调用')} · {VOC_BATCH_REQUEST_COUNT} {t('separate outputs', '份独立输出')}</text>
            <text x="360" y="582" text-anchor="middle" class="small">{t('Batching changes the call boundary, not who owns each output.', 'batching 改变调用边界，不改变每份输出的归属。')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed stateless firsts · first ≠ later' : 'Constructed stateless first passes; first and later windows never share a group.', phone ? '构造的无状态首窗口 · 首个 ≠ 后续' : '构造的无状态首窗口；首个和后续窗口从不同组。')}</text>
      {:else if step === 2}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Codec state · 2/3 · reuse' : 'Keep decoder work between windows · 2 of 3 · reuse', phone ? '保留解码工作 · 2/3 · 复用' : '在窗口之间保留解码工作 · 2 / 3 · 复用')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'slot = one request’s saved decoder work' : 'codec-state slot = one request’s saved decoder work', phone ? 'slot = 一个请求已存的解码工作' : 'codec-state slot = 一个请求已存的解码工作')}</text>
        <text x={phone ? 18 : 30} y="79" class="label" data-stage-legend>{stageLegend}</text>
        {#each [false, true] as slot}
          {@const x = phone ? 18 : slot ? 375 : 30}
          {@const y = 102}
          {@const pw = phone ? 264 : 315}
          {@const ph = phone ? 208 : 405}
          <g opacity={phone ? (((slot && phase < 5) || (!slot && phase === 5)) ? 1 : 0) : 1}>
          <rect x={x} y={y} width={pw} height={ph} rx="12" fill="var(--bg)" stroke={slot ? 'var(--gen)' : 'var(--line)'} />
          <text x={x + 15} y={y + (phone ? 24 : 28)} class="small strong">{slot ? t('WITH A SLOT', '使用 SLOT') : t('WITHOUT A SLOT', '不用 SLOT')}</text>
          <text x={x + 15} y={y + (phone ? 44 : 52)} class="small">{slot ? t('one request · first → later', '同一个请求 · 首窗口 → 后续') : t('the same later window', '同一个后续窗口')}</text>
          <g opacity={slot ? 1 : show(5)} style="transition: opacity 300ms">
            <rect x={x + 15} y={y + (phone ? 58 : 76)} width="132" height={phone ? 50 : 80} rx="8" fill={slot && phase >= 1 ? 'var(--gen-soft)' : 'white'} stroke={slot && phase >= 1 ? 'var(--gen)' : 'var(--faint)'} />
            <text x={x + 81} y={y + (phone ? 77 : 107)} text-anchor="middle" class="result">{slot ? slotTitle : `${VOC_LEFT_CONTEXT_FRAMES} ${t('old frames', '帧旧内容')}`}</text>
            <text x={x + 81} y={y + (phone ? 95 : 135)} text-anchor="middle" class="small">{slot ? slotState : t('decode again', '再次解码')}</text>
            <rect x={x + 155} y={y + (phone ? 58 : 76)} width={pw - 170} height={phone ? 50 : 80} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 155 + (pw - 170) / 2} y={y + (phone ? 77 : 107)} text-anchor="middle" class="result">{VOC_NEW_FRAMES} {t('new', '帧新内容')}</text>
            <text x={x + 155 + (pw - 170) / 2} y={y + (phone ? 95 : 135)} text-anchor="middle" class="small">{slot ? slotNewState : t('decode + emit', '解码并输出')}</text>
          </g>
          <g opacity={slot ? 1 : show(5)} style="transition: opacity 300ms">
            <line x1={x + pw / 2} y1={y + (phone ? 114 : 158)} x2={x + pw / 2} y2={y + (phone ? 124 : 183)} stroke={slot ? (phase >= 3 ? 'var(--accent)' : 'var(--faint)') : (phase >= 5 ? 'var(--accent)' : 'var(--faint)')} stroke-width="2" marker-end="url(#voc-arrow)" />
            <rect x={x + 45} y={y + (phone ? 126 : 191)} width={pw - 90} height={phone ? 32 : 48} rx="8" fill={slot ? (phase >= 3 ? 'var(--accent-soft)' : 'white') : (phase >= 5 ? 'var(--accent-soft)' : 'white')} stroke={slot ? (phase >= 3 ? 'var(--accent)' : 'var(--faint)') : (phase >= 5 ? 'var(--accent)' : 'var(--faint)')} />
            <text x={x + pw / 2} y={y + (phone ? 146 : 221)} text-anchor="middle" class="small strong">{slot ? slotVocoder : 'vocoder'}</text>
            <rect x={x + 45} y={y + (phone ? 164 : 255)} width={pw - 90} height={phone ? 28 : 44} rx="8" fill={slot ? (phase >= 4 ? 'var(--accent-soft)' : 'white') : (phase >= 5 ? 'var(--accent-soft)' : 'white')} stroke={slot ? (phase >= 4 ? 'var(--accent)' : 'var(--faint)') : (phase >= 5 ? 'var(--accent)' : 'var(--faint)')} />
            <text x={x + pw / 2} y={y + (phone ? 183 : 283)} text-anchor="middle" class="small strong">{slot && phase < 4 ? 0 : VOC_NEW_FRAMES} {t('new frames out', '帧新内容输出')}</text>
          </g>
          <g opacity={slot ? 1 : show(5)} style="transition: opacity 300ms">
            <text x={x + 15} y={y + (phone ? 205 : 330)} class="result">{t('input', '输入')} = {slot ? VOC_NEW_FRAMES : VOC_STATELESS_INPUT_FRAMES} {t('frames', '帧')}</text>
            {#if !phone}
              <text x={x + 15} y={y + 370} class="small">{slot ? t('the slot supplies earlier context', 'slot 提供旧上下文') : `${VOC_LEFT_CONTEXT_FRAMES} + ${VOC_NEW_FRAMES} = ${VOC_STATELESS_INPUT_FRAMES}`}</text>
            {/if}
          </g>
          </g>
        {/each}
        {#if phone && phase === 6}
          <g data-state-comparison="final">
            <rect x="18" y="102" width="126" height="142" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="30" y="126" class="small strong">{t('WITHOUT', '不用 SLOT')}</text>
            <text x="30" y="153" class="result">35 {t('in', '帧入')}</text>
            <text x="30" y="177" class="small">25 + 10</text>
            <text x="30" y="207" class="small">{t('10 new out', '10 帧新输出')}</text>
            <rect x="156" y="102" width="126" height="142" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="168" y="126" class="small strong">{t('WITH', '使用 SLOT')}</text>
            <text x="168" y="153" class="result">10 {t('in', '帧入')}</text>
            <text x="168" y="177" class="small">{t('saved context', '已存上下文')}</text>
            <text x="168" y="207" class="small">{t('10 new out', '10 帧新输出')}</text>
            <text x="150" y="282" text-anchor="middle" class="result">35 → 10 {t('input frames', '帧输入')}</text>
            <text x="150" y="310" text-anchor="middle" class="small">{t('Both emit 10 new frames.', '两种都输出 10 帧新内容。')}</text>
          </g>
        {:else if !phone}
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="360" y="548" text-anchor="middle" class="result">{VOC_STATELESS_INPUT_FRAMES} {t('input frames', '帧输入')} → {VOC_NEW_FRAMES} {t('input frames', '帧输入')} · {t(`${VOC_NEW_FRAMES} emitted in both`, `两种都输出 ${VOC_NEW_FRAMES} 帧`)}</text>
            <text x="360" y="583" text-anchor="middle" class="small">{t('The slot replaces repeated decoding with saved decoder work.', 'slot 用已存解码工作替代重复解码。')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed input-frame counts, not latency.', '构造的输入帧数，不是耗时。')}</text>
      {:else if step === 3}
        <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? 'Abort cleanup · 2/3' : 'Release resources after abort · 2 of 3 · cleanup', phone ? '中止后的清理 · 2/3' : '中止后释放资源 · 2 / 3 · 清理')}</text>
        <text x={phone ? 18 : 30} y={phone ? 37 : 79} class="label" data-stage-legend>{stageLegend}</text>
        {#if phone}
          <text x="18" y="52" class="label">{t('codec-state slot = saved decoder state', 'codec-state slot = 已存解码状态')}</text>
          <text x="18" y="67" class="label">{t('copy buffer = GPU → CPU memory', '复制缓冲 = GPU → CPU 内存')}</text>
          <text x="18" y="82" class="label">{t('ordered GPU queue = old decode → next decode', '有序 GPU 队列 = 旧 decode → 下一个 decode')}</text>
          <text x="18" y="97" class="label">{t('state_lock = decode order lock', 'state_lock = decode 顺序锁')}</text>
          <text x="18" y="112" class="label">{t('read done ≠ copy done', '读完 ≠ 复制完')}</text>
        {:else}
          <text x="30" y="105" class="small">{t('codec-state slot = saved decoder state · copy buffer = pinned GPU → CPU memory', 'codec-state slot = 已存解码状态 · 复制缓冲 = GPU → CPU 的 pinned 内存')}</text>
          <text x="30" y="128" class="small">{t('state_lock = decode order lock · next decode follows old on one ordered GPU queue', 'state_lock = decode 顺序锁 · 下一个 decode 在同一有序 GPU 队列排旧工作之后')}</text>
          <text x="30" y="151" class="small">{t('read-done flag = last queued read complete · copy-done check = copy complete', '读取完成标记 = 最后一次排队读取完成 · 复制完成检查 = 复制完成')}</text>
          <text x="30" y="174" class="small">{t('pinned_free = copy buffer reusable after its copy completes', 'pinned_free = 复制完成后可再次分配的复制缓冲')}</text>
        {/if}
        {#each retirementCards as card, i}
          {@const x = phone ? 18 + (i % 2) * 134 : 30 + i * 165}
          {@const y = phone ? 127 + Math.floor(i / 2) * 54 : 196}
          {@const w = phone ? 130 : 150}
          <g data-retire-item={card.key} data-retire-state={card.state} data-retire-at={card.at}>
            <rect x={x} y={y} width={w} height={phone ? 48 : 66} rx="7" fill={retirementFill(card.tone)} stroke={phase === card.at || phase === card.doneAt ? 'var(--fg)' : retirementStroke(card.tone)} stroke-width={phase === card.at || phase === card.doneAt ? 3 : 1} />
            <text x={x + 8} y={y + (phone ? 13 : 17)} class="small strong">{card.label}</text>
            <text x={x + 8} y={y + (phone ? 29 : 39)} class="retire-value">{card.value}</text>
            {#if !phone}<text x={x + 8} y={y + 57} class="retire-note">{card.note}</text>{/if}
            {#if !phone && i < retirementCards.length - 1}
              <text x={x + w + 8} y={y + 39} text-anchor="middle" class="small">→</text>
            {/if}
          </g>
        {/each}
        <g data-retire-counterexample="immediate-reuse">
          <rect x={phone ? 18 : 30} y={phone ? 235 : 278} width={phone ? 264 : 660} height={phone ? 48 : 27} rx="6" fill="var(--eos-soft)" stroke="var(--eos)" />
          <text x={W / 2} y={phone ? 252 : 297} text-anchor="middle" class="small strong" style="fill:var(--eos)">{t(phone ? '✗ reuse now' : '✗ immediate reuse → a queued window reads freed chunks', phone ? '✗ 立即复用' : '✗ 中止就复用 → 排队窗口读到已释放的 chunks')}</text>
          {#if phone}<text x={W / 2} y="269" text-anchor="middle" class="small strong" style="fill:var(--eos)">{t('old reads hit freed chunks', '旧窗口读到已释放 chunks')}</text>{/if}
        </g>
        {#if phone}
          <text x={W / 2} y="302" text-anchor="middle" class="small strong" opacity={show(7)} style="transition: opacity 300ms">{t('✓ read done → chunks released · copy done → pinned_free', '✓ 读完 → chunks 释放 · 复制完 → pinned_free')}</text>
          <text x={W / 2} y="322" text-anchor="middle" class="small">{t('independent read + copy · cleanup order may differ', '读取与复制独立完成 · 清理顺序可不同')}</text>
        {:else}
          <text x={W / 2} y="322" text-anchor="middle" class="small strong" opacity={show(7)} style="transition: opacity 300ms">{t('✓ read done → chunks released · copy done → pinned_free', '✓ 读取完成 → chunks 释放 · 复制完成 → pinned_free')}</text>
          <text x={W / 2} y="345" text-anchor="middle" class="small">{t('The read event and the copy event finish independently.', '读取事件和复制事件各自独立完成。')}</text>
          <text x={W / 2} y="368" text-anchor="middle" class="small">{t('constructed phase order · cleanup checks may complete in another order', '构造相位顺序 · 清理检查可能按另一顺序完成')}</text>
          <text x={W / 2} y="405" text-anchor="middle" class="result" opacity={show(7)} style="transition: opacity 300ms">{t('codec slot returned · chunks released · copy buffer reusable', 'codec slot 已归还 · chunks 已释放 · 复制缓冲可复用')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed abort · cleanup checks may differ', '构造中止例 · 清理检查顺序可不同')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Slot time · 2/3 · measure' : 'Measure the slot · 2 of 3 · timing', phone ? '测量 slot · 2/3 · 计时' : '测量 slot · 2 / 3 · 计时')}</text>
        <text x="18" y="55" class="pt">·</text>
        <text x="30" y="55" class="label">{t('8 requests per call', '每次调用 8 个请求')}</text>
        <text x="18" y="79" class="pt">·</text>
        <text x="30" y="79" class="label">{t(phone ? '20 timed runs per bar' : 'Each configuration: 20 timed runs', phone ? '每根横条 20 次计时' : '每种配置：20 次计时')}</text>
        {#if phone}
          <text x="158" y="55" class="pt">·</text>
          <text x="170" y="55" class="label">{t('median of sorted runs', '排序后的中位数')}</text>
          <text x="170" y="79" class="label">= (#10 + #11) ÷ 2</text>
          <text x="18" y="103" class="pt">·</text>
          <text x="30" y="103" class="label">{t('lower GPU time = better', 'GPU 耗时越短越好')}</text>
        {:else}
          <text x="328" y="55" class="pt">·</text>
          <text x="340" y="55" class="label">{t('median = (sorted run 10 + run 11) ÷ 2', '中位数 =（排序后第 10 次 + 第 11 次）÷ 2')}</text>
          <text x="328" y="79" class="pt">·</text>
          <text x="340" y="79" class="label">{t('lower GPU time = better', 'GPU 耗时越短越好')}</text>
        {/if}
        {#if phone}
          {#if phase < 5}
            {@const first = phase < 3}
            {@const main = first ? VOC_STATE_FIRST_MAIN_US : VOC_STATE_LATER_MAIN_US}
            {@const kept = first ? VOC_STATE_FIRST_SLOT_US : VOC_STATE_LATER_SLOT_US}
            {@const mainAt = first ? 1 : 3}
            {@const keptAt = first ? 2 : 4}
            <g data-measure-window={first ? 'first' : 'later'}>
              <rect x="18" y="122" width="264" height="118" rx="10" fill="var(--bg)" stroke="var(--line)" />
              <text x="30" y="142" class="small strong">{first ? t('FIRST WINDOW', '首个窗口') : t('LATER WINDOW', '后续窗口')}</text>
              <text x="270" y="142" text-anchor="end" class="result" opacity={show(keptAt)} style="transition: opacity 300ms">{first ? '+' : '−'}{fmt(first ? VOC_STATE_FIRST_CHANGE_PERCENT : VOC_STATE_LATER_REDUCTION_PERCENT)}%</text>
              <text x="30" y="160" class="small">{first ? t('10 frames + write state', '10 帧 + 写入状态') : t('35 frames → 10 frames', '35 帧 → 10 帧')}</text>
              <text x="30" y="183" class="small">{t('blue = stateless', '蓝 = 无状态')}</text>
              <text x="270" y="183" text-anchor="end" class="result" opacity={show(mainAt)} style="transition: opacity 300ms">{fmt(main)} µs</text>
              <rect x="30" y="189" width={show(mainAt) ? 100 * main / VOC_STATE_LATER_MAIN_US : 0} height="8" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 450ms" />
              <text x="30" y="211" class="small">{t('orange = slot-backed', '橙 = 使用 slot')}</text>
              <text x="270" y="211" text-anchor="end" class="result" opacity={show(keptAt)} style="transition: opacity 300ms">{fmt(kept)} µs</text>
              <rect x="30" y="217" width={show(keptAt) ? 100 * kept / VOC_STATE_LATER_MAIN_US : 0} height="8" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" style="transition: width 450ms" />
            </g>
          {:else if phase === 5}
            {#each [true, false] as first}
              {@const main = first ? VOC_STATE_FIRST_MAIN_US : VOC_STATE_LATER_MAIN_US}
              {@const kept = first ? VOC_STATE_FIRST_SLOT_US : VOC_STATE_LATER_SLOT_US}
              {@const y = first ? 122 : 188}
              <g data-measure-summary={first ? 'first' : 'later'}>
                <rect x="18" y={y} width="264" height="58" rx="9" fill="var(--bg)" stroke="var(--line)" />
                <text x="30" y={y + 18} class="small strong">{first ? t('FIRST WINDOW', '首个窗口') : t('LATER WINDOW', '后续窗口')}</text>
                <text x="270" y={y + 18} text-anchor="end" class="result">{first ? '+' : '−'}{fmt(first ? VOC_STATE_FIRST_CHANGE_PERCENT : VOC_STATE_LATER_REDUCTION_PERCENT)}%</text>
                <rect x="30" y={y + 28} width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x="43" y={y + 37} class="small">{fmt(main)}</text>
                <text x="111" y={y + 37} class="small">→</text>
                <rect x="130" y={y + 28} width="8" height="8" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x="143" y={y + 37} class="small">{fmt(kept)} µs</text>
                <text x="30" y={y + 51} class="small">{first ? t('10 frames + write state · stateless → slot', '10 帧 + 写入状态 · 无状态 → slot') : t('35 → 10 frames · stateless → slot', '35 → 10 帧 · 无状态 → slot')}</text>
              </g>
            {/each}
            <text x="150" y="260" text-anchor="middle" class="small strong">{t('Both replay Code2Wav graphs · same scale', '两边都重放 Code2Wav graph · 同比例')}</text>
            <text x="150" y="280" text-anchor="middle" class="small">{t('not whole-request latency', '不是整个请求延迟')}</text>
          {:else}
            <g data-measure-summary="first">
              <rect x="18" y="112" width="264" height="38" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="30" y="126" class="small strong">{t('FIRST', '首个')} · +{fmt(VOC_STATE_FIRST_CHANGE_PERCENT)}%</text>
              <text x="30" y="144" class="small">{fmt(VOC_STATE_FIRST_MAIN_US)} → {fmt(VOC_STATE_FIRST_SLOT_US)} µs · {t('writes state', '写入状态')}</text>
            </g>
            <g data-measure-summary="later">
              <rect x="18" y="154" width="264" height="38" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="30" y="168" class="small strong">{t('LATER', '后续')} · −{fmt(VOC_STATE_LATER_REDUCTION_PERCENT)}%</text>
              <text x="30" y="186" class="small">{fmt(VOC_STATE_LATER_MAIN_US)} → {fmt(VOC_STATE_LATER_SLOT_US)} µs · 35 → 10 {t('frames', '帧')}</text>
            </g>
            <g data-c64-results>
              <rect x="18" y="196" width="264" height="84" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="30" y="210" class="small strong">c{VOC_STATE_C64_CONCURRENCY} = {VOC_STATE_C64_CONCURRENCY} {t('AT ONCE', '个同时运行')} · {t(`${VOC_STATE_CORPUS_REQUESTS.toLocaleString('en-US')}-REQUEST CORPUS`, `${VOC_STATE_CORPUS_REQUESTS.toLocaleString('en-US')} 条请求语料`)}</text>
              <text x="30" y="224" class="small">{t('SeedTTS EN voice clone · 4-round mean', 'SeedTTS EN 语音克隆 · 四轮均值')}</text>
              <text x="30" y="238" class="small">{t('whole-request QPS = finished requests/s', '整个请求的 QPS = 每秒完成请求数')}</text>
              <text x="30" y="252" class="small">{VOC_STATE_C64_MAIN_QPS.toFixed(3)} → {VOC_STATE_C64_SLOT_QPS.toFixed(3)} · +{fmt(VOC_STATE_C64_QPS_GAIN_PERCENT)}%</text>
              <text x="30" y="266" class="small">{t('first audio', '首音')} −{fmt(VOC_STATE_C64_FIRST_AUDIO_REDUCTION_PERCENT)}% · {fmt(VOC_STATE_C64_FIRST_AUDIO_MAIN_MS)} → {fmt(VOC_STATE_C64_FIRST_AUDIO_SLOT_MS)} ms</text>
            </g>
          {/if}
        {:else}
          {#each [true, false] as first}
            {@const main = first ? VOC_STATE_FIRST_MAIN_US : VOC_STATE_LATER_MAIN_US}
            {@const kept = first ? VOC_STATE_FIRST_SLOT_US : VOC_STATE_LATER_SLOT_US}
            {@const x = first ? 30 : 375}
            {@const mainAt = first ? 1 : 3}
            {@const keptAt = first ? 2 : 4}
            <rect x={x} y="102" width="315" height="260" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 15} y="130" class="small strong">{first ? t('FIRST WINDOW', '首个窗口') : t('LATER WINDOW', '后续窗口')}</text>
            <text x={x + 15} y="154" class="small">{first ? t('10 frames + write state', '10 帧 + 写入状态') : t('35 frames → 10 frames', '35 帧 → 10 帧')}</text>
            <text x={x + 15} y="182" class="small">{t('blue = stateless', '蓝 = 无状态')}</text>
            <rect x={x + 15} y="191" width={show(mainAt) ? 175 * main / VOC_STATE_LATER_MAIN_US : 0} height="27" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 450ms" />
            <text x={x + 202} y="211" class="result" opacity={show(mainAt)} style="transition: opacity 300ms">{fmt(main)} µs</text>
            <text x={x + 15} y="247" class="small">{t('orange = slot-backed', '橙 = 使用 slot')}</text>
            <rect x={x + 15} y="256" width={show(keptAt) ? 175 * kept / VOC_STATE_LATER_MAIN_US : 0} height="27" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" style="transition: width 450ms" />
            <text x={x + 202} y="276" class="result" opacity={show(keptAt)} style="transition: opacity 300ms">{fmt(kept)} µs</text>
            <text x={x + 15} y="331" class="result" opacity={show(keptAt)} style="transition: opacity 300ms">{first ? '+' : '−'}{fmt(first ? VOC_STATE_FIRST_CHANGE_PERCENT : VOC_STATE_LATER_REDUCTION_PERCENT)}% {t('time', '耗时')}</text>
          {/each}
          {#if phase === 5}
            <g>
              <text x="360" y="444" text-anchor="middle" class="small strong">{t("Both sides replay one Code2Wav graph (mechanism: Ch. 9 Step 5); only the window path changes.", '两边都重放一次 Code2Wav graph（机制见第 9 章第 5 步）；只有窗口路径不同。')}</text>
              <text x="360" y="478" text-anchor="middle" class="small">{t('One shared scale · these are window GPU times, not whole-request latency.', '同一比例 · 这些是窗口 GPU 耗时，不是整个请求的延迟。')}</text>
            </g>
          {/if}
          <g data-c64-results opacity={show(6)} style="transition: opacity 300ms">
            <text x="360" y="384" text-anchor="middle" class="small strong">{t('SEPARATE WHOLE-REQUEST RESULT · SeedTTS EN VOICE CLONE', '另一个整个请求的结果 · SeedTTS EN 语音克隆')}</text>
            <rect x="30" y="400" width="660" height="134" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="422" class="small">c{VOC_STATE_C64_CONCURRENCY} = {VOC_STATE_C64_CONCURRENCY} {t('requests at once', '个请求同时运行')} · {VOC_STATE_CORPUS_REQUESTS.toLocaleString('en-US')} {t('requests · mean of 4 rounds', '条请求 · 四轮均值')}</text>
            <text x="48" y="452" class="result">QPS = {t('finished requests/s', '每秒完成请求数')} · {VOC_STATE_C64_MAIN_QPS.toFixed(3)} → {VOC_STATE_C64_SLOT_QPS.toFixed(3)} · +{fmt(VOC_STATE_C64_QPS_GAIN_PERCENT)}%</text>
            <text x="48" y="482" class="result">{t('first audio', '首音')} {fmt(VOC_STATE_C64_FIRST_AUDIO_MAIN_MS)} → {fmt(VOC_STATE_C64_FIRST_AUDIO_SLOT_MS)} ms · −{fmt(VOC_STATE_C64_FIRST_AUDIO_REDUCTION_PERCENT)}%</text>
            <text x="48" y="512" class="small">{t('first audio = first returned sound · no conversion from window GPU time is reported', '首音 = 返回的第一段声音 · 来源没有给出窗口耗时到整个请求的换算')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'PR #2909 · Qwen3-Omni BF16 · H200' : 'Public PR #2909 · Qwen3-Omni colocated BF16 on H200 · median of 20 timed runs.', phone ? 'PR #2909 · Qwen3-Omni BF16 · H200' : '公开 PR #2909 · Qwen3-Omni 同卡 BF16 · H200 · 20 次计时取中位数。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Record, replay, match · 3/3·1/2' : 'Record, replay, then match a key · 3 of 3 · 1/2', phone ? '重放与匹配 · 3/3·1/2' : '先录制和重放，再匹配 key · 3 / 3 · 1/2')}</text>
        {#if phase < 3}
          <text x={phone ? 18 : 30} y="55" class="label">{t('Ch. 9 Step 5: launch → record → replay', '第 9 章第 5 步：launch → record → replay')}</text>
          <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue eager · orange replay · grey CPU' : 'blue = eager kernel · orange = graph + replay · grey = CPU', phone ? '蓝 eager · 橙 replay · 灰 CPU' : '蓝 = eager kernel · 橙 = graph 和 replay · 灰 = CPU')}</text>
          <text x={W / 2} y="120" text-anchor="middle" class="small strong" data-graph-mechanism-phase={phase}>{phase === 0 ? t('1 · LAUNCH ONE VOCODER KERNEL', '1 · 启动一个 vocoder kernel') : phase === 1 ? t('2 · RECORD THAT LAUNCH', '2 · 录下这次 launch') : t('3 · REPLAY THE RECORDING', '3 · 重放这份记录')}</text>
          {#if !phone}
            {#each [{ label: 'CPU', x: 30 }, { label: 'GRAPH', x: 265 }, { label: 'GPU', x: 500 }] as panel}
              <rect x={panel.x} y="150" width="190" height="300" rx="11" fill="var(--bg)" stroke={panel.label === 'GRAPH' && phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
              <text x={panel.x + 15} y="180" class="small strong">{panel.label}</text>
              {#if panel.label === 'CPU'}
                <text x={panel.x + 15} y="235" class="small strong">{phase < 2 ? 'launch' : 'graph.replay()'}</text>
                <text x={panel.x + 15} y="265" class="small">{phase < 2 ? 'vocoder kernel' : t('one CPU call', '一次 CPU 调用')}</text>
                <text x={panel.x + 15} y="305" class="small">{phase === 1 ? t('capture is on', 'capture 已开启') : phase === 2 ? t('same recorded graph', '同一份已录 graph') : t('one CPU launch', '一次 CPU launch')}</text>
              {:else if panel.label === 'GRAPH'}
                {#if phase === 0}
                  <text x={panel.x + 15} y="250" class="small">{t('no graph yet', '还没有 graph')}</text>
                {:else}
                  <rect x={panel.x + 15} y="210" width="160" height="92" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
                  <text x={panel.x + 27} y="242" class="small strong">1. vocoder kernel</text>
                  <text x={panel.x + 27} y="274" class="small">{t('recorded launch', '已录 launch')}</text>
                  <text x={panel.x + 15} y="340" class="small">{phase === 1 ? t('written, not executed', '只记录，不执行') : t('the same recording', '同一份记录')}</text>
                {/if}
              {:else}
                {#if phase === 1}
                  <text x={panel.x + 15} y="250" class="small strong">{t('nothing runs', '什么都不执行')}</text>
                {:else}
                  <rect x={panel.x + 15} y="210" width="160" height="72" rx="7" fill={phase === 2 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={phase === 2 ? 'var(--gen)' : 'var(--accent)'} />
                  <text x={panel.x + 27} y="242" class="small strong">vocoder kernel</text>
                  <text x={panel.x + 27} y="268" class="small">{t('runs', '运行')}</text>
                {/if}
              {/if}
            {/each}
            {#if phase === 0}
              <line x1="125" y1="475" x2="590" y2="475" stroke="var(--accent)" stroke-width="2" marker-end="url(#voc-arrow)" />
            {:else}
              <text x="242" y="310" text-anchor="middle" class="result">→</text>
              {#if phase === 2}<text x="477" y="310" text-anchor="middle" class="result">→</text>{/if}
            {/if}
            <text x="360" y="535" text-anchor="middle" class="result">{phase === 0 ? t('CPU → GPU: one eager kernel runs.', 'CPU → GPU：一个 eager kernel 运行。') : phase === 1 ? t('CPU → GRAPH: record only; nothing runs.', 'CPU → GRAPH：只记录；什么都不执行。') : t('CPU → GRAPH → GPU: replay runs the recorded kernel.', 'CPU → GRAPH → GPU：重放运行已录 kernel。')}</text>
          {:else}
            <rect x="18" y="132" width="264" height="140" rx="11" fill="var(--bg)" stroke="var(--line)" />
            {#each [{ label: 'CPU', y: 160 }, { label: 'GRAPH', y: 200 }, { label: 'GPU', y: 240 }] as row}
              {@const active = row.label === (phase === 1 ? 'GRAPH' : 'GPU')}
              <rect x="26" y={row.y - 20} width="248" height="30" rx="5" fill={active ? (row.label === 'GRAPH' || phase === 2 ? 'var(--gen-soft)' : 'var(--accent-soft)') : 'white'} stroke={active ? (row.label === 'GRAPH' || phase === 2 ? 'var(--gen)' : 'var(--accent)') : 'var(--faint)'} />
              <text x="32" y={row.y} class="small strong">{row.label}</text>
              <text x="86" y={row.y} class="small">{row.label === 'CPU' ? (phase < 2 ? 'launch · vocoder kernel' : 'graph.replay()') : row.label === 'GRAPH' ? (phase === 0 ? t('no graph yet', '还没有 graph') : t('1. vocoder kernel · recorded', '1. vocoder kernel · 已记录')) : (phase === 1 ? t('nothing runs', '什么都不执行') : 'vocoder kernel · runs')}</text>
            {/each}
            <text x="150" y="292" text-anchor="middle" class="result">{phase === 0 ? t('CPU → GPU · one eager kernel', 'CPU → GPU · 一个 eager kernel') : phase === 1 ? t('CPU → GRAPH · nothing runs', 'CPU → GRAPH · 什么都不执行') : t('CPU → GRAPH → GPU · replay', 'CPU → GRAPH → GPU · 重放')}</text>
          {/if}
        {:else}
          <text x={phone ? 18 : 30} y="55" class="label">{t('graph key = B + T + window kind', 'graph key = B + T + 窗口类型')}</text>
          <text x={phone ? 18 : 30} y="79" class="label">{t('B = requests · T = frames', 'B = 请求数 · T = 帧数')}</text>
          <text x={phone ? 18 : 30} y="103" class="label">{t(phone ? 'window = stateless · first = slot first' : 'kind: window = stateless · first = slot-backed first · next = slot-backed later', phone ? 'window = 无状态 · first = slot 首个' : '类型：window = 无状态 · first = slot 首个 · next = slot 后续')}</text>
          {#if phone}
            <text x="18" y="127" class="label">next = slot {t('later', '后续')}</text>
          {/if}
          {#if !phone}
            <g opacity={show(4)} style="transition: opacity 300ms">
              <rect x="30" y="125" width="660" height="91" rx="11" fill="var(--bg)" stroke="var(--gen)" />
              <text x="48" y="151" class="small strong">{t('EXAMPLE CATALOGUE · ONE CAPTURED GRAPH', '示例目录 · 一张已 capture 的 graph')}</text>
              <rect x="230" y="163" width="260" height="37" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="360" y="187" text-anchor="middle" class="code">B=3 · T=10 · kind=first</text>
            </g>
            {#each [{ id: 'A', b: 3 }, { id: 'B', b: 2 }] as call, i}
              {@const y = 242 + i * 120}
              {@const hit = call.b === 3}
              {@const resolved = phase >= 5 + i}
              <g>
                <rect x="30" y={y} width="660" height="99" rx="10" fill="var(--bg)" stroke="var(--line)" />
                <text x="48" y={y + 29} class="small strong">{t('incoming call', 'incoming 调用')} {call.id}</text>
                <text x="48" y={y + 65} class="code">B={call.b} · T=10 · kind=first</text>
                <text x="350" y={y + 29} class="small strong">{resolved ? (hit ? t('exact key found', '找到完全匹配的 key') : t('no matching key here', '此目录没有匹配 key')) : t('checking the key', '正在检查 key')}</text>
                <text x="350" y={y + 61} class="small">{resolved ? (hit ? t('B, T and kind all match', 'B、T、kind 都相等') : t('B: 3 ≠ 2 · key miss', 'B：3 ≠ 2 · key 不匹配')) : t('B · T · kind unchecked', 'B · T · kind 未检查')}</text>
                <rect x="550" y={y + 20} width="120" height="59" rx="8" fill={resolved ? (hit ? 'var(--gen-soft)' : 'var(--accent-soft)') : 'white'} stroke={resolved ? (hit ? 'var(--gen)' : 'var(--accent)') : 'var(--faint)'} />
                <text x="610" y={y + 56} text-anchor="middle" class="small strong">{resolved ? (hit ? 'REPLAY' : 'EAGER') : 'WAIT'}</text>
              </g>
            {/each}
            <g opacity={show(7)} style="transition: opacity 300ms">
              <text x="360" y="513" text-anchor="middle" class="result">{t('same key', '相同 key')} → REPLAY · {t('missing key', '缺少 key')} → EAGER</text>
              <text x="360" y="548" text-anchor="middle" class="small">{t('Launch → record → replay; the key decides whether replay fits.', 'launch → record → replay；key 决定能否重放。')}</text>
            </g>
          {:else}
            <g opacity={show(4)} style="transition: opacity 300ms">
              <rect x="18" y="140" width="264" height="45" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="32" y="157" class="small strong">{t('CATALOGUE · ONE GRAPH', '目录 · 一张 graph')}</text>
              <text x="32" y="177" class="code">B=3 · T=10 · kind=first</text>
            </g>
            {#each [{ id: 'A', b: 3 }, { id: 'B', b: 2 }] as call, i}
              {@const y = 210 + i * 35}
              {@const hit = call.b === 3}
              {@const resolved = phase >= 5 + i}
              <rect x="18" y={y - 20} width="264" height="28" rx="6" fill={resolved ? (hit ? 'var(--gen-soft)' : 'var(--accent-soft)') : 'white'} stroke={resolved ? (hit ? 'var(--gen)' : 'var(--accent)') : 'var(--faint)'} />
              <text x="32" y={y} class="small strong">{call.id} · [{call.b},10,first] · {resolved ? (hit ? t('same key → REPLAY', '同 key → REPLAY') : t('3≠2 → EAGER', '3≠2 → EAGER')) : 'WAIT'}</text>
            {/each}
            <text x="150" y="280" text-anchor="middle" class="small" opacity={show(7)} style="transition: opacity 300ms">{t('launch → record → replay · key chooses', 'launch → record → replay · key 决定')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phase < 3 ? t(phone ? 'constructed one kernel · real graph = launch sequence' : 'Constructed one-kernel chain; a real graph records a launch sequence.', phone ? '构造单 kernel · 真实 graph 录一串 launches' : '构造的单 kernel 链；真实 graph 录下一串 launches。') : t(phone ? 'Constructed one-key catalogue · other keys may exist' : 'Constructed one-key catalogue; other captured keys may exist. A missing key runs eagerly.', phone ? '构造的单 key 目录 · 其他 key 可能存在' : '构造的单 key 目录；其他已 capture key 可能存在，缺少匹配 key 时 eager 运行。')}</text>
      {:else if step === 6}
        <text x={phone ? 18 : 30} y={phone ? 24 : 30} class="title">{t(phone ? 'Replay time · 3/3·2/2' : 'Measure graph replay · 3 of 3 · 2/2', phone ? '测量 replay · 3/3·2/2' : '测量 graph replay · 3 / 3 · 2/2')}</text>
        <text x={phone ? 18 : 30} y={phone ? 44 : 49} class="label">c{VOC_GRAPH_CONCURRENCY} = {VOC_GRAPH_CONCURRENCY} {t('at once', '个请求同时')} · c{VOC_GRAPH_H100_CONCURRENCY} = {VOC_GRAPH_H100_CONCURRENCY} {t('at once', '个请求同时')}</text>
        <text x={phone ? 18 : 30} y={phone ? 64 : 73} class="label">{t(phone ? 'blue eager · orange graph · one scale' : 'blue = eager control · orange = graph replay · one shared scale', phone ? '蓝 eager · 橙 graph · 同比例' : '蓝 = eager 对照 · 橙 = graph replay · 同一比例')}</text>
        {#if phase < 4}
        <g data-audio-work-check>
          {#if phone}
            <rect x="18" y="74" width="264" height="98" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text data-talker-definition x="32" y="88" class="small strong">{t('Talker = upstream model → audio codes', 'Talker = 上游模型 → audio codes')}</text>
            <text x="32" y="103" class="small">{t('vocoder turns codes into sound', 'vocoder 把 codes 转成声音')}</text>
            <text data-talker-cap x="32" y="118" class="small">{t(`Talker cap = ${VOC_TALKER_TOKEN_CAP} tokens per request`, `Talker 每请求上限 ${VOC_TALKER_TOKEN_CAP} token`)}</text>
            <text x="32" y="133" class="small">{t('pair = one eager test + one graph test', '每对 = 一次 eager 测试 + 一次 graph 测试')}</text>
            <text data-audio-work-delta x="32" y="148" class="small">{t(`total audio differs ≤${VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT.toFixed(3)}% in each pair`, `每对的音频总量差 ≤${VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT.toFixed(3)}%`)}</text>
            <text data-audio-work-conclusion x="32" y="163" class="small strong">{t('neither side wins by making less sound', '不是一边少做声音才更快')}</text>
          {:else}
            <rect x="30" y="88" width="660" height="122" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text data-talker-definition x="48" y="108" class="small strong">{t('Talker = upstream model → audio codes → vocoder → sound', 'Talker = 上游模型 → audio codes → vocoder → 声音')}</text>
            <text data-talker-cap x="48" y="130" class="small">{t(`Talker cap = ${VOC_TALKER_TOKEN_CAP} tokens per request`, `Talker 每请求上限 ${VOC_TALKER_TOKEN_CAP} token`)}</text>
            <text x="48" y="152" class="small">{t('pair = one eager test + one graph test', '每对 = 一次 eager 测试 + 一次 graph 测试')}</text>
            <text data-audio-work-delta x="48" y="174" class="small">{t(`total audio differs ≤${VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT.toFixed(3)}% within each pair`, `每对的音频总量差 ≤${VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT.toFixed(3)}%`)}</text>
            <text data-audio-work-conclusion x="48" y="196" class="small strong">{t('so neither side wins by making less sound', '所以不是一边少做声音才更快')}</text>
          {/if}
        </g>
        {:else}
        <g data-first-audio-results>
          {#if phone}
            <rect x="18" y="74" width="264" height="130" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="32" y="84" class="small strong">{t('TTFA = first-sound wait · p50 = median', 'TTFA = 等首音 · p50 = 中位数')}</text>
            <text data-h200-first-audio x="32" y="100" class="small">H200 c{VOC_GRAPH_CONCURRENCY} · p50 {t('changes', '变化')} · {t(`${VOC_GRAPH_H200_PAIR_COUNT}-pair mean`, `${VOC_GRAPH_H200_PAIR_COUNT} 对均值`)} −{Math.abs(VOC_GRAPH_H200_C16_TTFA_P50_PAIRED_MEAN_CHANGE_PERCENT).toFixed(2)}%</text>
            <text data-h100-first-audio x="32" y="116" class="small">H100 c{VOC_GRAPH_H100_CONCURRENCY} · p50 {t('changes', '变化')} · {t(`${VOC_GRAPH_H100_PAIR_COUNT}-pair mean`, `${VOC_GRAPH_H100_PAIR_COUNT} 对均值`)} +{VOC_GRAPH_H100_C8_TTFA_P50_PAIRED_MEAN_CHANGE_PERCENT.toFixed(2)}%</text>
            <text data-chunk-stalls x="32" y="132" class="small strong">{t('raw times + chunk stalls: not reported', '原始时间和 chunk 停顿：未报告')}</text>
            <text x="32" y="148" class="small">{t(`Talker cap ${VOC_TALKER_TOKEN_CAP} tokens per request`, `Talker 每请求上限 ${VOC_TALKER_TOKEN_CAP} token`)}</text>
            <text x="32" y="164" class="small">{t('pair = one eager test + one graph test', '每对 = 一次 eager + 一次 graph')}</text>
            <text x="32" y="180" class="small">{t(`total audio work differs ≤${VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT.toFixed(3)}% per pair`, `每对音频总工作量差 ≤${VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT.toFixed(3)}%`)}</text>
            <text x="32" y="196" class="small">{t('not a win from making less sound', '不是靠少做声音提速')}</text>
          {:else}
            <rect x="30" y="88" width="660" height="122" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="100" class="small strong">{t('TTFA = first-sound wait · p50 = median', 'TTFA = 等首音 · p50 = 中位数')}</text>
            <text data-h200-first-audio x="48" y="122" class="small">H200 c{VOC_GRAPH_CONCURRENCY} · p50 {t('changes', '变化')} · {t(`${VOC_GRAPH_H200_PAIR_COUNT}-pair mean`, `${VOC_GRAPH_H200_PAIR_COUNT} 对均值`)} −{Math.abs(VOC_GRAPH_H200_C16_TTFA_P50_PAIRED_MEAN_CHANGE_PERCENT).toFixed(2)}%</text>
            <text data-h100-first-audio x="48" y="144" class="small">H100 c{VOC_GRAPH_H100_CONCURRENCY} · p50 {t('changes', '变化')} · {t(`${VOC_GRAPH_H100_PAIR_COUNT}-pair mean`, `${VOC_GRAPH_H100_PAIR_COUNT} 对均值`)} +{VOC_GRAPH_H100_C8_TTFA_P50_PAIRED_MEAN_CHANGE_PERCENT.toFixed(2)}%</text>
            <text x="48" y="166" class="small">{t('raw times not reported', '原始时间未报告')}</text>
            <text data-chunk-stalls x="48" y="188" class="small strong">{t('chunk stalls: not reported', 'chunk 停顿：未报告')}</text>
            <text x="380" y="100" class="small">{t('Talker → codes → vocoder → sound', 'Talker → codes → vocoder → 声音')}</text>
            <text x="380" y="122" class="small">{t(`Talker cap ${VOC_TALKER_TOKEN_CAP} tokens per request`, `Talker 每请求上限 ${VOC_TALKER_TOKEN_CAP} token`)}</text>
            <text x="380" y="144" class="small">{t('pair = one eager test + one graph test', '每对 = 一次 eager 测试 + 一次 graph 测试')}</text>
            <text x="380" y="166" class="small">{t(`total audio work differs ≤${VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT.toFixed(3)}% per pair`, `每对音频总工作量差 ≤${VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT.toFixed(3)}%`)}</text>
            <text x="380" y="188" class="small">{t('not a win from making less sound', '不是靠少做声音提速')}</text>
          {/if}
        </g>
        {/if}
        <rect x={phone ? 18 : 30} y={phone ? (phase >= 4 ? 208 : 180) : 224} width={phone ? 264 : 660} height={phone ? (phase >= 4 ? 54 : 88) : 210} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 32 : 48} y={phone ? (phase >= 4 ? 222 : 196) : 248} class="small strong">{t(phone ? 'MEAN QPS · 0 → 0.7 requests/s' : 'MEAN THROUGHPUT · REQUESTS PER SECOND', phone ? '平均 QPS · 0 → 0.7 requests/s' : '平均吞吐 · 每秒请求数')}</text>
        <text x={phone ? 32 : 48} y={phone ? (phase >= 4 ? 242 : 218) : 280} class="small strong">{t(phone ? 'eager' : 'eager control', 'eager')}</text>
        <rect data-eager-bar x={phone ? 120 : 180} y={phone ? (phase >= 4 ? 230 : 206) : 294} width={show(1) ? (phone ? 120 : 390) * VOC_GRAPH_CONTROL_QPS / 0.7 : 0} height={phone ? (phase >= 4 ? 10 : 14) : 32} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 450ms" />
        <text x={phone ? 282 : 660} y={phone ? (phase >= 4 ? 242 : 222) : 316} text-anchor="end" class="result" opacity={show(1)} style="transition: opacity 300ms">{VOC_GRAPH_CONTROL_QPS.toFixed(3)}</text>
        <text x={phone ? 32 : 48} y={phone ? (phase >= 4 ? 260 : 248) : 356} class="small strong">{t(phone ? 'graph' : 'graph replay', 'graph')}</text>
        <rect data-graph-bar x={phone ? 120 : 180} y={phone ? (phase >= 4 ? 248 : 236) : 370} width={show(2) ? (phone ? 120 : 390) * VOC_GRAPH_REPLAY_QPS / 0.7 : 0} height={phone ? (phase >= 4 ? 10 : 14) : 32} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" style="transition: width 450ms" />
        <text x={phone ? 282 : 660} y={phone ? (phase >= 4 ? 260 : 252) : 392} text-anchor="end" class="result" opacity={show(2)} style="transition: opacity 300ms">{VOC_GRAPH_REPLAY_QPS.toFixed(3)}</text>
        <g opacity={show(3)} style="transition: opacity 300ms">
          {#if !phone}
            <text x={W / 2} y="419" text-anchor="middle" class="result">0 → 0.7 {t('requests/s · identical axis for both bars', 'requests/s · 两根横条同一坐标轴')}</text>
            <text x={W / 2} y="529" text-anchor="middle" class="small strong">{t('Mean QPS derived from the two displayed means.', '由展示的两个平均 QPS 推导。')}</text>
          {/if}
          <text data-mean-formula x={W / 2} y={phone ? 282 : 493} text-anchor="middle" class="result">({VOC_GRAPH_REPLAY_QPS.toFixed(3)} ÷ {VOC_GRAPH_CONTROL_QPS.toFixed(3)} − 1) × 100 = {fmt(VOC_GRAPH_MEAN_QPS_GAIN_PERCENT)}%</text>
        </g>
        {#if phone}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('H200 BF16 · 128/side · historical c16 · not universal', 'H200 BF16 · 每方 128 · 历史 c16 · 不是通用收益')}</text>
        {:else}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">Historical PR #1101 · H200 BF16 · 128 measured requests per side · two paired rounds.</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Historical c16 result, not a current-source or universal speedup.', '历史 c16 结果，不是当前源码实测或通用加速比。')}</text>
        {/if}
      {:else if step === 7}
        <text x={phone ? 18 : 30} y={phone ? 24 : 30} class="title">{t(phone ? 'Different vocoder paths' : 'Same goals, different implementations', phone ? '不同 vocoder 路径' : '目标相近，实现不同')}</text>
        {#if phone}
          <text data-full-duplex x="18" y="44" class="label">{t('full duplex = listens while speaking · Ch. 21 Step 1', 'full duplex = 边说边听 · 第 21 章第 1 步')}</text>
        {:else}
          <text x="30" y="55" class="label">{t('The Qwen examples do not describe every model’s vocoder path', 'Qwen 示例并不描述每个模型的 vocoder 路径')}</text>
          <text data-full-duplex x="30" y="103" class="label">{t('full duplex = listens while speaking; the model decides when to listen or speak · Ch. 21 Step 1', 'full duplex = 边说边听；模型决定何时听或说 · 第 21 章第 1 步')}</text>
        {/if}
        <text x={phone ? 18 : 30} y={phone ? 60 : 79} class="label">{t(phone ? 'STATE=decoder work · INPUTS=old codes+tail' : 'blue = execution · orange = saved work or inputs', phone ? 'STATE=解码工作 · INPUTS=旧 codes+尾巴' : '蓝 = 执行 · 橙 = 已存工作或输入')}</text>
        {#each modelRows as model, i}
          {@const x = phone ? 18 : 30 + i * 225}
          {@const y = phone ? [64, 124, 194][i] : 128}
          {@const pw = phone ? 264 : 210}
          {@const duplexPhone = phone && i === 1}
          {@const batchValue = phase === 0 ? (i === 2 ? t('offline · B=0 · waiting', '离线 · B=0 · 等待') : 'B=0 · waiting') : phase === 1 ? (i === 2 ? t('offline · 2 joined · B=2', '离线 · 2 个加入 · B=2') : '2 joined · B=2') : phase < 6 ? (i === 2 ? t('offline · 1 call · 2 outputs', '离线 · 1 次调用 · 2 份输出') : '1 call · 2 outputs') : t(model.batch, model.batchZh)}
          {@const keptValue = phase < 3 ? 'empty' : phase === 3 ? (i < 2 ? 'write → saved' : t('stream: codes + tail kept', '流式：codes + 尾巴已保留')) : phase < 6 ? (i < 2 ? 'read → next' : t('stream: re-decode + crossfade', '流式：重算 + crossfade')) : i === 2 ? t('stream: codes + sound tail', '流式：codes + 声音尾巴') : t(model.kept, model.keptZh)}
          {@const keptPurposeValue = phase < 3 ? '' : phase === 3 ? t('for the next window', '留给下个窗口') : t(model.keptPurpose, model.keptPurposeZh)}
          {@const keptPurposeDetailValue = phase < 4 ? '' : t(model.keptPurposeDetail, model.keptPurposeDetailZh)}
          {@const phoneKeptValue = phase < 3 ? `${i < 2 ? 'STATE' : 'INPUTS'} · empty` : phase === 3 ? (i < 2 ? `STATE · ${t('write → saved', '写入 → 已存')}` : t('INPUTS · stream: codes + tail kept', 'INPUTS · 流式：codes + 尾巴已保留')) : phase < 6 ? (i < 2 ? t('STATE · read → skip recompute', 'STATE · 读取 → 省重算') : t('INPUTS · stream: re-decode + crossfade', 'INPUTS · 流式：重算 + crossfade')) : i === 0 ? t('STATE · codec slots → skip recompute', 'STATE · codec slots → 省重算') : i === 1 ? t('STATE · decoder work → skip recompute', 'STATE · 解码工作 → 省重算') : t('INPUTS · stream: re-decode + crossfade', 'INPUTS · 流式：重算 + crossfade')}
          {@const graphValue = phase < 5 ? 'WAIT' : phase === 5 ? (i < 2 ? 'REPLAY' : 'EAGER') : t(model.graph, model.graphZh)}
          <g data-model-row={model.name}>
            <rect x={x} y={y} width={pw} height={phone ? (i === 1 ? 68 : 58) : 252} rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + (phone ? 10 : 15)} y={y + (duplexPhone ? 10 : phone ? 12 : 29)} class="small strong" style={duplexPhone ? 'font-size: 11px' : undefined}>{model.name}</text>
            {#if duplexPhone}<text data-duplex-decision="true" x={x + 10} y={y + 23} class="small" style="font-size: 11px">{t('The model decides when to listen or speak', '模型决定何时听或说')}</text>{/if}
            {#if !phone}
              <rect x={x + 15} y={y + 80} width={phase >= 1 ? 24 : 0} height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x={x + 15} y={y + 144} width="16" height="14" rx="3" fill={phase >= 3 ? 'var(--gen-soft)' : 'white'} stroke={phase >= 3 ? 'var(--gen)' : 'var(--faint)'} />
              <line x1={x + 33} y1={y + 151} x2={x + (phase >= 4 ? 42 : 33)} y2={y + 151} stroke="var(--gen)" stroke-width="2" />
              <rect x={x + 15} y={y + 223} width={phase >= 5 ? 24 : 0} height="14" rx="3" fill={phase >= 5 && i < 2 ? 'var(--accent-soft)' : 'white'} stroke={phase >= 5 && i < 2 ? 'var(--accent)' : 'var(--faint)'} />
            {/if}
            {#if !phone}
              <text x={x + 15} y={y + 68} class="small strong">BATCH</text>
              <text data-batch-value={batchValue} x={x + 48} y={y + 94} class="small">{batchValue}</text>
              <text data-kept-type={model.keptType} x={x + 15} y={y + 132} class="small strong">{t(model.keptType, model.keptTypeZh)}</text>
              <text data-kept-value={keptValue} x={x + 48} y={y + 158} class="small">{keptValue}</text>
              <text data-kept-purpose={keptPurposeValue} x={x + 15} y={y + 176} class="small">{keptPurposeValue}</text>
              <text data-kept-purpose-detail={keptPurposeDetailValue} x={x + 15} y={y + 192} class="small">{keptPurposeDetailValue}</text>
              <text x={x + 15} y={y + 212} class="small strong">GRAPH</text>
              <text x={x + 48} y={y + 236} class="small">{graphValue}</text>
            {:else}
              <text data-batch-value={batchValue} x={x + 10} y={y + (duplexPhone ? 36 : 26)} class="small" style={duplexPhone ? 'font-size: 11px' : undefined}>BATCH · {batchValue}</text>
              <text data-kept-type={model.keptType} data-kept-value={phoneKeptValue} data-kept-purpose={keptPurposeValue} x={x + 10} y={y + (duplexPhone ? 49 : 40)} class="small" style={duplexPhone ? 'font-size: 11px' : undefined}>{phoneKeptValue}</text>
              <text x={x + 10} y={y + (duplexPhone ? 62 : 54)} class="small" style={duplexPhone ? 'font-size: 11px' : undefined}>GRAPH · {graphValue}</text>
            {/if}
          </g>
        {/each}
        <g opacity={show(6)} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 264 : 406} text-anchor="middle" class="small strong">{t(phone ? 'state skips recompute · inputs smooth joins' : 'Execution state skips recomputation; retained inputs smooth window joins.', phone ? '状态省重算 · 输入平滑接缝' : '执行状态省去重算；保留的输入用来平滑窗口接缝。')}</text>
          <text x={W / 2} y={phone ? 282 : 442} text-anchor="middle" class="small">{t(phone ? 'crossfade = old tail out, new sound in' : 'Graphs replay launches; Fish streaming still decodes one request at a time.', phone ? 'crossfade = 旧尾巴淡出，新声音淡入' : 'graph 重放 launches；Fish 流式窗口仍逐请求解码。')}</text>
          {#if phone}<text x={W / 2} y="296" text-anchor="middle" class="small">{t('streaming 1 at a time · offline batch completed', '流式一次一个 · 离线 batch 已完成请求')}</text>{/if}
        </g>
        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Qwen ≠ all vocoders · full duplex ≠ offline', 'Qwen 不适用所有 vocoder · 全双工 ≠ 离线')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Fish streaming ≠ its offline path', 'Fish 流式 ≠ 其离线路径')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('MiniCPM-o’s full-duplex path and Fish S2 Pro’s streaming scheduler are distinct from their offline paths.', 'MiniCPM-o 全双工和 Fish S2 Pro 流式调度器都有别于各自的离线路径。')}</text>
        {/if}
      {:else if step === 8}
        <text x={phone ? 18 : 30} y={phone ? 26 : 30} class="title">{t(phone ? 'Ten entries / frame' : 'One Fish audio frame needs ten codebook entries', phone ? '一个音频帧需要十个条目' : '一个 Fish 音频帧需要十个 codebook 条目')}</text>
        <text x={phone ? 18 : 30} y={phone ? 48 : 55} class="label">{t(phone ? 'codebook = sound-choice table' : 'codebook = a table of sound-building choices', phone ? 'codebook = 声音选项表' : 'codebook = 构造声音的选项表')}</text>
        <text x={phone ? 18 : 30} y={phone ? 70 : 79} class="label">{t(phone ? 'blue table rows · orange ? = earlier choices' : 'blue = codebook rows · orange ? = choices made before the vocoder', phone ? '蓝表行 · 橙 ? = 之前选出的条目' : '蓝 = codebook 行 · 橙 ? = vocoder 之前选出的条目')}</text>
        {#if !phone}
          {#each Array.from({ length: VOC_FISH_CODEBOOK_ROWS }, (_, i) => i + 1) as row, i}
            {@const y = 105 + i * 33}
            {@const ready = phase >= (i < 5 ? 1 : 2)}
            <g>
              <rect x="30" y={y} width="250" height="27" rx="5" fill={ready ? 'var(--accent-soft)' : 'white'} stroke={ready ? 'var(--accent)' : 'var(--faint)'} />
              <text x="43" y={y + 19} class="small">codebook {row}</text>
              <text x="259" y={y + 19} text-anchor="end" class="small" style={`fill:${ready ? 'var(--gen)' : 'var(--fg)'}`}>{ready ? `e${row} ${t('ready', '就绪')} · ?` : t('waiting', '等待')}</text>
            </g>
          {/each}
          <g>
            <line x1="295" y1="119" x2="295" y2="414" stroke="var(--accent)" stroke-width="2" />
            <line x1="295" y1="266" x2="402" y2="266" stroke={phase >= 2 ? 'var(--accent)' : 'var(--faint)'} stroke-width="2" marker-end="url(#voc-arrow)" />
            <rect x="415" y="220" width="115" height="91" rx="10" fill={phase >= 2 ? 'var(--accent-soft)' : 'white'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--faint)'} />
            <text x="472" y="255" text-anchor="middle" class="small strong">vocoder</text>
            <text x="472" y="283" text-anchor="middle" class="small">{fishVocoder}</text>
            <line x1="531" y1="266" x2="572" y2="266" stroke={phase >= 3 ? 'var(--accent)' : 'var(--faint)'} stroke-width="2" marker-end="url(#voc-arrow)" />
            <rect x="585" y="220" width="105" height="91" rx="10" fill={phase >= 3 ? 'var(--accent-soft)' : 'white'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--faint)'} />
            <text x="637" y="258" text-anchor="middle" class="small strong">{phase >= 3 ? 1 : 0} audio</text>
            <text x="637" y="282" text-anchor="middle" class="small strong">{phase >= 3 ? t('frame', '帧') : t('frames', '帧')}</text>
          </g>
          <text x="360" y="478" text-anchor="middle" class="result">{phase === 0 ? t('0 entries ready', '0 个条目就绪') : phase === 1 ? t('5 entries ready · 5 waiting', '5 个条目就绪 · 5 个等待') : `${VOC_FISH_CODEBOOK_ROWS} codebooks × 1 ${t('entry', '个条目')} = ${VOC_FISH_CODEBOOK_ROWS} ${t('inputs for this frame', '个本帧输入')}`}</text>
          <text x="360" y="540" text-anchor="middle" class="result" style="fill:var(--gen); transition: opacity 300ms" opacity={show(4)}>{t('Which generation loops choose these ten entries?', '哪些生成循环选出这十个条目？')}</text>
        {:else}
          {#each Array.from({ length: VOC_FISH_CODEBOOK_ROWS }, (_, i) => i + 1) as row, i}
            {@const x = 18 + (i % 5) * 53}
            {@const y = 84 + Math.floor(i / 5) * 24}
            {@const ready = phase >= (i < 5 ? 1 : 2)}
            <g>
              <rect x={x} y={y} width="48" height="20" rx="5" fill={ready ? 'var(--accent-soft)' : 'white'} stroke={ready ? 'var(--accent)' : 'var(--faint)'} />
              <text x={x + 24} y={y + 14} text-anchor="middle" class="small" style={`fill:${ready ? 'var(--gen)' : 'var(--fg)'}`}>{row} {ready ? `e${row}?` : '··'}</text>
            </g>
          {/each}
          <rect x="18" y="132" width="264" height="26" rx="7" fill={phase >= 2 ? 'var(--accent-soft)' : 'white'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--faint)'} />
          <text x="150" y="150" text-anchor="middle" class="small strong">vocoder · {phase < 2 ? t('waiting', '等待') : phase === 2 ? `${VOC_FISH_CODEBOOK_ROWS} ${t('in', '条入')}` : `${VOC_FISH_CODEBOOK_ROWS} ${t('in', '条入')} → 1 ${t('audio frame', '音频帧')}`}</text>
          <text x="150" y="170" text-anchor="middle" class="result">{phase === 0 ? t('0 entries ready', '0 个条目就绪') : phase === 1 ? t('5 ready · 5 waiting', '5 个就绪 · 5 个等待') : `${VOC_FISH_CODEBOOK_ROWS} × 1 = ${VOC_FISH_CODEBOOK_ROWS} ${t('entries', '个条目')}`}</text>
          <text x="150" y="186" text-anchor="middle" class="result" style="fill:var(--gen); transition: opacity 300ms" opacity={show(4)}>{t('Which loops choose them?', '哪些循环选出它们？')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Fish S2 Pro · codebook rows 1–10 enter vocoder' : 'Fish S2 Pro sends codebook rows 1–10 for this frame to its vocoder.', phone ? 'Fish S2 Pro · codebook 第 1–10 行进入 vocoder' : 'Fish S2 Pro 把这个帧的 codebook 第 1–10 行送入 vocoder。')}</text>
      {/if}
      {#if step === 0 || step === 8}
        <g data-playback-line data-playback-progress={playbackProgress} data-playback-closing={step === 8}>
          <rect x={playbackX} y={playbackY} width={playbackW} height={playbackH} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={playbackX + 12} y={playbackY + (phone ? 16 : 18)} class="small strong">{t(`PLAYBACK · ${VOC_NEW_FRAMES} frames × ${OPT_VOCODER_FRAME_MS} ms = ${OPT_VOCODER_CHUNK_MS} ms`, `播放轴 · ${VOC_NEW_FRAMES} 帧 × ${OPT_VOCODER_FRAME_MS} ms = ${OPT_VOCODER_CHUNK_MS} ms`)}</text>
          <text x={playbackX + 12 + playbackChunkW} y={playbackY + (phone ? 31 : 35)} text-anchor="middle" class="small strong" style="fill:var(--eos)">{t(`deadline · ${OPT_VOCODER_CHUNK_MS} ms`, `deadline · ${OPT_VOCODER_CHUNK_MS} ms`)}</text>
          <rect x={playbackX + 12} y={playbackY + (phone ? 38 : 43)} width={playbackChunkW * playbackProgress} height={phone ? 24 : 30} fill="var(--fg)" opacity="0.08" data-playback-fill />
          <rect x={playbackX + 12} y={playbackY + (phone ? 38 : 43)} width={playbackChunkW} height={phone ? 24 : 30} rx="4" fill="none" stroke="var(--line)" />
          <rect x={playbackX + 12 + playbackChunkW} y={playbackY + (phone ? 38 : 43)} width={playbackChunkW} height={phone ? 24 : 30} rx="4" fill="none" stroke="var(--line)" />
          <line x1={playbackX + 12 + playbackChunkW} y1={playbackY + (phone ? 35 : 40)} x2={playbackX + 12 + playbackChunkW} y2={playbackY + (phone ? 65 : 76)} stroke="var(--eos)" stroke-width="2" />
          <text x={playbackX + 12 + playbackChunkW / 2} y={playbackY + (phone ? 52 : 62)} text-anchor="middle" class="small">{step === 0 ? t(`chunk ${PLAYBACK_CHUNK} · plays now`, `第 ${PLAYBACK_CHUNK} 段 · 正在播放`) : t('chunk 1 · plays first', '第 1 段 · 先播放')}</text>
          <text x={playbackX + 12 + playbackChunkW * 1.5} y={playbackY + (phone ? 52 : 62)} text-anchor="middle" class="small">{step === 8 ? t('chunk 2 · on time?', '第 2 段 · 准时了吗？') : step === 0 ? t(`chunk ${PLAYBACK_CHUNK + 1} · next up`, `第 ${PLAYBACK_CHUNK + 1} 段 · 下一段`) : t('chunk 2 · next up', '第 2 段 · 下一段')}</text>
          {#if step === 0}
            <text x={playbackX + playbackW / 2} y={playbackY + (phone ? 74 : 96)} text-anchor="middle" class="small">{t('next chunk must be ready at the red line', '下一段必须在红线前就绪')}</text>
          {:else}
            <text x={playbackX + playbackW / 2} y={playbackY + (phone ? 67 : 92)} text-anchor="middle" class="small">{t('window GPU time + QPS ≠ chunks on time', '窗口 GPU 耗时 + QPS 不能证明 chunk 准时')}</text>
            <text x={playbackX + playbackW / 2} y={playbackY + (phone ? 82 : 108)} text-anchor="middle" class="small strong">{t('chunk stalls: not reported', 'chunk 停顿：未报告')}</text>
          {/if}
        </g>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .retire-value { font-family: var(--mono); font-size: 12.5px; fill: var(--fg); }
  .retire-note { font-size: 12.5px; fill: var(--fg); }
  .strong { font-weight: 650; }
  @media (min-width: 901px) {
    .small-text-13 :global(.tag), .small-text-13 :global(.footnote) { font-size: 13px; }
  }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 12px; }
    .code { font-size: 12px; }
    .viz :global(.controls .chapter) { box-sizing: border-box; max-width: 110px; padding: 0 0.6rem; }
  }
</style>
