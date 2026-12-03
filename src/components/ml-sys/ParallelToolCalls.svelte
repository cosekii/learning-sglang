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
    caption: `Two constructed calls take ${N.PARALLEL_TOOLS.aMs} ms and ${N.PARALLEL_TOOLS.bMs} ms. Serial waits ${N.PARALLEL_TOOLS.serialMs} ms; ideal overlap waits ${N.PARALLEL_TOOLS.overlappedMs} ms.`,
    captionZh: `两个构造调用分别耗时 ${N.PARALLEL_TOOLS.aMs} 和 ${N.PARALLEL_TOOLS.bMs} ms。串行等待 ${N.PARALLEL_TOOLS.serialMs} ms，理想并行等待 ${N.PARALLEL_TOOLS.overlappedMs} ms。`,
    title: 'Two independent calls can share the wait', titleZh: '两个独立调用可以共享等待',
    mobileTitle: '200 ms serial · 120 ms overlapped', mobileTitleZh: '串行 200 ms · 并行 120 ms',
    foot: 'Constructed times · zero scheduling overhead · not a benchmark.', footZh: '构造时长 · 调度开销为 0 · 不是实测。',
    mobileFoot: 'Constructed · zero overhead · not measured.', mobileFootZh: '构造例 · 开销为 0 · 未实测。',
    phaseCount: 4, desktopH: 500, phoneH: 640,
  }, {
    caption: 'The parser finds A and B in model output order. The cap allows two, so both enter gather.',
    captionZh: '解析器按模型输出顺序找到 A 和 B。上限允许两个，所以两者都进入 gather。',
    title: 'Parse two calls, then check the cap', titleZh: '解析两个调用，再检查数量上限',
    mobileTitle: 'A and B fit the parallel-call cap', mobileTitleZh: 'A 和 B 都在并行上限内',
    foot: 'Both calls fit; cap truncation is not expanded.', footZh: '两个调用都在上限内；不展开超额截断。',
    mobileFoot: 'Two calls fit · truncation not expanded.', mobileFootZh: '两个均在上限内 · 不展开截断。',
    phaseCount: 4, desktopH: 520, phoneH: 700,
  }, {
    caption: 'asyncio.gather starts A and B together. B finishes first at 80 ms; A finishes at 120 ms.',
    captionZh: 'asyncio.gather 让 A 和 B 一起开始。B 在 80 ms 先完成，A 在 120 ms 完成。',
    title: 'Gather overlaps the independent waits', titleZh: 'gather 让独立等待重叠',
    mobileTitle: 'B releases at 80 · A at 120 ms', mobileTitleZh: 'B 在 80 释放 · A 在 120 ms',
    foot: 'Durations include create → execute → release; overhead is zero.', footZh: '时长包含创建 → 执行 → 释放；额外开销为 0。',
    mobileFoot: 'Create → execute → release · zero overhead.', mobileFootZh: '创建 → 执行 → 释放 · 开销为 0。',
    phaseCount: 4, desktopH: 560, phoneH: 620,
  }, {
    caption: 'B finishes first, but gather returns [R_A, R_B]. This fitting example appends one tool block in invocation order.',
    captionZh: 'B 先完成，但 gather 返回 [R_A, R_B]。本例容量足够，工具块按调用顺序一次追加。',
    title: 'Completion order does not reorder the record', titleZh: '完成先后不改变记录顺序',
    mobileTitle: 'Finish B first · record A then B', mobileTitleZh: 'B 先完成 · 记录仍先 A 后 B',
    foot: 'Constructed IDs · response_length = 12 · one user turn.', footZh: '构造 ID · response_length = 12 · 计一轮 user turn。',
    mobileFoot: 'Constructed IDs · 7 < 12 · one user turn.', mobileFootZh: '构造 ID · 7 < 12 · 一轮 user turn。',
    phaseCount: 4, desktopH: 580, phoneH: 700,
  }, {
    caption: "In this failure example, finally releases both created instances. A's exception prevents both responses from being tokenized.",
    captionZh: '在这个失败例中，finally 释放两个已创建实例。A 的异常使两个响应都不编码。',
    title: 'One exception discards the whole tool block', titleZh: '一个异常丢弃整个工具块',
    mobileTitle: 'A fails · neither response is appended', mobileTitleZh: 'A 失败 · 两个响应都不追加',
    foot: 'Separate failure example · release failures not expanded.', footZh: '独立失败例 · 不展开 release 自身失败。',
    mobileFoot: 'Separate failure · release failure not expanded.', mobileFootZh: '独立失败例 · 不展开释放失败。',
    phaseCount: 4, desktopH: 600, phoneH: 700,
  }];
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="parallel-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" /></marker>
      </defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="58" class="label">{t('Both panels use the same time scale.', '两个面板使用相同的时间刻度。')}</text>
        <text x={phone ? 18 : 36} y={phone ? 100 : 92} class="small strong">SERIAL · {t('constructed comparison', '构造对照')}</text>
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

        <text x={phone ? 18 : 36} y={phone ? 292 : 282} class="small strong">IDEAL OVERLAP · {t('constructed comparison', '构造对照')}</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y={phone ? 322 : 312} class="tiny">A · 120 ms</text>
          <rect data-overlap-a x={barX} y={phone ? 302 : 294} width={N.PARALLEL_TOOLS.aMs * timeScale} height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y={phone ? 372 : 362} class="tiny">B · 80 ms</text>
          <rect data-overlap-b x={barX} y={phone ? 352 : 344} width={N.PARALLEL_TOOLS.bMs * timeScale} height="26" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 414 : 406} text-anchor="middle" class="result">max(120, 80) = {N.PARALLEL_TOOLS.overlappedMs} ms</text>
          <text x={W / 2} y={phone ? 452 : 444} text-anchor="middle" class="small strong">200 − 120 = {N.PARALLEL_TOOLS.savedMs} ms {t('between finishes', '完成时刻之差')}</text>
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: which line starts both calls?', '下一步：哪一行代码让两个调用一起开始？')}</text>
      {/if}
      {#if step === 1}
        <text x={phone ? 18 : 36} y="58" class="label">{t('The parser keeps model output order.', '解析器保持模型输出顺序。')}</text>
        {#if !phone}
          <rect x="36" y="110" width="170" height="100" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="121" y="140" text-anchor="middle" class="small strong">model span M1</text>
          <text x="121" y="174" text-anchor="middle" class="mono">… A … B …</text>
          <text x="121" y="196" text-anchor="middle" class="tiny">{t('textual order', '文本顺序')}</text>
          <line x1="206" y1="160" x2="258" y2="160" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#parallel-arrow)" opacity={phase >= 1 ? 1 : 0} />
          <rect x="270" y="95" width="180" height="180" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="360" y="125" text-anchor="middle" class="small strong">parsed calls</text>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="295" y="145" width="130" height="38" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text data-parsed-a x="360" y="170" text-anchor="middle" class="small strong">0 → A</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect x="295" y="198" width="130" height="38" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text data-parsed-b x="360" y="223" text-anchor="middle" class="small strong">1 → B</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <line x1="450" y1="160" x2="498" y2="160" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#parallel-arrow)" />
            <rect x="510" y="95" width="174" height="180" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="597" y="126" text-anchor="middle" class="tiny">max_parallel_calls</text>
            <text x="597" y="155" text-anchor="middle" class="result">= 2</text>
            <text x="597" y="190" text-anchor="middle" class="small">2 calls ≤ 2</text>
            <text data-selected-calls x="597" y="230" text-anchor="middle" class="small strong">selected [A, B]</text>
            <rect x="150" y="340" width="420" height="78" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="374" text-anchor="middle" class="mono">asyncio.gather(</text>
            <text x="360" y="398" text-anchor="middle" class="mono">_call_tool(A), _call_tool(B))</text>
          </g>
        {:else}
          <rect x="50" y="90" width="200" height="80" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="120" text-anchor="middle" class="small strong">model span M1</text>
          <text x="150" y="150" text-anchor="middle" class="mono">… A … B …</text>
          <line x1="150" y1="170" x2="150" y2="198" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#parallel-arrow)" opacity={phase >= 1 ? 1 : 0} />
          <rect x="50" y="210" width="200" height="150" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="238" text-anchor="middle" class="small strong">parsed calls</text>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="75" y="252" width="150" height="34" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text data-parsed-a x="150" y="275" text-anchor="middle" class="small strong">0 → A</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect x="75" y="302" width="150" height="34" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text data-parsed-b x="150" y="325" text-anchor="middle" class="small strong">1 → B</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <line x1="150" y1="360" x2="150" y2="388" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#parallel-arrow)" />
            <rect x="50" y="400" width="200" height="130" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="150" y="428" text-anchor="middle" class="tiny">max_parallel_calls = 2</text>
            <text x="150" y="460" text-anchor="middle" class="small">2 calls ≤ 2</text>
            <text data-selected-calls x="150" y="500" text-anchor="middle" class="small strong">selected [A, B]</text>
            <rect x="25" y="570" width="250" height="66" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="598" text-anchor="middle" class="mono">asyncio.gather(</text>
            <text x="150" y="620" text-anchor="middle" class="mono">_call_tool(A), _call_tool(B))</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: when does each call finish?', '下一步：每个调用何时完成？')}</text>
      {/if}
      {#if step === 2}
        <text x={phone ? 18 : 36} y="58" class="label">{t('Both calls yield while they wait.', '两个调用等待时都会让出执行权。')}</text>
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
          <text data-a-status x={phone ? 18 : 36} y="176" class="tiny">create iA</text>
          <text data-b-status x={phone ? 18 : 36} y="286" class="tiny">create iB</text>
        {:else}
          <text data-a-status x={phone ? 18 : 36} y="176" class="tiny">{phase >= 3 ? 'finally: release(iA)' : 'executing A'}</text>
          <text data-b-status x={phone ? 18 : 36} y="286" class="tiny">{phase >= 2 ? 'finally: release(iB)' : 'executing B'}</text>
        {/if}
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <line x1={barX + N.PARALLEL_TOOLS.bMs * timeScale} y1="216" x2={barX + N.PARALLEL_TOOLS.bMs * timeScale} y2="304" stroke="var(--gen)" stroke-width="2" />
          <text data-response-b x={W / 2} y="336" text-anchor="middle" class="small strong">R_B ready · 80 ms</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <line x1={barX + N.PARALLEL_TOOLS.aMs * timeScale} y1="112" x2={barX + N.PARALLEL_TOOLS.aMs * timeScale} y2="194" stroke="var(--accent)" stroke-width="2" />
          <text data-response-a x={W / 2} y="370" text-anchor="middle" class="small strong">R_A ready · 120 ms</text>
          <rect x={phone ? 45 : 210} y="400" width={phone ? 210 : 300} height="54" rx="11" fill="var(--panel)" stroke="var(--accent)" />
          <text x={W / 2} y="434" text-anchor="middle" class="result">gather done · 120 ms</text>
          <text x={W / 2} y="486" text-anchor="middle" class="small">{t('completion order: B → A', '完成顺序：B → A')}</text>
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: which response is written first?', '下一步：哪个响应先写入记录？')}</text>
      {/if}
      {#if step === 3}
        <text x={phone ? 18 : 36} y="58" class="label">{t('gather keeps invocation order, not completion order.', 'gather 保持调用顺序，不按完成先后排序。')}</text>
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
            <line x1="286" y1="200" x2="374" y2="200" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#parallel-arrow)" />
            <rect x="416" y="155" width="238" height="76" rx="8" fill="var(--panel)" stroke="var(--accent)" />
            <text data-gather-order x="535" y="202" text-anchor="middle" class="result">[R_A, R_B]</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x={W / 2} y="330" text-anchor="middle" class="small">used + tool = 3 + (2 + 2) = 7 &lt; 12</text>
            <rect x="150" y="360" width="420" height="90" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="391" text-anchor="middle" class="small strong">one tool block · invocation order</text>
            <text data-token-order x="360" y="422" text-anchor="middle" class="result">T_A, T_B · mask 0, 0, 0, 0</text>
            <text x={W / 2} y="480" text-anchor="middle" class="small">user_turns: 0 → 1</text>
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
            <rect x="55" y="334" width="190" height="44" rx="8" fill="var(--panel)" stroke="var(--accent)" />
            <text data-gather-order x="150" y="363" text-anchor="middle" class="result">[R_A, R_B]</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x={W / 2} y="430" text-anchor="middle" class="tiny">used + tool = 3 + (2 + 2) = 7 &lt; 12</text>
            <rect x="25" y="460" width="250" height="100" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="490" text-anchor="middle" class="tiny">one tool block · invocation order</text>
            <text data-token-order x="150" y="520" text-anchor="middle" class="mono">T_A, T_B</text>
            <text x="150" y="544" text-anchor="middle" class="tiny">mask 0, 0, 0, 0</text>
            <text x={W / 2} y="590" text-anchor="middle" class="small">user_turns: 0 → 1</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: what if only one call fails?', '下一步：只有一个调用失败会怎样？')}</text>
      {/if}
      {#if step === 4}
        <text x={phone ? 18 : 36} y="58" class="label">NEW CONSTRUCTED EXAMPLE · {t('A raises an exception', 'A 抛出异常')}</text>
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
          <text x={W / 2} y="349" text-anchor="middle" class="tiny">gather · invocation order</text>
          <text data-failure-results x={W / 2} y="376" text-anchor="middle" class="result">[Exception_A, R_B]</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 100} y="430" width={phone ? 250 : 520} height="90" rx="11" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="5 3" />
          <text data-no-tool-append x={W / 2} y="462" text-anchor="middle" class="small strong">{t('no T_A or T_B · not tokenized', '没有 T_A 或 T_B · 不编码')}</text>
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
  .result { font-size: 15px; }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) { .footnote { font-size: 14px; } }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
