<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `r3 keeps the previous chapter's ${N.PARALLEL_TOOLS.calls[0].expression} and ${N.PARALLEL_TOOLS.calls[1].expression}. Its constructed serial wait is ${N.PARALLEL_TOOLS.serialMs} ms; ideal overlap is ${N.PARALLEL_TOOLS.overlappedMs} ms.`,
    captionZh: `r3 沿用第 21 章第 6 步的 ${N.PARALLEL_TOOLS.calls[0].expression} 和 ${N.PARALLEL_TOOLS.calls[1].expression}。构造的串行等待是 ${N.PARALLEL_TOOLS.serialMs} ms，理想并行是 ${N.PARALLEL_TOOLS.overlappedMs} ms。`,
    title: 'Two independent calls can share the wait', titleZh: '两个独立调用可以共享等待',
    mobileTitle: 'Constructed: 200 → 120 ms', mobileTitleZh: '构造例：串行 200 → 并行 120 ms',
    foot: 'Constructed ideal model · zero overhead · server latency, throughput and success: not measured.', footZh: '构造的理想模型 · 开销为 0 · 未测 server 延迟、吞吐或成功结果。',
    mobileFoot: 'Constructed ideal model · no server measurements.', mobileFootZh: '构造理想模型 · 未测 server 结果。',
    phaseCount: 4, desktopH: 520, phoneH: 254,
  }, {
    caption: 'The parser finds A and B in model output order. The cap allows two, so both are selected.',
    captionZh: '解析器按模型输出顺序找到 A 和 B。上限允许两个，所以两个都被选中。',
    title: 'Parse two calls, then check the cap', titleZh: '解析两个调用，再检查数量上限',
    mobileTitle: 'A and B fit the parallel-call cap', mobileTitleZh: 'A 和 B 都在并行上限内',
    foot: 'Both calls fit; cap truncation is not expanded.', footZh: '两个调用都在上限内；不展开超额截断。',
    mobileFoot: 'Two calls fit · truncation not expanded.', mobileFootZh: '两个均在上限内 · 不展开截断。',
    phaseCount: 4, desktopH: 540, phoneH: 640,
  }, {
    caption: 'asyncio.gather starts A and B together. B finishes first at 80 ms; A finishes at 120 ms.',
    captionZh: 'asyncio.gather 让 A 和 B 一起开始。B 在 80 ms 先完成，A 在 120 ms 完成。',
    title: 'Gather overlaps the independent waits', titleZh: 'gather 让独立等待重叠',
    mobileTitle: 'B releases at 80 · A at 120 ms', mobileTitleZh: 'B 在 80 释放 · A 在 120 ms',
    foot: 'Constructed durations include create → execute → release; overhead is zero.', footZh: '构造时长包含创建 → 执行 → 释放；额外开销为 0。',
    mobileFoot: 'Constructed · zero scheduling overhead.', mobileFootZh: '构造时长 · 调度开销为 0。',
    phaseCount: 5, desktopH: 640, phoneH: 700,
  }, {
    caption: 'B finishes first, but gather returns [R_A, R_B]. This fitting example appends one tool block and its GEN tail in call order.',
    captionZh: 'B 先完成，但 gather 返回 [R_A, R_B]。本例容量足够，工具块和 GEN 按调用顺序一次追加。',
    title: 'Completion order does not reorder the record', titleZh: '完成先后不改变记录顺序',
    mobileTitle: 'Finish B first · record A then B', mobileTitleZh: 'B 先完成 · 记录仍先 A 后 B',
    foot: 'Constructed r3, durations and IDs · response_length = 12 · one user turn.', footZh: '构造 r3、时长和 ID · response_length = 12 · 计一轮 user turn。',
    mobileFoot: 'Constructed r3 · 8 < 12 · one user turn.', mobileFootZh: '构造 r3 · 8 < 12 · 一轮 user turn。',
    phaseCount: 6, desktopH: 700, phoneH: 950,
  }, {
    caption: 'A fails, but finally releases both created instances. The gathered tool block is not appended.',
    captionZh: 'A 失败，finally 仍释放两个已创建实例。整组工具结果都不追加。',
    title: 'One failed call discards the whole tool block', titleZh: '一个失败调用丢弃整个工具块',
    mobileTitle: 'A fails · no tool block appended', mobileTitleZh: 'A 失败 · 整组工具结果不追加',
    foot: 'Separate failure example · release failures not expanded.', footZh: '独立失败例 · 不展开 release 自身失败。',
    mobileFoot: 'Separate failure · release failure not expanded.', mobileFootZh: '独立失败例 · 不展开释放失败。',
    phaseCount: 4, desktopH: 600, phoneH: 700,
  }, {
    caption: 'M2 fills all twelve real cells, so the length gate stops before tool parsing. No pad remains; seven model tokens keep mask 1.',
    captionZh: 'M2 填满 12 个真实格，长度出口先停止，不再解析工具。没有补格，7 个模型 token 保持 mask=1。',
    title: 'Fill the response, then finish the mask record', titleZh: '填满 response，再完成 mask 记录',
    mobileTitle: '12 real + 0 pad = 12', mobileTitleZh: '12 个真实 token + 0 个补格 = 12',
    foot: 'Constructed IDs · no padding is needed in this example.', footZh: '构造 ID · 本例不需要补格。',
    mobileFoot: 'Constructed · no padding needed.', mobileFootZh: '构造 ID · 无需补格。',
    phaseCount: 5, desktopH: 720, phoneH: 740,
  }];
  const parserCalls = N.PARALLEL_TOOLS.calls;
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  let reduceMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reduceMotion = motion.matches);
    update(); updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => { query.removeEventListener('change', update); motion.removeEventListener('change', updateMotion); };
  });
  const PHASE_MS = 1100, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].phaseCount;
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const barX = $derived(phone ? 66 : 154);
  const timeScale = $derived(phone ? 0.9 : 2.2);
  const maskCells = N.PARALLEL_TOOLS.responseIds.map((id, i) => {
    const kind = i >= N.PARALLEL_TOOLS.realTokens ? 'pad' : N.PARALLEL_TOOLS.rawMask[i] === 1 ? 'model' : 'tool';
    return {
      id,
      raw: N.PARALLEL_TOOLS.rawMask[i],
      attention: N.PARALLEL_TOOLS.attention[i],
      final: N.PARALLEL_TOOLS.finalMask[i],
      kind,
      at: kind === 'pad' ? 2 : id === 'G0' ? 0 : i >= N.PARALLEL_TOOLS.M1.length + N.PARALLEL_TOOLS.toolResponseIds.length ? 1 : 0,
    };
  });
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg class:mask-step={step === 5} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="parallel-arrow-muted" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" /></marker>
      </defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        {#if phone}
          {@const compactScale = 0.45}
          <text x="18" y="48" class="tiny">{N.PARALLEL_TOOLS.requestId} · {t('constructed', '构造例')} · Ch. 21 Step 6</text>
          <text x="18" y="66" class="tiny">A {N.PARALLEL_TOOLS.calls[0].expression} 120 ms · B {N.PARALLEL_TOOLS.calls[1].expression} 80 ms</text>
          <text x="18" y="84" class="tiny">{t("Independent = neither needs the other's result", '独立 = 两个调用都不需要对方的结果')}</text>
          <rect x="15" y="96" width="130" height="100" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="80" y="112" text-anchor="middle" class="tiny strong">SERIAL · {t('same scale', '同刻度')}</text>
          <rect data-serial-a x="27" y="126" width={N.PARALLEL_TOOLS.aMs * compactScale} height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect data-serial-b x={27 + N.PARALLEL_TOOLS.aMs * compactScale} y="126" width={N.PARALLEL_TOOLS.bMs * compactScale} height="20" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="80" y="158" text-anchor="middle" class="tiny">A 120 ms → B 80 ms</text>
            <text x="80" y="180" text-anchor="middle" class="tiny strong">120 + 80 = {N.PARALLEL_TOOLS.serialMs} ms</text>
          </g>
          <rect x="155" y="96" width="130" height="100" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="220" y="112" text-anchor="middle" class="tiny strong">OVERLAP · {t('same scale', '同刻度')}</text>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect data-overlap-a x="167" y="122" width={N.PARALLEL_TOOLS.aMs * compactScale} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="173" y="136" class="tiny">A</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <rect data-overlap-b x="167" y="148" width={N.PARALLEL_TOOLS.bMs * compactScale} height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="173" y="162" class="tiny">B</text>
            <text x="220" y="180" text-anchor="middle" class="tiny strong">max(120, 80) = {N.PARALLEL_TOOLS.overlappedMs} ms</text>
            <text x={W / 2} y="228" text-anchor="middle" class="tiny strong">{t(`200 − 120 = ${N.PARALLEL_TOOLS.savedMs} ms saved by overlap`, `并行少等：200 − 120 = ${N.PARALLEL_TOOLS.savedMs} ms`)}</text>
          </g>
          <text x={W / 2} y="210" text-anchor="middle" class="tiny">{t('Next: which calls can run together?', '下一步：哪些调用可以一起运行？')}</text>
        {:else}
        {#if phone}
          <text x="18" y="48" class="code">{N.PARALLEL_TOOLS.requestId} · {t('constructed', '构造例')} · Ch. 21 Step 6</text>
          <text x="18" y="70" class="code">A = {N.PARALLEL_TOOLS.calls[0].expression} · B = {N.PARALLEL_TOOLS.calls[1].expression}</text>
          <text x="18" y="92" class="code">{t("Independent = neither needs the other's result", '独立 = 两个调用都不需要对方的结果')}</text>
        {:else}
          <text x="36" y="58" class="tiny">{N.PARALLEL_TOOLS.requestId} · {t('constructed', '构造例')} · Ch. 21 Step 6: A = {N.PARALLEL_TOOLS.calls[0].expression}, B = {N.PARALLEL_TOOLS.calls[1].expression} · {t("independent = neither uses the other's result", '独立 = 两个调用都不需要对方的结果')}</text>
        {/if}
        <g transform={phone ? 'translate(0,24)' : undefined}>
        <text x={phone ? 18 : 36} y={phone ? 100 : 92} class="small strong">SERIAL · {t('same time scale', '相同时间刻度')}</text>
        <text x={phone ? 18 : 36} y={phone ? 130 : 122} class="tiny">A · 120 ms</text>
        <rect data-serial-a x={barX} y={phone ? 110 : 104} width={N.PARALLEL_TOOLS.aMs * timeScale} height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y={phone ? 180 : 172} class="tiny">B · 80 ms</text>
          <rect data-serial-b x={barX + N.PARALLEL_TOOLS.aMs * timeScale} y={phone ? 160 : 154} width={N.PARALLEL_TOOLS.bMs * timeScale} height="26" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 220 : 214} text-anchor="middle" class="result">120 + 80 = {N.PARALLEL_TOOLS.serialMs} ms</text>
        </g>
        <line x1={barX} y1={phone ? 196 : 188} x2={barX + N.PARALLEL_TOOLS.serialMs * timeScale} y2={phone ? 196 : 188} stroke="var(--line)" />
        <text x={barX} y={phone ? 244 : 238} class="tiny">0</text>
        <text x={barX + N.PARALLEL_TOOLS.serialMs * timeScale} y={phone ? 244 : 238} text-anchor="end" class="tiny">200 ms</text>

        <text x={phone ? 18 : 36} y={phone ? 292 : 282} class="small strong">IDEAL OVERLAP · {t('same time scale', '相同时间刻度')}</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y={phone ? 322 : 312} class="tiny">A · 120 ms</text>
          <rect data-overlap-a x={barX} y={phone ? 302 : 294} width={N.PARALLEL_TOOLS.aMs * timeScale} height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y={phone ? 372 : 362} class="tiny">B · 80 ms</text>
          <rect data-overlap-b x={barX} y={phone ? 352 : 344} width={N.PARALLEL_TOOLS.bMs * timeScale} height="26" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 414 : 406} text-anchor="middle" class="result">max(120, 80) = {N.PARALLEL_TOOLS.overlappedMs} ms</text>
          <text x={W / 2} y={phone ? 452 : 444} text-anchor="middle" class="small strong">{t(`200 − 120 = ${N.PARALLEL_TOOLS.savedMs} ms saved by overlap`, `并行少等：200 − 120 = ${N.PARALLEL_TOOLS.savedMs} ms`)}</text>
        </g>
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: which calls can run together?', '下一步：哪些调用可以一起运行？')}</text>
        {/if}
      {/if}
      {#if step === 1}
        {#if !phone}
          <text x="36" y="58" class="label">{t('constructed Hermes text · <tool_call> wraps JSON = named-field text', '构造 Hermes 文本 · <tool_call> 包住 JSON = 命名字段文本')}</text>
          <rect x="36" y="88" width="300" height="300" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="186" y="118" text-anchor="middle" class="small strong">model span M1 · {t('text order', '文本顺序')}</text>
          {#each parserCalls as call, i}
            <g data-hermes-call={call.id}>
              <text x="56" y={150 + i * 56} class="code">&lt;tool_call&gt;{`{"name":"${call.name}",`}</text>
              <text x="56" y={172 + i * 56} class="code">{`"arguments":${call.args}}</tool_call>`}</text>
            </g>
          {/each}
          <text x="186" y="260" text-anchor="middle" class="tiny">{t('M1 later · 3 symbolic layout cells', '后续图中的 M1 · 3 个符号格')}</text>
          {#each N.PARALLEL_TOOLS.M1 as id, i}
            <rect x={85 + i * 72} y="274" width="56" height="30" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={113 + i * 72} y="294" text-anchor="middle" class="tiny">{id}</text>
          {/each}
          <text x="186" y="334" text-anchor="middle" class="tiny">{t('not a 3-token encoding of this text', '不是这段文本的 3-token 编码')}</text>
          <line x1="336" y1="238" x2="356" y2="238" stroke="var(--muted)" stroke-width="2.5" marker-end="url(#parallel-arrow-muted)" opacity={phase >= 1 ? 1 : 0} />
          <rect x="366" y="88" width="318" height="300" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text data-parsed-list x="525" y="118" text-anchor="middle" class="code">parsed = [{phase >= 2 ? 'FunctionCall A, FunctionCall B' : phase >= 1 ? 'FunctionCall A' : ''}]</text>
          {#each parserCalls as call, i}
            <g opacity={phase >= i + 1 ? 1 : 0} class="reveal">
              <rect x="386" y={140 + i * 104} width="278" height="88" rx="7" fill={i === 0 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={i === 0 ? 'var(--accent)' : 'var(--gen)'} />
              <text data-parsed-a={i === 0 ? '' : undefined} data-parsed-b={i === 1 ? '' : undefined} x="525" y={166 + i * 104} text-anchor="middle" class="small strong">{i} → {call.id}</text>
              <text x="525" y={190 + i * 104} text-anchor="middle" class="code">FunctionCall · name = "{call.name}"</text>
              <text x="525" y={214 + i * 104} text-anchor="middle" class="code">arguments = '{call.displayArgs}'</text>
            </g>
          {/each}
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <line x1="525" y1="388" x2="525" y2="410" stroke="var(--muted)" stroke-width="2.5" marker-end="url(#parallel-arrow-muted)" />
            <rect x="180" y="416" width="360" height="64" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="360" y="442" text-anchor="middle" class="code">max_parallel_calls = {N.PARALLEL_TOOLS.maxParallelCalls} · {parserCalls.length} calls ≤ {N.PARALLEL_TOOLS.maxParallelCalls}</text>
            <text data-selected-calls x="360" y="468" text-anchor="middle" class="small strong">selected [A, B]</text>
          </g>
        {:else}
          <text x="18" y="56" class="label">{t('constructed Hermes · JSON = named-field text', '构造 Hermes · JSON = 命名字段文本')}</text>
          <text x="18" y="76" class="tiny">{t('<tool_call> wraps one call', '<tool_call> 包住一个调用')}</text>
          <rect x="20" y="96" width="260" height="200" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="118" text-anchor="middle" class="tiny strong">model span M1 · {t('text order', '文本顺序')}</text>
          {#each parserCalls as call, i}
            <g data-hermes-call={call.id}>
              <text x="30" y={144 + i * 46} class="code">&lt;tool_call&gt;{`{"name":"${call.name}",`}</text>
              <text x="30" y={164 + i * 46} class="code">{`"arguments":${call.args}}</tool_call>`}</text>
            </g>
          {/each}
          <text x="150" y="238" text-anchor="middle" class="tiny">{t('M1 later · 3 symbolic cells', '后续 M1 · 3 个符号格')}</text>
          {#each N.PARALLEL_TOOLS.M1 as id, i}
            <rect x={65 + i * 62} y="248" width="46" height="24" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={88 + i * 62} y="265" text-anchor="middle" class="code">{id}</text>
          {/each}
          <text x="150" y="288" text-anchor="middle" class="tiny">{t('not a 3-token encoding of this text', '不是这段文本的 3-token 编码')}</text>
          <line x1="150" y1="296" x2="150" y2="312" stroke="var(--muted)" stroke-width="2.5" marker-end="url(#parallel-arrow-muted)" opacity={phase >= 1 ? 1 : 0} />
          <rect x="20" y="322" width="260" height="170" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text data-parsed-list x="150" y="342" text-anchor="middle" class="code">parsed = [{phase >= 2 ? 'FunctionCall A, FunctionCall B' : phase >= 1 ? 'FunctionCall A' : ''}]</text>
          {#each parserCalls as call, i}
            <g opacity={phase >= i + 1 ? 1 : 0} class="reveal">
              <rect x="30" y={352 + i * 62} width="240" height="56" rx="7" fill={i === 0 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={i === 0 ? 'var(--accent)' : 'var(--gen)'} />
              <text data-parsed-a={i === 0 ? '' : undefined} data-parsed-b={i === 1 ? '' : undefined} x="42" y={369 + i * 62} class="code strong">{i} → {call.id} · FunctionCall</text>
              <text x="42" y={385 + i * 62} class="code">name = "{call.name}"</text>
              <text x="42" y={401 + i * 62} class="code">arguments = '{call.displayArgs}'</text>
            </g>
          {/each}
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <line x1="150" y1="492" x2="150" y2="502" stroke="var(--muted)" stroke-width="2.5" marker-end="url(#parallel-arrow-muted)" />
            <rect x="20" y="506" width="260" height="72" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="150" y="526" text-anchor="middle" class="code">max_parallel_calls = {N.PARALLEL_TOOLS.maxParallelCalls}</text>
            <text x="150" y="548" text-anchor="middle" class="code">{parserCalls.length} calls ≤ {N.PARALLEL_TOOLS.maxParallelCalls}</text>
            <text data-selected-calls x="150" y="570" text-anchor="middle" class="small strong">selected [A, B]</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: which line starts both calls?', '下一步：哪一行代码让两个调用一起开始？')}</text>
      {/if}
      {#if step === 2}
        <text x={phone ? 18 : 36} y="58" class="label">{t('While one call waits, the other can run.', '一个调用等待时，另一个可以继续运行。')}</text>
        <line x1={barX} y1="100" x2={barX + N.PARALLEL_TOOLS.serialMs * timeScale} y2="100" stroke="var(--line)" />
        {#each [0, N.PARALLEL_TOOLS.bMs, N.PARALLEL_TOOLS.aMs, N.PARALLEL_TOOLS.serialMs] as tick}
          <line x1={barX + tick * timeScale} y1="95" x2={barX + tick * timeScale} y2="105" stroke="var(--muted)" />
          <text x={barX + tick * timeScale} y="84" text-anchor="middle" class="tiny">{tick}</text>
        {/each}
        <text x={barX + N.PARALLEL_TOOLS.serialMs * timeScale + 24} y="84" text-anchor="start" class="tiny">ms</text>
        <text x={phone ? 18 : 36} y="142" class="small strong">A</text>
        <text x={phone ? 18 : 36} y="252" class="small strong">B</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <rect data-execute-a x={barX} y="122" width={N.PARALLEL_TOOLS.aMs * timeScale} height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <rect data-execute-b x={barX} y="232" width={N.PARALLEL_TOOLS.bMs * timeScale} height="30" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
        </g>
        {#if phase === 0}
          <text data-a-status x={phone ? 18 : 36} y="176" class="tiny">iA · created</text>
          <text data-b-status x={phone ? 18 : 36} y="286" class="tiny">iB · created</text>
        {:else}
          <text data-a-status x={phone ? 18 : 36} y="176" class="tiny">{phase >= 3 ? 'iA · released in finally' : 'iA · executing'}</text>
          <text data-b-status x={phone ? 18 : 36} y="286" class="tiny">{phase >= 2 ? 'iB · released in finally' : 'iB · executing'}</text>
        {/if}
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <line x1={barX + N.PARALLEL_TOOLS.bMs * timeScale} y1="216" x2={barX + N.PARALLEL_TOOLS.bMs * timeScale} y2="304" stroke="var(--gen)" stroke-width="2" />
          <text data-response-b x={W / 2} y="336" text-anchor="middle" class="small strong">R_B ready · 80 ms</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <line x1={barX + N.PARALLEL_TOOLS.aMs * timeScale} y1="112" x2={barX + N.PARALLEL_TOOLS.aMs * timeScale} y2="194" stroke="var(--accent)" stroke-width="2" />
          <text data-response-a x={W / 2} y="370" text-anchor="middle" class="small strong">R_A ready · 120 ms</text>
          <rect x={phone ? 45 : 210} y="400" width={phone ? 210 : 300} height="54" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text data-gather-done x={W / 2} y="434" text-anchor="middle" class="result">gather done · 120 ms</text>
          <text x={W / 2} y="486" text-anchor="middle" class="small">{t('completion order: B → A', '完成顺序：B → A')}</text>
        </g>
        {#if !phone}
          <rect x="60" y="496" width="600" height="88" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text data-gather-call x="80" y="520" class="code">await asyncio.gather(_call_tool(A), _call_tool(B))</text>
          <text data-call-lifecycle x="80" y="544" class="code">_call_tool: i = create() → execute(i) → finally: release(i) → R</text>
          <text data-ir-legend x="80" y="568" class="code">{t('i = instance ID · R = tool response', 'i = 实例 ID · R = 工具响应')}</text>
        {:else}
          <rect x="15" y="496" width="270" height="116" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text data-gather-call x="27" y="516" class="code">await asyncio.gather(</text>
          <text x="27" y="536" class="code">_call_tool(A), _call_tool(B))</text>
          <text data-call-lifecycle x="27" y="560" class="code">_call_tool: i = create() → execute(i)</text>
          <text x="27" y="580" class="code">finally: release(i) → R</text>
          <text data-ir-legend x="27" y="602" class="code">{t('i = instance ID · R = tool response', 'i = 实例 ID · R = 工具响应')}</text>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: which response is written first?', '下一步：哪个响应先写入记录？')}</text>
      {/if}
      {#if step === 3}
        <text x={phone ? 18 : 36} y="58" class="label">{t(phone ? 'gather keeps call order' : 'gather keeps call order, not completion order.', phone ? 'gather 保持调用顺序' : 'gather 保持调用顺序，不按完成先后排序。')}</text>
        {#if phone}<text x="18" y="80" class="tiny">{t('not completion order', '不按完成先后排序')}</text>{/if}
        {#if !phone}
          <rect x="36" y="100" width="250" height="200" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="161" y="130" text-anchor="middle" class="small strong">completion order</text>
          <g opacity={phase >= 0 ? 1 : 0}>
            <rect x="66" y="150" width="190" height="44" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="161" y="178" text-anchor="middle" class="small">B · 80 ms</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="66" y="215" width="190" height="44" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="161" y="243" text-anchor="middle" class="small">A · 120 ms</text>
          </g>
          <rect x="386" y="100" width="298" height="200" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="535" y="130" text-anchor="middle" class="small strong">gather result</text>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <line x1="286" y1="200" x2="374" y2="200" stroke="var(--muted)" stroke-width="2.5" marker-end="url(#parallel-arrow-muted)" />
            <rect x="416" y="155" width="238" height="76" rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text data-gather-order x="535" y="202" text-anchor="middle" class="result">[R_A, R_B]</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <rect x="60" y="310" width="600" height="180" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text data-response-a-record x="80" y="334" class="code">{'R_A = { role: "tool", content: "5" }'}</text>
            <text data-response-b-record x="80" y="356" class="code">{'R_B = { role: "tool", content: "20" }'}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <text data-template-call x="80" y="378" class="code">apply_chat_template([R_A, R_B], add_generation_prompt=True) · one call</text>
            <text data-full-ids x="80" y="400" class="code">full = [SYS0, SYS1, TA0, TA1, TB0, TB1, G0]</text>
            <text data-system-prompt x="80" y="422" class="code">system_prompt = [SYS0, SYS1]</text>
            <text data-prefix-slice x="80" y="444" class="code">{t('full[len(system_prompt):] = [TA0, TA1, TB0, TB1, G0] · token-ID slice', 'full[len(system_prompt):] = [TA0, TA1, TB0, TB1, G0] · token ID 切片')}</text>
            <text data-tokenizer-note x="80" y="466" class="code">{t('GEN = assistant generation prompt · G0 = constructed ID · tokenizer not run', 'GEN = assistant 生成提示 · G0 = 构造 ID · 未运行 tokenizer')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0} class="reveal">
            <text x="80" y="506" class="code">{t('M1 = [M10,M11,M12] · 3 model cells', 'M1 = [M10,M11,M12] · 3 个模型格')}</text>
            <text x="80" y="528" class="code">{t('one tool block · call order = [TA0,TA1] + [TB0,TB1] · 2+2 = 4', '一个工具块 · 调用顺序 = [TA0,TA1] + [TB0,TB1] · 2+2 = 4')}</text>
            <text x="80" y="550" class="code">{t('response_length = 12 · configured response budget · worker pads to 12', 'response_length = 12 · 配置 response 预算 · worker 最终补到 12')}</text>
            <text data-fit-check x="80" y="572" class="code">{t('3+(2+2+1)=8<12 · strict <: append · ≥12: no append', '3+(2+2+1)=8<12 · 严格小于才追加 · ≥12 不追加')}</text>
            <text data-token-order x="80" y="592" class="code">TA0, TA1, TB0, TB1, G0 · raw response_mask = [0,0,0,0,0]</text>
            <text data-loss-consumer x="80" y="616" class="code">{t('raw response_mask → final response_mask → training loss · tool + GEN 0 = excluded', '原始 response_mask → 最终 response_mask → 训练 loss · 工具和 GEN 的 0 不参与')}</text>
            <text data-user-turn-count x="80" y="640" class="code">{t('user_turns: 0→1 · gathered tool list, once', 'user_turns: 0→1 · 一份 gather 工具列表，计 1 次')}</text>
            <text data-user-turn-timing x="430" y="640" class="code">{t('next span appended → turn check', '下个模型片段追加后 → 轮次检查')}</text>
          </g>
        {:else}
          <rect x="25" y="90" width="250" height="170" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="118" text-anchor="middle" class="small strong">completion order</text>
          <rect x="55" y="134" width="190" height="38" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="150" y="159" text-anchor="middle" class="small">B · 80 ms</text>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="55" y="190" width="190" height="38" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="215" text-anchor="middle" class="small">A · 120 ms</text>
          </g>
          <rect x="25" y="290" width="250" height="110" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="318" text-anchor="middle" class="small strong">gather result</text>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect x="55" y="334" width="190" height="44" rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text data-gather-order x="150" y="363" text-anchor="middle" class="result">[R_A, R_B]</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <rect x="15" y="410" width="270" height="260" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text data-response-a-record x="27" y="432" class="code">{'R_A = { role: "tool", content: "5" }'}</text>
            <text data-response-b-record x="27" y="452" class="code">{'R_B = { role: "tool", content: "20" }'}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <text data-template-call x="27" y="472" class="code">apply_chat_template([R_A,R_B],</text>
            <text x="27" y="492" class="code">add_generation_prompt=True) · one call</text>
            <text data-system-prompt x="27" y="512" class="code">system_prompt = [SYS0,SYS1]</text>
            <text data-full-ids x="27" y="532" class="code">full = [SYS0,SYS1,</text>
            <text x="27" y="552" class="code">TA0,TA1,TB0,TB1,G0]</text>
            <text data-prefix-slice x="27" y="572" class="code">full[len(system_prompt):]</text>
            <text x="27" y="592" class="code">= [TA0,TA1,TB0,TB1,G0]</text>
            <text x="27" y="612" class="code">{t('GEN = assistant generation prompt', 'GEN = assistant 生成提示')}</text>
            <text data-tokenizer-note x="27" y="632" class="code">{t('G0 = constructed ID · token-ID slicing', 'G0 = 构造 ID · token ID 切片')}</text>
            <text x="27" y="652" class="code">{t('tokenizer not run', '未运行 tokenizer')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0} class="reveal">
            <text x="27" y="696" class="code">{t('M1 = [M10,M11,M12] · 3 model cells', 'M1 = [M10,M11,M12] · 3 个模型格')}</text>
            <text x="27" y="718" class="code">{t('one tool block · call order', '一个工具块 · 调用顺序')}</text>
            <text x="27" y="740" class="code">[TA0,TA1] + [TB0,TB1] · 2+2 = 4</text>
            <text x="27" y="762" class="code">{t('response_length = 12 · configured', 'response_length = 12 · 配置预算')}</text>
            <text x="27" y="784" class="code">{t('response budget · worker pads to 12', 'response 预算 · worker 最终补到 12')}</text>
            <text data-fit-check x="27" y="806" class="code">{t('3+(2+2+1)=8<12 · strict <: append', '3+(2+2+1)=8<12 · 严格小于才追加')}</text>
            <text data-token-order x={W / 2} y="826" text-anchor="middle" class="tiny">TA0,TA1,TB0,TB1,G0</text>
            <text data-user-turn-count x={W / 2} y="846" text-anchor="middle" class="tiny">{t('user_turns 0→1 · tool list, once', 'user_turns 0→1 · 工具列表计 1 次')}</text>
            <text data-user-turn-timing x={W / 2} y="866" text-anchor="middle" class="tiny">{t('next span appended → turn check', '随后模型片段追加 → 轮次检查')}</text>
            <text x="27" y="886" class="code">raw response_mask = [0,0,0,0,0]</text>
            <text data-loss-consumer x={W / 2} y="906" text-anchor="middle" class="tiny">{t('final response_mask → training loss · tool + GEN = 0', '最终 response_mask → 训练 loss · 工具和 GEN = 0')}</text>
          </g>
        {/if}
        {#if phone}
          <text x={W / 2} y={H - 24} text-anchor="middle" class="tiny">{t('Next: one fails?', '下一步：一个失败？')}</text>
        {:else}
          <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: what if only one call fails?', '下一步：只有一个调用失败会怎样？')}</text>
        {/if}
      {/if}
      {#if step === 4}
        <text x={phone ? 18 : 36} y="58" class="label">{t(phone ? 'NEW EXAMPLE · A fails' : 'NEW CONSTRUCTED EXAMPLE · A fails', '新构造例 · A 失败')}</text>
        <text x={phone ? 18 : 36} y="82" class="tiny">{t(phone ? 'Exception = failure, not a response' : 'Exception = a failure returned instead of a response', '异常 = 返回的失败值，不是工具响应')}</text>
        <text x={phone ? 18 : 36} y="112" class="small strong">A · 120 ms</text>
        <rect data-failure-a x={barX} y="94" width={N.PARALLEL_TOOLS.aMs * timeScale} height="30" rx="6" fill="var(--accent-soft)" stroke={phase >= 1 ? 'var(--eos)' : 'var(--accent)'} />
        <text x={phone ? 18 : 36} y="148" class="tiny">{phase >= 1 ? 'Exception_A · finally: release(iA)' : 'executing A · iA created'}</text>
        <text x={phone ? 18 : 36} y="212" class="small strong">B · 80 ms</text>
        <rect data-failure-b x={barX} y="194" width={N.PARALLEL_TOOLS.bMs * timeScale} height="30" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text data-failure-b-release x={phone ? 18 : 36} y="248" class="tiny">R_B · finally: release(iB)</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <line x1={barX + N.PARALLEL_TOOLS.aMs * timeScale} y1="84" x2={barX + N.PARALLEL_TOOLS.aMs * timeScale} y2="142" stroke="var(--eos)" stroke-width="2" />
          <text x={W / 2} y="286" text-anchor="middle" class="small strong">{t('both created instances reach finally', '两个已创建实例都进入 finally')}</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 160} y="320" width={phone ? 250 : 400} height="70" rx="11" fill="var(--panel)" stroke="var(--eos)" />
          <text x={W / 2} y="349" text-anchor="middle" class="tiny">gather · {t('call order', '调用顺序')}</text>
          <text data-failure-results x={W / 2} y="376" text-anchor="middle" class="result">[Exception_A, R_B]</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 100} y="430" width={phone ? 250 : 520} height="90" rx="11" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="5 3" />
          <text data-no-tool-append x={W / 2} y="462" text-anchor="middle" class="small strong">{t('no T_A or T_B · no token IDs appended', '没有 T_A 或 T_B · 不追加 token ID')}</text>
          {#if phone}
            <text x={W / 2} y="488" text-anchor="middle" class="tiny">M1 stays · mask 1, 1, 1</text>
            <text x={W / 2} y="510" text-anchor="middle" class="tiny">R_B not appended</text>
          {:else}
            <text x={W / 2} y="494" text-anchor="middle" class="small">M1 stays · mask 1, 1, 1 · R_B not appended</text>
          {/if}
          <text x={W / 2} y={H - 76} text-anchor="middle" class="tiny">{t('one failed call removes the whole tool block', '一个失败调用使整组工具块不追加')}</text>
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: which masks survive on success?', '下一步：成功时保留哪些 mask？')}</text>
      {/if}
      {#if step === 5}
        <text x={phone ? 18 : 36} y="58" class="label">
          {phase >= 1
            ? t(phone ? 'M2 fills 12 real cells → length gate' : 'M2 fills 12 real cells → length gate stops before tool parsing', phone ? 'M2 填满 12 格 → 长度出口停止' : 'M2 填满 12 个真实格 → 长度出口先停止，不再解析工具')
            : t(phone ? 'Step 4: 8 tokens · response_length = 12' : 'Step 4 output: 8 real tokens · response_length = 12', phone ? '第 4 步：8 个 token · response_length = 12' : '第 4 步输出：8 个真实 token · response_length = 12')}
        </text>
        <text x={phone ? 18 : 36} y="88" class="small strong">response_ids</text>
        {#each maskCells as cell, i}
          {@const x = phone ? 12 + i * 23 : 48 + i * 52}
          {@const cw = phone ? 22 : 46}
          <g opacity={phase >= cell.at ? 1 : 0} class="reveal">
            <rect data-response-cell={i} {x} y="100" width={cw} height="48" rx="5" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
            <text x={x + cw / 2} y="130" text-anchor="middle" class="tiny strong cell-id">{cell.id === 'pad' && phone ? '·' : cell.id}</text>
          </g>
        {/each}
        {#if phase === 1}
          <text data-success-stop x={W / 2} y="176" text-anchor="middle" class="result">3 + (2 + 2 + 1) + 4 = {N.PARALLEL_TOOLS.realTokens} {t('real tokens', '个真实 token')}</text>
          <text x={W / 2} y="200" text-anchor="middle" class="tiny">{t(phone ? 'len = 12 → length gate stops' : 'len(response_mask) = 12 → length gate stops before tool parsing', phone ? 'len = 12 → 长度出口停止' : 'len(response_mask) = 12 → 长度出口先停止，不再解析工具')}</text>
          {#if phone}<text x={W / 2} y="218" text-anchor="middle" class="tiny">{t('before tool parsing', '不再解析工具')}</text>{/if}
        {:else if phase >= 2}
          <text x={W / 2} y="176" text-anchor="middle" class="result">{N.PARALLEL_TOOLS.realTokens} + {N.PARALLEL_TOOLS.padTokens} = {N.PARALLEL_TOOLS.responseLength}</text>
          <text x={W / 2} y="200" text-anchor="middle" class="tiny">pad = max(12 − {N.PARALLEL_TOOLS.realTokens}, 0) = {N.PARALLEL_TOOLS.padTokens} · {t('no padding needed', '无需补格')}</text>
        {/if}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y="232" class="small strong">response_attention_mask</text>
          {#each maskCells as cell, i}
            {@const x = phone ? 12 + i * 23 : 48 + i * 52}
            {@const cw = phone ? 22 : 46}
            <rect {x} y="242" width={cw} height="42" rx="5" fill={cell.kind === 'pad' ? 'var(--bg)' : 'var(--panel)'} stroke={cell.kind === 'pad' ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
            <text data-attention-cell={i} x={x + cw / 2} y="269" text-anchor="middle" class="tiny">{cell.attention}</text>
          {/each}
          <text x={phone ? 18 : 36} y="306" class="tiny">{t('tool + GEN: attention 1, raw mask 0 · no padding', '工具和 GEN：attention 1、原始 mask 0 · 没有补格')}</text>
          <text x={phone ? 18 : 36} y="326" class="small strong">padded response_mask</text>
          {#each maskCells as cell, i}
            {@const x = phone ? 12 + i * 23 : 48 + i * 52}
            {@const cw = phone ? 22 : 46}
            <rect {x} y="336" width={cw} height="42" rx="5" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
            <text data-raw-mask-cell={i} x={x + cw / 2} y="363" text-anchor="middle" class="tiny">{cell.raw ?? 'p'}</text>
          {/each}
          {#if phone}
            <text x={W / 2} y="410" text-anchor="middle" class="tiny">final mask = padded raw mask</text>
            <text x={W / 2} y="434" text-anchor="middle" class="tiny">× response_attention_mask</text>
          {:else}
            <text x={W / 2} y="414" text-anchor="middle" class="small">final mask = padded raw mask × response_attention_mask</text>
          {/if}
          <text data-attention-consumer x={W / 2} y={phone ? 456 : 438} text-anchor="middle" class="tiny">{t(phone ? 'response_attention_mask → model → logits' : 'response_attention_mask → attention_mask → model → logits', phone ? 'response_attention_mask → 模型 → logits' : 'response_attention_mask → attention_mask → 模型 → logits')}</text>
          {#if !phone}<text x={W / 2} y="460" text-anchor="middle" class="tiny">logits = {t('scores for each candidate next token', '模型给每个候选 token 的分数')}</text>{/if}
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y="478" class="small strong">final response_mask</text>
          {#each maskCells as cell, i}
            {@const x = phone ? 12 + i * 23 : 48 + i * 52}
            {@const cw = phone ? 22 : 46}
            <rect {x} y="488" width={cw} height="48" rx="5" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
            <text data-final-mask-cell={i} x={x + cw / 2} y="518" text-anchor="middle" class="small strong">{cell.final}</text>
          {/each}
          {#if phone}
            <text x={W / 2} y="566" text-anchor="middle" class="small strong">mask 1: {N.PARALLEL_TOOLS.modelTokens} {t('model', '个模型格')}</text>
            <text x={W / 2} y="592" text-anchor="middle" class="small strong">mask 0: {N.PARALLEL_TOOLS.toolTokens} {t('tool', '个工具格')} + {N.PARALLEL_TOOLS.genTokens} GEN</text>
          {:else}
            <text x={W / 2} y="578" text-anchor="middle" class="result">mask 1: {N.PARALLEL_TOOLS.modelTokens} {t('model cells', '个模型格')} · mask 0: {N.PARALLEL_TOOLS.toolTokens} {t('tool', '个工具格')} + {N.PARALLEL_TOOLS.genTokens} GEN</text>
          {/if}
          {#each [{ x: phone ? 25 : 190, kind: 'model', label: t('model', '模型') }, { x: phone ? 115 : 330, kind: 'tool', label: t('tool + GEN', '工具 + GEN') }, { x: phone ? 205 : 470, kind: 'pad', label: t('pad', '补格') }].filter((item) => item.kind !== 'pad' || N.PARALLEL_TOOLS.padTokens > 0) as item}
            <rect x={item.x} y={phone ? 616 : 606} width="14" height="14" rx="3" fill={item.kind === 'model' ? 'var(--accent-soft)' : item.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={item.kind === 'model' ? 'var(--accent)' : item.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={item.kind === 'pad' ? '3 2' : '0'} />
            <text x={item.x + 22} y={phone ? 628 : 618} class="tiny">{item.label}</text>
          {/each}
          {#if phone}
            <text data-loss-consumer x={W / 2} y="652" text-anchor="middle" class="tiny">final response_mask → {t('training loss', '训练 loss')}</text>
            <text x={W / 2} y="676" text-anchor="middle" class="tiny">1 = {t('model', '模型格')} · 0 = {t('tool + GEN excluded', '工具和 GEN 不参与')}</text>
          {:else}
            <text data-loss-consumer x={W / 2} y="646" text-anchor="middle" class="tiny">final response_mask → {t('training loss', '训练 loss')} · 1 = {t('model tokens', '模型 token')} · 0 = {t('tool + GEN excluded', '工具和 GEN 不参与')}</text>
          {/if}
          <text x={W / 2} y={H - 42} text-anchor="middle" class="small strong">{t(phone ? 'Next: two requests · where do their pads go?' : 'Next: with two requests, where do prompt and response pads go?', phone ? '下一步：两个请求的补格放在哪边？' : '下一步：两个请求合批时，prompt 和 response 的补格放在哪边？')}</text>
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .mono, .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .result { font-size: 15px; }
  .mask-step .label, .mask-step .small, .mask-step .tiny, .mask-step .footnote { font-size: 14px; }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) {
    .footnote { font-size: 14px; }
    .viz[data-animation-step="2"] .tiny, .viz[data-animation-step="2"] .code { font-size: 12px; }
    .viz[data-animation-step="3"] .tiny, .viz[data-animation-step="3"] .code { font-size: 13px; }
    .viz[data-animation-step="4"] .tiny { font-size: 12px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .code { font-size: 10px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 13px; }
    .mask-step .label, .mask-step .small { font-size: 12px; }
    .mask-step .tiny, .mask-step .footnote { font-size: 11px; }
    .mask-step .cell-id { font-size: 10px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
