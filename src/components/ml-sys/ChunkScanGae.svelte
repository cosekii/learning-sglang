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
    caption: `GAE gives each token an advantage score. This reported serial scan takes ${N.GAE_BENCH_SERIAL_S.toFixed(6)} seconds.`,
    captionZh: `GAE 给每个 token 算一个优势分。这里的串行扫描报告耗时 ${N.GAE_BENCH_SERIAL_S.toFixed(6)} 秒。`,
    title: 'A long GAE pass can take seconds', titleZh: '长序列的 GAE 计算要数秒',
    mobileTitle: 'A long GAE pass takes seconds', mobileTitleZh: '长序列 GAE 要数秒',
    foot: 'Reported GAE-only timing; hardware and run count are not stated.', footZh: '原文只报告 GAE 耗时；未说明硬件和重复次数。',
    mobileFoot: 'GAE-only report; hardware and run count unstated.', mobileFootZh: '仅 GAE 报告；硬件和重复次数未说明。',
  }, {
    caption: 'Each advantage waits for the advantage to its right. Four tokens need four dependent steps.',
    captionZh: '每个优势分都要等右边的结果。4 个 token 需要 4 次串行计算。',
    title: 'Serial GAE walks from right to left', titleZh: '串行 GAE 从右往左算',
    mobileTitle: 'Serial GAE: right to left', mobileTitleZh: '串行 GAE：从右往左',
    foot: 'Constructed δ values; w = γλ = 0.5. The final next advantage is 0.', footZh: 'δ 是构造值；w = γλ = 0.5。末尾的下一个优势分为 0。',
    mobileFoot: 'Constructed δ; w = 0.5; final next advantage = 0.', mobileFootZh: '构造 δ；w = 0.5；末尾后一项为 0。',
  }, {
    caption: 'A matrix computes all advantages together. Its T × T weights grow much faster than the sequence.',
    captionZh: '矩阵可以同时算所有优势分。它的 T × T 权重比序列增长得快得多。',
    title: 'The full matrix needs T² weights', titleZh: '完整矩阵需要 T² 个权重',
    mobileTitle: 'A full matrix needs T² weights', mobileTitleZh: '完整矩阵需要 T² 个权重',
    foot: 'One shared weight matrix in this cost model; no dtype or byte count assigned.', footZh: '成本模型只算一个共享权重矩阵；不指定数据类型或字节数。',
    mobileFoot: 'One shared matrix; no dtype or byte count.', mobileFootZh: '一个共享矩阵；不指定类型或字节数。',
  }, {
    caption: 'Two chunks multiply their delta rows by one shared 4 × 4 matrix. Neither local scan waits for the other.',
    captionZh: '两个小块共用一张 4×4 矩阵，各自算局部优势分。计算时谁都不等另一块。',
    title: 'Two chunks share one small matrix', titleZh: '两个小块共用一张小矩阵',
    mobileTitle: 'Two chunks, one shared matrix', mobileTitleZh: '两个小块，一张共享矩阵',
    foot: 'Constructed C = 4. One shared W; no 8 × 8 matrix and no per-chunk copy.', footZh: '构造 C = 4。只有一个共享 W；不用 8×8 矩阵，也不逐块复制。',
    mobileFoot: 'One shared W; no 8 × 8 or per-chunk copy.', mobileFootZh: '一个共享 W；无 8×8 或逐块副本。',
  }, {
    caption: 'The later chunk sends one advantage left. Weighted copies complete every earlier result.',
    captionZh: '后面的小块往左传一个优势分。按距离加权后，前面的结果就完整了。',
    title: 'One carry joins the two chunks', titleZh: '一个传入值连接两个小块',
    mobileTitle: 'One carry joins the chunks', mobileTitleZh: '一个传入值连接小块',
    foot: 'Normal-time view of reversed Chunk-Scan; final values are checked against serial GAE.', footZh: '把反向 Chunk-Scan 画回正常时间；最终结果与串行 GAE 逐项一致。',
    mobileFoot: 'Normal-time view; final values match serial GAE.', mobileFootZh: '正常时间画法；结果与串行 GAE 一致。',
  }, {
    caption: `Chunk-Scan costs O(TC) time and O(T+C²) space, with ${N.GAE_BENCH_CARRIES} boundary carries here. The reported GAE time falls to ${N.GAE_BENCH_CHUNK_S.toFixed(6)} seconds.`,
    captionZh: `Chunk-Scan 的时间是 O(TC)，空间是 O(T+C²)，本例传递 ${N.GAE_BENCH_CARRIES} 次。报告中的 GAE 时间降到 ${N.GAE_BENCH_CHUNK_S.toFixed(6)} 秒。`,
    title: 'Chunk-Scan moves dependency to chunk boundaries', titleZh: 'Chunk-Scan 把依赖移到块边界',
    mobileTitle: 'Dependency at chunk boundaries', mobileTitleZh: '依赖移到块边界',
    foot: 'Pinned default chunk_size = 128; 256 is the reported test setting. GAE-only result.', footZh: '固定实现默认 chunk_size = 128；256 是报告测试设置。结果仅限 GAE。',
    mobileFoot: 'Default 128 · test 256 · GAE only', mobileFootZh: '默认 128 · 测试 256 · 仅限 GAE',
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
  const PHASE_COUNTS = [4, 6, 6, 5, 7, 5];
  const PHASE_MS = 1100, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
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
  const H = $derived(phone ? [540, 680, 700, 300, 780, 300][step] : [480, 480, 540, 550, 560, 620][step]);
  const barX = $derived(phone ? 35 : 100);
  const barW = $derived(phone ? 230 : 520);
  const serialW = $derived(phase >= 1 ? barW * N.GAE_BENCH_SERIAL_S / N.GAE_BENCH_SCALE_S : 0);
  const chunkW = $derived(phase >= 2 ? barW * N.GAE_BENCH_CHUNK_S / N.GAE_BENCH_SCALE_S : 0);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} class:cost-step={step === 5}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="gae-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" /></marker>
        <marker id="gae-carry" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" /></marker>
      </defs>
      <text x={phone ? 18 : 36} y={phone && step === 5 ? 22 : 30} class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="56" class="label">{t('GAE = one advantage score per token', 'GAE = 每个 token 一个优势分')}</text>
        <text x={phone ? 18 : 36} y="79" class="small">{t(phone ? 'advantage = actual − expected' : 'advantage = what happened − what the model expected', phone ? '优势分 = 实际 − 预期' : '优势分 = 实际结果 − 模型预期')}</text>
        <text x={phone ? 18 : 36} y="105" class="small strong">{N.GAE_BENCH_BATCH} {t('answers', '条回答')} × {N.GAE_BENCH_TOKENS.toLocaleString('en-US')} {t('tokens each', '个 token')}</text>

        <text x={barX} y="142" class="small strong">{t(phone ? 'serial scan' : 'serial · one token after another', phone ? '串行扫描' : '串行 · 一个 token 接一个')}</text>
        <text x={barX + barW} y="142" text-anchor="end" class="result">{N.GAE_BENCH_SERIAL_S.toFixed(6)} s</text>
        <rect x={barX} y="158" width={barW} height="30" rx="6" fill="var(--bg)" stroke="var(--line)" />
        <rect data-bar="serial" x={barX} y="158" width={serialW} height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" class="bar" />
        <text x={barX} y="211" class="tiny">{t('blue = serial GAE scan', '蓝 = 串行 GAE 扫描')}</text>

        <text x={barX} y="252" class="small strong">{t(phone ? 'chunk 256' : 'chunk 256 · 256 tokens per piece', phone ? 'chunk 256' : 'chunk 256 · 每小块 256 个 token')}</text>
        <text x={barX + barW} y="252" text-anchor="end" class="result">{N.GAE_BENCH_CHUNK_S.toFixed(6)} s</text>
        <rect x={barX} y="268" width={barW} height="30" rx="6" fill="var(--bg)" stroke="var(--line)" />
        <rect data-bar="chunk" x={barX} y="268" width={chunkW} height="30" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" class="bar" />
        <text x={barX} y="321" class="tiny">{t(phone ? 'orange = chunked · same time scale' : 'orange = chunked GAE scan · same 0–6 s scale', phone ? '橙 = 分块 · 同一时间刻度' : '橙 = 分块 GAE 扫描 · 共用 0–6 秒刻度')}</text>

        <g opacity={phase >= 3 ? 1 : 0} class="reveal" data-speedup={N.GAE_BENCH_SPEEDUP.toFixed(1)}>
          <rect x={phone ? 25 : 100} y="350" width={phone ? 250 : 520} height="66" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x={W / 2} y="379" text-anchor="middle" class="result">{N.GAE_BENCH_SERIAL_S.toFixed(6)} ÷ {N.GAE_BENCH_CHUNK_S.toFixed(6)} = {N.GAE_BENCH_SPEEDUP.toFixed(1)}×</text>
          <text x={W / 2} y="403" text-anchor="middle" class="small">{t('same GAE work · not whole training', '同一项 GAE 工作 · 不是完整训练')}</text>
        </g>
        <text x={W / 2} y="445" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Next: why must the serial scan wait?', '下一步：串行扫描为什么必须等？')}</text>
      {:else if step === 1}
        {#if phone}
          <text x="18" y="52" class="small">{t('δ = reward + discounted next value', 'δ = 奖励 + 折扣后的下一预期')}</text>
          <text x="18" y="74" class="small">{t('− current value · one-step difference', '− 当前预期 · 一步差值')}</text>
          <text x="18" y="96" class="small">{t('w = 0.5 decay per token', 'w = 每个 token 衰减 0.5 倍')}</text>
        {:else}
          <text x="36" y="53" class="label">{t('δ = reward + discounted next value − current value', 'δ = 奖励 + 折扣后的下一预期 − 当前预期')}</text>
          <text x="36" y="76" class="small">{t('one-step difference · w = 0.5 decay per token', '一步差值 · w = 每个 token 衰减 0.5 倍')}</text>
        {/if}
        <text x={W / 2} y={phone ? 122 : 104} text-anchor="middle" class="result">Aₜ = δₜ + 0.5 Aₜ₊₁ · A₄ = 0</text>
        {#each N.GAE_EXAMPLE_DELTAS.slice(0, 4) as delta, i}
          {@const show = phase >= 4 - i}
          {@const nextAdvantage = i === 3 ? 0 : N.GAE_EXAMPLE_SERIAL_FOUR[i + 1]}
          {#if !phone}
            <rect data-serial-index={i} x={25 + i * 175} y="130" width="155" height="145" rx="12" fill={show ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 4 - i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 - i ? 3 : 1} />
            <text x={102.5 + i * 175} y="157" text-anchor="middle" class="small strong">t{i} · δ{i} = {delta}</text>
            <g opacity={show ? 1 : 0} class="reveal">
              <text x={102.5 + i * 175} y="204" text-anchor="middle" class="result">A{i} = {N.GAE_EXAMPLE_SERIAL_FOUR[i]}</text>
              <text x={102.5 + i * 175} y="238" text-anchor="middle" class="tiny">{delta} + 0.5 × {nextAdvantage} = {N.GAE_EXAMPLE_SERIAL_FOUR[i]}</text>
            </g>
            {#if i > 0}
              <line x1={25 + i * 175 - 5} y1="202" x2={25 + (i - 1) * 175 + 160} y2="202" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#gae-arrow)" opacity={phase >= 5 - i ? 1 : 0} />
            {/if}
          {:else}
            <rect data-serial-index={i} x="45" y={150 + i * 95} width="210" height="80" rx="11" fill={show ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 4 - i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 - i ? 3 : 1} />
            <text x="150" y={172 + i * 95} text-anchor="middle" class="small strong">t{i} · δ{i} = {delta}</text>
            <g opacity={show ? 1 : 0} class="reveal">
              <text x="150" y={209 + i * 95} text-anchor="middle" class="small">A{i}: {delta} + 0.5 × {nextAdvantage} = {N.GAE_EXAMPLE_SERIAL_FOUR[i]}</text>
            </g>
            {#if i > 0}
              <line x1="150" y1={150 + i * 95 - 5} x2="150" y2={150 + (i - 1) * 95 + 85} stroke="var(--accent)" stroke-width="2.5" marker-end="url(#gae-arrow)" opacity={phase >= 5 - i ? 1 : 0} />
            {/if}
          {/if}
        {/each}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal" data-dependent-steps="4">
          <rect x={phone ? 25 : 110} y={phone ? 530 : 330} width={phone ? 250 : 500} height={phone ? 96 : 74} rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x={W / 2} y={phone ? ($lang === 'zh' ? 548 : 550) : 351} text-anchor="middle" class="result">4 {t('tokens → 4 dependent steps', '个 token → 4 次串行计算')}</text>
          <text x={W / 2} y={phone ? ($lang === 'zh' ? 574 : 572) : 376} text-anchor="middle" class="small">{t('the right-hand advantage finishes first;', '先算完右边的优势分，')}</text>
          <text x={W / 2} y={phone ? ($lang === 'zh' ? 600 : 594) : 399} text-anchor="middle" class="small">{t(phone ? 'an earlier position cannot finalize' : 'an earlier position cannot finalize until the advantage on its right exists', '才能算左边')}</text>
          {#if phone && $lang !== 'zh'}<text x={W / 2} y="616" text-anchor="middle" class="small">until the advantage on its right exists</text>{/if}
        </g>
        <text x={W / 2} y={phone ? 650 : 440} text-anchor="middle" class="small" opacity={phase >= 5 ? 1 : 0}>{t('Next: can a matrix remove these waits?', '下一步：矩阵能去掉这些等待吗？')}</text>
      {:else if step === 2}
        <text x={phone ? 18 : 36} y="57" class="label">A = δ Wᵀ · {t('same δ and w = 0.5', '同一组 δ 和 w = 0.5')}</text>
        {#each N.GAE_EXAMPLE_MATRIX as row, r}
          {@const cell = phone ? 42 : 55}
          {@const gx = phone ? 60 : 100}
          {@const gy = phone ? 135 : 125}
          {#each row as weight, c}
            <g opacity={phase >= (r === 0 ? 1 : 2) ? 1 : 0} class="reveal">
              <rect data-matrix-cell={`${r},${c}`} x={gx + c * cell} y={gy + r * cell} width={cell - 3} height={cell - 3} rx="4" fill={weight ? 'var(--accent-soft)' : 'var(--bg)'} stroke={weight ? 'var(--accent)' : 'var(--line)'} />
              <text x={gx + c * cell + (cell - 3) / 2} y={gy + r * cell + cell / 2 + 5} text-anchor="middle" class="tiny">{weight}</text>
            </g>
          {/each}
          <text x={gx - 12} y={gy + r * cell + cell / 2 + 5} text-anchor="end" class="tiny">t{r}</text>
        {/each}
        {#each N.GAE_EXAMPLE_DELTAS.slice(0, 4) as delta, c}
          {@const cell = phone ? 42 : 55}
          {@const gx = phone ? 60 : 100}
          {@const gy = phone ? 135 : 125}
          <text x={gx + c * cell + (cell - 3) / 2} y={gy - 12} text-anchor="middle" class="tiny">δ{c}={delta}</text>
        {/each}
        {#if !phone}
          <g opacity={phase >= 3 ? 1 : 0} class="reveal" data-matrix-output="serial-match">
            <text x="450" y="130" class="small strong">{t('all advantages together', '同时得到所有优势分')}</text>
            {#each N.GAE_EXAMPLE_SERIAL_FOUR as advantage, i}
              <text x="450" y={165 + i * 36} class="result">A{i} = {advantage}</text>
            {/each}
          </g>
          <text x="360" y="352" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>A0 = 1×1 + 2×0.5 + 3×0.25 + 4×0.125 = 3.25</text>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect x="80" y="390" width="560" height="86" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="420" text-anchor="middle" class="small strong">T = 4 → T² = 16 {t('weights', '个权重')}</text>
            <text x="360" y="451" text-anchor="middle" class="result">T = 131,072 → T² = {N.GAE_FULL_MATRIX_CELLS.toLocaleString('en-US')}</text>
          </g>
        {:else}
          <g opacity={phase >= 3 ? 1 : 0} class="reveal" data-matrix-output="serial-match">
            <text x="150" y="345" text-anchor="middle" class="small strong">{t('all advantages together', '同时得到所有优势分')}</text>
            <text x="150" y="375" text-anchor="middle" class="result">A = [3.25, 4.5, 5, 4]</text>
            <text x="150" y="420" text-anchor="middle" class="tiny">A0 = 1×1 + 2×0.5</text>
            <text x="150" y="443" text-anchor="middle" class="tiny">+ 3×0.25 + 4×0.125 = 3.25</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect x="25" y="480" width="250" height="118" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="510" text-anchor="middle" class="small strong">T = 4 → T² = 16</text>
            <text x="150" y="542" text-anchor="middle" class="tiny">T = 131,072 →</text>
            <text x="150" y="572" text-anchor="middle" class="result">{N.GAE_FULL_MATRIX_CELLS.toLocaleString('en-US')}</text>
          </g>
        {/if}
        <text x={W / 2} y={phone ? 640 : 510} text-anchor="middle" class="small" opacity={phase >= 5 ? 1 : 0}>{t('Next: can small chunks avoid the giant matrix?', '下一步：小块能避开巨型矩阵吗？')}</text>
      {:else if step === 3}
        <text x={phone ? 18 : 36} y={phone ? 52 : 57} class="label">C = {N.GAE_EXAMPLE_CHUNK_SIZE} · {t('one shared W for two local scans', '两个局部扫描共用同一个 W')}</text>
        <text x={phone ? 18 : 36} y={phone ? 74 : 80} class="small">{t('W is 4 × 4, not 8 × 8 · no second copy', 'W 是 4×4，不是 8×8，也没有第二份')}</text>
        {#if !phone}
          <rect data-colour-swatch="w" x="253" y="84" width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="374" y="95" text-anchor="middle" class="small strong">{t('blue = one shared W [4,4]', '蓝 = 一个共享 W [4,4]')}</text>
          <text x="374" y="116" text-anchor="middle" class="tiny">{t('rows: local output t · columns: local input k', '行：局部输出 t · 列：局部输入 k')}</text>
          <text x="139" y="155" text-anchor="middle" class="small strong">{t('two chunk rows · δ [2,4]', '两个小块行 · δ [2,4]')}</text>
          <rect data-colour-swatch="local" x="492" y="144" width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="604" y="155" text-anchor="middle" class="small strong">{t('orange = local L [2,4]', '橙 = 局部 L [2,4]')}</text>
          {#each N.GAE_EXAMPLE_MATRIX as row, r}
            {#each row as weight, c}
              <g opacity={phase >= 1 ? 1 : 0} class="reveal">
                <rect data-shared-w={`${r},${c}`} x={290 + c * 42} y={130 + r * 42} width="39" height="39" rx="4" fill={weight ? 'var(--accent-soft)' : 'var(--bg)'} stroke={weight ? 'var(--accent)' : 'var(--line)'} />
                <text x={309.5 + c * 42} y={155 + r * 42} text-anchor="middle" class="tiny">{weight}</text>
              </g>
            {/each}
          {/each}
          {#each N.GAE_EXAMPLE_CHUNKS as chunk, c}
            <text x="45" y={211 + c * 42} text-anchor="end" class="tiny">c{c}</text>
            {#each chunk as delta, k}
              <g opacity={phase >= 2 ? 1 : 0} class="reveal">
                <rect data-chunk-input={`${c},${k}`} x={55 + k * 42} y={185 + c * 42} width="39" height="39" rx="4" fill="var(--bg)" stroke="var(--line)" />
                <text x={74.5 + k * 42} y={210 + c * 42} text-anchor="middle" class="tiny">{delta}</text>
              </g>
            {/each}
            {#each N.GAE_EXAMPLE_MATRIX_LOCAL[c] as value, k}
              <g opacity={phase >= 3 + c ? 1 : 0} class="reveal">
                <rect data-chunk-output={`${c},${k}`} x={515 + k * 42} y={185 + c * 42} width="39" height="39" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x={534.5 + k * 42} y={210 + c * 42} text-anchor="middle" class="tiny">{value}</text>
              </g>
            {/each}
          {/each}
          <text x="247" y="235" text-anchor="middle" class="result">@</text>
          <text x="486" y="235" text-anchor="middle" class="result">=</text>
          <text x="374" y="325" text-anchor="middle" class="small" opacity={phase >= 1 ? 1 : 0}>Wᵀ</text>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x={W / 2} y="360" text-anchor="middle" class="equation">[1,2,3,4] @ Wᵀ → [3.25,4.5,5,4]</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal" data-local-scans="2">
            <text x={W / 2} y="392" text-anchor="middle" class="equation">[5,6,7,8] @ Wᵀ → [10.75,11.5,11,8]</text>
            <text x={W / 2} y="440" text-anchor="middle" class="result">1 W · 2 {t('independent local scans', '次独立局部扫描')}</text>
            <text x={W / 2} y="468" text-anchor="middle" class="small">{t('both rows read the same weights; neither waits', '两行读同一组权重，谁都不等另一块')}</text>
          </g>
        {:else}
          <rect data-colour-swatch="w" x="18" y="86" width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="94" text-anchor="middle" class="small strong w-number">{t('blue = one shared W [4,4]', '蓝 = 一个共享 W [4,4]')}</text>
          {#each N.GAE_EXAMPLE_MATRIX as row, r}
            {#each row as weight, c}
              <text data-shared-w={`${r},${c}`} x={85 + c * 43} y={112 + r * 18} text-anchor="middle" class="tiny w-number" opacity={phase >= 1 ? 1 : 0}>{weight}</text>
            {/each}
          {/each}
          {#each N.GAE_EXAMPLE_CHUNKS as chunk, c}
            {@const input = `[${chunk.join(',')}]`}
            {@const output = `[${N.GAE_EXAMPLE_MATRIX_LOCAL[c].join(',')}]`}
            <text x="150" y={196 + c * 24} text-anchor="middle" class="equation" opacity={phase >= 2 ? 1 : 0}>
              {input} @ Wᵀ → {#if phase >= 3 + c}<tspan class="l-number">{output}</tspan>{:else}?{/if}
            </text>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0} class="reveal" data-local-scans="2">
            <rect data-colour-swatch="local" x="18" y="230" width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="240" text-anchor="middle" class="small strong">{t('orange = local L · 2 independent scans', '橙 = 局部 L · 2 次独立扫描')}</text>
          </g>
        {/if}
        <text x={W / 2} y={phone ? 264 : 515} text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>{t('Next: what must cross the chunk boundary?', '下一步：块边界必须传什么？')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 36} y="52" class="label">A = L + weight × carry · weight = 0.5ᵈ</text>
        <text x={phone ? 18 : 36} y="76" class="small">d = {t('token distance to the next chunk', '到下一块的 token 距离')}</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal" data-carry={N.GAE_EXAMPLE_CARRY}>
          <rect x={phone ? 40 : 250} y="92" width="220" height="72" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y="120" text-anchor="middle" class="small strong">{t('from chunk 1 · one carry', '从 chunk 1 传来一个值')}</text>
          <text x={W / 2} y="148" text-anchor="middle" class="result">carry = A4 = {N.GAE_EXAMPLE_CARRY}</text>
          <line x1={W / 2} y1="168" x2={W / 2} y2="190" stroke="var(--gen)" stroke-width="3" marker-end="url(#gae-carry)" />
        </g>
        {#each N.GAE_EXAMPLE_LOCAL[0] as local, i}
          {@const show = phase >= 5 - i}
          {@const weight = N.GAE_EXAMPLE_CARRY_WEIGHTS[i]}
          {@const addition = weight * N.GAE_EXAMPLE_CARRY}
          {#if !phone}
            <text x="55" y={240 + i * 55} class="small strong">t{i} · d = {4 - i}</text>
            <text x="160" y={240 + i * 55} class="small">L = {local}</text>
            <text x="310" y={240 + i * 55} class="small">+ {weight} × {N.GAE_EXAMPLE_CARRY} = {addition}</text>
            <g opacity={show ? 1 : 0} class="reveal">
              <rect data-final-index={i} x="535" y={214 + i * 55} width="150" height="38" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="610" y={240 + i * 55} text-anchor="middle" class="small strong">A = {N.GAE_EXAMPLE_FULL[i]}</text>
            </g>
          {:else}
            <rect x="25" y={205 + i * 88} width="250" height="76" rx="10" fill={show ? 'var(--gen-soft)' : 'var(--bg)'} stroke={show ? 'var(--gen)' : 'var(--line)'} />
            <text x="40" y={227 + i * 88} class="small strong">t{i} · d = {4 - i} · L = {local}</text>
            <text x="40" y={250 + i * 88} class="tiny">+ {weight} × {N.GAE_EXAMPLE_CARRY} = {addition}</text>
            <text data-final-index={i} x="40" y={272 + i * 88} class="small strong" opacity={show ? 1 : 0}>A = {N.GAE_EXAMPLE_FULL[i]}</text>
          {/if}
        {/each}
        <g opacity={phase >= 6 ? 1 : 0} class="reveal" data-serial-match={N.GAE_EXAMPLE_MATCH}>
          <rect x={phone ? 25 : 110} y={phone ? 580 : 440} width={phone ? 250 : 500} height="70" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x={W / 2} y={phone ? 610 : 470} text-anchor="middle" class="result">8 / 8 {t('final values match serial GAE', '个结果都与串行 GAE 一致')}</text>
          <text x={W / 2} y={phone ? 635 : 495} text-anchor="middle" class="small">A0 = {N.GAE_EXAMPLE_FULL[0]} · A3 = {N.GAE_EXAMPLE_FULL[3]}</text>
        </g>
        <text x={W / 2} y={phone ? 710 : 530} text-anchor="middle" class="small" opacity={phase >= 6 ? 1 : 0}>{t('Next: what does Chunk-Scan still cost?', '下一步：Chunk-Scan 仍有什么成本？')}</text>
      {:else if step === 5}
        {#if !phone}
        <text x={phone ? 18 : 36} y="57" class="label">T = {N.GAE_BENCH_TOKENS.toLocaleString('en-US')} · C = {N.GAE_BENCH_CHUNK_SIZE}</text>
        <text x={phone ? 18 : 36} y="80" class="small">T/C = {N.GAE_BENCH_TOKENS.toLocaleString('en-US')}/{N.GAE_BENCH_CHUNK_SIZE} = {N.GAE_BENCH_CHUNKS} · {N.GAE_BENCH_CHUNKS} × C² = TC · {t('O(...) = cost growth', 'O(...) 表示成本增长')}</text>
        {#each [
          { title: 'SERIAL', titleZh: '串行', value: N.GAE_BENCH_TOKENS.toLocaleString('en-US'), valueZh: N.GAE_BENCH_TOKENS.toLocaleString('en-US'), body: 'dependent steps · one per token', bodyZh: '次依赖计算 · 每个 token 一次', note: 'no T² matrix', noteZh: '不用 T² 矩阵', tone: 'blue' },
          { title: 'FULL MATRIX', titleZh: '完整矩阵', value: N.GAE_FULL_MATRIX_CELLS.toLocaleString('en-US'), valueZh: N.GAE_FULL_MATRIX_CELLS.toLocaleString('en-US'), body: 'weight cells · T²', bodyZh: '个权重格 · T²', note: 'all outputs together', noteZh: '同时得到所有输出', tone: 'plain' },
          { title: 'CHUNK-SCAN', titleZh: '分块扫描', value: `${N.GAE_BENCH_CHUNKS} − 1 = ${N.GAE_BENCH_CARRIES}`, valueZh: `${N.GAE_BENCH_CHUNKS} − 1 = ${N.GAE_BENCH_CARRIES}`, body: 'time O(TC) · boundary carries', bodyZh: '时间 O(TC) · 次块间传递', note: `space O(T+C²) = ${N.GAE_CHUNK_MODEL_CELLS.toLocaleString('en-US')} cells`, noteZh: `空间 O(T+C²) = ${N.GAE_CHUNK_MODEL_CELLS.toLocaleString('en-US')} 格`, tone: 'orange' },
        ] as card, i}
          {@const show = phase >= i}
          {@const px = phone ? 25 : 25 + i * 235}
          {@const py = phone ? 95 + i * 130 : 100}
          {@const pw = phone ? 250 : 210}
          <g opacity={show ? 1 : 0} class="reveal" data-cost-card={card.title}>
            <rect x={px} y={py} width={pw} height={phone ? 115 : 180} rx="12" fill={card.tone === 'blue' ? 'var(--accent-soft)' : card.tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={card.tone === 'blue' ? 'var(--accent)' : card.tone === 'orange' ? 'var(--gen)' : 'var(--line)'} />
            <text x={px + 16} y={py + 28} class="small strong">{t(card.title, card.titleZh)}</text>
            <text x={px + 16} y={py + 59} class="result">{t(card.value, card.valueZh)}</text>
            <text x={px + 16} y={py + 86} class="tiny">{t(card.body, card.bodyZh)}</text>
            <text x={px + 16} y={py + 109} class="tiny">{t(card.note, card.noteZh)}</text>
          </g>
        {/each}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={barX} y={phone ? 505 : 335} class="small strong">{t('serial GAE', '串行 GAE')} · {N.GAE_BENCH_SERIAL_S.toFixed(6)} s</text>
          <rect x={barX} y={phone ? 520 : 350} width={barW} height="25" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <rect data-final-bar="serial" x={barX} y={phone ? 520 : 350} width={barW * N.GAE_BENCH_SERIAL_S / N.GAE_BENCH_SCALE_S} height="25" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={barX} y={phone ? 565 : 400} class="small strong">chunk 256 · {N.GAE_BENCH_CHUNK_S.toFixed(6)} s</text>
          <rect x={barX} y={phone ? 580 : 415} width={barW} height="25" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <rect data-final-bar="chunk" x={barX} y={phone ? 580 : 415} width={barW * N.GAE_BENCH_CHUNK_S / N.GAE_BENCH_SCALE_S} height="25" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y="475" text-anchor="middle" class="result">{N.GAE_BENCH_SERIAL_S.toFixed(6)} ÷ {N.GAE_BENCH_CHUNK_S.toFixed(6)} = {N.GAE_BENCH_SPEEDUP.toFixed(1)}× · GAE only</text>
          <text data-actor-loss-consumer="8/8" x={W / 2} y="503" text-anchor="middle" class="small strong">{t('NEW CONSUMER SKETCH · Step 5: 8/8 advantages → actor loss input · Ch. 8 Step 4 type', '新增消费者示意 · 第 5 步：8/8 优势分 → actor loss 输入 · Ch. 8 Step 4 同类型接口')}</text>
          <text x={W / 2} y="530" text-anchor="middle" class="small">{t('no Ch. 8 records inserted · same GAE ≠ same full training', '不写入 Ch. 8 的既有记录 · GAE 相同不等于完整训练相同')}</text>
          <text data-next-chapter-mechanism="deltas_flat @ M" x={W / 2} y="557" text-anchor="middle" class="small">Ch. 20 Step 6 · deltas_flat @ M · {t('same local-matrix mechanism · new uneven example', '同一局部矩阵机制 · 改用不等长新例')}</text>
          <text data-next-chapter-question="variable-length-gae" x={W / 2} y="585" text-anchor="middle" class="small strong">{t('Next: how can uneven answers share one GAE batch?', '下一章：不等长回答怎样共用一次 GAE 合批？')}</text>
        </g>
        {:else}
          <text x="18" y="48" class="label">T/C = {N.GAE_BENCH_TOKENS.toLocaleString('en-US')}/{N.GAE_BENCH_CHUNK_SIZE} = {N.GAE_BENCH_CHUNKS}</text>
          <text x="18" y="66" class="small">{t('O(...) = cost growth · 512 × C² = TC work', 'O(...) 表示成本增长 · 512 × 每块 C² = TC 工作')}</text>
          <g opacity={phase >= 0 ? 1 : 0} class="reveal" data-cost-card="SERIAL">
            <rect x="18" y="81" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="36" y="90" class="tiny">{t('SERIAL · 131,072 dependent steps · no T² matrix', '串行 · 131,072 次依赖计算 · 不用 T² 矩阵')}</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal" data-cost-card="FULL MATRIX">
            <rect x="18" y="103" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" />
            <text x="36" y="112" class="tiny">{t('FULL MATRIX · 17,179,869,184 cells · T²', '完整矩阵 · 17,179,869,184 格 · T²')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal" data-cost-card="CHUNK-SCAN">
            <rect x="18" y="121" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="36" y="130" class="tiny">{t('CHUNK-SCAN · time O(TC) · 511 carries', '分块扫描 · 时间 O(TC) · 511 次传递')}</text>
            <text x="36" y="150" class="tiny">{t('space', '空间')} O(T+C²) = {N.GAE_CHUNK_MODEL_CELLS.toLocaleString('en-US')} {t('cells', '格')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x="18" y="170" class="tiny">{t('serial', '串行')} · {N.GAE_BENCH_SERIAL_S.toFixed(6)} s</text>
            <rect x="150" y="160" width="132" height="10" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-final-bar="serial" x="150" y="160" width={132 * N.GAE_BENCH_SERIAL_S / N.GAE_BENCH_SCALE_S} height="10" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="18" y="192" class="tiny">chunk 256 · {N.GAE_BENCH_CHUNK_S.toFixed(6)} s</text>
            <rect x="150" y="182" width="132" height="10" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-final-bar="chunk" x="150" y="182" width={132 * N.GAE_BENCH_CHUNK_S / N.GAE_BENCH_SCALE_S} height="10" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <text data-actor-loss-consumer="8/8" x="150" y="206" text-anchor="middle" class="tiny strong">{t('8/8 advantages → actor loss · Ch. 8 Step 4 type', '8/8 优势分 → actor loss · Ch. 8 Step 4 同类型接口')}</text>
            <text x="150" y="223" text-anchor="middle" class="tiny">{t('new interface sketch · no Ch. 8 records', '新增接口示意 · 不写入 Ch. 8 记录')}</text>
            <text data-next-chapter-mechanism="deltas_flat @ M" x="150" y="241" text-anchor="middle" class="tiny">Ch. 20 Step 6 · deltas_flat @ M · {t('same local matrix', '同一局部矩阵')}</text>
            <text x="150" y="258" text-anchor="middle" class="tiny">{t('new uneven example · same GAE ≠ same training', '改用不等长新例 · GAE 相同不等于训练相同')}</text>
            <text data-next-chapter-question="variable-length-gae" x="150" y="276" text-anchor="middle" class="small strong">{t('Next: how can uneven answers share GAE?', '下一章：不等长回答怎样合批 GAE？')}</text>
          </g>
        {/if}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote" class:footnote-large={step === 3 || step === 5}>{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 14px; font-weight: 650; fill: var(--fg); }
  .equation { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .w-number { fill: var(--accent); }
  .l-number { fill: var(--gen); }
  @media (min-width: 601px) {
    .footnote-large { font-size: 13px; }
    .cost-step .tiny { font-size: 13px; }
  }
  .bar { transition: width 800ms; }
  .reveal { transition: opacity 400ms; }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 11px; }
    .result { font-size: 12px; }
    .equation { font-size: 10.5px; }
  }
  @media (prefers-reduced-motion: reduce) { .bar, .reveal { transition: none; } }
</style>
