<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    OPT_REFERENCE_ENCODE_MS,
    OPT_REFERENCE_REQUEST_COUNT,
    OPT_REFERENCE_TOTAL_MS,
    OPT_CACHED_TOTAL_MS,
    OPT_CACHE_SAVED_MS,
    OPT_SINGLE_FLIGHT_GPU_TOTAL_MS,
    OPT_REF_CACHE_MAX_ITEMS,
    OPT_REF_CACHE_MAX_MB,
    OPT_SPEAKER_CACHE_MAX_MB,
    OPT_AUDIO_TOKEN_BUCKETS,
    OPT_AUDIO_REAL_TOKENS,
    OPT_AUDIO_BUCKET_TOKENS,
    OPT_AUDIO_PADDING_TOKENS,
    OPT_AUDIO_GRAPH_COUNT,
    OPT_VOCODER_FRAMES_PER_CHUNK,
    OPT_VOCODER_CHUNK_MS,
    OPT_VOCODER_FRAME_MS,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `Three prompts reuse one reference voice. Three separate encodes cost about ${OPT_REFERENCE_TOTAL_MS} ms.`,
    captionZh: `三个 prompt 共用一段参考音频。分别编码三次约需 ${OPT_REFERENCE_TOTAL_MS} ms。`,
  }, {
    caption: 'The cache stores the first result under an exact key. The next two matching requests load it instead of encoding again.',
    captionZh: 'cache 按完整 key 保存首次结果。后两个相同请求直接读取，不再编码。',
  }, {
    caption: 'Single-flight lets B and C share A\'s encode. A leader failure wakes its followers; a follower timeout does not cancel that leader.',
    captionZh: 'single-flight 让 B、C 共享 A 的编码。leader 失败会唤醒 follower；follower 超时不会取消 leader。',
  }, {
    caption: 'Async decode lets the GPU start step N before the CPU finishes step N−1. Their work can overlap.',
    captionZh: '异步 decode 让 GPU 先开始第 N 步，CPU 后收尾第 N−1 步。两边的工作可以重叠。',
  }, {
    caption: 'The audio encoder can capture its layer stack once. Matching calls replay those kernels as one graph.',
    captionZh: 'audio encoder 可以把整层序列录一次。匹配的调用把同一组 kernels 作为一张 graph 重放。',
  }, {
    caption: `A ${OPT_AUDIO_REAL_TOKENS}-token input uses the ${OPT_AUDIO_BUCKET_TOKENS}-token graph. It pads ${OPT_AUDIO_PADDING_TOKENS} zeros, replays, then keeps the first ${OPT_AUDIO_REAL_TOKENS} outputs.`,
    captionZh: `${OPT_AUDIO_REAL_TOKENS} 个 token 选用 ${OPT_AUDIO_BUCKET_TOKENS} 格 graph。补 ${OPT_AUDIO_PADDING_TOKENS} 个零后重放，只留前 ${OPT_AUDIO_REAL_TOKENS} 份输出。`,
  }, {
    caption: 'The AR loop now hands frames to the vocoder. How can that stage keep sound ahead of playback?',
    captionZh: 'AR 已把 frames 交给 vocoder。它怎样让声音赶在播放前到达？',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const PHASE_COUNTS = [5, 6, 9, 5, 7, 4, 8];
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
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * 1400));
      const ms = count * 1400 + 1800;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [790, 940, 860, 830, 810, 800, 900][step] : [500, 510, 590, 650, 560, 600, 620][step]);
  const fade = 'transition: opacity 300ms';
  // Step 2: the service stats line counts misses and hits as each request resolves.
  const cacheStats = $derived(`stats: misses ${phase >= 1 ? 1 : 0} · hits ${phase >= 4 ? 2 : phase >= 3 ? 1 : 0}`);
  // Step 3: the service stats line counts one leader miss and each joined follower.
  const flightStats = $derived(`stats: misses ${phase >= 1 ? 1 : 0} · merged ${phase >= 3 ? 2 : phase >= 2 ? 1 : 0} · hits 0`);
  const requests = [
    { id: 'A', prompt: 'Hello', promptZh: '你好' },
    { id: 'B', prompt: 'Thank you', promptZh: '谢谢' },
    { id: 'C', prompt: 'Yes, please', promptZh: '好的' },
  ];
  const roadmap = $derived([
    { title: 'finished result', body: 'reuse it', titleZh: '已完成的结果', bodyZh: '下次复用' },
    { title: 'running encode', body: 'share it', titleZh: '正在做的编码', bodyZh: '同时共享' },
    { title: 'GPU + CPU', body: 'work at once', titleZh: 'GPU + CPU', bodyZh: '同时工作' },
    { title: 'recorded kernels', body: 'replay them', titleZh: '录下的 kernels', bodyZh: '重放它们' },
  ]);
  const summary = $derived([
    { name: 'cache', wait: 'finished encode repeats', limit: 'exact key match · bounded LRU', nameZh: 'cache', waitZh: '重复已完成编码', limitZh: '完整 key 匹配 · 有上限 LRU' },
    { name: 'single-flight', wait: 'same encode is running', limit: 'B and C still wait', nameZh: 'single-flight', waitZh: '相同编码正在运行', limitZh: 'B、C 仍等待' },
    { name: 'async decode', wait: 'GPU and CPU take turns', limit: 'overlap, not less work', nameZh: '异步 decode', waitZh: 'GPU、CPU 轮流工作', limitZh: '重叠，不少做工作' },
    { name: 'CUDA graph', wait: 'kernels dispatch one by one', limit: 'fixed bucket + eager fallback', nameZh: 'CUDA graph', waitZh: '逐个 dispatch kernels', limitZh: '固定 bucket + eager 回退' },
  ]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} class:small-text-13={[2, 3, 4, 5, 6].includes(step)}>
      <LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <defs>
        <marker id="opt-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="opt-arrow-gen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
      </defs>
      {#if step === 0}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'One voice, 3 encodes' : 'Three prompts repeat one reference encode', phone ? '一段声音，三次编码' : '三个 prompt 重复编码同一段声音')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'reference encoder = voice → model numbers' : 'reference encoder = example voice → model-ready numbers (codes)', phone ? 'reference encoder = 声音 → 模型数字' : 'reference encoder = 示例声音 → 模型可读的数（codes）')}</text>
        {#if !phone}
          {#each requests as request, i}
            {@const x = 30 + i * 230}
            <g>
              <rect x={x} y="82" width="200" height="91" rx="11" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 15} y="108" class="small strong">{request.id} · {t(`prompt: ${request.prompt}`, `prompt：${request.promptZh}`)}</text>
              <text x={x + 15} y="136" class="code">voice.wav</text>
              <text x={x + 15} y="158" class="small">{t('same reference voice', '同一段参考音频')}</text>
              <line x1={x + 100} y1="174" x2={x + 100} y2="197" stroke={phase > i ? 'var(--accent)' : 'var(--faint)'} stroke-width="2" marker-end="url(#opt-arrow)" />
              <rect x={x} y="204" width="200" height="63" rx="9" fill={phase > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase > i ? 'var(--accent)' : 'var(--line)'} style={fade} />
              <text x={x + 100} y="230" text-anchor="middle" class="small strong">encoder</text>
              <text x={x + 100} y="253" text-anchor="middle" class="result">{phase > i ? t(`codes ${request.id} · ≈${OPT_REFERENCE_ENCODE_MS} ms`, `codes ${request.id} · 约${OPT_REFERENCE_ENCODE_MS} ms`) : t('waiting', '等待编码')}</text>
            </g>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0} style={fade}>
            <text x="360" y="309" text-anchor="middle" class="result">{OPT_REFERENCE_REQUEST_COUNT} × ≈{OPT_REFERENCE_ENCODE_MS} ms = ≈{OPT_REFERENCE_TOTAL_MS} ms {t('of encoder work', 'encoder 工作')}</text>
            <text x="30" y="340" class="small strong">{t('THIS CHAPTER · FOUR PLACES WHERE WORK CAN WAIT', '本章地图 · 四处可能等待的工作')}</text>
            {#each roadmap as item, i}
              {@const x = 30 + i * 170}
              <rect x={x} y="360" width="160" height="100" rx="10" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 14} y="384" class="result">{i + 1}</text>
              <text x={x + 14} y="412" class="small strong">{t(item.title, item.titleZh)}</text>
              <text x={x + 14} y="441" class="small">{t(item.body, item.bodyZh)}</text>
            {/each}
          </g>
        {:else}
          {#each requests as request, i}
            {@const y = 82 + i * 143}
            <g>
              <rect x="18" y={y} width="264" height="124" rx="11" fill="var(--bg)" stroke="var(--line)" />
              <text x="32" y={y + 25} class="small strong">{request.id} · {t(`prompt: ${request.prompt}`, `prompt：${request.promptZh}`)}</text>
              <text x="32" y={y + 50} class="code">voice.wav</text>
              <rect x="32" y={y + 65} width="150" height="41" rx="7" fill={phase > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase > i ? 'var(--accent)' : 'var(--line)'} style={fade} />
              <text x="107" y={y + 91} text-anchor="middle" class="small strong">encoder</text>
              <text x="264" y={y + 91} text-anchor="end" class="result">{phase > i ? `codes ${request.id}` : t('waiting', '等待')}</text>
            </g>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0} style={fade}>
            <text x="150" y="526" text-anchor="middle" class="result">{OPT_REFERENCE_REQUEST_COUNT} × ≈{OPT_REFERENCE_ENCODE_MS} = ≈{OPT_REFERENCE_TOTAL_MS} ms</text>
            <text x="18" y="564" class="small strong">{t('CHAPTER MAP · FOUR WAITS', '本章地图 · 四处等待')}</text>
            {#each roadmap as item, i}
              {@const x = 18 + (i % 2) * 135}
              {@const y = 582 + Math.floor(i / 2) * 87}
              <rect x={x} y={y} width="129" height="74" rx="9" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 10} y={y + 22} class="result">{i + 1}</text>
              <text x={x + 10} y={y + 43} class="small strong">{t(item.title, item.titleZh)}</text>
              <text x={x + 10} y={y + 63} class="small">{t(item.body, item.bodyZh)}</text>
            {/each}
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Public MOSS profile; constructed three-prompt example.', '公开 MOSS profile；三个 prompt 是构造示例。')}</text>
      {:else if step === 1}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Reuse a result · 1/4' : 'Reuse a finished result · 1 of 4', '复用已完成的结果 · 1 / 4')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'cache = saved output found by a key' : 'cache = saved output · exact key = every identity field matches', phone ? 'cache = 按 key 找已存结果' : 'cache = 已存结果 · 完整 key = 每个身份字段都匹配')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t('blue = GPU encode · orange = cached codes', '蓝 = GPU encode · 橙 = 已存 codes')}</text>
        {#if !phone}
          <rect x="30" y="80" width="660" height="96" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="45" y="100" class="small strong">{t('K = CACHE IDENTITY · ALL PARTS MUST MATCH', 'K = cache 身份 · 所有部分都必须匹配')}</text>
          <text x="45" y="124" class="code">model + version + encoder settings + result type</text>
          <text x="45" y="146" class="code">audio content + encode choices</text>
          <text x="45" y="168" class="small">{t('choices can change codes · prompt text is not in K', 'choices 会改变 codes · prompt 文本不在 K 里')}</text>
          {#each requests as request, i}
            {@const y = 180 + i * 40}
            <g opacity={phase >= (i === 0 ? 1 : i + 2) ? 1 : 0} style={fade}>
              <text x="30" y={y + 22} class="small strong">{request.id}</text>
              <rect x="62" y={y} width="48" height="30" rx="7" fill="var(--bg)" stroke="var(--line)" />
              <text x="86" y={y + 21} text-anchor="middle" class="code">K</text>
              <text x="126" y={y + 22} class="small strong">{i === 0 ? 'miss' : 'hit'}</text>
              <line x1="174" y1={y + 15} x2="207" y2={y + 15} stroke={i === 0 ? 'var(--accent)' : 'var(--gen)'} stroke-width="2" />
              <rect x="215" y={y - 2} width="190" height="34" rx="8" fill={i === 0 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={i === 0 ? 'var(--accent)' : 'var(--gen)'} />
              <text x="310" y={y + 20} text-anchor="middle" class="small strong">{i === 0 ? t(`encode ≈${OPT_REFERENCE_ENCODE_MS} ms`, `编码 ≈${OPT_REFERENCE_ENCODE_MS} ms`) : t('copy cache[K]', '复制 cache[K]')}</text>
              <text x="430" y={y + 20} class="small">{i === 0 ? (phase >= 2 ? t('→ cache[K] = codes', '→ cache[K] = codes') : t('→ encoding…', '→ 编码中…')) : t('→ same codes, no GPU encode', '→ 相同 codes，不做 GPU encode')}</text>
            </g>
          {/each}
          <text x="30" y="305" class="code" opacity={phase >= 1 ? 1 : 0} style={fade}>{cacheStats}</text>
          <g opacity={phase >= 5 ? 1 : 0} style={fade}>
            <text x="30" y="325" class="small strong">{t('GPU ENCODE WORK · ONE SCALE', 'GPU ENCODE 工作 · 同一比例')}</text>
            <text x="30" y="350" class="small">{t('WITHOUT CACHE', '不用 cache')}</text>
            <rect x="165" y="330" width="487.5" height="29" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="660" y="351" text-anchor="end" class="result">≈{OPT_REFERENCE_TOTAL_MS} ms</text>
            <text x="30" y="380" class="small">{t('WITH CACHE', '使用 cache')}</text>
            <rect x="165" y="360" width="162.5" height="29" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="340" y="381" class="result">≈{OPT_CACHED_TOTAL_MS} ms</text>
            <text x="505" y="381" class="result">−≈{OPT_CACHE_SAVED_MS} ms</text>
            <text x="360" y="400" text-anchor="middle" class="small">{t('one miss + two hits · copies protect cached codes from edits', '一次 miss + 两次 hit · 副本保护已存 codes 不被修改')}</text>
            <text x="30" y="420" class="small strong">{t('THE CACHE IS BOUNDED · LRU = THE LONGEST-UNTOUCHED ENTRY LEAVES FIRST', 'cache 有上限 · LRU = 最久没用的条目先走')}</text>
            <text x="30" y="440" class="small">{t(`reference service ≤ ${OPT_REF_CACHE_MAX_ITEMS} entries / ≤ ${OPT_REF_CACHE_MAX_MB} MB · shared voice cache ≤ ${OPT_SPEAKER_CACHE_MAX_MB} MB`, `reference 服务 ≤ ${OPT_REF_CACHE_MAX_ITEMS} 条 / ≤ ${OPT_REF_CACHE_MAX_MB} MB · 共享 voice cache ≤ ${OPT_SPEAKER_CACHE_MAX_MB} MB`)}</text>
            <text x="30" y="460" class="small">{t('voice deleted or replaced → clear_voice removes all of its entries', 'voice 被删除或替换 → clear_voice 删掉它的全部条目')}</text>
            <text x="30" y="480" class="small">{t('stats() reports entries, bytes, hits, misses and evictions', 'stats() 报告 entries、bytes、hits、misses 和 evictions')}</text>
          </g>
        {:else}
          <rect x="18" y="102" width="264" height="134" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="126" class="small strong">{t('K = CACHE IDENTITY · MATCH ALL', 'K = cache 身份 · 全部匹配')}</text>
          <text x="32" y="150" class="code">model + version + settings</text>
          <text x="32" y="172" class="code">result type + audio + choices</text>
          <text x="32" y="195" class="small">{t('choices can change codes', 'choices 会改变 codes')}</text>
          <text x="32" y="219" class="small">{t('prompt text is not in K', 'prompt 文本不在 K 里')}</text>
          {#each requests as request, i}
            {@const y = 254 + i * 82}
            <g opacity={phase >= (i === 0 ? 1 : i + 2) ? 1 : 0} style={fade}>
              <rect x="18" y={y} width="264" height="76" rx="9" fill="var(--bg)" stroke="var(--line)" />
              <text x="32" y={y + 24} class="small strong">{request.id} · K · {i === 0 ? 'miss' : 'hit'}</text>
              <rect x="32" y={y + 36} width="115" height="29" rx="6" fill={i === 0 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={i === 0 ? 'var(--accent)' : 'var(--gen)'} />
              <text x="89" y={y + 56} text-anchor="middle" class="small">{i === 0 ? (phase >= 2 ? 'cache[K]=codes' : 'encoder') : t('copy cache[K]', '复制 cache[K]')}</text>
              <text x="264" y={y + 56} text-anchor="end" class="result">{i === 0 ? `≈${OPT_REFERENCE_ENCODE_MS} ms` : t('no encode', '不编码')}</text>
            </g>
          {/each}
          <text x="18" y="518" class="code" opacity={phase >= 1 ? 1 : 0} style={fade}>{cacheStats}</text>
          <g opacity={phase >= 5 ? 1 : 0} style={fade}>
            <text x="18" y="543" class="small strong">{t('GPU ENCODE · ONE SCALE', 'GPU ENCODE · 同一比例')}</text>
            <text x="18" y="573" class="small">{t('WITHOUT CACHE', '不用 cache')}</text>
            <rect x="18" y="585" width="240" height="29" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="18" y="635" class="result">≈{OPT_REFERENCE_TOTAL_MS} ms</text>
            <text x="18" y="669" class="small">{t('WITH CACHE', '使用 cache')}</text>
            <rect x="18" y="681" width="80" height="29" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="110" y="702" class="result">≈{OPT_CACHED_TOTAL_MS} ms · −≈{OPT_CACHE_SAVED_MS}</text>
            <text x="150" y="762" text-anchor="middle" class="small">{t('1 miss + 2 hits', '1 次 miss + 2 次 hit')}</text>
            <text x="150" y="787" text-anchor="middle" class="small">{t('copies protect cached codes', '副本保护已存 codes')}</text>
            <text x="18" y="815" class="small strong">{t('BOUNDED · LRU EVICTS OLDEST UNUSED', '有上限 · LRU 淘汰最久没用的')}</text>
            <text x="18" y="839" class="small">{t(`reference ≤ ${OPT_REF_CACHE_MAX_ITEMS} / ${OPT_REF_CACHE_MAX_MB} MB · voices ≤ ${OPT_SPEAKER_CACHE_MAX_MB} MB`, `reference ≤ ${OPT_REF_CACHE_MAX_ITEMS} 条 / ${OPT_REF_CACHE_MAX_MB} MB · voice ≤ ${OPT_SPEAKER_CACHE_MAX_MB} MB`)}</text>
            <text x="18" y="863" class="small">{t('deleted / replaced voice →', 'voice 被删除或替换 →')}</text>
            <text x="18" y="887" class="small">{t('clear_voice removes its entries', 'clear_voice 删掉它的全部条目')}</text>
            <text x="18" y="911" class="small">{t('stats() counts hits, misses, evictions', 'stats() 统计 hits、misses、evictions')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'GPU work only; not request latency.' : 'Approximate GPU-work comparison, not whole-request latency.', phone ? '只算 GPU 工作，不是请求延迟。' : '大致 GPU 工作对照，不是整个请求的延迟。')}</text>
      {:else if step === 2}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Share one encode · 2/4' : 'Share a running encode · 2 of 4', '共享正在做的编码 · 2 / 4')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'single-flight = share one unfinished encode' : 'single-flight = callers with one key share one unfinished encode', phone ? 'single-flight = 共享一次未完成编码' : 'single-flight = 相同 key 的调用共享一次未完成编码')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{phase >= 6 ? t(phone ? 'blue encode · orange wait/copy · red error' : 'blue = GPU encode · orange = wait/copy · red = failed or timed out', phone ? '蓝 = 编码 · 橙 = 等待/复制 · 红 = 失败' : '蓝 = GPU encode · 橙 = 等待/复制 · 红 = 失败或超时') : t(phone ? 'blue = encode · orange = wait → copy' : 'blue = GPU encode · orange = wait for A, then copy', phone ? '蓝 = 编码 · 橙 = 等待 → 复制' : '蓝 = GPU encode · 橙 = 等 A，再复制')}</text>
        {#if !phone}
          {#each [false, true] as shared}
            {@const x = shared ? 375 : 30}
            {@const leaderFailure = !shared && phase >= 6}
            {@const followerTimeout = shared && phase >= 7}
            <rect data-flight-panel={leaderFailure ? 'leader-failure' : followerTimeout ? 'follower-timeout' : shared ? 'single-flight' : 'independent'} x={x} y="100" width="315" height="357" rx="12" fill="var(--bg)" stroke={shared ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + 15} y="126" class="small strong">{leaderFailure ? t('SEPARATE RUN · LEADER FAILURE', '另一轮 · LEADER 失败') : followerTimeout ? t('SEPARATE RUN · FOLLOWER TIMEOUT', '另一轮 · FOLLOWER 超时') : shared ? t('WITH SINGLE-FLIGHT', '使用 SINGLE-FLIGHT') : t('THREE INDEPENDENT CALLS', '三次独立调用')}</text>
            <text x={x + 15} y="151" class="small">{leaderFailure || followerTimeout ? t('new constructed run · same K · batching off', '新的构造轮次 · 相同 K · 关闭 batching') : t('A, B, C arrive at 0 · cache empty', 'A、B、C 同时到达 · cache 为空')}</text>
            {#if leaderFailure}
              <text data-flight-stats="leader" x={x + 15} y="170" class="code">{phase >= 8 ? 'inflight[K] = D · failed = 1' : phase >= 7 ? 'inflight[K] = — · failed = 1' : 'inflight[K] = A · failed = 0'}</text>
            {:else if followerTimeout}
              <text data-flight-stats="follower" x={x + 15} y="170" class="code">{phase >= 8 ? 'cache[K] = codes · B timed out' : 'inflight[K] = A · B timed out'}</text>
            {:else if shared}
              <text data-flight-stats="success" x={x + 15} y="170" class="code">{flightStats}</text>
            {/if}
            {#each requests as request, i}
              {@const y = 176 + i * 76}
              {#if leaderFailure || followerTimeout}
                <g data-flight-row={request.id} data-panel={leaderFailure ? 'leader' : 'follower'}>
                  {#if leaderFailure}
                    <text x={x + 15} y={y + 22} class="small strong">{request.id} · {i === 0 ? t('fails', '失败') : phase >= 7 ? t('wakes with an error', '被错误唤醒') : t('joins A’s future', '加入 A 的 future')}</text>
                    <rect x={x + 15} y={y + 34} width="200" height="28" rx="6" fill={i === 0 || phase >= 7 ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={i === 0 || phase >= 7 ? 'var(--eos)' : 'var(--gen)'} />
                    <text x={x + 115} y={y + 54} text-anchor="middle" class="small">{i === 0 ? 'exception' : phase >= 7 ? t('fresh error from A', '由 A 产生的新错误') : t('wait for A', '等待 A')}</text>
                  {:else}
                    <text x={x + 15} y={y + 22} class="small strong">{request.id} · {i === 0 ? (phase >= 8 ? t('stores the result', '存好结果') : t('keeps encoding', '继续编码')) : i === 1 ? t('times out', '超时') : phase >= 8 ? t('loads a copy', '读取副本') : t('keeps waiting', '继续等待')}</text>
                    <rect x={x + 15} y={y + 34} width="200" height="28" rx="6" fill={i === 1 ? 'var(--eos-soft)' : i === 0 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={i === 1 ? 'var(--eos)' : i === 0 ? 'var(--accent)' : 'var(--gen)'} />
                    <text x={x + 115} y={y + 54} text-anchor="middle" class="small">{i === 0 ? (phase >= 8 ? 'cache[K] = codes' : t(`encode ${OPT_REFERENCE_ENCODE_MS} ms`, `编码 ${OPT_REFERENCE_ENCODE_MS} ms`)) : i === 1 ? 'TimeoutError' : phase >= 8 ? t('copy A’s codes', '复制 A 的 codes') : t('wait for A', '等待 A')}</text>
                  {/if}
                </g>
              {:else}
                <g data-flight-row={request.id} data-panel={shared ? 'success' : 'independent'} opacity={!shared || phase > i ? 1 : 0} style={fade}>
                  <text x={x + 15} y={y + 22} class="small strong">{request.id} · {shared ? (i === 0 ? (phase >= 4 ? t('stores the result', '存好结果') : t('does the work', '负责编码')) : (phase >= 5 ? t('loads a copy', '读取副本') : t('joins A’s future', '加入 A 的 future'))) : t('caller', '调用')}</text>
                  <rect x={x + 15} y={y + 34} width="200" height="28" rx="6" fill={shared && i > 0 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={shared && i > 0 ? 'var(--gen)' : 'var(--accent)'} />
                  <text x={x + 115} y={y + 54} text-anchor="middle" class="small">{shared ? (i === 0 ? (phase >= 4 ? 'cache[K] = codes' : t(`encode ${OPT_REFERENCE_ENCODE_MS} ms`, `编码 ${OPT_REFERENCE_ENCODE_MS} ms`)) : (phase >= 5 ? t('copy A’s codes', '复制 A 的 codes') : t(`wait ${OPT_REFERENCE_ENCODE_MS} for A`, `等 A ${OPT_REFERENCE_ENCODE_MS}`))) : t(`encode ${OPT_REFERENCE_ENCODE_MS} ms`, `编码 ${OPT_REFERENCE_ENCODE_MS} ms`)}</text>
                </g>
              {/if}
            {/each}
            {#if leaderFailure}
              <text data-flight-outcome="leader" x={x + 15} y="426" class="result">{phase >= 8 ? t('later caller D = new leader', '后来的调用 D = 新 leader') : phase >= 7 ? t('inflight removed → B + C wake', 'inflight 删除 → B、C 被唤醒') : t('A failed · inflight not removed yet', 'A 失败 · inflight 尚未删除')}</text>
            {:else if followerTimeout}
              <text data-flight-outcome="follower" x={x + 15} y="426" class="result">{phase >= 8 ? t('A done · C copied · B timed out', 'A 完成 · C 复制 · B 已超时') : t('B’s timeout does not cancel A', 'B 超时不会取消 A')}</text>
            {:else}
              <text x={x + 15} y="426" class="result" opacity={!shared || phase >= 4 ? 1 : 0} style={fade}>GPU {t('work', '工作')} = {shared ? `≈${OPT_SINGLE_FLIGHT_GPU_TOTAL_MS}` : `≈${OPT_REFERENCE_TOTAL_MS}`} ms</text>
            {/if}
          {/each}
          {#if phase === 5}
          <g data-flight-summary="success">
            <text x="360" y="493" text-anchor="middle" class="result">A {t('encodes once', '编码一次')} · B + C {t('share that result', '共享这个结果')}</text>
            <text x="360" y="526" text-anchor="middle" class="small">{t('A stores the codes; B and C then load copies.', 'A 存好 codes；B、C 随后读取副本。')}</text>
            <text x="360" y="554" text-anchor="middle" class="small">{t('Later matching requests can hit this cache entry.', '后来的相同请求可以命中这个 cache 条目。')}</text>
          </g>
          {/if}
          {#if phase >= 8}
          <g data-flight-summary="failures">
            <text x="360" y="493" text-anchor="middle" class="result">{t('success run · A encoded once · B + C shared the result', '成功轮 · A 编码一次 · B、C 共享结果')}</text>
            <text x="360" y="526" text-anchor="middle" class="small">{t('leader failure · inflight removed · B + C woke with errors · D became a new leader', 'leader 失败 · inflight 删除 · B、C 被错误唤醒 · D 成为新 leader')}</text>
            <text x="360" y="554" text-anchor="middle" class="small">{t('follower timeout · B stopped waiting · A finished · C loaded a copy', 'follower 超时 · B 停止等待 · A 完成 · C 读取副本')}</text>
          </g>
          {/if}
        {:else}
          {#each [false, true] as shared}
            {@const y = shared ? 409 : 98}
            {@const leaderFailure = !shared && phase >= 6}
            {@const followerTimeout = shared && phase >= 7}
            <rect data-flight-panel={leaderFailure ? 'leader-failure' : followerTimeout ? 'follower-timeout' : shared ? 'single-flight' : 'independent'} x="18" y={y} width="264" height={shared ? 305 : 289} rx="11" fill="var(--bg)" stroke={shared ? 'var(--accent)' : 'var(--line)'} />
            <text x="32" y={y + 25} class="small strong">{leaderFailure ? t('LEADER FAILURE · NEW RUN', 'LEADER 失败 · 新一轮') : followerTimeout ? t('FOLLOWER TIMEOUT · NEW RUN', 'FOLLOWER 超时 · 新一轮') : shared ? t('SINGLE-FLIGHT', 'SINGLE-FLIGHT') : t('INDEPENDENT CALLS', '独立调用')}</text>
            <text x="32" y={y + 47} class="small">{leaderFailure || followerTimeout ? t('new run · same K', '新一轮 · 相同 K') : t('all at 0 · cache empty', '同时到达 · cache 为空')}</text>
            {#if leaderFailure}
              <text data-flight-stats="leader" x="32" y={y + 65} class="code">{phase >= 8 ? 'inflight[K]=D · failed 1' : phase >= 7 ? 'inflight[K]=— · failed 1' : 'inflight[K]=A · failed 0'}</text>
            {:else if followerTimeout}
              <text data-flight-stats="follower" x="32" y={y + 65} class="code">{phase >= 8 ? 'cache[K]=codes · B timeout' : 'inflight[K]=A · B timeout'}</text>
            {:else if shared}
              <text data-flight-stats="success" x="32" y={y + 65} class="code">{flightStats.replace('stats: ', '')}</text>
            {/if}
            {#each requests as request, i}
              {@const rowY = y + (shared || leaderFailure ? 78 : 62) + i * 56}
              {#if leaderFailure || followerTimeout}
                <g data-flight-row={request.id} data-panel={leaderFailure ? 'leader' : 'follower'}>
                  {#if leaderFailure}
                    <text x="32" y={rowY + 15} class="small strong">{request.id} · {i === 0 ? t('fails', '失败') : phase >= 7 ? t('wakes with error', '被错误唤醒') : t('joins A', '加入 A')}</text>
                    <rect x="32" y={rowY + 23} width="160" height="23" rx="5" fill={i === 0 || phase >= 7 ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={i === 0 || phase >= 7 ? 'var(--eos)' : 'var(--gen)'} />
                    <text x="202" y={rowY + 40} class="small">{i === 0 ? 'exception' : phase >= 7 ? t('fresh error', '新错误') : t('wait for A', '等待 A')}</text>
                  {:else}
                    <text x="32" y={rowY + 15} class="small strong">{request.id} · {i === 0 ? (phase >= 8 ? t('stores result', '存好结果') : t('keeps encoding', '继续编码')) : i === 1 ? t('times out', '超时') : phase >= 8 ? t('loads copy', '读取副本') : t('keeps waiting', '继续等待')}</text>
                    <rect x="32" y={rowY + 23} width="160" height="23" rx="5" fill={i === 1 ? 'var(--eos-soft)' : i === 0 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={i === 1 ? 'var(--eos)' : i === 0 ? 'var(--accent)' : 'var(--gen)'} />
                    <text x="202" y={rowY + 40} class="small">{i === 0 ? (phase >= 8 ? t('codes stored', 'codes 已存') : `${OPT_REFERENCE_ENCODE_MS} ms`) : i === 1 ? 'TimeoutError' : phase >= 8 ? t('copy codes', '复制 codes') : t('wait for A', '等待 A')}</text>
                  {/if}
                </g>
              {:else}
                <g data-flight-row={request.id} data-panel={shared ? 'success' : 'independent'} opacity={!shared || phase > i ? 1 : 0} style={fade}>
                  <text x="32" y={rowY + 15} class="small strong">{request.id} · {shared ? (i === 0 ? (phase >= 4 ? t('stores result', '存好结果') : t('does the work', '负责编码')) : (phase >= 5 ? t('loads copy', '读取副本') : t('joins A', '加入 A'))) : t('caller', '调用')}</text>
                  <rect x="32" y={rowY + 23} width="160" height="23" rx="5" fill={shared && i > 0 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={shared && i > 0 ? 'var(--gen)' : 'var(--accent)'} />
                  <text x="202" y={rowY + 40} class="small">{shared ? (i === 0 ? (phase >= 4 ? t('codes stored', 'codes 已存') : `${OPT_REFERENCE_ENCODE_MS} ms`) : (phase >= 5 ? t('copy codes', '复制 codes') : t('wait for A', '等待 A'))) : `${OPT_REFERENCE_ENCODE_MS} ms`}</text>
                </g>
              {/if}
            {/each}
            {#if leaderFailure}
              <text data-flight-outcome="leader" x="32" y={y + (shared ? 275 : 259)} class="result">{phase >= 8 ? t('D = new leader', 'D = 新 leader') : phase >= 7 ? t('removed → B + C wake', '已删除 → B、C 被唤醒') : t('A failed · not removed', 'A 失败 · 尚未删除')}</text>
            {:else if followerTimeout}
              <text data-flight-outcome="follower" x="32" y={y + (shared ? 275 : 259)} class="result">{phase >= 8 ? t('A done · C copied · B timeout', 'A 完成 · C 复制 · B 超时') : t('B timeout does not cancel A', 'B 超时不会取消 A')}</text>
            {:else}
              <text x="32" y={y + (shared ? 275 : 259)} class="result" opacity={!shared || phase >= 4 ? 1 : 0} style={fade}>GPU = {shared ? `≈${OPT_SINGLE_FLIGHT_GPU_TOTAL_MS}` : `≈${OPT_REFERENCE_TOTAL_MS}`} ms</text>
            {/if}
          {/each}
          {#if phase === 5}
          <g data-flight-summary="success">
            <text x="150" y="740" text-anchor="middle" class="result">A {t('encodes once', '编码一次')} · B + C {t('share it', '共享结果')}</text>
            <text x="150" y="771" text-anchor="middle" class="small">{t('A stores; B and C load copies.', 'A 存好；B、C 读取副本。')}</text>
            <text x="150" y="802" text-anchor="middle" class="small">{t('Later requests can hit this entry.', '后来请求可命中此条目。')}</text>
          </g>
          {/if}
          {#if phase >= 8}
          <g data-flight-summary="failures">
            <text x="150" y="740" text-anchor="middle" class="result">{t('success · A encoded · B + C shared', '成功轮 · A 编码 · B、C 共享')}</text>
            <text x="150" y="771" text-anchor="middle" class="small">{t('A failed · B + C woke · D new leader', 'A 失败 · B、C 被唤醒 · D 新 leader')}</text>
            <text x="150" y="802" text-anchor="middle" class="small">{t('B timed out · A finished · C copied', 'B 超时 · A 完成 · C 复制')}</text>
          </g>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed runs · batching off' : 'Constructed cold-cache and failure runs; batching is off.', phone ? '构造轮次 · 关闭 batching' : '构造冷 cache 与失败轮次；关闭 batching。')}</text>
      {:else if step === 3}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'GPU·CPU overlap · 3/4' : 'Overlap GPU and CPU · 3 of 4', phone ? 'GPU 与 CPU 重叠 · 3/4' : '让 GPU 和 CPU 同时工作 · 3 / 4')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t('N = next decode step · N−1 = the step before it', 'N = 下一个 decode step · N−1 = 它前面的一步')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue = GPU · orange = token/frame → out' : 'blue = GPU computes · orange = CPU sends token/frame → downstream', phone ? '蓝 = GPU · 橙 = token/frame → 输出' : '蓝 = GPU 计算 · 橙 = CPU 把 token/frame 发往下游')}</text>
        {#if !phone}
          <rect x="30" y="103" width="660" height="158" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="45" y="130" class="small strong">SYNC · {t('finish one step before starting the next', '完成一步，再开始下一步')}</text>
          {#each [
            { x: 60, w: 130, name: 'GPU N−1', color: 'accent' },
            { x: 190, w: 110, name: 'CPU N−1', color: 'gen' },
            { x: 300, w: 130, name: 'GPU N', color: 'accent' },
            { x: 430, w: 110, name: 'CPU N', color: 'gen' },
          ] as block}
            <rect x={block.x} y="158" width={block.w} height="57" rx="7" fill={`var(--${block.color}-soft)`} stroke={`var(--${block.color})`} />
            <text x={block.x + block.w / 2} y="192" text-anchor="middle" class="small strong">{block.name}</text>
          {/each}
          <text x="360" y="241" text-anchor="middle" class="small">{t('GPU and CPU take turns', 'GPU 和 CPU 轮流工作')}</text>
          <rect x="30" y="286" width="660" height="222" rx="12" fill="var(--bg)" stroke="var(--accent)" />
          <text x="45" y="313" class="small strong">ASYNC · {t('GPU N starts before CPU N−1 finishes', 'GPU N 先开始，CPU N−1 后完成')}</text>
          <g opacity={phase >= 1 ? 1 : 0} style={fade}>
            <text x="45" y="359" class="small strong">GPU</text>
            <rect x="110" y="332" width="130" height="50" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="175" y="362" text-anchor="middle" class="small strong">launch(N−1)</text>
            <line x1="240" y1="332" x2="240" y2="456" stroke="var(--line)" stroke-dasharray="4 3" />
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <rect x="240" y="332" width="130" height="50" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="305" y="362" text-anchor="middle" class="small strong">launch(N)</text>
            <text x="45" y="424" class="small strong">CPU</text>
            <rect x="240" y="397" width="110" height="50" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="295" y="427" text-anchor="middle" class="small strong">resolve N−1</text>
            <text x="295" y="391" text-anchor="middle" class="small strong">overlap</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} style={fade}>
            <text x="175" y="391" text-anchor="middle" class="code">event ready</text>
            {#if phase === 3}
              <line x1="350" y1="422" x2="478" y2="422" stroke="var(--gen)" stroke-width="2" marker-end="url(#opt-arrow-gen)" />
            {/if}
            <rect x="480" y="397" width="185" height="50" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="572" y="417" text-anchor="middle" class="small strong">RequestOutput</text>
            <text x="572" y="438" text-anchor="middle" class="small">token N−1 → downstream</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} style={fade}>
            <rect x="350" y="397" width="110" height="50" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="405" y="427" text-anchor="middle" class="small strong">resolve N</text>
          </g>
          <text x="360" y="482" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0} style={fade}>{t('GPU N and CPU N−1 ran at the same time', 'GPU N 和 CPU N−1 同时运行了')}</text>
          <g opacity={phase >= 4 ? 1 : 0} style={fade}>
            <text x="360" y="537" text-anchor="middle" class="small">{t('GPU order preserves N−1 → N; only CPU output handling lags.', 'GPU 仍按 N−1 → N 的顺序；只有 CPU 输出处理晚一步。')}</text>
            <text x="360" y="566" text-anchor="middle" class="small">{t('The ready mark tells the CPU when N−1 is safe to send.', '就绪标记告诉 CPU 何时可以发出 N−1。')}</text>
            <text x="360" y="595" text-anchor="middle" class="small">{t('resolve packs each new token into a RequestOutput and emits it downstream', 'resolve 把每个新 token 包成 RequestOutput 发往下游')}</text>
          </g>
        {:else}
          <rect x="18" y="101" width="264" height="166" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="127" class="small strong">SYNC · {t('one step at a time', '一次完成一步')}</text>
          {#each [
            { name: 'GPU', n: 'N−1', color: 'accent' },
            { name: 'CPU', n: 'N−1', color: 'gen' },
            { name: 'GPU', n: 'N', color: 'accent' },
            { name: 'CPU', n: 'N', color: 'gen' },
          ] as block, i}
            {@const x = 18 + i * 60}
            <rect x={x} y="153" width="60" height="64" rx="6" fill={`var(--${block.color}-soft)`} stroke={`var(--${block.color})`} />
            <text x={x + 30} y="180" text-anchor="middle" class="small strong">{block.name}</text>
            <text x={x + 30} y="202" text-anchor="middle" class="small">{block.n}</text>
          {/each}
          <text x="150" y="246" text-anchor="middle" class="small">{t('GPU and CPU take turns', 'GPU 和 CPU 轮流工作')}</text>
          <rect x="18" y="291" width="264" height="338" rx="11" fill="var(--bg)" stroke="var(--accent)" />
          <text x="32" y="317" class="small strong">ASYNC · {t('one step ahead', '向前重叠一步')}</text>
          <g opacity={phase >= 1 ? 1 : 0} style={fade}>
            <text x="32" y="360" class="small strong">GPU</text>
            <rect x="78" y="337" width="60" height="62" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="108" y="364" text-anchor="middle" class="small strong">launch</text>
            <text x="108" y="386" text-anchor="middle" class="small">(N−1)</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <rect x="138" y="337" width="60" height="62" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="168" y="364" text-anchor="middle" class="small strong">launch</text>
            <text x="168" y="386" text-anchor="middle" class="small">(N)</text>
            <text x="32" y="464" class="small strong">CPU</text>
            <rect x="138" y="441" width="60" height="62" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="168" y="468" text-anchor="middle" class="small strong">resolve</text>
            <text x="168" y="490" text-anchor="middle" class="small">N−1</text>
            <text x="168" y="424" text-anchor="middle" class="small strong">overlap</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} style={fade}>
            <text x="108" y="424" text-anchor="middle" class="code">event ready</text>
            <rect x="32" y="520" width="236" height="52" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="541" text-anchor="middle" class="small strong">RequestOutput</text>
            <text x="150" y="561" text-anchor="middle" class="small">token N−1 → downstream</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} style={fade}>
            <rect x="198" y="441" width="60" height="62" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="228" y="468" text-anchor="middle" class="small strong">resolve</text>
            <text x="228" y="490" text-anchor="middle" class="small">N</text>
            <text x="150" y="600" text-anchor="middle" class="small strong">{t('GPU N and CPU N−1 overlapped', 'GPU N 和 CPU N−1 重叠了')}</text>
            <text x="150" y="630" text-anchor="middle" class="small">{t('same work, new order', '工作相同，顺序不同')}</text>
            <text x="150" y="660" text-anchor="middle" class="small">{t('GPU keeps N−1 → N in order.', 'GPU 仍按 N−1 → N 排序。')}</text>
            <text x="150" y="689" text-anchor="middle" class="small">{t('Only CPU output handling lags.', '只有 CPU 输出处理晚一步。')}</text>
            <text x="150" y="718" text-anchor="middle" class="small">{t('The ready mark makes N−1 safe to send.', '就绪标记让 N−1 可以发出。')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Ordering only · MOSS default off' : 'Constructed ordering; no speedup claimed. MOSS-TTS-Local defaults async decode off.', phone ? '只看顺序 · MOSS 默认关闭' : '构造顺序，不声称加速。MOSS-TTS-Local 默认关闭异步 decode。')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'audio graph · 4/4 · 1/2' : 'Qwen3-Omni audio graph · 4 of 4 · 1/2', phone ? 'audio graph · 4/4 · 1/2' : 'Qwen3-Omni audio graph · 4 / 4 · 1/2')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'CUDA graph = record once, then replay' : 'Learning SGLang Ch. 11 Steps 6–7: a CUDA graph records launches, then replays them', phone ? 'CUDA graph = 录一次，再重放' : 'Learning SGLang 第 11 章第 6–7 步：CUDA graph 录下 launches，再重放')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue kernels · orange graph · grey CPU' : 'blue = GPU kernels · orange = graph · grey = CPU dispatch', phone ? '蓝 kernels · 橙 graph · 灰 CPU' : '蓝 = GPU kernels · 橙 = graph · 灰 = CPU dispatch')}</text>
        {#if !phone}
          {#each [false, true] as graphed}
            {@const x = graphed ? 375 : 30}
            <rect x={x} y="102" width="315" height="389" rx="12" fill="var(--bg)" stroke={graphed ? 'var(--gen)' : 'var(--line)'} />
            <text x={x + 15} y="128" class="small strong">{graphed ? t('CUDA GRAPH', 'CUDA GRAPH') : t('EAGER · EVERY CALL', 'EAGER · 每次调用')}</text>
            <rect x={x + 45} y="143" width="225" height="35" rx="7" fill="white" stroke={graphed ? 'var(--gen)' : 'var(--faint)'} />
            <text x={x + 157} y="166" text-anchor="middle" class="small">{graphed ? (phase >= 6 ? t('replay once → whole stack', '重放一次 → 整层序列') : phase >= 5 ? t('capture: record the stack', 'capture：录下层序列') : t('waiting for a matching call', '等待匹配的调用')) : (phase >= 1 && phase <= 4 ? t('one dispatch at a time', '一次 dispatch 一个') : t('CPU dispatches every kernel', 'CPU 逐个 dispatch kernels'))}</text>
            {#if graphed}
              <g opacity={phase >= 5 ? 1 : 0} style={fade}>
                <rect x={x + 24} y="190" width="267" height="250" rx="10" fill="var(--gen-soft)" fill-opacity="0.35" stroke="var(--gen)" stroke-width="2" />
                <text x={x + 39} y="210" class="small strong">GRAPH</text>
              </g>
              {#if phase >= 6}
                <line x1={x + 157} y1="179" x2={x + 157} y2="189" stroke="var(--gen)" stroke-width="3" />
              {/if}
            {/if}
            {#each [t('attention', '注意力'), 'MLP', t('attention', '注意力'), 'MLP', '…'] as kernel, i}
              {@const y = 222 + i * 43}
              {@const executed = graphed ? phase >= 5 : phase > i && i < 4}
              <g opacity={graphed && phase < 5 ? 0 : 1} style={fade}>
                <rect x={x + 52} y={y} width="211" height="30" rx="5" fill={executed ? 'var(--accent-soft)' : 'var(--bg)'} stroke={executed ? 'var(--accent)' : 'var(--line)'} style="transition: fill 300ms, stroke 300ms" />
                <text x={x + 157} y={y + 21} text-anchor="middle" class="small">{kernel}</text>
                {#if !graphed && phase === i + 1 && i < 4}
                  <line x1={x + 157} y1={y - 11} x2={x + 157} y2={y - 3} stroke="var(--faint)" stroke-width="3" />
                {/if}
              </g>
            {/each}
            <text x={x + 157} y="469" text-anchor="middle" class="small strong" opacity={(graphed ? phase >= 6 : phase >= 4) ? 1 : 0} style={fade}>{graphed ? t('one graph replay for the stack', '整层序列一次 graph replay') : t('one dispatch per kernel', '每个 kernel 一次 dispatch')}</text>
          {/each}
          <text x="360" y="522" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0} style={fade}>{t('Same kernels and math; only the CPU submission path changes.', 'kernels 和数学不变；改变的是 CPU 提交路径。')}</text>
        {:else}
          {#each [false, true] as graphed}
            {@const y = graphed ? 423 : 98}
            <rect x="18" y={y} width="264" height="303" rx="11" fill="var(--bg)" stroke={graphed ? 'var(--gen)' : 'var(--line)'} />
            <text x="32" y={y + 24} class="small strong">{graphed ? 'CUDA GRAPH' : 'EAGER'}</text>
            <rect x="32" y={y + 37} width="236" height="32" rx="6" fill="white" stroke={graphed ? 'var(--gen)' : 'var(--faint)'} />
            <text x="150" y={y + 58} text-anchor="middle" class="small">{graphed ? (phase >= 6 ? t('replay once → stack', '重放一次 → 层序列') : phase >= 5 ? t('capture: record stack', 'capture：录下层序列') : t('waiting for a match', '等待匹配调用')) : (phase >= 1 && phase <= 4 ? t('one dispatch at a time', '一次 dispatch 一个') : t('CPU dispatches each kernel', 'CPU 逐个 dispatch'))}</text>
            {#if graphed}
              <g opacity={phase >= 5 ? 1 : 0} style={fade}>
                <rect x="27" y={y + 78} width="246" height="181" rx="8" fill="var(--gen-soft)" fill-opacity="0.35" stroke="var(--gen)" />
                <text x="39" y={y + 97} class="small strong">GRAPH</text>
              </g>
              {#if phase >= 6}
                <line x1="150" y1={y + 70} x2="150" y2={y + 77} stroke="var(--gen)" stroke-width="3" />
              {/if}
            {/if}
            {#each [t('attention', '注意力'), 'MLP', t('attention', '注意力'), 'MLP', '…'] as kernel, i}
              {@const ky = y + 105 + i * 31}
              {@const executed = graphed ? phase >= 5 : phase > i && i < 4}
              <g opacity={graphed && phase < 5 ? 0 : 1} style={fade}>
                <rect x="58" y={ky} width="184" height="24" rx="5" fill={executed ? 'var(--accent-soft)' : 'var(--bg)'} stroke={executed ? 'var(--accent)' : 'var(--line)'} style="transition: fill 300ms, stroke 300ms" />
                <text x="150" y={ky + 17} text-anchor="middle" class="small">{kernel}</text>
                {#if !graphed && phase === i + 1 && i < 4}
                  <line x1="150" y1={ky - 7} x2="150" y2={ky - 2} stroke="var(--faint)" stroke-width="3" />
                {/if}
              </g>
            {/each}
            <text x="150" y={y + 282} text-anchor="middle" class="small strong" opacity={(graphed ? phase >= 6 : phase >= 4) ? 1 : 0} style={fade}>{graphed ? t('one graph replay', '一次 graph replay') : t('dispatch per kernel', '逐个 dispatch')}</text>
          {/each}
          <text x="150" y="754" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0} style={fade}>{t('Same kernels; new submission path.', 'kernels 不变；提交路径改变。')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Opt-in · eager fallback remains' : 'Opt-in audio-layer graphs; eager fallback remains. No timing win claimed.', phone ? '可选开启 · 保留 eager 回退' : '可选 audio 层 graph；保留 eager 回退，不声称耗时收益。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'audio buckets · 4/4·2/2' : 'Qwen3-Omni audio buckets · 4 of 4 · 2/2', phone ? 'audio buckets · 4/4·2/2' : 'Qwen3-Omni audio buckets · 4 / 4 · 2/2')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'bucket = captured size' : 'token bucket = captured input size · Learning SGLang Ch. 11 Steps 10–11 showed pad and crop', phone ? 'bucket = 已 capture 的大小' : 'token bucket = 已 capture 的输入大小 · Learning SGLang 第 11 章第 10–11 步已讲补位和裁切')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue real · grey zeros · orange graph' : 'blue = real tokens · grey = zero padding · orange = chosen graph', phone ? '蓝真实 · 灰补零 · 橙 graph' : '蓝 = 真实 token · 灰 = 补零 · 橙 = 选中的 graph')}</text>
        {#if !phone}
          <text x="30" y="105" class="small strong">{OPT_AUDIO_GRAPH_COUNT} {t('DEFAULT SIZES · DEFAULT_TOKEN_BUCKETS', '种默认大小 · DEFAULT_TOKEN_BUCKETS')}</text>
          {#each OPT_AUDIO_TOKEN_BUCKETS as bucket, i}
            {@const x = 30 + i * 105}
            <rect x={x} y="120" width="100" height="58" rx="8" fill={bucket === OPT_AUDIO_BUCKET_TOKENS ? 'var(--gen-soft)' : 'var(--bg)'} stroke={bucket === OPT_AUDIO_BUCKET_TOKENS ? 'var(--gen)' : 'var(--line)'} />
            <text x={x + 50} y="155" text-anchor="middle" class="result">{bucket}</text>
          {/each}
          <g opacity={phase >= 1 ? 1 : 0} style={fade}>
            <text x="360" y="211" text-anchor="middle" class="result">{OPT_AUDIO_REAL_TOKENS} {t('real tokens', '真实 token')} → {OPT_AUDIO_BUCKET_TOKENS}-token graph</text>
            <rect x="120" y="239" width={480 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} height="52" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x={120 + 480 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} y="239" width={480 * OPT_AUDIO_PADDING_TOKENS / OPT_AUDIO_BUCKET_TOKENS} height="52" fill="var(--bg)" stroke="var(--faint)" />
            <text x={120 + 240 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} y="271" text-anchor="middle" class="small strong">{OPT_AUDIO_REAL_TOKENS} real</text>
            <text x={120 + 480 * (OPT_AUDIO_REAL_TOKENS + OPT_AUDIO_PADDING_TOKENS / 2) / OPT_AUDIO_BUCKET_TOKENS} y="271" text-anchor="middle" class="small">{OPT_AUDIO_PADDING_TOKENS} zeros</text>
            <text x="360" y="320" text-anchor="middle" class="result">{OPT_AUDIO_BUCKET_TOKENS} − {OPT_AUDIO_REAL_TOKENS} = {OPT_AUDIO_PADDING_TOKENS} {t('zero positions', '个补零位置')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <line x1="360" y1="338" x2="360" y2="360" stroke="var(--gen)" stroke-width="3" />
            <rect x="245" y="366" width="230" height="60" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="403" text-anchor="middle" class="small strong">{OPT_AUDIO_BUCKET_TOKENS}-token graph replay</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} style={fade}>
            <line x1="360" y1="427" x2="360" y2="449" stroke="var(--gen)" stroke-width="3" />
            <rect x="120" y="455" width={480 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} height="49" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x={120 + 480 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} y="455" width={480 * OPT_AUDIO_PADDING_TOKENS / OPT_AUDIO_BUCKET_TOKENS} height="49" fill="white" stroke="var(--faint)" stroke-dasharray="5 4" />
            <text x={120 + 240 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} y="486" text-anchor="middle" class="small strong">output[:{OPT_AUDIO_REAL_TOKENS}]</text>
            <text x={120 + 480 * (OPT_AUDIO_REAL_TOKENS + OPT_AUDIO_PADDING_TOKENS / 2) / OPT_AUDIO_BUCKET_TOKENS} y="486" text-anchor="middle" class="small">{t('cropped', '裁掉')}</text>
            <text x="360" y="534" text-anchor="middle" class="small">{t('Real and padded positions are processed apart, so real outputs cannot read padding.', '真实和补零位置分开处理，真实输出读不到 padding。')}</text>
            <text x="360" y="563" text-anchor="middle" class="small">{t('No matching graph or above 4096 tokens → run the original layers eagerly.', '无匹配 graph 或超过 4096 token → 按原层序列 eager 运行。')}</text>
          </g>
        {:else}
          <text x="18" y="103" class="small strong">{OPT_AUDIO_GRAPH_COUNT} {t('DEFAULT SIZES · DEFAULT_TOKEN_BUCKETS', '种默认大小 · DEFAULT_TOKEN_BUCKETS')}</text>
          {#each OPT_AUDIO_TOKEN_BUCKETS as bucket, i}
            {@const x = 18 + (i % 3) * 90}
            {@const y = 116 + Math.floor(i / 3) * 66}
            <rect x={x} y={y} width="82" height="54" rx="7" fill={bucket === OPT_AUDIO_BUCKET_TOKENS ? 'var(--gen-soft)' : 'var(--bg)'} stroke={bucket === OPT_AUDIO_BUCKET_TOKENS ? 'var(--gen)' : 'var(--line)'} />
            <text x={x + 41} y={y + 34} text-anchor="middle" class="result">{bucket}</text>
          {/each}
          <g opacity={phase >= 1 ? 1 : 0} style={fade}>
            <text x="150" y="275" text-anchor="middle" class="result">{OPT_AUDIO_REAL_TOKENS} → {OPT_AUDIO_BUCKET_TOKENS}-token graph</text>
            <rect x="30" y="300" width={240 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} height="49" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x={30 + 240 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} y="300" width={240 * OPT_AUDIO_PADDING_TOKENS / OPT_AUDIO_BUCKET_TOKENS} height="49" fill="var(--bg)" stroke="var(--faint)" />
            <text x={30 + 120 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} y="330" text-anchor="middle" class="small strong">{OPT_AUDIO_REAL_TOKENS} real</text>
            <text x={30 + 240 * (OPT_AUDIO_REAL_TOKENS + OPT_AUDIO_PADDING_TOKENS / 2) / OPT_AUDIO_BUCKET_TOKENS} y="330" text-anchor="middle" class="small">{OPT_AUDIO_PADDING_TOKENS} zeros</text>
            <text x="150" y="377" text-anchor="middle" class="result">{OPT_AUDIO_BUCKET_TOKENS} − {OPT_AUDIO_REAL_TOKENS} = {OPT_AUDIO_PADDING_TOKENS}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <rect x="50" y="402" width="200" height="57" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="437" text-anchor="middle" class="small strong">{OPT_AUDIO_BUCKET_TOKENS}-token replay</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} style={fade}>
            <rect x="30" y="492" width={240 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} height="49" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x={30 + 240 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} y="492" width={240 * OPT_AUDIO_PADDING_TOKENS / OPT_AUDIO_BUCKET_TOKENS} height="49" fill="white" stroke="var(--faint)" stroke-dasharray="5 4" />
            <text x={30 + 120 * OPT_AUDIO_REAL_TOKENS / OPT_AUDIO_BUCKET_TOKENS} y="522" text-anchor="middle" class="small strong">[:{OPT_AUDIO_REAL_TOKENS}]</text>
            <text x={30 + 240 * (OPT_AUDIO_REAL_TOKENS + OPT_AUDIO_PADDING_TOKENS / 2) / OPT_AUDIO_BUCKET_TOKENS} y="522" text-anchor="middle" class="small">{t('cropped', '裁掉')}</text>
            <text x="150" y="584" text-anchor="middle" class="small">{t('Real and padded positions are processed apart;', '真实和补零位置分开处理，')}</text>
            <text x="150" y="611" text-anchor="middle" class="small">{t('so real outputs cannot read padding.', '真实输出读不到 padding。')}</text>
            <text x="150" y="652" text-anchor="middle" class="small">{t('No match or >4096 tokens', '无匹配或超过 4096 token')}</text>
            <text x="150" y="681" text-anchor="middle" class="small strong">→ {t('run the original layers eagerly', '按原层序列 eager 运行')}</text>
            <text x="150" y="727" text-anchor="middle" class="small">{t('Only the first 300 outputs remain.', '只保留前 300 份输出。')}</text>
          </g>
        {/if}
        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Learning SGLang Ch. 11 Steps 10–11: pad + crop', 'Learning SGLang 第 11 章第 10–11 步：补位和裁切')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed shapes · no timing result' : 'Constructed tensor shapes; real outputs cannot read padding. No timing result.', phone ? '构造形状 · 无耗时结果' : '构造 tensor 形状；真实输出读不到 padding，无耗时结果。')}</text>
      {:else if step === 6}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? '4 mechanisms, 4 waits' : 'Four mechanisms, four different waits', phone ? '四种机制与等待' : '四种机制，四种不同等待')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'MOSS 1–4 · Qwen audio 5–6' : 'Different examples: MOSS-TTS 1–4 · Qwen3-Omni audio 5–6', phone ? 'MOSS 1–4 · Qwen audio 5–6' : '不同示例：MOSS-TTS 第 1–4 步 · Qwen3-Omni audio 第 5–6 步')}</text>
        {#if !phone}
          <text x="30" y="88" class="small strong">{t('MECHANISM', '机制')}</text>
          <text x="190" y="88" class="small strong">{t('WAIT IT ADDRESSES', '处理的等待')}</text>
          <text x="440" y="88" class="small strong">{t('BOUNDARY', '边界')}</text>
          {#each summary as item, i}
            {@const y = 102 + i * 59}
            <g opacity={phase >= i ? 1 : 0} style={fade}>
              <rect x="25" y={y} width="670" height="49" rx="7" fill="var(--bg)" stroke="var(--line)" />
              <text x="35" y={y + 30} class="small strong">{i + 1} · {t(item.name, item.nameZh)}</text>
              <text x="190" y={y + 30} class="small">{t(item.wait, item.waitZh)}</text>
              <text x="440" y={y + 30} class="small">{t(item.limit, item.limitZh)}</text>
            </g>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0} style={fade}>
            <text x="30" y="374" class="small strong">{t('NEXT HAND-OFF', '下一次交接')}</text>
            <text x="30" y="400" class="label">{t('vocoder = codec frames → sound · blue = frames and sound', 'vocoder = codec frames → 声音 · 蓝 = frames 和声音')}</text>
            <rect x="25" y="422" width="80" height="57" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="65" y="457" text-anchor="middle" class="small strong">AR</text>
            <line x1="106" y1="451" x2="132" y2="451" stroke="var(--accent)" stroke-width="2" marker-end="url(#opt-arrow)" />
            <rect x="140" y="422" width="160" height="57" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="220" y="446" text-anchor="middle" class="small strong">{OPT_VOCODER_FRAMES_PER_CHUNK} codec frames</text>
            <text x="220" y="466" text-anchor="middle" class="small">{phase >= 5 ? t('sent', '已交出') : t('ready', '已生成')}</text>
            {#if phase >= 5}
              <line x1="301" y1="451" x2="337" y2="451" stroke="var(--accent)" stroke-width="2" marker-end="url(#opt-arrow)" />
            {/if}
            <rect x="345" y="422" width="130" height="57" rx="8" fill={phase >= 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} style="transition: fill 300ms, stroke 300ms" />
            <text x="410" y="446" text-anchor="middle" class="small strong">vocoder</text>
            <text x="410" y="466" text-anchor="middle" class="small">{phase >= 6 ? t('decoded', '已解码') : phase >= 5 ? t('decoding', '解码中') : t('waiting', '等待')}</text>
            {#if phase >= 6}
              <line x1="476" y1="451" x2="512" y2="451" stroke="var(--accent)" stroke-width="2" marker-end="url(#opt-arrow)" />
              <rect x="520" y="422" width="170" height="57" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="605" y="446" text-anchor="middle" class="small strong">{OPT_VOCODER_CHUNK_MS} ms {t('sound', '声音')}</text>
              <text x="605" y="466" text-anchor="middle" class="small">{t('ready', '已就绪')}</text>
              <text x="360" y="514" text-anchor="middle" class="result">{OPT_VOCODER_FRAMES_PER_CHUNK} × {OPT_VOCODER_FRAME_MS} ms = {OPT_VOCODER_CHUNK_MS} ms</text>
              <text x="360" y="546" text-anchor="middle" class="small strong" style="fill:var(--gen)">{t('orange deadline = next chunk before the current one ends', '橙色期限 = 当前 chunk 播完前拿到下一段')}</text>
            {/if}
            {#if phase >= 7}
              <text x="360" y="583" text-anchor="middle" class="result">{t('How can the vocoder keep sound ahead of playback?', 'vocoder 怎样让声音赶在播放前到达？')}</text>
            {/if}
          </g>
        {:else}
          {#each summary as item, i}
            {@const y = 82 + i * 92}
            <g opacity={phase >= i ? 1 : 0} style={fade}>
              <rect x="18" y={y} width="264" height="79" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="32" y={y + 23} class="small strong">{i + 1} · {t(item.name, item.nameZh)}</text>
              <text x="32" y={y + 47} class="small">{t(item.wait, item.waitZh)}</text>
              <text x="32" y={y + 68} class="small">{t(item.limit, item.limitZh)}</text>
            </g>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0} style={fade}>
            <text x="18" y="476" class="small strong">{t('NEXT HAND-OFF', '下一次交接')}</text>
            <text x="18" y="501" class="label">{t('vocoder = frames → sound', 'vocoder = frames → 声音')}</text>
            <rect x="18" y="519" width="264" height="55" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="544" text-anchor="middle" class="small strong">AR → {OPT_VOCODER_FRAMES_PER_CHUNK} codec frames</text>
            <text x="150" y="563" text-anchor="middle" class="small">{phase >= 5 ? t('sent to vocoder', '交给 vocoder') : t('ready', '已生成')}</text>
            {#if phase >= 5}
              <line x1="150" y1="575" x2="150" y2="594" stroke="var(--accent)" stroke-width="2" marker-end="url(#opt-arrow)" />
            {/if}
            <rect x="18" y="601" width="264" height="55" rx="8" fill={phase >= 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} style="transition: fill 300ms, stroke 300ms" />
            <text x="150" y="626" text-anchor="middle" class="small strong">vocoder</text>
            <text x="150" y="645" text-anchor="middle" class="small">{phase >= 6 ? t('decoded', '已解码') : phase >= 5 ? t('decoding', '解码中') : t('waiting', '等待')}</text>
            {#if phase >= 6}
              <line x1="150" y1="657" x2="150" y2="676" stroke="var(--accent)" stroke-width="2" marker-end="url(#opt-arrow)" />
              <rect x="18" y="683" width="264" height="55" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="150" y="708" text-anchor="middle" class="small strong">{OPT_VOCODER_CHUNK_MS} ms {t('sound', '声音')}</text>
              <text x="150" y="727" text-anchor="middle" class="small">{t('ready', '已就绪')}</text>
              <text x="150" y="767" text-anchor="middle" class="result">{OPT_VOCODER_FRAMES_PER_CHUNK} × {OPT_VOCODER_FRAME_MS} = {OPT_VOCODER_CHUNK_MS} ms</text>
              <text x="150" y="800" text-anchor="middle" class="small strong" style="fill:var(--gen)">{t('deadline: before the current chunk ends', '期限：当前 chunk 播完前')}</text>
            {/if}
            {#if phase >= 7}
              <text x="150" y="837" text-anchor="middle" class="small strong">{t('How can vocoder stay ahead?', 'vocoder 怎样赶在播放前？')}</text>
            {/if}
          </g>
        {/if}
        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Learning SGLang Ch. 20 Steps 1–3', 'Learning SGLang 第 20 章第 1–3 步')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '10 frames = 800 ms · playback, not compute' : 'Playback durations from Learning SGLang Ch. 20 Steps 1–3, not vocoder compute times.', phone ? '10 frames = 800 ms · 播放时长，不是计算耗时' : '播放时长来自 Learning SGLang 第 20 章第 1–3 步，不是 vocoder 计算耗时。')}</text>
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
  .strong { font-weight: 650; }
  @media (min-width: 901px) {
    .small-text-13 :global(.tag), .small-text-13 :global(.footnote) { font-size: 13px; }
  }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 12px; }
    .code { font-size: 12px; }
  }
</style>
