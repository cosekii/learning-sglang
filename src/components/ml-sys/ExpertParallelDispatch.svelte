<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { EP_ASSIGNMENTS as A, EP_COUNTS as C, EP_EXAMPLE as D } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Four tokens choose two experts each, making eight jobs. Those experts sit on two different GPUs.',
    captionZh: '4 个 token 各选 2 个专家，共 8 份工作。专家分布在两张 GPU 上。',
    title: 'One token needs experts on two GPUs', titleZh: '一个 token 需要两张卡上的专家',
    mobileTitle: 'Experts on two GPUs', mobileTitleZh: '专家在两张卡上',
    foot: 'Constructed placement · expert weights stay on their assigned GPUs.',
    footZh: '构造布局 · 专家权重留在各自 GPU 上。',
    mobileFoot: 'Constructed placement · weights stay put.', mobileFootZh: '构造布局 · 权重不移动。',
    phaseCount: 6, desktopH: 600, phoneH: 900,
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
  const gpuExperts = (gpu: number) => [gpu * 2, gpu * 2 + 1];
  const expertRows = (expert: number) => A.filter((assignment) => assignment.expert === expert);
  const localRow = (expert: number) => {
    const row = expertRows(expert).find((assignment) => !assignment.remote);
    if (!row) throw new Error(`Expert ${expert} needs one local row in this constructed example`);
    return row;
  };
  const weight = (value: number) => value.toFixed(1);
  const sceneGpu = (rank: number, y = 140, h = 330, gap = 30) => phone
    ? { x: 18, y: y + rank * (h + gap), w: 264, h }
    : { x: 25 + rank * 360, y, w: 320, h };
  const remotePoint = (assignment: (typeof A)[number], destination: boolean) => {
    const routeIndex = D.routes.filter((route) => route.origin === assignment.origin).findIndex((route) => route.token === assignment.token);
    const gpu = destination ? assignment.gpu : assignment.origin;
    const p = sceneGpu(gpu, 150, 340, 40);
    return {
      x: p.x + 18,
      y: destination
        ? p.y + 104 + (assignment.expert % 2) * 105
        : p.y + 230 + routeIndex * 45,
    };
  };
  const contributionPoint = (assignment: (typeof A)[number], destination: boolean) => {
    const routeIndex = D.routes.filter((route) => route.origin === assignment.origin).findIndex((route) => route.token === assignment.token);
    const gpu = destination ? assignment.origin : assignment.gpu;
    const p = sceneGpu(gpu, 150, 340, 40);
    return {
      x: p.x + 18,
      y: destination
        ? p.y + 240 + routeIndex * 45
        : p.y + 104 + (assignment.expert % 2) * 105,
    };
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('EP = different experts on different GPUs', 'EP = 不同专家放在不同 GPU 上') : t('Expert parallelism (EP) = different expert networks on different GPUs', '专家并行（EP）= 把不同专家网络放在不同 GPU 上')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('4 tokens × 2 = 8 jobs · 2 GPUs', '4 个 token × 2 = 8 份工作 · 2 张卡') : t('4 tokens × 2 choices = 8 expert jobs · 2 GPUs × 2 experts', '4 个 token × 2 个选择 = 8 份专家工作 · 2 张卡 × 2 个专家')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('token activation', 'token 激活')} <tspan fill="var(--gen)">■</tspan> {t('expert weights', '专家权重')}</text>
        {#each [0, 1] as gpu}
          {@const p = sceneGpu(gpu)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 16} y={p.y + 30} class="small strong">GPU {gpu}</text>
          {#each gpuExperts(gpu) as expert}
            <rect x={p.x + 16} y={p.y + 52 + (expert % 2) * 62} width={p.w - 32} height="48" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={p.x + 28} y={p.y + 82 + (expert % 2) * 62} class="tiny strong">E{expert} · {t('expert weights', '专家权重')}</text>
          {/each}
          {#each D.routes.filter((route) => route.origin === gpu) as route, i}
            {@const visible = phase >= gpu * 2 + i + 1}
            <g opacity={visible ? 1 : 0} class="reveal">
              <rect data-placement-token={route.token} x={p.x + 16} y={p.y + 194 + i * 48} width={p.w - 32} height="36" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={p.x + 28} y={p.y + 218 + i * 48} class="tiny strong">{route.token} · {route.activation}</text>
            </g>
          {/each}
        {/each}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 842 : 520} text-anchor="middle" class="result">t0 → E0 · GPU 0 + E2 · GPU 1</text>
          <text x={W / 2} y={phone ? 872 : 554} text-anchor="middle" class="small">{t('How do x0 and its expert result cross?', 'x0 和专家结果怎样跨卡往返？')}</text>
        </g>
      {/if}

      {#if step === 1}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('router = choose experts + weights', 'router = 选专家并配权重') : t('router = chooses experts and a weight for each choice', 'router = 给每个 token 选专家，并给每个选择配权重')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('top 2 · weights sum to 1', 'top 2 · 权重之和为 1') : t('Constructed top-2 output · each row’s weights sum to 1', '构造的 top-2 输出 · 每行权重之和为 1')}</text>
        <text data-router-count x={phone ? 282 : 690} y="114" text-anchor="end" class="tiny strong">{Math.min(phase, 4) * 2} / {C.assignments} {t('assignments', '个选择')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('selected expert and weight', '选中的专家与权重')}</text>
        {#each D.routes as route, i}
          {@const y = phone ? 140 + i * 112 : 140 + i * 88}
          <rect x={phone ? 18 : 35} {y} width={phone ? 264 : 650} height={phone ? 94 : 70} rx="9" fill={phase > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase > i ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 32 : 52} y={y + 27} class="small strong">{route.token} · {route.activation}</text>
          {#if phase > i}
            <text data-route-row={route.token} x={phone ? 32 : 170} y={y + (phone ? 55 : 27)} class="tiny">E{route.choices[0].expert} · {weight(route.choices[0].weight)} + E{route.choices[1].expert} · {weight(route.choices[1].weight)}</text>
            <text x={phone ? 32 : 170} y={y + (phone ? 80 : 53)} class="tiny">{weight(route.choices[0].weight)} + {weight(route.choices[1].weight)} = 1</text>
          {:else}
            <text x={phone ? 32 : 170} y={y + 27} class="tiny">{t('waiting for two choices', '等待两个选择')}</text>
          {/if}
        {/each}
        <text x={W / 2} y={phone ? 630 : 520} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>4 × 2 = {C.assignments} {t('expert assignments', '个专家选择')}</text>
      {/if}

      {#if step === 2}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('dispatch = activations go to expert GPUs', 'dispatch = 激活发往专家所在卡') : t('dispatch = move activations to the selected experts’ GPUs', 'dispatch = 把激活送到所选专家所在的 GPU')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('1 remote + 1 local choice per token', '每 token：1 个远端 + 1 个本地') : t('One remote choice per token · local choices do not cross', '每个 token 有一个远端选择 · 本地选择不跨卡')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('activation moving to an expert', '发往专家的激活')}</text>
        {#each [0, 1] as gpu}
          {@const p = sceneGpu(gpu, 150, 340, 40)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 16} y={p.y + 30} class="small strong">GPU {gpu}</text>
          {#each gpuExperts(gpu) as expert}
            <text x={p.x + 18} y={p.y + 82 + (expert % 2) * 105} class="tiny strong">E{expert}</text>
            <text x={p.x + 58} y={p.y + 82 + (expert % 2) * 105} class="tiny">{t('local', '本地')} {expertRows(expert).find((row) => !row.remote)?.token}</text>
          {/each}
          {#each D.routes.filter((route) => route.origin === gpu) as route, i}
            <text x={p.x + 18} y={p.y + 224 + i * 45} class="tiny">{route.token} · {route.activation}</text>
          {/each}
        {/each}
        {#each A.filter((assignment) => assignment.remote) as assignment}
          {@const start = remotePoint(assignment, false)}
          {@const end = remotePoint(assignment, true)}
          {@const arrived = phase >= (assignment.origin === 0 ? 1 : 2)}
          {@const point = arrived ? end : start}
          <g data-dispatch-token={assignment.token} transform={`translate(${point.x} ${point.y})`} class="moving">
            <rect width={phone ? 116 : 132} height="34" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="10" y="22" class="tiny strong">{assignment.activation} → E{assignment.expert}</text>
          </g>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text data-dispatch-count x={W / 2} y={phone ? 900 : 565} text-anchor="middle" class="result">4 local + 4 cross = {C.assignments} {t('expert rows', '个专家输入行')}</text>
          <text x={W / 2} y={phone ? 930 : 600} text-anchor="middle" class="small">{phone ? t('Activations cross · attention KV stays home', '激活跨卡 · attention KV 留原卡') : t('Only current activations cross; attention KV stays with its request.', '只有当前激活跨卡；attention KV 留在原请求所在卡。')}</text>
        </g>
      {/if}

      {#if step === 3}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Each expert writes 2 outputs', '每个专家写 2 份输出') : t('Each expert reads its assigned rows and writes one output per row', '每个专家读取分到的行，并为每行写一份输出')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('2 rows each · constructed, not guaranteed', '各 2 行 · 构造例，不作保证') : t('Constructed equal groups · 2 rows per expert, not a load guarantee', '构造的均匀分组 · 每专家 2 行，不是负载保证')}</text>
        <text data-expert-output-count x={phone ? 282 : 690} y="114" text-anchor="end" class="tiny strong">{Math.min(phase, 4) * 2} / {C.assignments} {t('outputs', '份输出')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('input row', '输入行')} <tspan fill="var(--gen)">■</tspan> {t('expert output', '专家输出')}</text>
        {#each [0, 1, 2, 3] as expert}
          {@const gpu = Math.floor(expert / 2)}
          {@const p = sceneGpu(gpu, 150, 340, 40)}
          {@const y = p.y + 60 + (expert % 2) * 130}
          <rect x={p.x + 14} {y} width={p.w - 28} height="112" rx="9" fill="var(--bg)" stroke={phase > expert ? 'var(--gen)' : 'var(--line)'} />
          <text x={p.x + 26} y={y + 25} class="small strong">E{expert} · GPU {gpu}</text>
          <text x={p.x + 26} y={y + 51} class="tiny">in: {expertRows(expert).map((row) => row.activation).join(', ')}</text>
          {#if phase > expert}
            <text data-expert-output={expert} x={p.x + 26} y={y + 84} class="tiny" fill="var(--gen)">out: {expertRows(expert).map((row) => `f${expert}(${row.activation})`).join(', ')}</text>
          {:else}
            <text x={p.x + 26} y={y + 84} class="tiny">{t('waiting to compute', '等待计算')}</text>
          {/if}
        {/each}
        <text x={W / 2} y={phone ? 900 : 570} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>8 {t('rows in', '行输入')} → 8 {t('expert outputs', '份专家输出')}</text>
      {/if}

      {#if step === 4}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Weight outputs · return them home', '输出乘权重 · 送回原卡') : t('Normal DeepEP weights local expert outputs before combine returns them', 'normal DeepEP 先给本地专家输出乘权重，再由 combine 送回')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('Each result keeps its token id', '每份结果保留 token 身份') : t('Every contribution keeps its original token identity', '每份贡献都保留原 token 的身份')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--gen)">■</tspan> {t('weighted contribution returning home', '加权贡献返回原卡')}</text>
        {#each [0, 1] as gpu}
          {@const p = sceneGpu(gpu, 150, 340, 40)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 16} y={p.y + 30} class="small strong">GPU {gpu}</text>
          {#each gpuExperts(gpu) as expert}
            <text x={p.x + 18} y={p.y + 82 + (expert % 2) * 105} class="tiny strong">E{expert} · {phase >= 1 ? `${weight(localRow(expert).weight)}·f${expert}(${localRow(expert).activation})` : t('weighted outputs', '加权输出')}</text>
          {/each}
          {#each D.routes.filter((route) => route.origin === gpu) as route, i}
            <text x={p.x + 18} y={p.y + 224 + i * 45} class="tiny">{route.token} · {t('original position', '原位置')}</text>
          {/each}
        {/each}
        {#each A.filter((assignment) => assignment.remote) as assignment}
          {@const start = contributionPoint(assignment, false)}
          {@const end = contributionPoint(assignment, true)}
          {@const arrived = phase >= (assignment.origin === 0 ? 2 : 3)}
          {@const point = arrived ? end : start}
          <g data-contribution={assignment.token} transform={`translate(${point.x} ${point.y})`} class="moving" opacity={phase >= 1 ? 1 : 0}>
            <rect width={phone ? 138 : 152} height="34" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="9" y="22" class="tiny strong">{weight(assignment.weight)}·f{assignment.expert}({assignment.activation})</text>
          </g>
        {/each}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <text data-return-count x={W / 2} y={phone ? 900 : 565} text-anchor="middle" class="result">4 {t('remote contributions returned', '份远端贡献已返回')}</text>
          <text x={W / 2} y={phone ? 930 : 600} text-anchor="middle" class="small">0.4·f2(x0) → t0 · 0.5·f0(x2) → t2</text>
        </g>
      {/if}

      {#if step === 5}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('combine = add contributions per token', 'combine = 按 token 把贡献相加') : t('combine = add weighted expert contributions at each original token', 'combine = 在原 token 位置把加权专家贡献相加')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('Weights stay · activations + results cross', '权重不动 · 激活和结果跨卡') : t('Expert weights stayed put · only activations and results crossed', '专家权重未移动 · 只有激活和结果跨卡')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('final token output', '最终 token 输出')}</text>
        {#each D.routes as route, i}
          {@const y = phone ? 140 + i * 130 : 140 + i * 92}
          {@const visible = phase > i}
          <rect x={phone ? 18 : 30} {y} width={phone ? 264 : 660} height={phone ? 108 : 74} rx="9" fill={visible ? 'var(--accent-soft)' : 'var(--bg)'} stroke={visible ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 32 : 48} y={y + 28} class="small strong">{route.token} · {t('original position', '原位置')}</text>
          {#if visible}
            <text data-final-output={route.token} x={phone ? 32 : 160} y={y + (phone ? 57 : 28)} class="tiny strong">y{i} = {weight(route.choices[0].weight)}·f{route.choices[0].expert}({route.activation}) + {weight(route.choices[1].weight)}·f{route.choices[1].expert}({route.activation})</text>
            <text x={phone ? 32 : 160} y={y + (phone ? 84 : 55)} class="tiny">2 {t('contributions', '份贡献')} → 1 {t('token output', '份 token 输出')}</text>
          {:else}
            <text x={phone ? 32 : 160} y={y + 28} class="tiny">{t('waiting for both contributions', '等待两份贡献')}</text>
          {/if}
        {/each}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <text data-final-count x={W / 2} y={phone ? 690 : 540} text-anchor="middle" class="result">8 {t('expert outputs', '份专家输出')} → 4 {t('token outputs', '份 token 输出')}</text>
          <text x={W / 2} y={phone ? 730 : 575} text-anchor="middle" class="small">{phone ? t('2 rows each here · other batches may differ', '本例各 2 行 · 其他批次可不同') : t('This example has 2 rows per expert; other batches can be uneven.', '本例每个专家 2 行；其他批次可以不均匀。')}</text>
        </g>
      {/if}

      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 17px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: none; }
  .moving { transition: transform 650ms ease; }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step] :is(.tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .moving { transition: none; } }
</style>
