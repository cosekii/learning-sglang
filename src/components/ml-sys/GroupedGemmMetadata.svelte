<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { W4AFP8_GROUPED as G } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const list = (values: readonly number[]) => `[${values.join(',')}]`;
  const table = (rows: readonly (readonly number[])[]) => `[${rows.map(list).join(',')}]`;
  const shape = (values: readonly number[]) => list(values);
  const routesForToken = (token: number) => G.routes.filter((route) => route.token === token);
  const combineEquation = (token: number, zh = false) => {
    const terms = routesForToken(token).map((route) => `${route.weight}×${G.c2First[G.cMap[route.id]]}`).join(' + ');
    return `output[${token}] ${zh ? '首值' : 'first'} = ${G.routedScalingFactor} × (${terms}) = ${G.outputFirst[token]}`;
  };
  const combineSources = (token: number, zh = false) => routesForToken(token).map((route) =>
    `r${route.id}→${zh ? '第' : 'row '}${G.cMap[route.id]}${zh ? '行' : ''} (${zh ? '权重' : 'weight'} ${route.weight})`).join(' + ');
  const combineActionZh = (token: number) => {
    const rows = routesForToken(token).map((route) => G.cMap[route.id]).join('、');
    return `token ${token} 按 c_map 读取第 ${rows} 行，权重是 ${G.topkWeights[token].join('、')}。`;
  };

  type Id = 'routes' | 'offsets' | 'map' | 'problems' | 'strides' | 'combine';
  type Action = { en: string; zh: string; phoneEn: string; phoneZh: string };
  type Scene = {
    id: Id; caption: string; captionZh: string; title: string; titleZh: string;
    phoneTitle: string; phoneTitleZh: string; definition: string; definitionZh: string;
    actions: Action[];
  };
  const act = (en: string, zh: string, phoneEn = en, phoneZh = zh): Action => ({ en, zh, phoneEn, phoneZh });

  const SCENES: Scene[] = [
    {
      id: 'routes',
      caption: 'Two tokens make four routes, not grouped by expert.',
      captionZh: '两个 token 产生四条 route，未按 expert 分组。',
      title: 'ROUTES · TWO TOKENS, FOUR EXPERT CHOICES',
      titleZh: 'ROUTE · 两个 token，四次 expert 选择',
      phoneTitle: '2 TOKENS → 4 ROUTES',
      phoneTitleZh: '两个 token → 四条 route',
      definition: 'route = one expert choice · topk_ids = saved choices · choice = first or second pick',
      definitionZh: 'route = 一次 expert 选择 · topk_ids = 保存的选择 · choice = 第几个选择',
      actions: [
        act('Read the saved choices. Each token has two.', '读取保存的选择，每个 token 有两个。', '2 tokens · 2 saved choices each', '两个 token · 各有两个选择'),
        act('Read r0: token 0’s first choice is E0.', '读取 r0：token 0 的第一个选择是 E0。', 'r0 · token 0 · choice 0 → E0', 'r0 · token 0 · 选择 0 → E0'),
        act('Read r1: token 0’s second choice is E1.', '读取 r1：token 0 的第二个选择是 E1。', 'r1 · token 0 · choice 1 → E1', 'r1 · token 0 · 选择 1 → E1'),
        act('Read r2: token 1’s first choice is E1.', '读取 r2：token 1 的第一个选择是 E1。', 'r2 · token 1 · choice 0 → E1', 'r2 · token 1 · 选择 0 → E1'),
        act('Read r3: token 1’s second choice is E0.', '读取 r3：token 1 的第二个选择是 E0。', 'r3 · token 1 · choice 1 → E0', 'r3 · token 1 · 选择 1 → E0'),
        act('Count four routes: two for each expert.', '数出四条 route：每个 expert 两条。', 'E0=2 routes · E1=2 routes', 'E0 两条 · E1 两条'),
        act('Next: expert_offsets groups the rows by expert.', '下一步：expert_offsets 按 expert 划分行。', 'Next: expert_offsets groups rows', '下一步：expert_offsets 分组行'),
      ],
    },
    {
      id: 'offsets',
      caption: 'Prefix sums turn expert counts into packed row intervals.',
      captionZh: '前缀和把 expert 计数变成打包后的行区间。',
      title: 'EXPERT OFFSETS · EACH PAIR MARKS START AND END',
      titleZh: 'EXPERT OFFSETS · 相邻两个数标出起点和终点',
      phoneTitle: 'COUNTS → ROW INTERVALS',
      phoneTitleZh: '计数 → 行区间',
      definition: 'expert_offsets = cumulative counts · each interval includes its start and excludes its end',
      definitionZh: 'expert_offsets = 累计计数 · 每个区间含起点、不含终点',
      actions: [
        act('Step 1 leaves two routes for each expert.', '第 1 步留下每个 expert 两条 route。', 'E0=2 · E1=2', 'E0=2 · E1=2'),
        act('The first offset is always zero.', '第一个 offset 总是 0。', 'offset[0]=0', 'offset[0]=0'),
        act('Add E0’s two routes: expert 0 owns rows [0,2).', '加上 E0 的两条：expert 0 拥有 [0,2)。', '0+2=2 · E0 rows [0,2)', '0+2=2 · E0 行 [0,2)'),
        act('Add E1’s two routes: expert 1 owns rows [2,4).', '加上 E1 的两条：expert 1 拥有 [2,4)。', '2+2=4 · E1 rows [2,4)', '2+2=4 · E1 行 [2,4)'),
        act('The full offsets are ready. Next: c_map places each route.', '完整 offset 已备好。下一步：c_map 放置每条 route。', 'offsets ready · Next: c_map', 'offset 备好 · 下一步：c_map'),
      ],
    },
    {
      id: 'map',
      caption: 'The route map places each original route in its expert’s interval.',
      captionZh: 'route map 把原来的 route 放进对应 expert 的区间。',
      title: 'C_MAP · ORIGINAL ROUTE → PACKED ROW',
      titleZh: 'C_MAP · 原 route → 打包行',
      phoneTitle: 'ROUTE → PACKED ROW',
      phoneTitleZh: '原 route → 打包行',
      definition: 'c_map[route] = packed row · one constructed valid trace, not a promised runtime order',
      definitionZh: 'c_map[route] = 打包行 · 一个可行的构造顺序，不保证运行时也按此顺序',
      actions: [
        act('Step 2 reserves rows 0–1 for E0 and 2–3 for E1.', '第 2 步把 0–1 行留给 E0，2–3 行留给 E1。', 'E0: rows 0–1 · E1: rows 2–3', 'E0：0–1 行 · E1：2–3 行'),
        act('Route r0 takes row 0. E0’s next free row becomes 1.', 'route r0 进入第 0 行，E0 的下一个空行变成第 1 行。', 'r0 → row 0 · E0 next 0→1', 'r0 → 第 0 行 · E0 下一行 0→1'),
        act('Route r3 takes row 1. E0’s interval is full.', 'route r3 进入第 1 行，E0 的区间填满。', 'r3 → row 1 · E0 full', 'r3 → 第 1 行 · E0 已满'),
        act('Route r1 takes row 2. E1’s next free row becomes 3.', 'route r1 进入第 2 行，E1 的下一个空行变成第 3 行。', 'r1 → row 2 · E1 next 2→3', 'r1 → 第 2 行 · E1 下一行 2→3'),
        act('Route r2 takes row 3. E1’s interval is full.', 'route r2 进入第 3 行，E1 的区间填满。', 'r2 → row 3 · E1 full', 'r2 → 第 3 行 · E1 已满'),
        act('The map is complete. Next: problem_sizes describes each expert’s GEMM.', '映射完成。下一步：problem_sizes 描述每个 expert 的 GEMM。', 'c_map ready · Next: problem_sizes', 'c_map 完成 · 下一步：problem_sizes'),
      ],
    },
    {
      id: 'problems',
      caption: 'Two GEMMs each get a three-number record for every expert.',
      captionZh: '两次 GEMM 都为每个 expert 记录三个尺寸。',
      title: 'PROBLEM SIZES · OUTPUTS, ROUTES, PRODUCTS ADDED',
      titleZh: 'PROBLEM SIZES · 输出数、route 数、累加乘积数',
      phoneTitle: 'TWO GEMMS → TWO TRIPLES',
      phoneTitleZh: '两次 GEMM → 两组三数',
      definition: 'GEMM multiplies inputs by weights, then adds the products (Ch. 51 Step 6) · problem_sizes = [outputs, routes, products added]',
      definitionZh: 'GEMM 把输入乘权重，再累加乘积（第 51 章第 6 步）· problem_sizes = [输出数, route 数, 累加乘积数]',
      actions: [
        act('The same counts and dimensions feed both GEMMs.', '同一组计数和维度交给两次 GEMM。', 'E0=E1=2 · H=256 · I=128', 'E0=E1=2 · H=256 · I=128'),
        act('Gate/up makes two I-wide halves: [2I, routes, H].', 'gate/up 生成两个 I 宽的部分：[2I, route 数, H]。', 'gate/up: gate + up · [2I,routes,H]', 'gate/up：gate + up · [2I,routes,H]'),
        act('Both gate/up rows are [256,2,256].', 'gate/up 的两行都是 [256,2,256]。', 'problem_sizes1: two [256,2,256]', 'problem_sizes1：两行 [256,2,256]'),
        act('Down returns H-wide outputs: [H, routes, I].', 'down 输出 H 个值：[H, route 数, I]。', 'down: H outputs · [H,routes,I]', 'down：H 个输出 · [H,routes,I]'),
        act('Both down rows are [256,2,128]. Next: locate their data.', 'down 的两行都是 [256,2,128]。下一步：定位数据。', 'two [256,2,128] · Next: locate data', '两行 [256,2,128] · 下一步：定位数据'),
      ],
    },
    {
      id: 'strides',
      caption: 'Strides set the reading steps. Offsets and expert IDs choose matrix starts.',
      captionZh: 'stride 决定读取步长。offset 和 expert ID 选出矩阵起点。',
      title: 'STRIDES = READING STEPS · STARTS = FIRST SLOTS',
      titleZh: 'STRIDE = 读取步长 · 起点 = 第一格',
      phoneTitle: 'READING STEPS + FIRST SLOTS',
      phoneTitleZh: '读取步长 + 第一格',
      definition: 'stride = slots moved for the next index · start = first slot for this expert',
      definitionZh: 'stride = 下一个索引要移动的格数 · start = 这个 expert 的第一格',
      actions: [
        act('Step 4 describes the matrices; their layout records come next.', '第 4 步描述矩阵，接下来读取布局记录。', 'problem sizes ready · layouts next', '问题尺寸备好 · 读取布局'),
        act('First input and weight records share fill H=256.', '第一组输入和权重记录都填 H=256。', 'a1=b1: fill 256', 'a1=b1：填 256'),
        act('First output and scale records share fill 2I=256.', '第一组输出和 scale 记录都填 2I=256。', 'c1=s13: fill 256', 'c1=s13：填 256'),
        act('Second input and weight records share fill I=128.', '第二组输入和权重记录都填 I=128。', 'a2=b2: fill 128', 'a2=b2：填 128'),
        act('Second output and scale records share fill H=256.', '第二组输出和 scale 记录都填 H=256。', 'c2=s2: fill 256', 'c2=s2：填 256'),
        act('Starts are ready. Next: send four result rows back to two tokens.', '起点已备好。下一步：把四行结果送回两个 token。', 'starts ready · Next: 4 rows → 2 tokens', '起点备好 · 下一步：四行 → 两个 token'),
      ],
    },
    {
      id: 'combine',
      caption: 'The route map combines four expert rows into two token outputs.',
      captionZh: 'route map 把四行结果合成两个 token 输出。',
      title: 'POST-REORDER · PACKED ROWS → ORIGINAL TOKENS',
      titleZh: 'POST-REORDER · 打包行 → 原 token',
      phoneTitle: '4 EXPERT ROWS → 2 TOKENS',
      phoneTitleZh: '四行结果 → 两个 token',
      definition: 'post-reorder = read each token’s routed rows, multiply by their weights, then sum in FP32',
      definitionZh: 'post-reorder = 读取每个 token 的 route 行，乘各自权重，再用 FP32 求和',
      actions: [
        act('The packed rows keep their token identities through both GEMMs.', '打包行在两次 GEMM 中保留原 token 身份。', 'two GEMMs keep token identities', '两次 GEMM 保留 token 身份'),
        ...G.packedRows.map((route, row) => act(
          `Read c2[${row}]: r${route.id} belongs to token ${route.token}; its constructed first value is ${G.c2First[row]}.`,
          `读取 c2[${row}]：r${route.id} 属于 token ${route.token}，构造首值是 ${G.c2First[row]}。`,
          `c2[${row}] · r${route.id}→t${route.token} · first=${G.c2First[row]}`,
          `c2[${row}] · r${route.id}→t${route.token} · 首值=${G.c2First[row]}`,
        )),
        ...[0, 1].map((token) => act(
          `Token ${token} reads ${combineSources(token)}.`,
          combineActionZh(token),
          combineEquation(token),
          combineEquation(token, true),
        )),
        act('StandardDispatcher.combine returns BF16 [2,256] hidden states to the model.', 'StandardDispatcher.combine 把 BF16 [2,256] hidden states 交回模型。', 'BF16 [2,256] → model forward', 'BF16 [2,256] → 模型前向'),
      ],
    },
  ];
  const ROADMAP = [
    { id: 'routes', en: '1 ROUTES · count', zh: '1 ROUTE · 计数', phoneEn: '1 ROUTE', phoneZh: '1 计数' },
    { id: 'offsets', en: '2 OFFSETS · intervals', zh: '2 OFFSET · 区间', phoneEn: '2 OFF', phoneZh: '2 区间' },
    { id: 'map', en: '3 C_MAP · pack', zh: '3 C_MAP · 打包', phoneEn: '3 MAP', phoneZh: '3 映射' },
    { id: 'problems', en: '4 SIZES · two GEMMs', zh: '4 SIZE · 两次 GEMM', phoneEn: '4 SIZE', phoneZh: '4 尺寸' },
    { id: 'strides', en: '5 STRIDES · locate', zh: '5 STRIDE · 定位', phoneEn: '5 STR', phoneZh: '5 布局' },
    { id: 'combine', en: '6 OUTPUT · restore', zh: '6 OUTPUT · 还原', phoneEn: '6 OUT', phoneZh: '6 输出' },
  ];
  const steps = SCENES;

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
  const motion = (ms: number) => reduceMotion ? 0 : ms;

  const PHASE_MS = 1600, REST_MS = 5000;
  const cur = $derived(steps[step]);
  const FINAL_PHASE = $derived(cur.actions.length - 1);
  const caption = $derived(cur.caption);
  const captionZh = $derived(cur.captionZh);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 310 : 540);
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.actions.length;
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

  const current = $derived(cur.actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone ? t(current.phoneEn, current.phoneZh) : t(current.en, current.zh));
  const stateAt = (at: number) => phase < at ? 'waiting' : phase === at && phase < FINAL_PHASE ? 'current' : 'complete';
  const currentAt = (at: number) => phase === at && phase < FINAL_PHASE;
  const valuesAt = (at: number, values: string) => phase < at ? 'pending' : values;
  const expertStroke = (_expert: number, at: number) => currentAt(at) ? 'var(--accent)' : 'var(--line)';
  const routeText = (route: typeof G.routes[number]) => `r${route.id}: t${route.token} slot${route.slot} → E${route.expert}`;
  const packedText = (row: number) => {
    const route = G.packedRows[row];
    return `row ${row}: r${route.id} · token ${route.token} → E${route.expert}`;
  };
  const mapStart = $derived(phone && cur.id === 'strides' ? 286 : phone ? 282 : 438);
  const PHONE_DEFINITIONS: Record<Id, [string, string]> = {
    routes: ['route = one expert choice · choice 0 = first, 1 = second', 'route = 一次 expert 选择 · choice 0 = 第一个，1 = 第二个'],
    offsets: ['expert_offsets = cumulative counts · start in, end out', 'expert_offsets = 累计计数 · 含起点，不含终点'],
    map: ['c_map[route] = row · constructed, not guaranteed', 'c_map[route] = 行 · 构造顺序，不保证'],
    problems: ['GEMM: multiply, then add products · Ch. 51 Step 6', 'GEMM：输入乘权重，再累加乘积 · 第 51 章第 6 步'],
    strides: ['stride = slots per index · start = first expert slot', 'stride = 每个索引移动的格数 · start = expert 的第一格'],
    combine: ['post-reorder = weighted FP32 sum per token', 'post-reorder = 每个 token 的加权 FP32 求和'],
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(caption, captionZh)} xmlns="http://www.w3.org/2000/svg">
      <LoopProgress ms={lapMs} {lap} x={phone ? W - 70 : 640} y={phone ? 8 : 20} />
      <text x={W / 2} y={phone ? 30 : 25} text-anchor="middle" class="boxtitle">{phone ? t(cur.phoneTitle, cur.phoneTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={W / 2} y={phone ? 52 : 47} text-anchor="middle" class="tag">{phone ? t(...PHONE_DEFINITIONS[cur.id]) : t(cur.definition, cur.definitionZh)}</text>
      <text x={W / 2} y={phone ? 76 : 72} text-anchor="middle" class="legend">{#if phase > 0 && phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      {#if cur.id === 'routes'}
        <text x={W / 2} y="96" text-anchor="middle" class="mono">{phone
          ? `${t('new example', '新构造例')} · topk_ids=${table(G.topkIds)}`
          : `${t('new constructed example', '新的构造例')} · topk_ids = ${table(G.topkIds)} · ${t('2 tokens × 2 choices = 4 routes', '2 个 token × 2 个选择 = 4 条 route')}`}</text>
        {#each G.routes as route}
          {@const at = route.id + 1}
          {@const x = phone ? 8 + route.id * 73 : 20 + route.id * 172}
          <g data-mech="route" data-record={`route-r${route.id}`} data-at={at} data-state={stateAt(at)}
            data-values={valuesAt(at, `route=r${route.id};token=${route.token};choice=${route.slot};expert=${route.expert}`)} class:current-field={currentAt(at)}>
            <rect x={x} y={phone ? 100 : 126} width={phone ? 65 : 152} height={phone ? 48 : 86} rx="10" fill="var(--bg)" stroke={expertStroke(route.expert, at)} />
            {#if phone}
              <text x={x + 5} y="114" class="tag strong">r{route.id}·t{route.token}</text>
            {:else}
              <text x={x + 10} y="144" class="slab strong small">r{route.id} · token {route.token}</text>
            {/if}
            {#if phase >= at}
              <g transition:fade={{ duration: motion(260) }}>
                {#if phone}
                  <text x={x + 5} y="128" class="tag">choice {route.slot}</text>
                  <text x={x + 5} y="141" class="tag">→ E{route.expert}</text>
                {:else}
                  <text x={x + 10} y="165" class="tag">choice {route.slot} → E{route.expert}</text>
                  <text x={x + 10} y="185" class="tag">{t('one expert choice', '一次 expert 选择')}</text>
                {/if}
              </g>
            {:else}
              <text x={x + (phone ? 5 : 10)} y={phone ? 133 : 170} class="tag">{phone ? t('pending', '等待') : t('route: pending', 'route：等待')}</text>
            {/if}
          </g>
        {/each}
        <g data-mech="route-count" data-record="route-count" data-at="5" data-state={stateAt(5)}
          data-values={valuesAt(5, `routes=${G.routeCapacity};counts=${G.counts.join(',')}`)} class:current-field={currentAt(5)}>
          <rect x={phone ? 8 : 20} y={phone ? 158 : 238} width={phone ? 284 : 680} height={phone ? 50 : 96} rx="12" fill="var(--bg)" stroke={currentAt(5) ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= 5}
            <g transition:fade={{ duration: motion(260) }}>
              <text x={W / 2} y={phone ? 176 : 266} text-anchor="middle" class="slab strong small">E0: {G.counts[0]} routes · E1: {G.counts[1]} routes</text>
              <text x={W / 2} y={phone ? 196 : 289} text-anchor="middle" class="tag">{phone
                ? t('E0,E1,E1,E0 · not grouped', 'E0、E1、E1、E0 · 未分组')
                : t('original order: E0, E1, E1, E0 · not grouped by expert', '原顺序：E0、E1、E1、E0 · 未按 expert 分组')}</text>
              {#if !phone}<text x={W / 2} y="313" text-anchor="middle" class="tag">{t('These counts reserve the rows used next.', '这些计数决定下一步预留的行。')}</text>{/if}
            </g>
          {:else}
            <text x={W / 2} y={phone ? 187 : 290} text-anchor="middle" class="tag">{t('expert counts: pending', 'expert 计数：等待')}</text>
          {/if}
        </g>
        <g data-mech="route-handoff" data-record="route-handoff" data-at="6" data-state={stateAt(6)}
          data-values={valuesAt(6, 'next=expert_offsets;counts=2,2;offsets=0,2,4;E0Rows=0,1;E1Rows=2,3')} class:current-field={currentAt(6)}>
          {#if phase >= 6}
            <text x={W / 2} y={phone ? 220 : 342} text-anchor="middle" class="tag"><tspan fill="var(--accent)">■ </tspan>{phone
              ? t('counts [2,2] → expert_offsets [0,2,4]', '计数 [2,2] → expert_offsets [0,2,4]')
              : t('counts [2,2] → expert_offsets [0,2,4]: 0+2=2, then 2+2=4', '计数 [2,2] → expert_offsets [0,2,4]：0+2=2，再 2+2=4')}</text>
            <text x={W / 2} y={phone ? 236 : 362} text-anchor="middle" class="tag">{phone
              ? t('0+2=2, 2+2=4 · E0:0–1 · E1:2–3', '0+2=2、2+2=4 · E0：0–1 行 · E1：2–3 行')
              : t('E0 gets rows 0–1; E1 gets rows 2–3.', 'E0 用第 0–1 行，E1 用第 2–3 行。')}</text>
          {/if}
        </g>
      {:else if cur.id === 'offsets'}
        <text x={W / 2} y={phone ? 90 : 99} text-anchor="middle" class="mono">{phone ? `counts=${list(G.counts)} · 4 rows` : `counts = ${list(G.counts)} · ${t('packed capacity = 4 rows', '打包容量 = 4 行')}`}</text>
        {#each [0, 1, 2] as offset}
          {@const at = offset + 1}
          {@const y = phone ? 96 + offset * 46 : 126 + offset * 82}
          <g data-mech="expert-offset" data-record={`offset-${offset}`} data-at={at} data-state={stateAt(at)}
            data-values={valuesAt(at, `index=${offset};value=${G.offsets[offset]}`)} class:current-field={currentAt(at)}>
            <rect x={phone ? 8 : 20} y={y} width={phone ? 284 : 680} height={phone ? 38 : 66} rx="10" fill="var(--bg)" stroke={currentAt(at) ? 'var(--accent)' : 'var(--line)'} />
            {#if phase >= at}
              <g transition:fade={{ duration: motion(260) }}>
                <text x={phone ? 18 : 32} y={y + (phone ? 15 : 25)} class="mono">offset[{offset}] = {G.offsets[offset]}{offset === 0 ? '' : ` = ${G.offsets[offset - 1]} + ${G.counts[offset - 1]}`}</text>
                <text x={phone ? 18 : 32} y={y + (phone ? 31 : 47)} class="tag">{offset === 0
                  ? t('the packed buffer starts here', '打包缓冲区从这里开始')
                  : t(`E${offset - 1} owns rows [${G.offsets[offset - 1]},${G.offsets[offset]})`, `E${offset - 1} 拥有行 [${G.offsets[offset - 1]},${G.offsets[offset]})`)}</text>
              </g>
            {:else}
              <text x={phone ? 18 : 32} y={y + (phone ? 24 : 39)} class="tag">offset[{offset}]: {t('pending', '等待')}</text>
            {/if}
          </g>
        {/each}
        <g data-mech="offset-intervals" data-record="offset-intervals" data-at="4" data-state={stateAt(4)} data-values={valuesAt(4, `offsets=${list(G.offsets)};E0=[0,2);E1=[2,4)`)} class:current-field={currentAt(4)}>
          {#if phase >= 4}
            <text x={W / 2} y={phone ? 248 : 386} text-anchor="middle" class="mono"><tspan fill="var(--accent)">■ </tspan>expert_offsets = {list(G.offsets)}</text>
          {/if}
        </g>
      {:else if cur.id === 'map'}
        <text x={W / 2} y={phone ? 90 : 98} text-anchor="middle" class="mono">expert_offsets = {list(G.offsets)}</text>
        {#each G.packedRouteIds as routeId, reveal}
          {@const at = reveal + 1}
          {@const route = G.routes[routeId]}
          {@const row = G.cMap[routeId]}
          {@const y = phone ? 96 + reveal * 34 : 118 + reveal * 56}
          <g data-mech="route-map-entry" data-record={`map-r${routeId}`} data-at={at} data-state={stateAt(at)}
            data-values={valuesAt(at, `route=${routeId};packedRow=${row};token=${route.token};expert=${route.expert};cursorBefore=${row};cursorAfter=${row + 1}`)} class:current-field={currentAt(at)}>
            <rect x={phone ? 8 : 20} y={y} width={phone ? 284 : 680} height={phone ? 28 : 44} rx="8" fill="var(--bg)" stroke={expertStroke(route.expert, at)} />
            {#if phase >= at}
              <g transition:fade={{ duration: motion(260) }}>
                <text x={phone ? 18 : 32} y={y + (phone ? 10 : 16)} class="mono">r{routeId} · token {route.token} → row {row} · E{route.expert}</text>
                <text x={phone ? 18 : 32} y={y + (phone ? 25 : 33)} class="tag">{phone
                  ? `E${route.expert} next ${row}→${row + 1}`
                  : t(`E${route.expert} next free row: ${row} → ${row + 1}`, `E${route.expert} 下一个空行：${row} → ${row + 1}`)}</text>
              </g>
            {:else}
              <text x={phone ? 18 : 32} y={y + (phone ? 19 : 28)} class="tag">r{routeId}: {t('packed row pending', '等待打包行')}</text>
            {/if}
          </g>
        {/each}
        <g data-mech="packed-input" data-record="packed-input" data-at="5" data-state={stateAt(5)}
          data-values={valuesAt(5, `cMap=${list(G.cMap)};packedRoutes=${G.packedRouteIds.join(',')};shape=[4,256]`)} class:current-field={currentAt(5)}>
          <rect x={phone ? 8 : 20} y={phone ? 230 : 354} width={phone ? 284 : 680} height={phone ? 26 : 54} rx="9" fill="var(--bg)" stroke={currentAt(5) ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= 5}
            <text x={W / 2} y={phone ? 240 : 377} text-anchor="middle" class={phone ? 'tag' : 'mono'}><tspan fill="var(--accent)" data-summary-marker="packed-input">■ </tspan>c_map = {list(G.cMap)} · gateup_input: FP8 [4,256]</text>
            <text x={W / 2} y={phone ? 252 : 396} text-anchor="middle" class="tag">{phone
              ? t('2×2=4 rows · chosen width 256', '2×2=4 行 · 构造行宽 256')
              : t('2 tokens × 2 choices = 4 rows · chosen width 256 · rows r0,r3,r1,r2', '2 个 token × 2 个选择 = 4 行 · 构造行宽 256 · 行顺序 r0、r3、r1、r2')}</text>
          {:else}
            <text x={W / 2} y={phone ? 248 : 386} text-anchor="middle" class="tag">{t('packed input: pending', '打包输入：等待')}</text>
          {/if}
        </g>
      {:else if cur.id === 'problems'}
        <text x={W / 2} y={phone ? 90 : 98} text-anchor="middle" class="mono">{phone
          ? t('H=256 into gate/up · I=128 into down', 'H=256 个值进 gate/up · I=128 个值进 down')
          : t('H = 256 values into gate/up · I = 128 values into down · counts = [2,2]', 'H = 256 个值进 gate/up · I = 128 个值进 down · counts = [2,2]')}</text>
        {#if phone}
          <text x={W / 2} y="104" text-anchor="middle" class="mono">{t('counts=[2,2] · one row per expert', 'counts=[2,2] · 每个 expert 一行')}</text>
        {:else}
          <text x={W / 2} y="124" text-anchor="middle" class="tag">[{t('outputs per route', '每条 route 的输出数')}, {t('routes', 'route 数')}, {t('products added per output', '每个输出累加的乘积数')}]</text>
        {/if}
        {#each [1, 2] as gemm}
          {@const ruleAt = gemm === 1 ? 1 : 3}
          {@const valuesAtPhase = gemm === 1 ? 2 : 4}
          {@const rows = gemm === 1 ? G.problemSizes1 : G.problemSizes2}
          {@const y = phone ? 116 + (gemm - 1) * 68 : 148 + (gemm - 1) * 118}
          <g data-mech="problem-rule" data-record={`problem-rule-${gemm}`} data-at={ruleAt} data-state={stateAt(ruleAt)}
            data-values={valuesAt(ruleAt, `gemm=${gemm};columns=${gemm === 1 ? '2I,routes,H' : 'H,routes,I'}`)} class:current-field={currentAt(ruleAt)}>
            <rect x={phone ? 8 : 20} y={y} width={phone ? 284 : 680} height={phone ? 60 : 98} rx="10" fill="var(--bg)" stroke={currentAt(ruleAt) || currentAt(valuesAtPhase) ? 'var(--accent)' : 'var(--line)'} />
            {#if phase >= ruleAt}
              <g transition:fade={{ duration: motion(260) }}>
                <text x={phone ? 18 : 32} y={y + (phone ? 15 : 23)} class="slab strong small">{gemm === 1 ? 'problem_sizes1 · gate/up → gate + up' : t('problem_sizes2 · down → H outputs', 'problem_sizes2 · down → H 个输出')}</text>
                <text x={phone ? 18 : 32} y={y + (phone ? 32 : 46)} class="mono">{gemm === 1
                  ? phone ? '[2I,routes,H] · 128+128=256' : '[2I, routes, H] · I gate + I up = 2 × 128 = 256'
                  : '[H, routes, I]'}</text>
              </g>
            {:else}
              <text x={phone ? 18 : 32} y={y + (phone ? 33 : 55)} class="tag">problem_sizes{gemm}: {t('pending', '等待')}</text>
            {/if}
          </g>
          <g data-mech="problem-sizes" data-record={`problem-sizes-${gemm}`} data-at={valuesAtPhase} data-state={stateAt(valuesAtPhase)}
            data-values={valuesAt(valuesAtPhase, `gemm=${gemm};shape=[2,3];dtype=int32;rows=${table(rows)}`)} class:current-field={currentAt(valuesAtPhase)}>
            {#if phase >= valuesAtPhase}
              <g transition:fade={{ duration: motion(260) }}>
                <text x={phone ? 18 : 32} y={y + (phone ? 49 : 69)} class="mono">{#if gemm === 2}<tspan fill="var(--accent)" data-summary-marker="problem-sizes-2">■ </tspan>{/if}{table(rows)}</text>
                {#if !phone}<text x="32" y={y + 87} class="tag">{t('one row per expert · 3 whole numbers', '每个 expert 一行 · 三个整数')}</text>{/if}
              </g>
            {/if}
          </g>
        {/each}
      {:else if cur.id === 'strides'}
        {#if phone}
          <text x={W / 2} y="90" text-anchor="middle" class="tag">{t('int64 = 64-bit integers · [2,3] = 2 experts × 3 cells', 'int64 = 64 位整数 · [2,3] = 2 个 expert × 3 格')}</text>
          <text x={W / 2} y="103" text-anchor="middle" class="tag">{t(`offsets without total 4 → starts [${G.starts.join(',')}] · e = expert ID`, `去掉总数 4 的 offset → 起点 [${G.starts.join(',')}] · e = expert ID`)}</text>
          <text x={W / 2} y="116" text-anchor="middle" class="tag">{t('A1=input · B1=weight · C1=output · s=scale', 'A1=输入 · B1=权重 · C1=输出 · s=scale')}</text>
        {:else}
          <text x={W / 2} y="97" text-anchor="middle" class="tag">{t('int64 = 64-bit whole numbers · [2,3] = 2 expert rows × 3 cells', 'int64 = 64 位整数 · [2,3] = 2 个 expert 行 × 3 格')}</text>
          <text x={W / 2} y="114" text-anchor="middle" class="tag">{t(`offsets without final total 4 → starts [${G.starts.join(',')}] · H=${G.hidden}, I=${G.intermediate} · e = expert ID`, `去掉末尾总数 4 的 offset → 起点 [${G.starts.join(',')}] · H=${G.hidden}, I=${G.intermediate} · e = expert ID`)}</text>
          <text x={W / 2} y="131" text-anchor="middle" class="tag">{t('A1 = input first slot · B1 = weight first slot · C1 = output first slot · s = scale · int8 slot = 2 weights', 'A1 = 输入第一格 · B1 = 权重第一格 · C1 = 输出第一格 · s = scale · 每个 int8 槽 2 个权重')}</text>
        {/if}
        {#each G.strides as stride, i}
          {@const at = i + 1}
          {@const names = stride.names.split(' = ')}
          {@const x = phone ? 8 + (i % 2) * 146 : 20 + (i % 2) * 350}
          {@const y = phone ? 122 + Math.floor(i / 2) * 26 : 146 + Math.floor(i / 2) * 84}
          <g data-mech="stride-record" data-record={`stride-${stride.id}`} data-at={at} data-state={stateAt(at)}
            data-values={valuesAt(at, `names=${stride.names};shape=[2,3];dtype=int64;fill=${stride.fill};role=${stride.role}`)} class:current-field={currentAt(at)}>
            <rect x={x} y={y} width={phone ? 138 : 330} height={phone ? 24 : 70} rx="9" fill="var(--bg)" stroke={currentAt(at) ? 'var(--accent)' : 'var(--line)'} />
            {#if phase >= at}
              <g transition:fade={{ duration: motion(260) }}>
                {#if phone}
                  <text x={x + 8} y={y + 9} class="tag">{names[0]} =</text>
                  <text x={x + 8} y={y + 21} class="tag">{names[1]} · {t('all', '全')} {stride.fill}</text>
                {:else}
                  <text x={x + 9} y={y + 19} class="mono">{stride.names}</text>
                  <text x={x + 9} y={y + 39} class="tag">{t('every cell', '每格')} = {stride.fill} · int64 [2,3]</text>
                  <text x={x + 9} y={y + 57} class="tag">{t(stride.role, stride.roleZh)}</text>
                {/if}
              </g>
            {:else}
              <text x={x + 9} y={y + (phone ? 16 : 40)} class="tag">{stride.id}: {t('pending', '等待')}</text>
            {/if}
          </g>
        {/each}
        <g data-mech="matrix-starts" data-record="matrix-starts" data-at="5" data-state={stateAt(5)}
          data-values={valuesAt(5, `starts=${G.starts.join(',')};a1=${G.gemmStarts[0].activation[1]};b1=${G.gemmStarts[0].weight[1]};out1=${G.gemmStarts[0].output[1]};unit=elements`)} class:current-field={currentAt(5)}>
          <rect x={phone ? 8 : 20} y={phone ? 178 : 310} width={phone ? 284 : 680} height={phone ? 78 : 112} rx="10" fill="var(--bg)" stroke={currentAt(5) ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= 5}
            <g transition:fade={{ duration: motion(260) }}>
              {#if phone}
                <text x={W / 2} y="189" text-anchor="middle" class="tag"><tspan fill="var(--accent)" data-summary-marker="matrix-starts">■ </tspan>{t(`E0: start=0 → bases · H=${G.hidden},I=${G.intermediate}`, `E0：start=0 → 原起点 · H=${G.hidden},I=${G.intermediate}`)}</text>
                <text x={W / 2} y="204" text-anchor="middle" class="tag">{t(`a1: next row +${G.hidden} · ${G.starts[1]} rows → A1+${G.gemmStarts[0].activation[1]}`, `a1：下一行 +${G.hidden} 格 · 经过 ${G.starts[1]} 行 → A1+${G.gemmStarts[0].activation[1]}`)}</text>
                <text x={W / 2} y="219" text-anchor="middle" class="tag">b1=B1+e×H×(2I)÷2=B1+e×H×I</text>
                <text x={W / 2} y="234" text-anchor="middle" class="tag">{t(`E1: 1×${G.hidden}×${2 * G.intermediate}÷2=${G.gemmStarts[0].weight[1].toLocaleString('en-US')} · int8 slot=2 weights`, `E1：1×${G.hidden}×${2 * G.intermediate}÷2=${G.gemmStarts[0].weight[1].toLocaleString('en-US')} · 每个 int8 槽 2 个权重`)}</text>
                <text x={W / 2} y="249" text-anchor="middle" class="tag">{t(`out1: next row +${2 * G.intermediate} · ${G.starts[1]} rows → C1+${G.gemmStarts[0].output[1]}`, `out1：下一行 +${2 * G.intermediate} 格 · 经过 ${G.starts[1]} 行 → C1+${G.gemmStarts[0].output[1]}`)}</text>
              {:else}
                <text x={W / 2} y="324" text-anchor="middle" class="tag"><tspan fill="var(--accent)" data-summary-marker="matrix-starts">■ </tspan>{t('E0: start=0 → A1, B1 and C1 stay at their first slots', 'E0：start=0 → A1、B1、C1 都留在第一格')}</text>
                <text x={W / 2} y="342" text-anchor="middle" class="tag">{t(`a1: next row = +${G.hidden} slots · E1 after ${G.starts[1]} rows = A1+${G.gemmStarts[0].activation[1]}`, `a1：下一行 = +${G.hidden} 格 · E1 经过 ${G.starts[1]} 行 = A1+${G.gemmStarts[0].activation[1]}`)}</text>
                <text x={W / 2} y="360" text-anchor="middle" class="mono">b1 = B1 + e×H×(2I)÷2 = B1 + e×H×I</text>
                <text x={W / 2} y="378" text-anchor="middle" class="tag">E1: 1×{G.hidden}×{2 * G.intermediate}÷2 = {G.gemmStarts[0].weight[1].toLocaleString('en-US')} {t('packed int8 slots', '个打包 int8 槽')}</text>
                <text x={W / 2} y="396" text-anchor="middle" class="tag">{t(`out1: next row = +${2 * G.intermediate} slots · E1 after ${G.starts[1]} rows = C1+${G.gemmStarts[0].output[1]}`, `out1：下一行 = +${2 * G.intermediate} 格 · E1 经过 ${G.starts[1]} 行 = C1+${G.gemmStarts[0].output[1]}`)}</text>
              {/if}
            </g>
          {:else}
            <text x={W / 2} y={phone ? 222 : 366} text-anchor="middle" class="tag">{t('matrix starts: pending', '矩阵起点：等待')}</text>
          {/if}
        </g>
      {:else}
        <text x={W / 2} y={phone ? 90 : 96} text-anchor="middle" class={phone ? 'tag' : 'mono'}>{phone
          ? `c_map=${list(G.cMap)} · routed_scaling_factor=${G.routedScalingFactor}`
          : `c_map = ${list(G.cMap)} · topk_weights = ${table(G.topkWeights)}`}</text>
        <text x={W / 2} y={phone ? 104 : 114} text-anchor="middle" class="tag">{phone
          ? `topk_weights=${table(G.topkWeights)}`
          : t(`constructed c2 · FP8[4,256] → c1 BF16[4,256] → q FP8[4,128] → c2 BF16[4,256] · routed_scaling_factor=${G.routedScalingFactor}`, `构造的 c2 · FP8[4,256] → c1 BF16[4,256] → q FP8[4,128] → c2 BF16[4,256] · routed_scaling_factor=${G.routedScalingFactor}`)}</text>
        {#if phone}<text x={W / 2} y="118" text-anchor="middle" class="tag">{t('constructed c2 · [4,256]→c1[4,256]→q[4,128]→c2[4,256]', '构造的 c2 · [4,256]→c1[4,256]→q[4,128]→c2[4,256]')}</text>{/if}
        {#each G.packedRows as route, row}
          {@const at = row + 1}
          {@const x = phone ? 8 + row * 73 : 20 + row * 172}
          <g data-mech="c2-row" data-record={`c2-row-${row}`} data-at={at} data-state={stateAt(at)}
            data-values={valuesAt(at, `row=${row};route=${route.id};token=${route.token};expert=${route.expert};first=${G.c2First[row]};constructed=true`)} class:current-field={currentAt(at)}>
            <rect x={x} y={phone ? 124 : 140} width={phone ? 65 : 152} height={phone ? 48 : 72} rx="9" fill="var(--bg)" stroke={expertStroke(route.expert, at)} />
            {#if phase >= at}
              <g transition:fade={{ duration: motion(260) }}>
                {#if phone}
                  <text x={x + 5} y="138" class="tag">c2[{row}]</text>
                  <text x={x + 5} y="151" class="tag">r{route.id}→t{route.token}</text>
                  <text x={x + 5} y="164" class="tag">{t('first', '首值')}={G.c2First[row]}·E{route.expert}</text>
                {:else}
                  <text x={x + 9} y="161" class="mono">c2[{row}]: r{route.id} → t{route.token}</text>
                  <text x={x + 9} y="184" class="tag">first = {G.c2First[row]} · E{route.expert}</text>
                  <text x={x + 9} y="202" class="tag">{t('constructed value', '构造值')}</text>
                {/if}
              </g>
            {:else}
              <text x={x + (phone ? 5 : 9)} y={phone ? 151 : 180} class="tag">c2[{row}]{phone ? '' : `: ${t('pending', '等待')}`}</text>
            {/if}
          </g>
        {/each}
        {#each [0, 1] as token}
          {@const at = token + 5}
          {@const y = phone ? 180 + token * 34 : 230 + token * 74}
          <g data-mech="token-output" data-record={`output-${token}`} data-at={at} data-state={stateAt(at)}
            data-values={valuesAt(at, `token=${token};rows=${routesForToken(token).map((route) => G.cMap[route.id]).join(',')};weights=${G.topkWeights[token].join(',')};first=${G.outputFirst[token]};shape=[256];dtype=bfloat16`)} class:current-field={currentAt(at)}>
            <rect x={phone ? 8 : 20} y={y} width={phone ? 284 : 680} height={phone ? 28 : 64} rx="9" fill="var(--bg)" stroke={currentAt(at) ? 'var(--accent)' : 'var(--line)'} />
            {#if phase >= at}
              <g transition:fade={{ duration: motion(260) }}>
                {#if !phone}<text x="32" y={y + 20} class="tag">{t(`token ${token} · ${combineSources(token)}`, `token ${token} · ${combineSources(token, true)}`)}</text>{/if}
                <text x={phone ? 18 : 32} y={y + (phone ? 19 : 46)} class={phone ? 'tag' : 'mono'}>{t(combineEquation(token), combineEquation(token, true))}</text>
              </g>
            {:else}
              <text x={phone ? 18 : 32} y={y + (phone ? 19 : 38)} class="tag">output[{token}]: {t('pending', '等待')}</text>
            {/if}
          </g>
        {/each}
        <g data-mech="combine-consumer" data-record="combine-consumer" data-at="7" data-state={stateAt(7)}
          data-values={valuesAt(7, `outputFirst=${G.outputFirst.join(',')};outputShape=${shape(G.outputShape)};consumer=StandardDispatcher.combine;result=modelForward`)} class:current-field={currentAt(7)}>
          <rect x={phone ? 8 : 20} y={phone ? 244 : 378} width={phone ? 284 : 680} height={phone ? 18 : 42} rx="7" fill="var(--bg)" stroke={currentAt(7) ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= 7}
            <text x={W / 2} y={phone ? 250 : 405} text-anchor="middle" class={phone ? 'tag' : 'mono'}><tspan fill="var(--accent)" data-summary-marker="combine-consumer">■ </tspan>{phone
              ? t(`StandardDispatcher.combine → BF16 ${shape(G.outputShape)} → model`, `StandardDispatcher.combine → BF16 ${shape(G.outputShape)} → 模型`)
              : t(`StandardDispatcher.combine → BF16 ${shape(G.outputShape)}, first values ${list(G.outputFirst)} → model forward`, `StandardDispatcher.combine → BF16 ${shape(G.outputShape)}，首值 ${list(G.outputFirst)} → 模型前向`)}</text>
          {:else}
            <text x={W / 2} y={phone ? 250 : 405} text-anchor="middle" class="tag">{t('consumer: pending', '消费者：等待')}</text>
          {/if}
        </g>
      {/if}

      <text x={W / 2} y={mapStart - (phone ? 16 : 0)} text-anchor="middle" class="boxtitle">{phone
        ? t(`MAP · ${steps.length}/6 made${steps.length < 6 ? ' · rest planned' : ''}`, `地图 · 已做 ${steps.length}/6 步${steps.length < 6 ? ' · 其余待做' : ''}`)
        : t(`SIX-STEP MAP${steps.length < 6 ? ' · LATER STEPS PLANNED' : ''}`, `六步地图${steps.length < 6 ? ' · 后续待做' : ''}`)}</text>
      {#each ROADMAP as entry, i}
        {@const column = phone ? i : i % 2}
        {@const row = phone ? 0 : Math.floor(i / 2)}
        <g data-record={`roadmap-${entry.id}`} data-state={i <= step ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i <= step ? 'implemented' : 'planned'}`}>
          <text x={phone ? 2 + column * 50 : 45 + column * 350} y={mapStart + (phone ? 0 : 14 + row * 16)} class="tag">{phone ? t(entry.phoneEn, entry.phoneZh) : `${t(entry.en, entry.zh)}${i > step ? t(' · planned', ' · 待做') : ''}`}</text>
        </g>
      {/each}

      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{cur.id === 'routes'
        ? t('new constructed example · no kernel or GPU ran', '新的构造例 · 未运行 kernel 或 GPU')
        : cur.id === 'offsets'
          ? t('constructed example · no kernel or GPU ran', '构造例 · 未运行 kernel 或 GPU')
          : cur.id === 'map'
            ? t('constructed standard-CUDA example · c_map order is valid, not guaranteed · no kernel or GPU ran', '构造的标准 CUDA 例 · c_map 顺序可行但不保证 · 未运行 kernel 或 GPU')
            : cur.id === 'strides'
              ? t('constructed CUTLASS example · not byte strides or PyTorch.stride() · no kernel or GPU ran', '构造的 CUTLASS 例 · 不是字节 stride 或 PyTorch.stride() · 未运行 kernel 或 GPU')
              : t('constructed standard-CUDA example · no kernel or GPU ran', '构造的标准 CUDA 例 · 未运行 kernel 或 GPU')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
        ? cur.id === 'routes'
          ? t('new constructed example · no GPU ran', '新的构造例 · 未运行 GPU')
          : cur.id === 'offsets'
            ? t('constructed example · no GPU ran', '构造例 · 未运行 GPU')
            : cur.id === 'map'
              ? t('constructed std-CUDA · order not guaranteed · no GPU ran', '构造标准 CUDA · 顺序不保证 · 未运行 GPU')
              : cur.id === 'strides'
                ? t('CUTLASS example · not PyTorch.stride() · no GPU ran', 'CUTLASS 例 · 不是 PyTorch.stride() · 未运行 GPU')
                : t('constructed standard-CUDA example · no GPU ran', '构造标准 CUDA 例 · 未运行 GPU')
        : cur.id === 'routes'
          ? t('SGLang 09cd930 · standard CUDA scope comes later', 'SGLang 09cd930 · 后续才展开标准 CUDA 路径')
          : cur.id === 'offsets'
            ? t('SGLang 09cd930 · constructed example only', 'SGLang 09cd930 · 仅构造例')
            : t('SGLang 09cd930 · DeepEP, CUTLASS tile scheduling and performance not covered', 'SGLang 09cd930 · 不展开 DeepEP、CUTLASS tile 调度或性能')}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .current-field > rect, .current-field text { stroke: var(--accent); fill: var(--accent); }
  .current-field[data-mech="route-map-entry"] > rect,
  .current-field[data-mech="problem-rule"] > rect,
  .current-field[data-mech="stride-record"] > rect,
  .current-field[data-mech="matrix-starts"] > rect,
  .current-field[data-mech="c2-row"] > rect,
  .current-field[data-mech="token-output"] > rect,
  .current-field[data-mech="combine-consumer"] > rect { fill: var(--bg); }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
