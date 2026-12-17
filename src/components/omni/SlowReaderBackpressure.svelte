<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    DELIVERY_AUDIO_SAMPLE_RATE,
    DELIVERY_AUDIO_BYTES_PER_SAMPLE,
    DELIVERY_AUDIO_BYTES_PER_SECOND,
    DELIVERY_GENERATED_SECONDS,
    DELIVERY_READ_SECONDS,
    DELIVERY_QUEUED_SECONDS,
    DELIVERY_QUEUED_BYTES,
    DELIVERY_DEFAULT_CAP_BYTES,
    DELIVERY_DEFAULT_CAP_HOURS,
    DELIVERY_PAYLOAD_AUDIO_BYTES,
    DELIVERY_PAYLOAD_TEXT_CHARS,
    DELIVERY_OTHER_BINARY_BYTES,
    DELIVERY_TEST_CAP_BYTES,
    DELIVERY_IDLE_CASE_STREAMS,
    DELIVERY_IDLE_TRIGGER_BYTES,
    DELIVERY_IDLE_BEFORE_BYTES,
    DELIVERY_IDLE_OVER_BYTES,
    DELIVERY_IDLE_AFTER_BYTES,
    DELIVERY_REPEAT_CASE_STREAMS,
    DELIVERY_REPEAT_TRIGGER_BYTES,
    DELIVERY_REPEAT_OVER_BYTES,
    DELIVERY_REPEAT_AFTER_FIRST_BYTES,
    DELIVERY_REPEAT_AFTER_SECOND_BYTES,
    DELIVERY_REPEAT_FAILED_COUNT,
    DELIVERY_CLOSE_CASE_BYTES,
    DELIVERY_FAILURE_CAP_BYTES,
    DELIVERY_CLOCK_BEFORE_BYTES,
    DELIVERY_CLOCK_CHUNK_BYTES,
    DELIVERY_CLOCK_AFTER_READ_BYTES,
    DELIVERY_CLOCK_AFTER_PRODUCE_BYTES,
    DELIVERY_CLOCK_LAST_READ_SECONDS,
    DELIVERY_CLOCK_NOW_SECONDS,
    DELIVERY_CLOCK_IDLE_SECONDS,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Playback-speed reads can lag faster generation. Six unread seconds leave 576,000 bytes in the API process\'s coordinator queue.',
    captionZh: '读者按播放速度取声音，生成可以更快。6 秒未读声音有 576,000 字节，留在 API 进程内的 coordinator 队列。',
  }, {
    caption: 'One API process adds every stream\'s top-level bytes. Its 1 GiB cap holds about 3.1 hours of unread internal audio.',
    captionZh: '一个 API 进程合计各流顶层 bytes。1 GiB 约装 3.1 小时未读内部声音。',
  }, {
    caption: 'queue.get() resets the idle clock. A new chunk adds bytes without reading old messages, so the idle clock stays unchanged.',
    captionZh: 'queue.get() 把空闲钟归零。新 chunk 增加字节，却没有读取旧消息，所以空闲钟不变。',
  }, {
    caption: 'req-behind triggers the overflow. req-idle fails because its reader has waited longest.',
    captionZh: 'req-behind 触发超限。req-idle 的读者等待最久，所以它失败。',
  }, {
    caption: 'The coordinator fails another longest-idle stream until the total fits. This example fails two.',
    captionZh: 'coordinator 继续让最久没读的流失败，直到总量合格。这里失败两路。',
  }, {
    caption: 'A cap failure ends the whole stream. It aborts generation only if generation is still running.',
    captionZh: '超过上限会结束整条流。只有还在生成时，才中止生成。',
  }, {
    caption: 'Before the HTTP response starts, HTTP SSE and raw audio return JSON 503. After audio, SSE sends an error with partial_audio=true, action=discard; raw streams end early.',
    captionZh: 'HTTP 响应开始前，HTTP SSE 和 raw audio 返回 JSON 503。发出声音后，SSE error 标记 partial_audio=true、action=discard；raw 响应流只能提前结束。',
  }, {
    caption: 'An undelivered abort retains req-1 and rejects its duplicate until external cleanup. Two API processes share one URL: which takes the next request?',
    captionZh: 'abort 未送达会占用 req-1，同名请求被拒，直到外部清理。两个 API 进程共用网址，谁接收下个请求？',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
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
  const H = $derived(phone ? [290, 270, 290, 290, 260, 292, 292, 290][step] : [560, 700, 620, 660, 680, 610, 640, 656][step]);
  const bytes = (n: number) => n.toLocaleString('en-US');
  const desktopSmall: (number | null)[] = [12, 14, 13, 13.5, 14, 12.5, 13.5, 13];
  const desktopFont = (base: number) => `${desktopSmall[step] ?? base}px`;

  // Each step plays its mechanism in held phases, then rests on the finished scene before looping.
  const PHASE_COUNTS = [4, 4, 4, 4, 4, 5, 6, 8];
  const NO_LOOP_BADGE_STEPS = new Set([4, 5]);
  const PHASE_MS = 1100, REST_MS = 2500;
  const LIFECYCLE = [
    {
      title: ['1 · CREATE req-1', '1 · 创建 req-1'],
      phone: [
        ['requests[req-1]: PENDING → RUNNING', 'requests[req-1]: PENDING → RUNNING'],
        ['requests = work records', 'requests = 工作记录'],
        ['completion_futures[req-1] = result-wait record', 'completion_futures[req-1] = 结果等待记录'],
        ['stream_queues[req-1] = output queue map', 'stream_queues[req-1] = 输出队列映射'],
        ['partial_results: absent · stream queue = 0 B', 'partial_results: absent（无） · stream queue = 0 B'],
        ['delivered = 0 B · reader took ≠ playback', 'delivered = 0 B · 读者已取 ≠ 播放'],
      ],
      recap: ['1 CREATE · PENDING → RUNNING · 0 B', '1 创建 · PENDING → RUNNING · 0 B'],
      detail: ['futures = result wait · queues = output map', 'futures = 结果等待 · queues = 输出队列'],
    },
    {
      title: ['2 · PARTIAL RESULT + 12 B · req-1', '2 · 部分结果 + 12 B · req-1'],
      phone: [
        ['requests[req-1] = RUNNING · terminal = stage finished', 'requests[req-1] = RUNNING · terminal = stage 完成'],
        ['partial_results[req-1] = output', 'partial_results[req-1] = output'],
        ['stream queue = 12 B unread · after chunks', 'stream queue = 12 B 未读 · 后续 chunks'],
        ['delivered = 0 B · reader took ≠ playback', 'delivered = 0 B · 读者已取 ≠ 播放'],
      ],
      recap: ['2 PARTIAL · output + 12 B queued', '2 部分结果 · output + 12 B 未读'],
      detail: ['requests RUNNING · delivered = 0 B', 'requests RUNNING · delivered = 0 B'],
    },
    {
      title: ['3 · CAP FAILURE · req-1', '3 · 上限失败 · req-1'],
      phone: [
        ['requests[req-1]: RUNNING → FAILED', 'requests[req-1]: RUNNING → FAILED'],
        ['stream queue: 12 B → 0 B · registered', 'stream queue: 12 B → 0 B · 注册仍留'],
        ['completion_futures[req-1] → removed', 'completion_futures[req-1] → 删除'],
        ['partial_results = output · not cleared yet', 'partial_results = output · 尚未清空'],
      ],
      recap: ['3 CAP · FAILED · queue 12 B → 0 B', '3 上限失败 · FAILED · 12 B → 0 B'],
      detail: ['partial_results = output · registered', 'partial_results = output · 注册仍留'],
    },
    {
      title: ['4 · ABORT FAILS · req-1', '4 · abort 未送达 · req-1'],
      phone: [
        ['transport (message channel) unavailable', 'transport（消息通道）不可用'],
        ['first cause in this example', '本例首次原因'],
        ['abort(req-1) → not delivered', 'abort(req-1) → 未送达'],
        ['partial_results[req-1] → removed · requests FAILED', 'partial_results[req-1] → removed · requests FAILED'],
      ],
      recap: ['4 ABORT not delivered · transport unavailable', '4 abort 未送达 · transport unavailable'],
      detail: ['first cause · partial_results: req-1 removed', '本例首次原因 · partial_results：删除 req-1'],
    },
    {
      title: ['5 · READER CLEANUP · req-1', '5 · 读者清理 · req-1'],
      phone: [
        ['error taken OR reader closes', '取走错误，或读者关闭'],
        ['cleanup abort → not delivered', '清理时 abort → 未送达'],
        ['stream_queues[req-1] → removed', 'stream_queues[req-1] → 删除'],
        ['requests[req-1] = FAILED · remains', 'requests[req-1] = FAILED · 保留'],
      ],
      recap: ['5 READER CLEANUP · stream queue removed', '5 读者清理 · stream queue 删除'],
      detail: ['cleanup abort fails · requests FAILED stays', '清理时 abort 失败 · requests FAILED 保留'],
    },
    {
      title: ['6 · DUPLICATE · req-1', '6 · 同名请求 · req-1'],
      phone: [
        ['requests[req-1] = FAILED · remains', 'requests[req-1] = FAILED · 保留'],
        ['partial_results = {} · queue gone', 'partial_results = {} · queue 已删除'],
        ['request_id_is_reserved("req-1") = true', 'request_id_is_reserved("req-1") = true'],
        ['create req-1 again → REJECTED', '同名 req-1 → 拒绝'],
      ],
      recap: ['6 DUPLICATE · create req-1 → REJECTED', '6 同名 req-1 → 拒绝'],
      detail: ['request_id_is_reserved = true', 'request_id_is_reserved = true'],
    },
    {
      title: ['7 · EXTERNAL RELEASE · req-1', '7 · 外部清理 · req-1'],
      phone: [
        ['await abort("req-1") · this request only', 'await abort("req-1") · 只处理这个请求'],
        ['external code chooses one · no background release', '外部代码二选一 · 没有后台释放'],
        ['or stop coordinator · shutdown path', '或 stop coordinator · 关闭路径'],
        ['fail every request it still owns, not only req-1', '让 coordinator 仍持有的每个请求失败，不只 req-1'],
        ['stop clears requests + partial_results', 'stop 清空 requests + partial_results'],
        ['request_id_is_reserved("req-1") = true', 'request_id_is_reserved("req-1") = true'],
      ],
      recap: ['7 ABORT req-1 ONLY / STOP = SHUTDOWN', '7 ABORT req-1 ONLY / STOP = 关闭'],
      detail: ['all owned fail · clear requests + partial_results', '全部持有失败 · 清空 requests + partial_results'],
    },
    {
      title: ['8 · RELEASED · req-1', '8 · 已释放 · req-1'],
      phone: [
        ['stop: requests = {} · partial_results = {}', 'stop: requests = {} · partial_results = {}'],
        ['create: PENDING→RUNNING · 0 B', 'create: PENDING→RUNNING · 0 B'],
        ['abort = req-1 only · stop = shutdown', 'abort = 只处理 req-1 · stop = 关闭路径'],
        ['partial: output + 12 B · delivered = 0 B', 'partial: output + 12 B · delivered = 0 B'],
        ['cap: partial_results = output · registered', 'cap: partial_results = output · 注册仍留'],
        ['abort: first cause · partial_results: req-1 removed', 'abort: 本例首次原因 · partial_results：删除 req-1'],
        ['reader cleanup: stream queue removed', 'reader cleanup: stream queue 删除'],
        ['request_id_is_reserved("req-1") = false', 'request_id_is_reserved("req-1") = false'],
      ],
      compact: [
        ['stop=shutdown · requests = {} · partial_results = {}', 'stop=shutdown · requests = {} · partial_results = {}'],
        ['create: PENDING→RUNNING · 0 B · no partial_results', 'create: PENDING→RUNNING · 0 B · 无 partial_results'],
        ['partial: output + 12 B · delivered = 0 B', 'partial: output + 12 B · delivered = 0 B'],
        ['cap: partial_results = output · registered', 'cap: partial_results = output · 注册仍留'],
        ['abort: first cause · partial_results: req-1 removed', 'abort: 本例首次原因 · partial_results：删除 req-1'],
        ['reader cleanup: stream queue removed', 'reader cleanup: stream queue 删除'],
        ['request_id_is_reserved("req-1") = false', 'request_id_is_reserved("req-1") = false'],
      ],
      recap: ['8 RELEASED · requests = {} · ID false', '8 已释放 · requests = {} · ID false'],
      detail: ['4 ID-holding records/tasks empty · record removed', '4 类占 ID 的记录／任务全空 · 记录删除'],
    },
  ] as const;
  const PHONE_RECAP = [
    ['1 CREATE · 0 B', '1 创建 · 0 B'],
    ['2 PARTIAL · 12 B', '2 部分结果 · 12 B'],
    ['3 CAP · FAILED', '3 上限失败'],
    ['4 ABORT FAILS', '4 abort 失败'],
    ['5 READER CLEANUP', '5 读者清理'],
    ['6 DUPLICATE', '6 同名被拒'],
    ['7 ABORT req-1 / STOP ALL', '7 abort req-1 / stop 全部'],
    ['8 ALL 4 EMPTY', '8 四类全空'],
  ] as const;
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const phaseMs = step === 7 ? 1800 : PHASE_MS;
    const ms = count * phaseMs + REST_MS;
    let raf = 0, t0 = 0;
    const tick = (now: number) => {
      if (!t0 || now - t0 >= ms) { t0 = now; nextLap(ms); }
      phase = Math.min(count - 1, Math.floor((now - t0) / phaseMs));
      raf = requestAnimationFrame(tick);
    };
    phase = 0;
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} style:--reader-tag={desktopFont(10)} style:--reader-rowlabel={desktopFont(11)} style:--reader-footnote={desktopFont(10.5)}>
      {#if step === 0}
        <text x={phone ? 15 : 20} y={phone ? 20 : 26} class="rowlabel">{t('GENERATION FINISHED. DELIVERY DID NOT.', '生成结束了，交付还没结束。')}</text>
        <text x={phone ? 15 : 20} y={phone ? 44 : 52} class="tag">{t('delivery backlog = audio made, but not taken by the reader', '交付积压 = 已生成、读者还没取走的声音')}</text>
        {#if !phone}<text x="20" y="76" class="tag">{t('blue = waiting audio · grey = audio already read', '蓝 = 等待取走的声音 · 灰 = 已经读取的声音')}</text>{/if}
        {#if !phone}
          <rect x="20" y="128" width="100" height="96" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="151" class="tag strong">{t('GENERATOR', '生成器')}</text>
          <text x="30" y="177" class="tag">10 s {t('made', '已生成')}</text>
          <text x="30" y="201" class="tag">{t('generation done', '生成结束')}</text>
          <text x="130" y="180" text-anchor="middle" class="result">→</text>
          <g data-api-process>
          <rect x="142" y="100" width="308" height="136" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="154" y="122" class="tag strong">{t('API PROCESS', 'API 进程')}</text>
          <g data-card>
          <rect x="154" y="140" width="126" height="72" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" data-coordinator-queue />
          <text x="162" y="154" class="tag strong">{t('COORDINATOR', 'coordinator')}</text>
          <text x="162" y="172" class="tag strong">{t('QUEUE', '队列')}</text>
          <text x="162" y="190" class="tag">{t(`${phase >= 1 ? 6 : 10} s · counted`, `${phase >= 1 ? 6 : 10} 秒 · 计入`)}</text>
          <text x="162" y="208" class="tag">{t('waiting audio', '等待声音')}</text>
          </g>
          <text x="288" y="180" text-anchor="middle" class="result">→</text>
          <g data-card>
          <rect x="296" y="140" width="142" height="72" rx="8" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} data-delivery-read />
          <text x="303" y="154" class="mono">Coordinator</text>
          <text x="303" y="172" class="mono">stream()</text>
          <text x="303" y="190" class="mono">queue.get()</text>
          <text x="303" y="208" class="tag">{t('take next message', '取下一条消息')}</text>
          </g>
          </g>
          <text x="456" y="180" text-anchor="middle" class="result">→</text>
          <rect x="468" y="128" width="104" height="96" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="478" y="151" class="tag strong">{t('HTTP RUNTIME', 'HTTP 运行时')}</text>
          <text x="478" y="177" class="tag">socket</text>
          <text x="478" y="201" class="tag">{t('not counted', '不计入')}</text>
          <text x="580" y="180" text-anchor="middle" class="result">→</text>
          <rect x="592" y="128" width="108" height="96" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="602" y="151" class="tag strong">{t('CLIENT', '客户端')}</text>
          <text x="602" y="177" class="tag">{t(`${phase >= 1 ? 4 : 0} s taken`, `${phase >= 1 ? 4 : 0} 秒已取走`)}</text>
          <text x="602" y="201" class="tag">{t('audio receiver', '声音接收者')}</text>
          <text x={W / 2} y="256" text-anchor="middle" class="mono">Coordinator.stream(): queue.get() · {t('delivery is not playback · HTTP/socket not counted', '交付不等于播放 · HTTP/socket 不计入')}</text>
        {:else}
          <rect x="15" y="58" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" data-legend-waiting />
          <text x="28" y="66" class="tag">{t('waiting', '等待')}</text>
          <rect x="82" y="58" width="8" height="8" rx="2" fill="var(--bg)" stroke="var(--faint)" data-legend-read />
          <text x="95" y="66" class="tag">{t('read', '已读')}</text>
          <text x="285" y="66" text-anchor="end" class="tag strong">{t('GENERATOR', '生成器')} · 10 s · {t('finished', '已结束')}</text>
          <g data-api-process>
          <rect x="15" y="80" width="270" height="62" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="92" class="tag strong">{t('API PROCESS', 'API 进程')}</text>
          <g data-card>
          <rect x="23" y="98" width="254" height="18" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" data-coordinator-queue />
          <text x="30" y="111" class="tag strong">{t('COORDINATOR QUEUE', 'coordinator 队列')} · {t(`${phase >= 1 ? 6 : 10} s counted`, `${phase >= 1 ? 6 : 10} 秒 · 计入`)}</text>
          </g>
          <g data-card>
          <rect x="23" y="120" width="254" height="18" rx="5" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} data-delivery-read />
          <text x="30" y="133" class="mono">Coordinator.stream(): queue.get()</text>
          </g>
          </g>
          <text x={W / 2} y="158" text-anchor="middle" class="tag">↓ {t('HTTP/socket · mono 16-bit · not counted', 'HTTP/socket · mono 16-bit · 不计入')}</text>
          <text x={W / 2} y="176" text-anchor="middle" class="tag">↓ {t('CLIENT', '客户端')} · {t(`${phase >= 1 ? 4 : 0} s taken · delivery is not playback`, `${phase >= 1 ? 4 : 0} 秒已取走 · 交付不等于播放`)}</text>
        {/if}
        {@const barY = phone ? 192 : 292}
        {@const barX = phone ? 15 : 120}
        {@const unitW = phone ? 24 : 48}
        {@const readW = phase >= 1 ? DELIVERY_READ_SECONDS * unitW : 0}
        {@const queueW = (DELIVERY_GENERATED_SECONDS - (phase >= 1 ? DELIVERY_READ_SECONDS : 0)) * unitW}
        {#if !phone}<text x={barX} y={barY - 18} class="tag strong">{t('THE SAME 10 SECONDS OF AUDIO', '同一段 10 秒声音')}</text>{/if}
        <rect x={barX} y={barY} width={readW} height={phone ? 24 : 58} rx="7" fill="var(--bg)" stroke="var(--faint)" style="transition: width 700ms" />
        <rect x={barX + readW} y={barY} width={queueW} height={phone ? 24 : 58} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: x 700ms, width 700ms" />
        <g style:opacity={phase >= 2 ? 1 : 0} style="transition: opacity 250ms">
          <text x={barX + DELIVERY_READ_SECONDS * unitW / 2} y={barY + (phone ? 15 : 35)} text-anchor="middle" class="tag">{DELIVERY_READ_SECONDS} s {t('read', '已读')}</text>
          <text x={barX + DELIVERY_READ_SECONDS * unitW + DELIVERY_QUEUED_SECONDS * unitW / 2} y={barY + (phone ? 15 : 35)} text-anchor="middle" class="tag strong">{DELIVERY_QUEUED_SECONDS} s {t('waiting', '等待')}</text>
        </g>
        <g style:opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
          {#if phone}
            <text x={W / 2} y={barY + 34} text-anchor="middle" class="formula">{DELIVERY_GENERATED_SECONDS} − {DELIVERY_READ_SECONDS} = {DELIVERY_QUEUED_SECONDS} s {t('still queued', '仍在排队')}</text>
            <text x={W / 2} y={barY + 52} text-anchor="middle" class="tag">24 kHz float32: {bytes(DELIVERY_AUDIO_SAMPLE_RATE)} × {DELIVERY_AUDIO_BYTES_PER_SAMPLE} B × {DELIVERY_QUEUED_SECONDS} s = {bytes(DELIVERY_QUEUED_BYTES)} B</text>
          {:else}
            <text x={W / 2} y={barY + 100} text-anchor="middle" class="formula">{DELIVERY_GENERATED_SECONDS} − {DELIVERY_READ_SECONDS} = {DELIVERY_QUEUED_SECONDS} s {t('still queued', '仍在排队')}</text>
            <text x={W / 2} y={barY + 124} text-anchor="middle" class="tag">{t('coordinator queue: internal 24 kHz float32 · HTTP output: mono 16-bit', 'coordinator 队列：internal 24 kHz float32 · HTTP 输出：mono 16-bit')}</text>
            <text x={W / 2} y={barY + 153} text-anchor="middle" class="formula">{bytes(DELIVERY_AUDIO_SAMPLE_RATE)} samples/s × {DELIVERY_AUDIO_BYTES_PER_SAMPLE} B/sample × {DELIVERY_QUEUED_SECONDS} s = {bytes(DELIVERY_QUEUED_BYTES)} B</text>
          {/if}
        </g>
        <text x={W / 2} y={barY + (phone ? 68 : 214)} text-anchor="middle" class="rowlabel">{t(phone ? 'Socket full → queue grows. What stops it?' : 'Socket full → this queue grows. What stops it?', 'socket 填满后，积压继续增长。怎样阻止它？')}</text>
        {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Socket buffer = bytes already given to the OS or HTTP runtime, outside this ledger.', 'socket 缓冲是交给操作系统或 HTTP runtime 的字节，不计入。')}</text>{/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed · socket excluded · Ch. 8 Step 3' : 'Constructed example · playback timing: Ch. 8 Step 3.', '构造算例 · socket 不计入 · 第 8 章第 3 步')}</text>
      {:else if step === 1}
        {@const countedA = phase >= 1 ? DELIVERY_PAYLOAD_AUDIO_BYTES : 0}
        {@const countedB = phase >= 2 ? DELIVERY_OTHER_BINARY_BYTES : 0}
        {#if !phone}
          <text x="20" y="26" class="rowlabel">{t('ONE API PROCESS, ONE SHARED BYTE CAP', '一个 API 进程，一个共享字节上限')}</text>
          <text x="20" y="52" class="tag">{t('cap = the most binary data queued by all streams', '上限 = 所有流合计最多能保留的二进制数据')}</text>
          <text x="20" y="76" class="tag">{t('blue = counted binary data · grey = not counted', '蓝 = 计入的二进制数据 · 灰 = 不计入')}</text>
          <text x="20" y="100" class="mono">COUNT = every top-level bytes value · key name irrelevant · nested values excluded</text>
          <rect x="70" y="112" width="580" height="226" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="138" text-anchor="middle" class="mono">stream_delivery.max_total_backlog_bytes</text>
          <text x={W / 2} y="168" text-anchor="middle" class="result">1 GiB = {bytes(DELIVERY_DEFAULT_CAP_BYTES)} B</text>
          <text x={W / 2} y="194" text-anchor="middle" class="tag">{t('per API process', '每个 API 进程')} · none = {t('cap off', '关闭上限')}</text>
          <text x={W / 2} y="220" text-anchor="middle" class="tag">{bytes(DELIVERY_AUDIO_BYTES_PER_SECOND)} B/s = {bytes(DELIVERY_AUDIO_SAMPLE_RATE)} samples/s × {DELIVERY_AUDIO_BYTES_PER_SAMPLE} B/sample</text>
          <text x={W / 2} y="246" text-anchor="middle" class="tag">{bytes(DELIVERY_DEFAULT_CAP_BYTES)} B ÷ {bytes(DELIVERY_AUDIO_BYTES_PER_SECOND)} B/s ÷ 3,600 s/h ≈ {DELIVERY_DEFAULT_CAP_HOURS.toFixed(1)} h</text>
          <text x={W / 2} y="272" text-anchor="middle" class="tag">{t('aggregate unread internal audio · not a request deadline', '合计未读内部声音 · 不是请求截止时间')}</text>
          <text x={W / 2} y="298" text-anchor="middle" class="tag">1 {t('unread stream', '路未读流')} ≈ {DELIVERY_DEFAULT_CAP_HOURS.toFixed(1)} h · N {t('equal streams', '路相等流')} ≈ {DELIVERY_DEFAULT_CAP_HOURS.toFixed(1)}/N h {t('each', '每路')}</text>
          <text x={W / 2} y="324" text-anchor="middle" class="tag">{t('internal 24 kHz float32 · HTTP output: mono 16-bit', 'internal 24 kHz float32 · HTTP 输出：mono 16-bit')}</text>
        {/if}
        {#if phone}
          <text x={W / 2} y="12" text-anchor="middle" class="mono">stream_delivery.max_total_backlog_bytes</text>
          <text x={W / 2} y="28" text-anchor="middle" class="tag strong">1 GiB · {t('per API process', '每个 API 进程')} · none = {t('cap off', '关闭上限')}</text>
          <rect x="15" y="34" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" data-legend-counted />
          <text x="28" y="42" class="tag">{t('counted', '计入')}</text>
          <rect x="86" y="34" width="8" height="8" rx="2" fill="var(--bg)" stroke="var(--faint)" data-legend-excluded />
          <text x="99" y="42" class="tag">{t('not counted', '不计入')}</text>
          <text x="15" y="60" class="tag">COUNT = top-level bytes · any key · nested excluded</text>
          <rect x="15" y="70" width="270" height="80" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="84" text-anchor="middle" class="tag">{bytes(DELIVERY_AUDIO_BYTES_PER_SECOND)} B/s = {bytes(DELIVERY_AUDIO_SAMPLE_RATE)} samples/s × {DELIVERY_AUDIO_BYTES_PER_SAMPLE} B/sample</text>
          <text x={W / 2} y="100" text-anchor="middle" class="tag">{bytes(DELIVERY_DEFAULT_CAP_BYTES)} B ÷ {bytes(DELIVERY_AUDIO_BYTES_PER_SECOND)} B/s ÷ 3,600 s/h ≈ {DELIVERY_DEFAULT_CAP_HOURS.toFixed(1)} h</text>
          <text x={W / 2} y="116" text-anchor="middle" class="tag">{t('aggregate unread internal audio · not a request deadline', '合计未读内部声音 · 不是请求截止时间')}</text>
          <text x={W / 2} y="132" text-anchor="middle" class="tag">1 {t('unread stream', '路未读流')} ≈ {DELIVERY_DEFAULT_CAP_HOURS.toFixed(1)} h · N {t('equal streams', '路相等流')} ≈ {DELIVERY_DEFAULT_CAP_HOURS.toFixed(1)}/N h {t('each', '每路')}</text>
          <text x={W / 2} y="146" text-anchor="middle" class="tag">{t('internal float32 · HTTP: mono 16-bit · socket excluded', 'internal float32 · HTTP：mono 16-bit · socket 不计入')}</text>
          <g data-card>
            <rect x="15" y="154" width="270" height="48" rx="8" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="24" y="166" class="tag" opacity={phase >= 1 ? 1 : 0.3}>A · audio_waveform: {DELIVERY_PAYLOAD_AUDIO_BYTES} B → COUNT {countedA} B</text>
            <text x="24" y="182" class="tag" fill="var(--muted)">text: {DELIVERY_PAYLOAD_TEXT_CHARS} {t('characters', '个字符')} → 0 B</text>
            <text x="24" y="198" class="tag" fill="var(--muted)">nested.audio_waveform: {DELIVERY_PAYLOAD_AUDIO_BYTES} B → 0 B</text>
          </g>
          <g data-card>
            <rect x="15" y="206" width="270" height="20" rx="6" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="24" y="220" class="tag" opacity={phase >= 2 ? 1 : 0.3}>B · other_binary: {DELIVERY_OTHER_BINARY_BYTES} B → COUNT {countedB} B</text>
          </g>
          <g data-card>
            <rect x="15" y="230" width="270" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase >= 3 ? 3 : 1} />
            <text x={W / 2} y="246" text-anchor="middle" class="tag strong">{countedA} + 0 + 0 + {countedB} = {countedA + countedB} B · {t('constructed', '构造')}</text>
          </g>
          <text x={W / 2} y="266" text-anchor="middle" class="rowlabel">{t('Over the cap, which stream fails?', '超过上限后，哪一路流失败？')}</text>
        {:else}
          <g data-card>
            <rect x="40" y="354" width="300" height="150" rx="11" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="56" y="378" class="tag strong">STREAM A</text>
            <rect x="56" y="390" width="268" height="34" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 1 ? 1 : 0.2} style="transition: opacity 400ms" />
            <text x="66" y="412" class="tag">audio_waveform: {DELIVERY_PAYLOAD_AUDIO_BYTES} B → COUNT {countedA} B</text>
            <text x="56" y="448" class="tag" fill="var(--muted)">text: {DELIVERY_PAYLOAD_TEXT_CHARS} characters → 0 B</text>
            <text x="56" y="478" class="tag" fill="var(--muted)">nested.audio_waveform: {DELIVERY_PAYLOAD_AUDIO_BYTES} B → 0 B</text>
          </g>
          <g data-card>
            <rect x="380" y="354" width="300" height="150" rx="11" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="396" y="378" class="tag strong">STREAM B</text>
            <rect x="396" y="390" width="268" height="34" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 2 ? 1 : 0.2} style="transition: opacity 400ms" />
            <text x="406" y="412" class="tag">other_binary: {DELIVERY_OTHER_BINARY_BYTES} B → COUNT {countedB} B</text>
            <text x="396" y="448" class="tag">{t('The key need not name audio.', '键名不必是声音。')}</text>
            <text x="396" y="478" class="tag">{t('Its top-level bytes still count.', '顶层 bytes 仍然计入。')}</text>
          </g>
          <g data-card>
            <rect x="170" y="520" width="380" height="72" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase >= 3 ? 3 : 1} style="transition: stroke-width 300ms" />
            <text x={W / 2} y="549" text-anchor="middle" class="tag strong">{t('SHARED MESSAGE-BYTE TOTAL', '共享消息字节总量')}</text>
            <text x={W / 2} y="577" text-anchor="middle" class="result">{countedA} + 0 + 0 + {countedB} = {countedA + countedB} B</text>
          </g>
          <text x={W / 2} y="620" text-anchor="middle" class="tag">{t('Socket buffer = bytes already given to the OS or HTTP runtime, outside this ledger.', 'socket 缓冲是交给操作系统或 HTTP runtime 的字节，不计入。')}</text>
          <text x={W / 2} y="656" text-anchor="middle" class="rowlabel">{t('Over the cap, which stream fails?', '超过上限后，哪一路流失败？')}</text>
        {/if}
        {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed payloads. Another API process has its own cap.', '构造的消息内容。另一个 API 进程有自己的上限。')}</text>{/if}
      {:else if step === 2}
        <text x={phone ? 15 : 20} y={phone ? 20 : 26} class="rowlabel">{t('READING RESETS THE IDLE CLOCK', '读取会把空闲钟归零')}</text>
        <text x={phone ? 15 : 20} y={phone ? 44 : 52} class="tag">{t(phone ? 'chunk = one newly arrived message' : 'reader idle time = now − the last queue read', phone ? 'chunk = 一条新到的消息' : '读取空闲时间 = 现在 − 上次从队列读取的时刻')}</text>
        {#if !phone}<text x="20" y="76" class="tag">{t('blue = queued audio · chunk = one newly arrived message · its top-level bytes join the queue', '蓝 = 排队声音 · chunk = 一条新到的消息 · 其顶层 bytes 加入队列')}</text>{/if}
        {#if phone}
          <rect x="15" y="50" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" data-legend-waiting />
          <text x="28" y="58" class="tag">{t(`old-1 = old-2 = ${DELIVERY_CLOCK_CHUNK_BYTES} B · queued audio`, `old-1 = old-2 = ${DELIVERY_CLOCK_CHUNK_BYTES} B · 排队声音`)}</text>
        {/if}
        <rect x={phone ? 15 : 20} y={phone ? 64 : 100} width={phone ? 270 : 680} height={phone ? 72 : 72} rx="9" fill="var(--bg)" stroke="var(--line)" />
        {#if phone}
          <text x={W / 2} y="76" text-anchor="middle" class="tag">{t('generator → coordinator queue (API process · counted)', '生成器 → coordinator 队列（API 进程内 · 计入）')}</text>
          <text x={W / 2} y="94" text-anchor="middle" class="mono" data-queue-get text-decoration={phase >= 1 ? 'underline' : 'none'} font-weight={phase >= 1 ? 700 : 400}>Coordinator.stream(): queue.get()</text>
          <text x={W / 2} y="112" text-anchor="middle" class="tag">{t('→ HTTP/socket (not counted) → client', '→ HTTP/socket（不计入） → 客户端')}</text>
          <text x={W / 2} y="130" text-anchor="middle" class="formula">idle = now − last read = {DELIVERY_CLOCK_NOW_SECONDS} − {DELIVERY_CLOCK_LAST_READ_SECONDS} = {DELIVERY_CLOCK_IDLE_SECONDS} s</text>
        {:else}
          <text x={W / 2} y="116" text-anchor="middle" class="tag">{t('generator → coordinator queue (inside API process · counted)', '生成器 → coordinator 队列（API 进程内 · 计入）')}</text>
          <text x={W / 2} y="136" text-anchor="middle" class="tag" data-queue-get text-decoration={phase >= 1 ? 'underline' : 'none'} font-weight={phase >= 1 ? 700 : 400}>{t('Coordinator.stream(): queue.get() → HTTP/socket (not counted) → client', 'Coordinator.stream(): queue.get() → HTTP/socket（不计入） → 客户端')}</text>
          <text x={W / 2} y="162" text-anchor="middle" class="formula">start: old-1 = old-2 = {DELIVERY_CLOCK_CHUNK_BYTES} B · idle = now − last read = {DELIVERY_CLOCK_NOW_SECONDS} − {DELIVERY_CLOCK_LAST_READ_SECONDS} = {DELIVERY_CLOCK_IDLE_SECONDS} s</text>
          <text x={W / 2} y="184" text-anchor="middle" class="tag">{t('delivery is not playback', '交付不等于播放')}</text>
        {/if}
        {#each phone ? [
          { x: 15, y: 146, h: 52, title: `queue.get(): old-1 · ${DELIVERY_CLOCK_CHUNK_BYTES} B`, titleZh: `queue.get(): old-1 · ${DELIVERY_CLOCK_CHUNK_BYTES} B`, afterIds: 'old-2 still queued', afterIdsZh: 'old-2 仍在队列', queue: DELIVERY_CLOCK_AFTER_READ_BYTES, last: DELIVERY_CLOCK_NOW_SECONDS, idle: 0, read: true },
          { x: 15, y: 204, h: 52, title: `new chunk: new-3 · top-level bytes +${DELIVERY_CLOCK_CHUNK_BYTES} B`, titleZh: `新 chunk：new-3 · 顶层 bytes +${DELIVERY_CLOCK_CHUNK_BYTES} B`, afterIds: 'old-1 + old-2 still queued', afterIdsZh: 'old-1 + old-2 仍在队列', queue: DELIVERY_CLOCK_AFTER_PRODUCE_BYTES, last: DELIVERY_CLOCK_LAST_READ_SECONDS, idle: DELIVERY_CLOCK_IDLE_SECONDS, read: false },
        ] : [
          { x: 40, y: 200, h: 290, title: `queue.get(): old-1 · ${DELIVERY_CLOCK_CHUNK_BYTES} B`, titleZh: `queue.get(): old-1 · ${DELIVERY_CLOCK_CHUNK_BYTES} B`, afterIds: 'old-2 still queued', afterIdsZh: 'old-2 仍在队列', queue: DELIVERY_CLOCK_AFTER_READ_BYTES, last: DELIVERY_CLOCK_NOW_SECONDS, idle: 0, read: true },
          { x: 380, y: 200, h: 290, title: `new chunk: new-3 · top-level bytes +${DELIVERY_CLOCK_CHUNK_BYTES} B`, titleZh: `新 chunk：new-3 · 顶层 bytes +${DELIVERY_CLOCK_CHUNK_BYTES} B`, afterIds: 'old-1 + old-2 still queued', afterIdsZh: 'old-1 + old-2 仍在队列', queue: DELIVERY_CLOCK_AFTER_PRODUCE_BYTES, last: DELIVERY_CLOCK_LAST_READ_SECONDS, idle: DELIVERY_CLOCK_IDLE_SECONDS, read: false },
        ] as panel}
          {@const changed = panel.read ? phase >= 1 : phase >= 3}
          {@const current = (panel.read && phase === 1) || (!panel.read && phase === 3)}
          <g data-card>
          <rect x={panel.x} y={panel.y} width={phone ? 270 : 300} height={panel.h} rx="11" fill="var(--bg)" stroke={current || (panel.read && phase >= 1) ? 'var(--fg)' : 'var(--line)'} stroke-width={current || (panel.read && phase >= 1) ? 2 : 1} style="transition: stroke-width 250ms" data-delivery-read={panel.read} />
          <text x={panel.x + 16} y={panel.y + (phone ? 14 : 30)} class="tag strong">{t(panel.title, panel.titleZh)}</text>
          <rect x={panel.x + 16} y={panel.y + (phone ? 22 : 52)} width={phone ? 238 : 268} height={phone ? 18 : 58} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" opacity={changed ? 1 : 0.45} style="transition: opacity 400ms" />
          <text x={panel.x + 30} y={panel.y + (phone ? 35 : 88)} class={phone ? 'tag strong' : 'result'}>{DELIVERY_CLOCK_BEFORE_BYTES} B → {changed ? panel.queue : DELIVERY_CLOCK_BEFORE_BYTES} B{phone ? ` · ${changed ? t(panel.afterIds, panel.afterIdsZh) : 'old-1 + old-2'}` : ''}</text>
          {#if !phone}<text x={panel.x + 20} y={panel.y + 145} class="tag">now = {DELIVERY_CLOCK_NOW_SECONDS} s</text>{/if}
          <text x={panel.x + 20} y={panel.y + (phone ? 47 : 174)} class="tag">last read = {changed ? panel.last : DELIVERY_CLOCK_LAST_READ_SECONDS} s{phone ? ` · idle = ${changed ? panel.idle : DELIVERY_CLOCK_IDLE_SECONDS} s` : ''}</text>
          {#if !phone}<text x={panel.x + 20} y={panel.y + 212} class="result">idle = {changed ? panel.idle : DELIVERY_CLOCK_IDLE_SECONDS} s</text>{/if}
          {#if !phone}
            <text x={panel.x + 20} y={panel.y + 242} class="tag">{changed ? t(panel.afterIds, panel.afterIdsZh) : t('old-1 + old-2 queued', 'old-1 + old-2 在队列')}</text>
            <text x={panel.x + 20} y={panel.y + 274} class="tag strong" opacity={changed ? 1 : 0.2} style="transition: opacity 300ms">{panel.read ? t('READ resets the clock', '读取让时钟归零') : t('NEW CHUNK does not reset it', '新 chunk 不让时钟归零')}</text>
          {/if}
          </g>
        {/each}
        <text x={W / 2} y={phone ? 266 : 550} text-anchor="middle" class="rowlabel">{t('Which stream has the longest idle time?', '哪一路流最久没读取？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'delivery is not playback · constructed times' : 'Constructed times. This clock does not observe playback.', '交付不等于播放 · 构造时刻')}</text>
      {:else if step === 3}
        {@const beforeY = phone ? 70 : 112}
        {@const streamY = beforeY + (phone ? 42 : 68)}
        {@const triggerY = phone ? 70 : 320}
        {@const outcomeY = phone ? 70 : 412}
        {@const cardY = outcomeY + (phone ? 36 : 51)}
        {@const formulaY = outcomeY + (phone ? 88 : 147)}
        {@const noteY = outcomeY + (phone ? 104 : 181)}
        <text x={phone ? 15 : 20} y={phone ? 12 : 26} class="rowlabel">{t('THE LONGEST-IDLE STREAM FAILS FIRST', '最久没读取的流先失败')}</text>
        <text x={phone ? 15 : 20} y={phone ? 28 : 52} class="tag">{phone ? t('trigger = stream crossing cap · cap = 12 B', '触发者 = 新增后超限的流 · 上限 12 B') : t('trigger = stream whose new bytes cross the cap · fail = end a stream with an error · cap = 12 B', '触发者 = 新增字节后让总量超限的流 · 失败 = 用错误结束一路流 · 上限 = 12 B')}</text>
        <text x={phone ? 15 : 20} y={phone ? 44 : 76} class="tag">{phone ? t('unread bytes · longest wait fails · trigger can fail too', '有未读字节 · 等待最久先失败 · 触发者也会失败') : t('RULE · only streams with unread bytes · the longest-waiting reader fails · the trigger can fail too', '规则 · 只看还有未读字节的流 · 读者等待最久的先失败 · 触发者也可能失败')}</text>
        <text x={phone ? 15 : 20} y={phone ? 60 : 96} class="tag">{phone ? t('fail = stream error · blue kept · orange failed', '失败 = 错误结束 · 蓝 = 保留 · 橙 = 失败流') : t('blue = kept · orange = stream chosen to fail; its bytes leave the total', '蓝 = 保留 · 橙 = 选中失败的流；它的字节从总量减去')}</text>
        <g opacity={phone ? (phase === 0 ? 1 : 0) : 1} visibility={phone && phase !== 0 ? 'hidden' : 'visible'} style="transition: opacity 400ms" data-card>
          <rect x={phone ? 15 : 20} y={beforeY} width={phone ? 270 : 680} height={phone ? 84 : 190} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y={beforeY + (phone ? 12 : 21)} text-anchor="middle" class="tag strong">{t('BEFORE · total fits', '之前 · 总量不超上限')}</text>
          <text x={W / 2} y={beforeY + (phone ? 32 : 46)} text-anchor="middle" class="formula">{DELIVERY_IDLE_CASE_STREAMS[0].bytes} + {DELIVERY_IDLE_CASE_STREAMS[1].bytes} = {DELIVERY_IDLE_BEFORE_BYTES} B ≤ {DELIVERY_TEST_CAP_BYTES} B</text>
          {#each DELIVERY_IDLE_CASE_STREAMS as stream, i}
            {@const x = phone ? 27 + i * 132 : 40 + i * 340}
            <rect {x} y={streamY} width={phone ? 120 : 300} height={phone ? 40 : 88} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 12} y={streamY + (phone ? 10 : 25)} class="mono">{stream.id}</text>
            <text x={x + 12} y={streamY + (phone ? 23 : 52)} class="tag strong">{stream.bytes} B · idle {stream.idleSeconds} s</text>
            <text x={x + 12} y={streamY + (phone ? 35 : 75)} class="tag">{i === 0 ? t('longest idle time', '最久没读取') : t('larger backlog', '积压更大')}</text>
          {/each}
        </g>
        <g opacity={(phone ? phase === 1 : phase >= 1) ? 1 : 0} visibility={(phone ? phase === 1 : phase >= 1) ? 'visible' : 'hidden'} style="transition: opacity 400ms" data-card>
          <rect x={phone ? 15 : 170} y={triggerY} width={phone ? 270 : 380} height={phone ? 84 : 76} rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={W / 2} y={triggerY + (phone ? 12 : 27)} text-anchor="middle" class="tag strong">TRIGGER · req-behind + {DELIVERY_IDLE_TRIGGER_BYTES} B</text>
          <text x={W / 2} y={triggerY + (phone ? 34 : 53)} text-anchor="middle" class="result">{DELIVERY_IDLE_BEFORE_BYTES} + {DELIVERY_IDLE_TRIGGER_BYTES} = {DELIVERY_IDLE_OVER_BYTES} B &gt; {DELIVERY_TEST_CAP_BYTES} B</text>
          <text x={W / 2} y={triggerY + (phone ? 58 : 71)} text-anchor="middle" class="tag">{phone ? t('new bytes crossed cap · not how coordinator chooses', '新增字节造成超限 · 触发身份不决定选谁') : t('new bytes crossed cap · not how the coordinator chooses', '新增字节让总量超限 · 触发身份不决定选谁')}</text>
        </g>
        <g opacity={phase === 2 ? 1 : 0} visibility={phase === 2 ? 'visible' : 'hidden'} style="transition: opacity 400ms" data-card>
          <rect x={phone ? 15 : 20} y={outcomeY} width={phone ? 270 : 680} height={phone ? 110 : 196} rx="11" fill="var(--bg)" stroke="var(--fg)" />
          <text x={W / 2} y={outcomeY + (phone ? 12 : 29)} text-anchor="middle" class="tag strong">{phone ? t('SELECT · unread bytes only', '选择 · 只看未读字节') : t('SELECT · only streams with unread bytes', '选择 · 只看还有未读字节的流')}</text>
          <rect x={phone ? 27 : 40} y={cardY} width={phone ? 120 : 300} height={phone ? 40 : 72} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 39 : 52} y={cardY + (phone ? 10 : 28)} class="mono">req-idle</text>
          <text x={phone ? 39 : 52} y={cardY + (phone ? 25 : 55)} class="tag strong">{phone ? t('100 s · LONGEST', '100 秒 · 最久') : t('idle 100 s · LONGEST WAIT → FAIL', '空闲 100 秒 · 等待最久 → 失败')}</text>
          <rect x={phone ? 159 : 380} y={cardY} width={phone ? 120 : 300} height={phone ? 40 : 72} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 171 : 392} y={cardY + (phone ? 10 : 28)} class="mono">req-behind</text>
          <text x={phone ? 171 : 392} y={cardY + (phone ? 25 : 55)} class="tag strong">{phone ? t('2 s · TRIGGER', '2 秒 · 触发者') : t('idle 2 s · trigger + larger · NOT SELECTED', '空闲 2 秒 · 触发＋更大 · 不选')}</text>
          <text x={W / 2} y={formulaY} text-anchor="middle" class="formula">{phone ? t('100 s > 2 s → longest wait=req-idle', '100 秒 > 2 秒 → 等待最久=req-idle') : t('idle 100 s > 2 s → longest wait=req-idle', '空闲 100 秒 > 2 秒 → 等待最久=req-idle')}</text>
          <text x={W / 2} y={noteY} text-anchor="middle" class="tag">{t('trigger and backlog size do not decide who fails', '触发身份和积压大小都不决定谁失败')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} visibility={phase >= 3 ? 'visible' : 'hidden'} style="transition: opacity 400ms" data-card>
          <rect x={phone ? 15 : 20} y={outcomeY} width={phone ? 270 : 680} height={phone ? 110 : 196} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y={outcomeY + (phone ? 12 : 29)} text-anchor="middle" class="tag strong">{phone ? t('AFTER · longest wait fails · trigger kept', '之后 · 等待最久者失败 · 触发者保留') : t('AFTER · longest-waiting req-idle FAILS · trigger req-behind KEPT', '之后 · 等待最久的 req-idle 失败 · 触发者 req-behind 保留')}</text>
          <rect x={phone ? 27 : 40} y={cardY} width={phone ? 120 : 300} height={phone ? 40 : 72} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 39 : 52} y={cardY + (phone ? 10 : 28)} class="mono">req-idle</text>
          <text x={phone ? 39 : 52} y={cardY + (phone ? 25 : 55)} class="tag strong">FAIL · −{DELIVERY_IDLE_CASE_STREAMS[0].bytes} B</text>
          <rect x={phone ? 159 : 380} y={cardY} width={phone ? 120 : 300} height={phone ? 40 : 72} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 171 : 392} y={cardY + (phone ? 10 : 28)} class="mono">req-behind</text>
          <text x={phone ? 171 : 392} y={cardY + (phone ? 25 : 55)} class="tag strong">{DELIVERY_IDLE_AFTER_BYTES} B · {t('KEPT', '保留')}</text>
          <text x={W / 2} y={formulaY} text-anchor="middle" class="formula">{DELIVERY_IDLE_OVER_BYTES} − {DELIVERY_IDLE_CASE_STREAMS[0].bytes} = {DELIVERY_IDLE_AFTER_BYTES} B ≤ {DELIVERY_TEST_CAP_BYTES} B</text>
          <text x={W / 2} y={noteY} text-anchor="middle" class="tag">{phone ? t(`${DELIVERY_IDLE_CASE_STREAMS[0].bytes} B · idle ${DELIVERY_IDLE_CASE_STREAMS[0].idleSeconds} s · ${DELIVERY_IDLE_CASE_STREAMS[1].bytes} B · idle ${DELIVERY_IDLE_CASE_STREAMS[1].idleSeconds} s`, `${DELIVERY_IDLE_CASE_STREAMS[0].bytes} B · idle ${DELIVERY_IDLE_CASE_STREAMS[0].idleSeconds} s · ${DELIVERY_IDLE_CASE_STREAMS[1].bytes} B · idle ${DELIVERY_IDLE_CASE_STREAMS[1].idleSeconds} s`) : t('req-behind stays because its queue read is fresher, not because it triggered', 'req-behind 因读取较新而保留，不是因为它是触发者')}</text>
        </g>
        {#if phone}
          <g opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
            <rect x="15" y="190" width="270" height="34" rx="7" fill="var(--bg)" stroke={phase === 1 ? 'var(--fg)' : 'var(--line)'} />
            <text x="24" y="202" class="tag strong">{t('BEFORE → TRIGGER · req-behind + 4 B', '之前 → TRIGGER · req-behind + 4 B')}</text>
            <text x="24" y="218" class="tag">{DELIVERY_IDLE_CASE_STREAMS[0].bytes} + {DELIVERY_IDLE_CASE_STREAMS[1].bytes} = {DELIVERY_IDLE_BEFORE_BYTES} B ≤ {DELIVERY_TEST_CAP_BYTES} B · {DELIVERY_IDLE_BEFORE_BYTES} + {DELIVERY_IDLE_TRIGGER_BYTES} = {DELIVERY_IDLE_OVER_BYTES} B &gt; {DELIVERY_TEST_CAP_BYTES} B</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
            <rect x="15" y="228" width="270" height="34" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x="24" y="240" class="tag strong">{t('3 SELECT longest wait = req-idle → 4 AFTER', '3 选择等待最久 req-idle → 4 之后')}</text>
            <text x="24" y="256" class="tag">{DELIVERY_IDLE_OVER_BYTES} − {DELIVERY_IDLE_CASE_STREAMS[0].bytes} = {DELIVERY_IDLE_AFTER_BYTES} B ≤ {DELIVERY_TEST_CAP_BYTES} B · {t('trigger kept', '触发者保留')}</text>
          </g>
        {/if}
        <text x={W / 2} y={phone ? 276 : 626} text-anchor="middle" class="rowlabel">{t('What if one failure is not enough?', '如果失败一路还不够呢？')}</text>
        {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Unit-test values; idle timestamps were adjusted.', '单元测试算例；空闲时间戳经过调整。')}</text>{/if}
      {:else if step === 4}
        <text x={phone ? 5 : 20} y={phone ? 18 : 26} class="rowlabel">{t('REPEAT UNTIL THE TOTAL FITS', '重复失败，直到总量合格')}</text>
        <text x={phone ? 5 : 20} y={phone ? 36 : 52} class="tag">{phone ? t('longest idle time · at least 1 B waiting', '最久没读 · 至少 1 B 等待') : t('same rule: longest idle time among streams with at least 1 B waiting', '每次规则相同：从至少 1 B 等待的流里选最久没读的')}</text>
        <text x={phone ? 5 : 20} y={phone ? 54 : 76} class="tag">{t('blue = kept · orange = failed stream bytes · cap = 12 B', '蓝 = 保留 · 橙 = 失败流的字节 · 上限 = 12 B')}</text>
        {#if phone}
          <text x={W / 2} y="68" text-anchor="middle" class="tag">{t('generator → coordinator queue (API process · counted)', '生成器 → coordinator 队列（API 进程内 · 计入）')}</text>
          <text x={W / 2} y="84" text-anchor="middle" class="mono">Coordinator.stream(): queue.get()</text>
          <text x={W / 2} y="100" text-anchor="middle" class="tag">{t('→ HTTP/socket (not counted) → client', '→ HTTP/socket（不计入） → 客户端')}</text>
          <text x={W / 2} y="116" text-anchor="middle" class="tag">{t('delivery is not playback', '交付不等于播放')}</text>
        {:else}
          <text x={W / 2} y="96" text-anchor="middle" class="tag">{t('generator → coordinator queue (inside API process · counted)', '生成器 → coordinator 队列（API 进程内 · 计入）')}</text>
          <text x={W / 2} y="116" text-anchor="middle" class="tag">{t('Coordinator.stream(): queue.get() → HTTP/socket (not counted) → client', 'Coordinator.stream(): queue.get() → HTTP/socket（不计入） → 客户端')}</text>
          <text x={W / 2} y="136" text-anchor="middle" class="tag">{t('delivery is not playback', '交付不等于播放')}</text>
        {/if}
        {#each phone ? [
          { x: 5, y: 124, h: 86, title: 'START · +6 B', titleZh: '开始 · +6 B', total: DELIVERY_REPEAT_OVER_BYTES, failed: -1 },
          { x: 105, y: 124, h: 86, title: '1 · FAIL oldest', titleZh: '1 · oldest 失败', total: DELIVERY_REPEAT_AFTER_FIRST_BYTES, failed: 0 },
          { x: 205, y: 124, h: 86, title: '2 · FAIL older', titleZh: '2 · older 失败', total: DELIVERY_REPEAT_AFTER_SECOND_BYTES, failed: 1 },
        ] : [
          { x: 20, y: 156, h: 326, title: 'START · fresh adds 6 B', titleZh: '开始 · fresh 新增 6 B', total: DELIVERY_REPEAT_OVER_BYTES, failed: -1 },
          { x: 255, y: 156, h: 326, title: '1 · fail req-oldest', titleZh: '第 1 次 · req-oldest 失败', total: DELIVERY_REPEAT_AFTER_FIRST_BYTES, failed: 0 },
          { x: 490, y: 156, h: 326, title: '2 · fail req-older', titleZh: '第 2 次 · req-older 失败', total: DELIVERY_REPEAT_AFTER_SECOND_BYTES, failed: 1 },
        ] as panel, panelIndex}
          <g opacity={panelIndex === 0 || phase >= panelIndex ? 1 : 0.1} style="transition: opacity 500ms" data-card>
          <rect x={panel.x} y={panel.y} width={phone ? 90 : 210} height={panel.h} rx={phone ? 7 : 11} fill="var(--bg)" stroke={phase === panelIndex ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === panelIndex ? 2 : 1} />
          <text x={panel.x + (phone ? 4 : 14)} y={panel.y + (phone ? 12 : 29)} class="tag strong">{t(panel.title, panel.titleZh)}</text>
          {#each DELIVERY_REPEAT_CASE_STREAMS as stream, i}
            {@const failed = panel.failed === i}
            {@const removed = panel.failed > i}
            {@const y = panel.y + (phone ? 20 : 52) + i * (phone ? 14 : 62)}
            <rect x={panel.x + (phone ? 4 : 12)} {y} width={phone ? 82 : 186} height={phone ? 12 : 50} rx="6" fill={failed || removed ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={failed || removed ? 'var(--gen)' : 'var(--accent)'} />
            <text x={panel.x + (phone ? 7 : 21)} y={y + (phone ? 9 : 22)} class="mono">{stream.id}</text>
            <text x={panel.x + (phone ? 82 : 174)} y={y + (phone ? 9 : 22)} text-anchor="end" class="tag strong">{failed || removed ? 0 : i === 2 ? stream.bytes + DELIVERY_REPEAT_TRIGGER_BYTES : stream.bytes} B</text>
            {#if !phone}
              <text x={panel.x + 21} y={y + 42} class="tag">{failed ? 'FAIL NOW' : removed ? 'FAILED' : `idle ${stream.idleSeconds} s`}</text>
            {/if}
          {/each}
          <text x={panel.x + (phone ? 4 : 14)} y={panel.y + (phone ? 80 : 264)} class="result">{phone ? '' : 'total = '}{panel.total} B {panel.total > DELIVERY_TEST_CAP_BYTES ? '>' : '≤'} {DELIVERY_TEST_CAP_BYTES} B</text>
          {#if !phone}
            <text x={panel.x + 14} y={panel.y + 310} class="tag strong">{panel.failed === -1 ? t('over: choose longest-idle', '超了：选最久没读的') : panel.total > DELIVERY_TEST_CAP_BYTES ? t('still over: repeat', '还超：再选一次') : t('fits: stop', '合格：停止')}</text>
          {/if}
          </g>
        {/each}
        <text x={W / 2} y={phone ? 220 : 536} text-anchor="middle" class={phone ? 'tag strong' : 'result'} opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{phone ? t(`total = ${DELIVERY_REPEAT_AFTER_SECOND_BYTES} B ≤ ${DELIVERY_TEST_CAP_BYTES} B · failed streams = ${DELIVERY_REPEAT_FAILED_COUNT}`, `total = ${DELIVERY_REPEAT_AFTER_SECOND_BYTES} B ≤ ${DELIVERY_TEST_CAP_BYTES} B · 失败流 = ${DELIVERY_REPEAT_FAILED_COUNT}`) : `${t('failed streams', '失败流')} = ${DELIVERY_REPEAT_FAILED_COUNT}`}</text>
        <text x={W / 2} y={phone ? 236 : 584} text-anchor="middle" class="rowlabel">{t('What does a failed stream stop doing?', '失败的流会停止哪些工作？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Unit-test values. Fresh holds 4 + 6 = 10 B in every panel.', '单元测试算例。三幅图里 fresh 都是 4 + 6 = 10 B。')}</text>
      {:else if step === 5}
        <text x={phone ? 15 : 20} y="26" class="rowlabel">{t('FAIL THE WHOLE STREAM, NOT ONE CHUNK', '结束整条流，不只丢一个 chunk')}</text>
        <text x={phone ? 15 : 20} y="52" class="tag">{t(phone ? `generator = stages making req-1 audio · cap = ${DELIVERY_FAILURE_CAP_BYTES} B` : `req-1 · generator = stages making its audio · cap = ${DELIVERY_FAILURE_CAP_BYTES} B`, phone ? `生成器 = 做 req-1 声音的 stages · 上限 ${DELIVERY_FAILURE_CAP_BYTES} B` : `req-1 · 生成器 = 为它产生声音的 stages · 上限 ${DELIVERY_FAILURE_CAP_BYTES} B`)}</text>
        <text x={phone ? 15 : 20} y="76" class="tag">{t('blue = queued audio · orange = stream failure', '蓝 = 排队声音 · 橙 = 整条流失败')}</text>
        {#if !phone}<text x="20" y="98" class="tag">{t('A missing middle piece breaks ordered sound.', '中间缺一段，完整声音就坏了。')}</text>{/if}
        {#each phone ? [
          { x: 15, y: 92, h: 114, title: 'GENERATION STILL RUNNING', titleZh: '生成仍在运行', running: true },
          { x: 15, y: 92, h: 114, title: 'GENERATION ALREADY FINISHED', titleZh: '生成已经结束', running: false },
        ] : [
          { x: 40, y: 116, h: 360, title: 'GENERATION STILL RUNNING', titleZh: '生成仍在运行', running: true },
          { x: 380, y: 116, h: 360, title: 'GENERATION ALREADY FINISHED', titleZh: '生成已经结束', running: false },
        ] as panel}
          {@const failed = panel.running ? phase >= 1 : phase >= 3}
          {@const reported = panel.running ? phase >= 2 : phase >= 4}
          <g data-card data-failure-panel={panel.running ? 'running' : 'finished'} data-failed={failed} data-reported={reported} opacity={phone ? (panel.running ? (phase < 3 ? 1 : 0) : (phase >= 3 ? 1 : 0)) : 1} style="transition: opacity 400ms">
            <rect x={panel.x} y={panel.y} width={phone ? 270 : 300} height={panel.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x={panel.x + (phone ? 12 : 16)} y={panel.y + (phone ? 16 : 30)} class="tag strong">{t(panel.title, panel.titleZh)}</text>
            <rect x={panel.x + (phone ? 12 : 16)} y={panel.y + (phone ? 26 : 52)} width={phone ? 246 : 268} height={phone ? 24 : 54} rx={phone ? 5 : 8} fill={failed ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={failed ? 'var(--gen)' : 'var(--accent)'} style="transition: fill 400ms, stroke 400ms" />
            <text x={panel.x + (phone ? 22 : 30)} y={panel.y + (phone ? 43 : 86)} class="result">{failed ? `${DELIVERY_CLOSE_CASE_BYTES} B → 0 B` : `${DELIVERY_CLOSE_CASE_BYTES} B ${t('queued audio', '排队声音')}`}</text>
            {#if !phone}<text x={panel.x + 150} y={panel.y + 132} text-anchor="middle" class="result">↓</text>{/if}
            <g opacity={failed ? 1 : 0.1} style="transition: opacity 400ms">
              <rect x={panel.x + (phone ? 12 : 16)} y={panel.y + (phone ? 54 : 150)} width={phone ? 246 : 268} height={phone ? 22 : 50} rx={phone ? 5 : 8} fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={panel.x + (phone ? 22 : 30)} y={panel.y + (phone ? 70 : 182)} class="tag strong">{DELIVERY_CLOSE_CASE_BYTES} B &gt; {DELIVERY_FAILURE_CAP_BYTES} B · {t('CAP FAILURE', '上限失败')}</text>
            </g>
            <g opacity={reported ? 1 : 0.1} style="transition: opacity 400ms">
              {#if panel.running}
                <text x={panel.x + (phone ? 12 : 20)} y={panel.y + (phone ? 88 : 212)} class="mono">{t('abort(req-1) → every stage', 'abort(req-1) → 所有 stage')}</text>
                <text x={panel.x + (phone ? 12 : 20)} y={panel.y + (phone ? 106 : 236)} class="tag">{t('unfinished stages stop future req-1 work', '未完成 stage 停止 req-1 的未来工作')}</text>
              {:else}
                <text x={panel.x + (phone ? 12 : 20)} y={panel.y + (phone ? 88 : 212)} class="tag strong">{t('No unfinished req-1 work to stop', '没有未完成的 req-1 工作可停止')}</text>
                <text x={panel.x + (phone ? 12 : 20)} y={panel.y + (phone ? 106 : 236)} class="tag">{t('finished stages make no more req-1 audio', '已完成 stage 不再产生 req-1 声音')}</text>
              {/if}
              {#if !phone}<text x={panel.x + 20} y={panel.y + 260} class="tag strong">{t('reader ← stream failure', '读者 ← 流失败')}</text>{/if}
            </g>
          </g>
        {/each}
        {#if phone}
          <g opacity={phase >= 3 ? 1 : 0} style="transition: opacity 400ms">
            <text x="15" y="216" class="mono">{t('RUNNING · abort(req-1) → every stage', '运行 · abort(req-1) → 所有 stage')}</text>
            <text x="15" y="234" class="tag">{t('unfinished stages stop future req-1 work', '未完成 stage 停止 req-1 的未来工作')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style="transition: opacity 400ms">
            <text x="15" y="252" class="tag strong">{t(`reader ← stream failure · ${phase >= 4 ? 'both panels' : 'running'}`, `读者 ← 流失败 · ${phase >= 4 ? '两幅图' : '运行中'}`)}</text>
          </g>
        {/if}
        <text x={W / 2} y={phone ? 266 : 536} text-anchor="middle" class="rowlabel">{t('What error does the reader receive?', '读者会收到什么错误？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Constructed req-1 + 12 B · running/finished test rule', '构造 req-1 + 12 B · 分支规则来自单元测试') : t('Constructed req-1 and 12 B · branch rule from the running/finished unit test.', '构造 req-1 和 12 B · 分支规则来自运行中／已完成单元测试。')}</text>
      {:else if step === 6}
        {#if !phone}
          <text x="20" y="26" class="rowlabel">{t('THE READER LEARNS THAT DELIVERY FAILED', '读者得知交付失败')}</text>
          <text x="20" y="52" class="tag">{t('event envelope = a named message wrapped around data', '事件外壳 = 包住数据、带有名字的消息')}</text>
          <text x="20" y="76" class="tag">{t('orange = failure output · all panels show the same cap failure', '橙 = 失败输出 · 各图都是同一个上限失败')}</text>
          <text x={W / 2} y="104" text-anchor="middle" class="tag strong">{t('request accepted → first audio ready → HTTP response starts · before start: JSON 503', '接受请求 → 首音就绪 → HTTP 响应开始 · 开始前：JSON 503')}</text>
          {#each [
            { x: 40, y: 126, h: 350, title: 'HTTP SSE · RESPONSE STARTED', titleZh: 'HTTP SSE · 响应已开始', raw: false },
            { x: 380, y: 126, h: 350, title: 'RAW AUDIO · RESPONSE STARTED', titleZh: 'raw 响应已开始', raw: true },
          ] as panel}
            <g data-card>
              <rect x={panel.x} y={panel.y} width="300" height={panel.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
              <text x={panel.x + 16} y={panel.y + 30} class="tag strong">{t(panel.title, panel.titleZh)}</text>
              {#if !panel.raw}
                <text x={panel.x + 16} y={panel.y + 60} class="tag">{t('HTTP response started · error beside audio', 'HTTP 响应已开始 · 在声音之外报告 error')}</text>
                <g data-sse-error opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 450ms">
                  <rect x={panel.x + 16} y={panel.y + 116} width="268" height="88" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
                  <text x={panel.x + 28} y={panel.y + 147} class="tag strong">error</text>
                  <text x={panel.x + 28} y={panel.y + 177} class="mono">The request queue is full.</text>
                </g>
                <text x={panel.x + 20} y={panel.y + 214} class="tag strong">{t('SSE ONLY', '仅 SSE')}</text>
                <g data-sse-fields opacity={phase >= 2 ? 1 : 0.08} style="transition: opacity 450ms">
                  <text x={panel.x + 20} y={panel.y + 240} class="mono">{t('partial_audio=true · audio sent', 'partial_audio=true · 声音已发')}</text>
                  <text x={panel.x + 20} y={panel.y + 264} class="mono">{t('action=discard · reader drops it', 'action=discard · 读者丢掉')}</text>
                </g>
              {:else}
                <text x={panel.x + 16} y={panel.y + 60} class="tag">{t('audio samples only', '只有声音样本')}</text>
                <text x={panel.x + 16} y={panel.y + 88} class="tag">{t('no event envelope for an error', '没有装错误的事件外壳')}</text>
                <g data-raw-end opacity={phase >= 5 ? 1 : 0.08} style="transition: opacity 450ms">
                  <rect x={panel.x + 16} y={panel.y + 116} width="268" height="88" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
                  <text x={panel.x + 28} y={panel.y + 147} class="tag strong">{t('RESPONSE STREAM ENDS EARLY', '响应流提前结束')}</text>
                  <text x={panel.x + 28} y={panel.y + 177} class="tag">{t('no general error envelope', '没有通用错误外壳')}</text>
                  <text x={panel.x + 20} y={panel.y + 240} class="tag">{t('The reader sees the response stream end.', '读者看到响应流提前结束。')}</text>
                </g>
              {/if}
            </g>
          {/each}
          <g data-card>
            <rect x="40" y="488" width="640" height="72" rx="11" fill={phase >= 3 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} style="transition: fill 450ms, stroke 450ms" />
            <text x="56" y="504" class="tag strong">{t('SPEECH WEBSOCKET · no partial_audio/action', '语音 WebSocket · 无 partial_audio/action')}</text>
            <g data-ws-error={phase >= 3 ? 'sent' : 'waiting'} opacity={phase >= 3 ? 1 : 0.5} style="transition: opacity 450ms">
              <text x="56" y="528" class="tag">{phase >= 3 ? 'error · The request queue is full.' : t('accepted → generation running', '已接受 → 正在生成')}</text>
            </g>
            <g data-ws-done opacity={phase >= 4 ? 1 : 0} style="transition: opacity 450ms">
              <text x="56" y="548" class="mono">{t('audio.done = completion · error=true', 'audio.done = 完成消息 · error=true')}</text>
            </g>
          </g>
          <text x={W / 2} y="574" text-anchor="middle" class="tag">{t('This cap does not reject a request when it arrives.', '这个上限不在请求到达时拒绝它。')}</text>
          <text x={W / 2} y="606" text-anchor="middle" class="rowlabel">{t('What remains until the reader closes?', '读者关闭以前，还留着什么？')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed failure; no live connection was measured.', '构造失败场景，未测量真实连接。')}</text>
        {:else}
          <text x="15" y="16" class="rowlabel">{t('FAILURE OUTPUT · event = named message', '失败输出 · event = 带名字的消息')}</text>
          <text x="15" y="36" class="tag">{t('orange = failure output · same cap failure', '橙 = 失败输出 · 同一上限失败')}</text>
          <text x="15" y="56" class="tag strong">{t('accepted → first audio → HTTP starts · JSON 503 before', '接受 → 首音 → HTTP 开始 · 之前 JSON 503')}</text>

          <g data-card>
            <rect x="15" y="66" width="270" height="112" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="27" y="82" class="tag strong">{t('HTTP SSE · RESPONSE STARTED', 'HTTP SSE · 响应已开始')}</text>
            <text x="27" y="96" class="tag">{t('HTTP response started · error beside audio', 'HTTP 响应已开始 · 在声音之外报告 error')}</text>
            <g data-sse-error opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 450ms">
              <rect x="27" y="104" width="246" height="24" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="35" y="120" class="mono">error · The request queue is full.</text>
            </g>
            <text x="27" y="140" class="tag strong">{t('SSE ONLY', '仅 SSE')}</text>
            <g data-sse-fields opacity={phase >= 2 ? 1 : 0.08} style="transition: opacity 450ms">
              <text x="27" y="154" class="mono">partial_audio=true · action=discard</text>
              <text x="27" y="168" class="tag">{t('audio sent · reader drops incomplete audio', '声音已发 · 读者丢掉不完整声音')}</text>
            </g>
          </g>

          <g data-card>
            <rect x="15" y="182" width="270" height="48" rx="10" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} style="transition: fill 450ms, stroke 450ms" />
            <text x="27" y="194" class="tag strong">{t('RAW AUDIO · RESPONSE STARTED', 'raw 响应已开始')}</text>
            <text x="27" y="208" class="tag">{t('audio samples only · no event envelope', '只有声音样本 · 没有事件外壳')}</text>
            <g data-raw-end opacity={phase >= 5 ? 1 : 0.08} style="transition: opacity 450ms">
              <text x="27" y="222" class="tag strong">{t('RESPONSE STREAM ENDS EARLY', '响应流提前结束')}</text>
            </g>
          </g>

          <g data-card>
            <rect x="15" y="234" width="270" height="44" rx="10" fill={phase >= 3 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} style="transition: fill 450ms, stroke 450ms" />
            <text x="27" y="246" class="tag strong">{t('SPEECH WEBSOCKET · no partial_audio/action', '语音 WebSocket · 无 partial_audio/action')}</text>
            <g data-ws-error={phase >= 3 ? 'sent' : 'waiting'} opacity={phase >= 3 ? 1 : 0.5} style="transition: opacity 450ms">
              <text x="27" y="258" class="tag">{phase >= 3 ? 'error · The request queue is full.' : t('accepted → generation running', '已接受 → 正在生成')}</text>
            </g>
            <g data-ws-done opacity={phase >= 4 ? 1 : 0} style="transition: opacity 450ms">
              <text x="27" y="272" class="mono">{t('audio.done = completion · error=true', 'audio.done = 完成消息 · error=true')}</text>
            </g>
          </g>
          <text x={W / 2} y={H - 4} text-anchor="middle" class="tag strong">{t('constructed · cap ≠ admission reject · next: what remains?', '构造场景 · 上限不是 admission 拒绝 · 下一步：还留什么？')}</text>
        {/if}
      {:else if step === 7}
        <text x={phone ? 15 : 20} y={phone ? 18 : 26} class="rowlabel">{t(phone ? 'req-1 · REQUEST RECORD LIFETIME' : 'ONE req-1, ONE ID, ONE LIFETIME', 'req-1 · 请求记录的时间线')}</text>
        {@const current = LIFECYCLE[phase]}
        {#if !phone}
          <text x="20" y="52" class="tag">{t('requests = work records · partial_results = saved output · delivered = reader-taken output ≠ playback', 'requests = 工作记录 · partial_results = 已产生的结果 · delivered = 读者已取输出 ≠ 播放')}</text>
          <text x="20" y="76" class="tag">{t('completion_futures = result-wait record · stream_queues = output queue map', 'completion_futures = 结果等待记录 · stream_queues = 输出队列映射')}</text>
          <g data-lifecycle-current data-record="req-1">
            <rect x="40" y="90" width="300" height="330" rx="11" fill="var(--bg)" stroke="var(--fg)" />
            <text x="56" y="120" class="tag strong">{t(current.title[0], current.title[1])}</text>
            {#each current.phone as line, j}
              <text x="56" y={156 + j * 36} class="tag">{t(line[0], line[1])}</text>
            {/each}
          </g>
          <rect x="380" y="90" width="300" height="370" rx="11" fill="var(--bg)" stroke="var(--line)" />
          {#each LIFECYCLE as card, i}
            <g data-card data-lifecycle={i} opacity={phase >= i ? 1 : 0} style="transition: opacity 300ms">
              <text x="392" y={i < 6 ? 116 + i * 39 : i === 6 ? 350 : 412} class="tag strong">{t(card.recap[0], card.recap[1])}</text>
              <text x="392" y={i < 6 ? 136 + i * 39 : i === 6 ? 370 : 432} class="tag">{t(card.detail[0], card.detail[1])}</text>
              {#if i === 6}<text x="392" y="390" class="tag">{t('no background release · ID true until done', '没有后台释放 · 完成前 ID true')}</text>{/if}
            </g>
          {/each}
          <text x={W / 2} y="558" text-anchor="middle" class="result">request_id_is_reserved("req-1") = {phase >= 7 ? 'false' : 'true'}</text>
        {:else}
          <text x="15" y="34" class="tag">completion_futures = {t('result-wait record', '结果等待记录')}</text>
          <text x="15" y="50" class="tag">stream_queues = {t('output queue map', '输出队列映射')}</text>
          {@const compact = 'compact' in current ? current.compact : current.phone}
          <g data-lifecycle-current data-record="req-1">
            <rect x="15" y="60" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="27" y="74" class="tag strong">{t(current.title[0], current.title[1])}</text>
            {#each compact as line, j}
              <text x="27" y={compact.length > 4 ? 86 + j * 12 : 90 + j * 19} class="tag">{t(line[0], line[1])}</text>
            {/each}
          </g>
          {#each PHONE_RECAP as recap, i}
            <g data-card data-lifecycle={i} opacity={phase >= i ? 1 : 0} style="transition: opacity 300ms">
              <text x={i % 2 === 0 ? 15 : 158} y={172 + Math.floor(i / 2) * 24} class="tag">{t(recap[0], recap[1])}</text>
            </g>
          {/each}
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="rowlabel">{phone ? t('NEXT · CLIENT URL → API A OR B?', '下一步 · 客户端网址 → API A 或 B？') : t('NEXT · PUBLIC URL = CLIENT ADDRESS → API A OR B: WHO TAKES IT?', '下一步 · 公开网址 = 客户端地址 → API A 或 B：谁接收？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed req-1 · no live connection.' : 'Constructed req-1 and first transport failure · no live connection.', '构造 req-1 · 未测量真实连接。')}</text>
      {/if}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 214 : 640} y={4} label={t('loops', '循环')} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh} deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  @media (min-width: 901px) {
    .canvas :global(.tag), .canvas :global(.mono) { font-size: var(--reader-tag); }
    .canvas :global(.rowlabel) { font-size: var(--reader-rowlabel); }
    .canvas :global(.footnote) { font-size: var(--reader-footnote); }
  }
</style>
