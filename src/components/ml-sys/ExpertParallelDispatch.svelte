<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { EP_ASSIGNMENTS as A, EP_COUNTS as C, EP_EXAMPLE as D, EP_HOTSPOT as HOT } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const hotTotal = HOT.expertRows.reduce((sum, rows) => sum + rows, 0);
  const steps = [{
    caption: `${C.tokens} tokens choose ${D.topK} experts each, making ${C.assignments} jobs. Those experts sit on ${D.worldSize} different GPUs.`,
    captionZh: `${C.tokens} 个 token 各选 ${D.topK} 个专家，共 ${C.assignments} 份工作。专家分布在 ${D.worldSize} 张 GPU 上。`,
    title: 'One token needs experts on two GPUs', titleZh: '一个 token 需要两张卡上的专家',
    mobileTitle: 'Experts on two GPUs', mobileTitleZh: '专家在两张卡上',
    foot: 'Constructed placement · expert weights stay on their assigned GPUs.',
    footZh: '构造布局 · 专家权重留在各自 GPU 上。',
    mobileFoot: 'Constructed placement · weights stay put.', mobileFootZh: '构造布局 · 权重不移动。',
    phaseCount: 6, desktopH: 600, phoneH: 900,
  }, {
    caption: `The router gives every token ${D.topK} experts and ${D.topK} weights. These constructed weights sum to one per token.`,
    captionZh: `router 给每个 token 选 ${D.topK} 个专家并配权重。本例每个 token 的权重和为 1。`,
    title: 'The router chooses experts and weights', titleZh: 'router 选出专家和权重',
    mobileTitle: 'Experts + weights', mobileTitleZh: '专家与权重',
    foot: 'Constructed top-2 output · renormalize enabled in this example.',
    footZh: '构造的 top-2 输出 · 本例启用 renormalize。',
    mobileFoot: 'Constructed output · weights renormalized.', mobileFootZh: '构造输出 · 权重已归一化。',
    phaseCount: 6, desktopH: 600, phoneH: 700,
  }, {
    caption: `Dispatch uses All-to-All to reach the selected experts. ${C.remote} copies cross GPUs; ${C.local} stay local.`,
    captionZh: `dispatch 用 All-to-All 把激活送到选中的专家。${C.remote} 份跨卡，${C.local} 份留在本卡。`,
    title: 'Dispatch delivers activations to expert GPUs', titleZh: 'dispatch 把激活送到专家所在卡',
    mobileTitle: 'Activations to experts', mobileTitleZh: '激活发往专家',
    foot: 'Normal DeepEP dispatch · constructed routes; no KV movement or timing measured.',
    footZh: 'normal DeepEP dispatch · 构造路由 · 不搬 KV，也不测耗时。',
    mobileFoot: 'Constructed dispatch · KV and time stay unmeasured.', mobileFootZh: '构造 dispatch · 不搬 KV，不测时。',
    phaseCount: 6, desktopH: 630, phoneH: 1000,
  }, {
    caption: `More token rows mean more expert work. GPU 0 finishes ${HOT.gpuRows[0]} rows, then waits for GPU 1's ${HOT.gpuRows[1]}.`,
    captionZh: `token 行越多，专家计算越多。GPU 0 算完 ${HOT.gpuRows[0]} 行，再等 GPU 1 算完 ${HOT.gpuRows[1]} 行。`,
    title: 'A hot expert makes the other GPU wait', titleZh: '热门专家让另一张卡等待',
    mobileTitle: 'Hot expert · GPU 0 waits', mobileTitleZh: '热门专家 · GPU 0 等待',
    foot: 'Constructed calls and slots · no internal math or real timing.',
    footZh: '构造调用与教学格 · 不展开专家内部公式，也不测真实耗时。',
    mobileFoot: 'Constructed calls and slots · no real timing.', mobileFootZh: '构造调用与教学格 · 不测真实耗时。',
    phaseCount: 9, desktopH: 650, phoneH: 850,
  }, {
    caption: `Combine uses All-to-All again to return weighted parts. Each GPU first weights its expert outputs per token.`,
    captionZh: `combine 再用 All-to-All 送回加权部分。每卡先按 token 给专家输出乘权重。`,
    title: 'Weight each GPU’s part before returning it', titleZh: '先算每卡的加权部分，再返回',
    mobileTitle: 'Weight · return parts', mobileTitleZh: '加权 · 返回部分',
    foot: 'Normal DeepEP combine · one selected expert per GPU per token in this example.',
    footZh: 'normal DeepEP combine · 本例每 token 在每卡选一个专家。',
    mobileFoot: 'Constructed combine · one choice per GPU.', mobileFootZh: '构造 combine · 每卡一个选择。',
    phaseCount: 7, desktopH: 650, phoneH: 1000,
  }, {
    caption: `Each token adds its local and remote weighted parts. For the next batch, time both exchanges and count each expert's rows.`,
    captionZh: `每个 token 相加本地与远端的加权部分。下一批要测两次交换的耗时，并数每个专家实际收到的行。`,
    title: 'Two weighted parts become one token output', titleZh: '两份加权部分合成一份 token 输出',
    mobileTitle: 'Two parts → one output', mobileTitleZh: '两份部分 → 一份输出',
    foot: 'Constructed summary and next-batch counterexample · no timing measured.',
    footZh: '构造总结与下一批反例 · 未测真实耗时。',
    mobileFoot: 'Constructed example · no timing measured.', mobileFootZh: '构造示例 · 未测真实耗时。',
    phaseCount: 7, desktopH: 740, phoneH: 1100,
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
  const repeats = (index: number) => [2, 3, 4].includes(index);
  $effect(() => {
    const count = steps[step].phaseCount;
    const repeating = repeats(step);
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      if (repeating) {
        const ms = count * PHASE_MS + REST_MS;
        timers.push(setTimeout(run, ms));
        nextLap(ms);
      }
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const gpuExperts = (gpu: number) => [gpu * 2, gpu * 2 + 1];
  const expertRows = (expert: number) => A.filter((assignment) => assignment.expert === expert);
  const originalRows = (gpu: number) => gpuExperts(gpu).flatMap((expert) => expertRows(expert));
  const hotspotRows = (gpu: number) => gpuExperts(gpu).flatMap((expert) => Array.from({ length: HOT.expertRows[expert] }, () => expert));
  const outputLaneY = (gpu: number, hotspot: boolean) => phone
    ? (hotspot ? 507 : 223) + gpu * (hotspot ? 93 : 65)
    : (hotspot ? 415 : 205) + gpu * (hotspot ? 50 : 45);
  const hotspotX = (slot: number) => (phone ? 30 : 140) + slot * ((phone ? 44 : 62) + (phone ? 6 : 8));
  const hotExpert = HOT.expertRows.indexOf(Math.max(...HOT.expertRows));
  const hotCountLabel = HOT.expertRows.map((rows, expert) => `E${expert}:${rows}`).join(' · ');
  const localRow = (expert: number) => {
    const row = expertRows(expert).find((assignment) => !assignment.remote);
    if (!row) throw new Error(`Expert ${expert} needs one local row in this constructed example`);
    return row;
  };
  const weight = (value: number) => value.toFixed(1);
  const spotlight = D.routes[0];
  const spotlightLocal = spotlight.choices.find((choice) => choice.gpu === spotlight.origin)!;
  const spotlightRemote = spotlight.choices.find((choice) => choice.gpu !== spotlight.origin)!;
  const sceneGpu = (rank: number, y = 140, h = 330, gap = 30) => phone
    ? { x: 18, y: y + rank * (h + gap), w: 264, h }
    : { x: 25 + rank * 360, y, w: 320, h };
  const remotePoint = (assignment: (typeof A)[number], destination: boolean) => {
    const routeIndex = D.routes.filter((route) => route.origin === assignment.origin).findIndex((route) => route.token === assignment.token);
    const gpu = destination ? assignment.gpu : assignment.origin;
    const p = sceneGpu(gpu, 150, 340, 40);
    return {
      x: p.x + (phone ? 128 : 150),
      y: destination
        ? p.y + 62 + (assignment.expert % 2) * 105
        : p.y + 208 + routeIndex * 45,
    };
  };
  const contributionPoint = (assignment: (typeof A)[number], destination: boolean) => {
    const routeIndex = D.routes.filter((route) => route.origin === assignment.origin).findIndex((route) => route.token === assignment.token);
    const gpu = destination ? assignment.origin : assignment.gpu;
    const p = sceneGpu(gpu, 150, 340, 40);
    return {
      x: p.x + (phone ? 128 : 150),
      y: destination
        ? p.y + 208 + routeIndex * 45
        : p.y + 62 + (assignment.expert % 2) * 105,
    };
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && repeats(step)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('MoE = several experts · EP = different GPUs', 'MoE = 多套专家 · EP 分到不同卡') : t('Mixture of Experts (MoE) = several expert networks · EP puts them on different GPUs', 'Mixture of Experts（MoE）= 多套专家网络 · EP 把不同专家放到不同 GPU')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t(`${C.tokens} tokens × ${D.topK} = ${C.assignments} jobs · ${D.worldSize} GPUs`, `${C.tokens} 个 token × ${D.topK} = ${C.assignments} 份工作 · ${D.worldSize} 张卡`) : t(`${C.tokens} tokens × ${D.topK} choices = ${C.assignments} expert jobs · ${D.worldSize} GPUs × ${D.expertsPerGpu} experts`, `${C.tokens} 个 token × ${D.topK} 个选择 = ${C.assignments} 份专家工作 · ${D.worldSize} 张卡 × ${D.expertsPerGpu} 个专家`)}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {phone ? t('activation', '激活') : t('token activation', 'token 激活')} <tspan fill="var(--gen)">■</tspan> {phone ? t('expert parameters', '专家参数') : t('expert weights = network parameters', '专家权重 = 网络参数')}</text>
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
          <text x={W / 2} y={phone ? 842 : 520} text-anchor="middle" class="result">{spotlight.token} → E{spotlightLocal.expert} · GPU {spotlightLocal.gpu} + E{spotlightRemote.expert} · GPU {spotlightRemote.gpu}</text>
          <text x={W / 2} y={phone ? 872 : 554} text-anchor="middle" class="small">{t('How do x0 and its expert result cross?', 'x0 和专家结果怎样跨卡往返？')}</text>
        </g>
      {/if}

      {#if step === 1}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('routing weight = output share · not stored weights', '路由权重 = 输出占比 · 不是专家参数') : t('routing weight = an expert output’s share, not the expert’s stored weights', '路由权重 = 专家输出所占的份额，不是专家保存的权重参数')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t(`Constructed top ${D.topK} · these weights sum to 1`, `构造 top ${D.topK} · 本例权重和为 1`) : t(`Constructed top-${D.topK} output · each row’s weights sum to 1`, `构造的 top-${D.topK} 输出 · 每行权重之和为 1`)}</text>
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
            <text x={phone ? 32 : 170} y={y + (phone ? 55 : 53)} class="tiny">{t('waiting for two choices', '等待两个选择')}</text>
          {/if}
        {/each}
        <text x={W / 2} y={phone ? 630 : 520} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{C.tokens} × {D.topK} = {C.assignments} {t('expert assignments', '个专家选择')}</text>
      {/if}

      {#if step === 2}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('dispatch = All-to-All · GPUs swap activations', 'dispatch = All-to-All · 各卡互发激活') : t('dispatch = All-to-All · every GPU sends and receives activations', 'dispatch = All-to-All · 每张 GPU 都发送并接收激活')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t(`${C.remote / C.tokens} remote + ${C.local / C.tokens} local per token`, `每 token：${C.remote / C.tokens} 远端 + ${C.local / C.tokens} 本地`) : t('One remote choice per token · local choices do not cross', '每个 token 有一个远端选择 · 本地选择不跨卡')}</text>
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
        {#key lap}
          {#each A.filter((assignment) => assignment.remote) as assignment, i}
            {@const start = remotePoint(assignment, false)}
            {@const end = remotePoint(assignment, true)}
            {@const arrived = phase >= i + 1}
            {@const point = arrived ? end : start}
            <g data-dispatch-token={assignment.token} data-arrived={arrived} transform={`translate(${point.x} ${point.y})`} class="moving">
              <rect width={phone ? 116 : 132} height="34" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="10" y="22" class="tiny strong">{assignment.activation} → E{assignment.expert}</text>
            </g>
          {/each}
        {/key}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <text data-dispatch-count x={W / 2} y={phone ? 905 : 550} text-anchor="middle" class="result">{C.local} local + {C.remote} cross = {C.assignments} {t('expert rows', '个专家输入行')}</text>
          <text x={W / 2} y={phone ? 940 : 585} text-anchor="middle" class="small">{phone ? t('Activations + expert ids/weights move · KV stays', '激活 + 专家编号/权重移动 · KV 留原卡') : t('Dispatch carries activations and routing data; attention KV stays with its request.', 'dispatch 携带激活与路由数据；attention KV 留在原请求所在卡。')}</text>
        </g>
      {/if}

      {#if step === 3}
        <text x={phone ? 18 : 30} y="58" class="label">{t('one cell = one expert output for one token row', '一格 = 一个专家为一行 token 算出的输出')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t(`hot expert = most rows · ${hotTotal} rows per batch`, `热门专家 = 收到最多行 · 每批 ${hotTotal} 行`) : t(`hot expert = receives the most token rows · both batches have ${hotTotal}`, `热门专家 = 收到最多 token 行的专家 · 两批各有 ${hotTotal} 行`)}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--gen)">■</tspan> {t('expert output', '专家输出')} <tspan fill="var(--fg)">□</tspan> {t('waiting after own work', '自己算完后等待')}</text>
        <g data-original-panel>
          <rect x={phone ? 18 : 30} y="130" width={phone ? 264 : 660} height={phone ? 240 : 190} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 30 : 48} y="157" class="small strong">{phone ? t(`ORIGINAL · ${C.perExpert} rows each`, `原路由 · 各 ${C.perExpert} 行`) : t(`ORIGINAL ROUTES · ${C.perExpert} token rows per expert`, `原路由 · 每专家 ${C.perExpert} 行 token`)}</text>
          <text x={phone ? 30 : 48} y="183" class="tiny">{phone ? t('1 row = 1 slot · equal, not timed', '1 行 = 1 格 · 等宽非实测') : t('1 row = 1 teaching slot · equal cells, not measured time', '1 行 token = 1 个教学格 · 等宽格不是实测时间')}</text>
          {#each [0, 1] as gpu}
            {@const laneY = outputLaneY(gpu, false)}
            <text x={phone ? 30 : 48} y={phone ? laneY - 10 : laneY + 21} class="tiny strong">GPU {gpu}</text>
            {#each originalRows(gpu) as row, slot}
              {@const x = hotspotX(slot)}
              <g data-original-work={gpu} opacity={phase > row.expert ? 1 : 0}>
                <rect {x} y={laneY} width={phone ? 44 : 62} height={phone ? 26 : 30} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x={x + (phone ? 22 : 31)} y={laneY + (phone ? 18 : 21)} text-anchor="middle" class="tiny strong">f{row.expert}({row.activation})</text>
              </g>
            {/each}
          {/each}
          <text data-balanced-output-count x={W / 2} y={phone ? 350 : 300} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t(`${originalRows(0).length} slots per GPU · no waiting`, `每卡 ${originalRows(0).length} 格 · 无需等待`)}</text>
        </g>
        <g data-hotspot-panel opacity={phase >= 6 ? 1 : 0}>
          <rect x={phone ? 18 : 30} y={phone ? 390 : 340} width={phone ? 264 : 660} height={phone ? 330 : 230} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 30 : 48} y={phone ? 417 : 367} class="small strong">{phone ? t(`NEW ROUTES · E${hotExpert} gets ${HOT.expertRows[hotExpert]} of ${hotTotal}`, `新路由 · E${hotExpert} 收到 ${hotTotal} 行中的 ${HOT.expertRows[hotExpert]} 行`) : t(`NEW ROUTES · E${hotExpert} gets ${HOT.expertRows[hotExpert]} of ${hotTotal} token rows`, `新路由 · E${hotExpert} 收到 ${hotTotal} 行 token 中的 ${HOT.expertRows[hotExpert]} 行`)}</text>
          <text x={phone ? 30 : 48} y={phone ? 443 : 393} class="tiny">{hotCountLabel}</text>
          <text x={phone ? 30 : 390} y={phone ? 467 : 393} class="tiny">{t('same teaching slots · not timed', '同一教学格 · 非实测')}</text>
          {#each [0, 1] as gpu}
            {@const laneY = outputLaneY(gpu, true)}
            <text x={phone ? 30 : 48} y={phone ? laneY - 10 : laneY + 21} class="tiny strong">GPU {gpu}</text>
            {#each Array(HOT.slots) as _, slot}
              {@const expert = hotspotRows(gpu)[slot]}
              {@const x = hotspotX(slot)}
              {#if expert !== undefined}
                <g data-hotspot-work={gpu} opacity={phase >= 7 ? 1 : 0}>
                  <rect {x} y={laneY} width={phone ? 44 : 62} height={phone ? 26 : 30} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
                  <text x={x + (phone ? 22 : 31)} y={laneY + (phone ? 18 : 21)} text-anchor="middle" class="tiny strong">f{expert}(x)</text>
                </g>
              {:else}
                <g data-hotspot-wait={gpu} opacity={phase >= 8 ? 1 : 0}>
                  <rect {x} y={laneY} width={phone ? 44 : 62} height={phone ? 26 : 30} rx="5" fill="var(--bg)" stroke="var(--fg)" stroke-dasharray="4 3" />
                  <text x={x + (phone ? 22 : 31)} y={laneY + (phone ? 18 : 21)} text-anchor="middle" class="tiny">{t('wait', '等待')}</text>
                </g>
              {/if}
            {/each}
            {#if phone}
              <text data-hotspot-gpu-summary={gpu} x="30" y={laneY + 51} class="tiny" opacity={phase >= 8 ? 1 : 0}>{t(`${HOT.gpuRows[gpu]} work + ${HOT.waitSlots[gpu]} wait = ${HOT.slots} slots`, `${HOT.gpuRows[gpu]} 格计算 + ${HOT.waitSlots[gpu]} 格等待 = ${HOT.slots} 格`)}</text>
            {/if}
          {/each}
          {#if !phone}
            <text data-hotspot-wait-summary x={W / 2} y="515" text-anchor="middle" class="small" opacity={phase >= 8 ? 1 : 0}>{t(`GPU 0: ${HOT.gpuRows[0]} work + ${HOT.waitSlots[0]} wait = ${HOT.slots} slots · GPU 1: ${HOT.gpuRows[1]} work`, `GPU 0：${HOT.gpuRows[0]} 格计算 + ${HOT.waitSlots[0]} 格等待 = ${HOT.slots} 格 · GPU 1：${HOT.gpuRows[1]} 格计算`)}</text>
          {/if}
          <text data-hotspot-wait-result x={W / 2} y={phone ? 695 : 550} text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0}>{phone ? t(`GPU 0 waits for GPU 1's last ${HOT.waitSlots[0]} rows`, `GPU 0 要等 GPU 1 再算 ${HOT.waitSlots[0]} 行`) : t(`GPU 0 waits while GPU 1 computes ${HOT.waitSlots[0]} more rows`, `GPU 0 要等 GPU 1 再算 ${HOT.waitSlots[0]} 行`)}</text>
        </g>
        {#if phone}
          <text x={W / 2} y="760" text-anchor="middle" class="small" opacity={phase >= 8 ? 1 : 0}>{t(`Both batches have ${hotTotal} token rows;`, `两批都有 ${hotTotal} 行 token；`)}</text>
          <text x={W / 2} y="785" text-anchor="middle" class="small" opacity={phase >= 8 ? 1 : 0}>{t('only their routes change.', '只有路由改变。')}</text>
        {:else}
          <text x={W / 2} y="605" text-anchor="middle" class="small" opacity={phase >= 8 ? 1 : 0}>{t(`Both batches have ${hotTotal} token rows; only their routes change.`, `两批都有 ${hotTotal} 行 token；只有路由改变。`)}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('combine = All-to-All · GPUs swap parts', 'combine = All-to-All · 各卡互发部分') : t('combine = All-to-All again · every GPU sends and receives weighted parts', 'combine = 再次 All-to-All · 每张 GPU 都发送并接收加权部分')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('One choice per GPU per token here', '本例每 token 在每卡选一个专家') : t('One selected expert per GPU per token here · each weighted part has one term', '本例每 token 在每卡选一个专家 · 每份加权部分只有一项')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--gen)">■</tspan> {t('weighted per-GPU part returning home', '每卡加权部分返回原卡')}</text>
        {#each [0, 1] as gpu}
          {@const p = sceneGpu(gpu, 150, 340, 40)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 16} y={p.y + 30} class="small strong">GPU {gpu}</text>
          {#each gpuExperts(gpu) as expert}
            <text x={p.x + 18} y={p.y + 82 + (expert % 2) * 105} class="tiny strong">E{expert} · {phase >= 1 ? `${weight(localRow(expert).weight)}·f${expert}(${localRow(expert).activation})` : t('waiting to weight', '等待乘权重')}</text>
          {/each}
          {#each D.routes.filter((route) => route.origin === gpu) as route, i}
            <text x={p.x + 18} y={p.y + 224 + i * 45} class="tiny">{route.token} · {t('original position', '原位置')}</text>
          {/each}
        {/each}
        {#key lap}
          {#each A.filter((assignment) => assignment.remote) as assignment, i}
            {@const start = contributionPoint(assignment, false)}
            {@const end = contributionPoint(assignment, true)}
            {@const arrived = phase >= i + 2}
            {@const point = arrived ? end : start}
            <g data-contribution={assignment.token} data-returned={arrived} transform={`translate(${point.x} ${point.y})`} class="returning" opacity={phase >= 1 ? 1 : 0}>
              <rect width={phone ? 124 : 152} height="34" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="9" y="22" class="tiny strong">{weight(assignment.weight)}·f{assignment.expert}({assignment.activation})</text>
            </g>
          {/each}
        {/key}
        <g opacity={phase >= 6 ? 1 : 0} class="reveal">
          <text data-return-count x={W / 2} y={phone ? 905 : 550} text-anchor="middle" class="result">{C.remote} {t('remote weighted parts returned', '份远端加权部分已返回')}</text>
          <text x={W / 2} y={phone ? 940 : 590} text-anchor="middle" class="small">{spotlight.token} · GPU {spotlightRemote.gpu} {t('part', '部分')} = {weight(spotlightRemote.weight)}·f{spotlightRemote.expert}({spotlight.activation})</text>
        </g>
      {/if}

      {#if step === 5}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('combine = local part + remote part', 'combine = 本地部分 + 远端部分') : t('combine = add each token’s local and remote weighted parts', 'combine = 相加每个 token 的本地与远端加权部分')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('Weights stay · activations, routes + results move', '权重不动 · 激活、路由数据与结果移动') : t('Expert weights stayed put · activations, routing data and results moved', '专家权重未移动 · 激活、路由数据与结果发生移动')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('final token output', '最终 token 输出')}</text>
        {#each D.routes as route, i}
          {@const y = phone ? 140 + i * 130 : 140 + i * 92}
          {@const visible = phase > i}
          <rect x={phone ? 18 : 30} {y} width={phone ? 264 : 660} height={phone ? 108 : 74} rx="9" fill={visible ? 'var(--accent-soft)' : 'var(--bg)'} stroke={visible ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 32 : 48} y={y + 28} class="small strong">{route.token} · {t('original position', '原位置')}</text>
          {#if visible}
            <text data-final-output={route.token} x={phone ? 32 : 220} y={y + (phone ? 57 : 28)} class="tiny strong">y{i} = {weight(route.choices[0].weight)}·f{route.choices[0].expert}({route.activation}) + {weight(route.choices[1].weight)}·f{route.choices[1].expert}({route.activation})</text>
            <text x={phone ? 32 : 220} y={y + (phone ? 84 : 55)} class="tiny">GPU {route.choices[0].gpu} {t('part', '部分')} + GPU {route.choices[1].gpu} {t('part', '部分')} → 1 {t('token output', '份 token 输出')}</text>
          {:else}
            <text x={phone ? 32 : 220} y={y + (phone ? 57 : 55)} class="tiny">{t('waiting for both weighted parts', '等待两份加权部分')}</text>
          {/if}
        {/each}
        <text data-final-count x={W / 2} y={phone ? 690 : 530} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{C.assignments} {t('expert outputs', '份专家输出')} → {C.tokens} {t('token outputs', '份 token 输出')}</text>
        <g data-load-check opacity={phase >= 6 ? 1 : 0} class="reveal">
          <rect x={phone ? 18 : 30} y={phone ? 735 : 560} width={phone ? 264 : 660} height={phone ? 320 : 150} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 32 : 48} y={phone ? 762 : 587} class="small strong">{t('NEXT BATCH · WHAT TO MEASURE', '下一批 · 要测什么')}</text>
          {#if phone}
            <text data-time-check x="32" y="800" class="tiny strong">{t('1 · time dispatch + combine', '1 · 测量 dispatch + combine 耗时')}</text>
            <text x="32" y="826" class="tiny">{t('the two All-to-All exchanges', '两次 All-to-All 交换')}</text>
            <text x="32" y="862" class="tiny strong">{t('2 · count actual rows per expert', '2 · 数每个专家实际收到的行')}</text>
            <text data-load-counts x="32" y="888" class="tiny">{hotCountLabel} = {hotTotal} {t('rows', '行')}</text>
            <text x="32" y="928" class="tiny strong">E{hotExpert} {t('is hot', '是热门专家')}</text>
            <text x="32" y="958" class="tiny">{t(`GPU 0: ${HOT.gpuRows[0]} work + ${HOT.waitSlots[0]} wait = ${HOT.slots} slots`, `GPU 0：${HOT.gpuRows[0]} 格计算 + ${HOT.waitSlots[0]} 格等待 = ${HOT.slots} 格`)}</text>
            <text x="32" y="984" class="tiny">{t(`GPU 1: ${HOT.gpuRows[1]} work = ${HOT.slots} slots`, `GPU 1：${HOT.gpuRows[1]} 格计算 = ${HOT.slots} 格`)}</text>
            <text data-load-wait x="32" y="1020" class="tiny strong">{t(`GPU 0 waits for GPU 1's last ${HOT.waitSlots[0]} rows`, `GPU 0 要等 GPU 1 再算 ${HOT.waitSlots[0]} 行`)}</text>
          {:else}
            <text data-time-check x="48" y="620" class="tiny strong">{t('1 · time dispatch + combine', '1 · 测量 dispatch + combine 耗时')}</text>
            <text x="48" y="647" class="tiny">{t('the two All-to-All exchanges', '两次 All-to-All 交换')}</text>
            <text x="380" y="620" class="tiny strong">{t('2 · count actual rows per expert', '2 · 数每个专家实际收到的行')}</text>
            <text data-load-counts x="380" y="647" class="tiny">{hotCountLabel} = {hotTotal} {t('rows', '行')}</text>
            <text data-load-wait x={W / 2} y="684" text-anchor="middle" class="small strong">{t(`E${hotExpert} hot · GPU 0: ${HOT.gpuRows[0]} work + ${HOT.waitSlots[0]} wait = ${HOT.slots} slots · GPU 1: ${HOT.gpuRows[1]} work`, `E${hotExpert} 热门 · GPU 0：${HOT.gpuRows[0]} 格计算 + ${HOT.waitSlots[0]} 格等待 = ${HOT.slots} 格 · GPU 1：${HOT.gpuRows[1]} 格计算`)}</text>
          {/if}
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
  .moving { transition: opacity 250ms ease; }
  .returning { transition: opacity 250ms ease; }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step] :is(.tiny, .small, .footnote) { font-size: 14px; }
    figure[data-animation-step="3"] :is(.label, .tiny, .small, .footnote) { font-size: 18px; }
    figure[data-animation-step="3"] .result { font-size: 19px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .moving, .returning { transition: none; } }
</style>
