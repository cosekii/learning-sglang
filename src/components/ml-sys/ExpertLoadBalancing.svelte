<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { EPLB_WEIGHT as LOADS, EPLB_CONFIG as C, EPLB_TOTAL_LOAD as TOTAL, EPLB_AVERAGE_LOAD as AVERAGE, EPLB_IDEAL_GPU_LOAD as IDEAL, EPLB_HOTTEST_LOAD as HOT, EPLB_HOTTEST_EXPERT as HOT_ID, EPLB_HOTTEST_RATIO as HOT_RATIO, EPLB_GROUP_EXPERTS as GROUP_EXPERTS, EPLB_GROUP_LOADS as GROUP_LOADS, EPLB_GROUP_ORDER as GROUP_ORDER, EPLB_GROUP_NODE as GROUP_NODE, EPLB_NODE_GROUPS as NODE_GROUPS, EPLB_NODE_LOADS as NODE_LOADS, EPLB_NODE_EXPERTS as NODE_EXPERTS, EPLB_NODE_COPY_ROUNDS as NODE_COPY_ROUNDS, EPLB_NODE_REPLICATION as REPLICATION, EPLB_TIE_WEIGHT as TIE_WEIGHT, EPLB_TIE_LOGCNT as TIE_LOGCNT, EPLB_TIE_SCORES as TIE_SCORES, EPLB_TIE_RUNTIME as TIE_RUNTIME, EPLB_TIE_OBSERVED_INDEX as TIE_INDEX, EPLB_LOGCNT as LOGCNT, EPLB_GPU_REPLICAS as GPU_REPLICAS, EPLB_PLACEMENTS as PLACEMENTS, EPLB_PHY2LOG as PHY2LOG, EPLB_LOG2PHY as LOG2PHY } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `E${HOT_ID} carries ${HOT} load units, ${HOT_RATIO.toFixed(1)} times the average. Eight GPUs would ideally carry ${IDEAL.toFixed(1)} each.`,
    captionZh: `E${HOT_ID} 负载为 ${HOT}，是平均值的 ${HOT_RATIO.toFixed(1)} 倍。八张 GPU 理想上各承担 ${IDEAL.toFixed(1)}。`,
    title: 'One expert carries twice the average', titleZh: '一个 expert 承担两倍平均负载',
    mobileTitle: 'E10 = 2.1× average', mobileTitleZh: 'E10 = 平均值的 2.1 倍',
    foot: 'Public EPLB layer-0 input · load units are estimates, not milliseconds.',
    footZh: '公开 EPLB 第 0 层输入 · 负载单位是估计值，不是毫秒。',
    mobileFoot: 'EPLB input · estimates, not milliseconds.', mobileFootZh: 'EPLB 输入 · 估计值，不是毫秒。',
    phaseCount: 4, desktopH: 680, phoneH: 860,
  }, {
    caption: 'Whole groups pack greedily: node 0 gets G1+G2; node 1 gets G3+G0.',
    captionZh: '节点 0 放 G1+G2。节点 1 放 G3+G0。',
    title: 'Pack whole groups before making copies', titleZh: '先装整组，再复制',
    mobileTitle: 'Groups → two nodes', mobileTitleZh: '整组装到两节点',
    foot: 'Hierarchical policy · four groups, two nodes · same public input.',
    footZh: 'hierarchical 策略 · 四组、两节点 · 同一公开输入。',
    mobileFoot: 'Hierarchical · 4 groups, 2 nodes.', mobileFootZh: 'hierarchical · 4 组、2 节点。',
    phaseCount: 6, desktopH: 700, phoneH: 900,
  }, {
    caption: 'Each node adds two copies. Each copy updates logcnt before the next round.',
    captionZh: '每个节点新增两份副本。每次复制后更新 logcnt，再选下一份。',
    title: 'Copy the hottest expert in each node', titleZh: '复制每个节点最热的 expert',
    mobileTitle: 'Two copies per node', mobileTitleZh: '每节点新增两份',
    foot: 'Node-local 6 → 8 replication · planning divides weight by logcnt.',
    footZh: '节点内 6 → 8 复制 · 规划时用 weight ÷ logcnt 平分。',
    mobileFoot: '6 → 8 per node · weight ÷ logcnt.', mobileFootZh: '每节点 6 → 8 · weight ÷ logcnt。',
    phaseCount: 6, desktopH: 700, phoneH: 280,
  }, {
    caption: 'Heaviest remaining replicas fill the lightest open GPUs. Their final loads range from 86.5 to 156.',
    captionZh: '最重副本逐份放到有空位的最轻 GPU。最终负载为 86.5–156。',
    title: 'Pack two replicas onto each GPU', titleZh: '每张 GPU 装两份副本',
    mobileTitle: 'Two copies per GPU', mobileTitleZh: '每卡两份副本',
    foot: 'Greedy balanced packing · equal replica counts, not equal loads or timings.',
    footZh: '贪心平衡装箱 · 副本数相同，负载和耗时不必相同。',
    mobileFoot: 'Greedy packing · counts, not timings.', mobileFootZh: '贪心装箱 · 数量，不是耗时。',
    phaseCount: 18, desktopH: 720, phoneH: 290,
  }, {
    caption: 'A constructed dispatch sends x to E10 replica 1 on GPU5 slot 10.',
    captionZh: '构造的 dispatch 把 x 送到 GPU5/p10 的 E10 副本 1。',
    title: 'Follow E10 replica 1 into dispatch', titleZh: '跟着 E10 副本 1 到 dispatch',
    mobileTitle: 'E10 r1 → GPU5/p10 → dispatch', mobileTitleZh: 'E10 r1 → GPU5/p10 → dispatch',
    foot: 'Constructed E10 consumer · Ch. 29 Step 3 is the same dispatch interface, not the same request.',
    footZh: '构造 E10 消费例 · Ch.29 Step 3 是同类型 dispatch 接口，不是同一请求。',
    mobileFoot: 'Constructed E10 route · Ch. 29 interface, new request.', mobileFootZh: '构造 E10 路由 · Ch.29 同接口，非同一请求。',
    phaseCount: 6, desktopH: 700, phoneH: 285,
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
  const PHASE_MS = 1200, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  const repeats = (index: number) => [0, 1, 2, 3, 4].includes(index);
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
  const minGpuLoad = Math.min(...GPU_REPLICAS.map((gpu) => gpu.total));
  const maxGpuLoad = Math.max(...GPU_REPLICAS.map((gpu) => gpu.total));
  const log2phyRows = Object.entries(LOG2PHY);
  const consumerExpert = HOT_ID;
  const consumerReplica = 1;
  const consumerSlot = LOG2PHY[`E${consumerExpert}`][consumerReplica];
  const slotsPerGpu = C.replicas / C.gpus;
  const consumerGpu = Math.floor(consumerSlot / slotsPerGpu);
  if (LOGCNT[consumerExpert] !== 2 || consumerSlot !== 10 || consumerGpu !== 5 || PHY2LOG[consumerSlot] !== consumerExpert) {
    throw new Error('E10 consumer chain no longer matches the EPLB placement maps');
  }
  const packed = $derived(phase >= 17 ? PLACEMENTS : PLACEMENTS.slice(0, phase));
  const placing = $derived(phase >= 1 && phase <= 16 ? PLACEMENTS[phase - 1] : undefined);
  const activeGpus = $derived(phone ? [GPU_REPLICAS[placing?.gpu ?? 0]] : GPU_REPLICAS);
  const fmt = (load: number) => Number(load.toFixed(1));
  const replicationRecord = (node: number, expert: number) => {
    let logcnt = 1;
    if (phase >= 2 && NODE_COPY_ROUNDS[node][0] === expert) logcnt++;
    if (phase >= 4 && NODE_COPY_ROUNDS[node][1] === expert) logcnt++;
    return { logcnt, score: LOADS[expert] / logcnt };
  };
  const gpuItems = (gpu: number) => packed.filter((item) => item.gpu === gpu).sort((a, b) => a.slot - b.slot);
  const sequence = (node: number) => PLACEMENTS.filter((item) => item.node === node).map((item) => `E${item.expert}`).join(',');
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && repeats(step)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={step === 3 ? 10 : 4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('estimated load = work score from traffic', '估计负载 = 先前流量的工作分数') : t('estimated load = a work score from earlier traffic, not elapsed time', '估计负载 = 先前流量形成的工作分数，不是耗时')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('logical expert = ID before copies · 12', 'logical expert = 复制前编号 · 12 个') : t('logical expert = an expert ID before copies · 12 IDs here', 'logical expert = 复制前的 expert 编号 · 本例有 12 个')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('estimated load', '估计负载')} <tspan fill="var(--eos)">■</tspan> {t('hottest expert', '最热 expert')}</text>
        {#each [0, 1] as panel}
          {@const panelY = phone ? 140 + panel * 305 : 140}
          {@const panelX = phone ? 18 : 30 + panel * 340}
          <rect x={panelX} y={panelY} width={phone ? 264 : 320} height={phone ? 270 : 350} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={panelX + 16} y={panelY + 28} class="small strong">{panel === 0 ? 'E0–E5' : 'E6–E11'}</text>
          {#each LOADS.slice(panel * 6, panel * 6 + 6) as load, local}
            {@const expert = panel * 6 + local}
            {@const y = panelY + 54 + local * (phone ? 34 : 46)}
            {@const barW = (phone ? 82 : 140) * load / HOT}
            <text x={panelX + 16} y={y + 15} class="tiny">E{expert}</text>
            <rect x={panelX + (phone ? 52 : 62)} {y} width={phone ? 82 : 140} height="20" rx="3" fill="var(--bg)" stroke="var(--line)" />
            <rect data-load-bar={expert} data-load={load} x={panelX + (phone ? 52 : 62)} {y} width={phase >= 1 ? barW : 0} height="20" rx="3" fill={phase >= 2 && expert === HOT_ID ? 'var(--eos)' : 'var(--accent)'} />
            <text x={panelX + (phone ? 230 : 282)} y={y + 15} text-anchor="end" class="tiny">{load}</text>
          {/each}
        {/each}
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text data-load-average x={W / 2} y={phone ? 770 : 550} text-anchor="middle" class="result">{TOTAL} ÷ 12 = {AVERAGE.toFixed(1)} · E{HOT_ID} = {HOT} = {HOT_RATIO.toFixed(1)} × {t('average', '平均值')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text data-ideal-load x={W / 2} y={phone ? 805 : 595} text-anchor="middle" class="small strong">{t('ideal per GPU', '每张 GPU 理想负载')} = {TOTAL} ÷ {C.gpus} = {IDEAL.toFixed(1)}</text>
          <text x={W / 2} y={phone ? 835 : 635} text-anchor="middle" class="small">{t('How does EPLB start placing these experts?', 'EPLB 怎样开始摆放这些 expert？')}</text>
        </g>
      {/if}

      {#if step === 1}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('expert group = 3 neighboring IDs', 'expert group = 三个相邻编号') : t('expert group = three neighboring expert IDs kept together when possible', 'expert group = 三个相邻 expert 编号，尽量放在同一节点')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('hierarchical = groups → copies → GPUs', 'hierarchical = 装组 → 复制 → GPU') : t('hierarchical = pack groups → copy inside nodes → pack GPUs', 'hierarchical = 先装组 → 节点内复制 → 装到 GPU')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny">{phone ? t('4 % 2 = 0 → hierarchical · max → lighter open node', '4 % 2 = 0 → hierarchical · 最重组 → 较轻节点') : t('4 % 2 = 0 → hierarchical · heaviest unpacked group goes to the lighter open node', '4 % 2 = 0 → hierarchical · 最重未装组 → 较轻且有空位的节点')}</text>
        {#each GROUP_EXPERTS as experts, group}
          {@const x = (phone ? 18 : 30) + (group % (phone ? 2 : 4)) * (phone ? 138 : 170)}
          {@const y = 140 + Math.floor(group / (phone ? 2 : 4)) * (phone ? 150 : 0)}
          {@const assigned = phase > GROUP_ORDER.indexOf(group)}
          <rect data-group={group} data-node={assigned ? GROUP_NODE[group] : -1} {x} {y} width={phone ? 126 : 155} height={phone ? 135 : 155} rx="8" fill={assigned ? 'var(--accent-soft)' : 'var(--bg)'} stroke={assigned ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={assigned ? undefined : '4 3'} />
          <text x={x + 12} y={y + 28} class="small strong">G{group}</text>
          <text x={x + 12} y={y + 55} class="tiny">{experts.map((expert) => `E${expert}`).join(',')}</text>
          <text x={x + 12} y={y + 80} class="tiny">{experts.map((expert) => LOADS[expert]).join('+')}</text>
          <text x={x + 12} y={y + 108} class="result">= {GROUP_LOADS[group]}</text>
          <text x={x + 12} y={y + 128} class="tiny" opacity={assigned ? 1 : 0}>→ N{GROUP_NODE[group]}</text>
        {/each}
        {#each [0, 1] as node}
          {@const x = phone ? 18 : 30 + node * 340}
          {@const y = phone ? 480 + node * 175 : 350}
          {@const assigned = GROUP_ORDER.slice(0, phase).filter((group) => GROUP_NODE[group] === node)}
          {@const load = assigned.reduce((sum, group) => sum + GROUP_LOADS[group], 0)}
          <rect data-node-panel={node} {x} {y} width={phone ? 264 : 320} height={phone ? 155 : 205} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={x + 16} y={y + 30} class="small strong">N{node} · {t('two group slots', '两个组位')}</text>
          <text data-node-groups={node} x={x + 16} y={y + 72} class="result">{assigned.length ? assigned.map((group) => `G${group}`).join(' + ') : t('waiting', '等待')}</text>
          <text data-node-load={node} x={x + 16} y={y + 112} class="small">{t('current load', '当前负载')} = {load}</text>
          {#if phase >= 4}<text x={x + 16} y={y + 142} class="tiny">{t('final', '最终')} = {NODE_LOADS[node]}</text>{/if}
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text data-group-count-note x={W / 2} y={phone ? 835 : 600} text-anchor="middle" class="small strong">2 {t('groups each', '组每节点')} · {NODE_LOADS[0]} ≠ {NODE_LOADS[1]} · {t('equal counts are not equal loads', '组数相同，负载不同')}</text>
        </g>
        <text x={W / 2} y={phone ? 870 : 645} text-anchor="middle" class="small" opacity={phase >= 5 ? 1 : 0}>{t('Which experts get copies inside each node?', '每个节点内，哪些 expert 获得副本？')}</text>
      {/if}

      {#if step === 2}
        {#if phone}
          <text x="18" y="48" class="label">{t('logcnt = replica count · score = weight ÷ logcnt', 'logcnt = 副本数 · 分数 = weight ÷ logcnt')}</text>
          <text x="18" y="64" class="tiny"><tspan fill="var(--gen)">■</tspan> {t('copied row · 6 logical + 2 = 8 physical per node', '已复制行 · 每节点 6 原有 + 2 = 8 份')}</text>
          {#each [0, 1] as node}
            {@const x = 18 + node * 135}
            {@const y = 72}
            {@const first = NODE_COPY_ROUNDS[node][0]}
            {@const second = NODE_COPY_ROUNDS[node][1]}
            {@const firstUpdate = REPLICATION[node].rounds[0]}
            {@const secondUpdate = REPLICATION[node].rounds[1]}
            <rect {x} {y} width="129" height={phase >= 5 ? 95 : 150} rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 5} y={y + 12} class="compact strong">N{node}·{NODE_GROUPS[node].map((group) => `G${group}`).join('+')}</text>
            {#each NODE_EXPERTS[node] as expert, i}
              {@const record = replicationRecord(node, expert)}
              {@const changed = expert === first || expert === second}
              {@const copied = (phase >= 2 && expert === first) || (phase >= 4 && expert === second)}
              {#if phase < 5 || changed}
                {@const rowY = phase >= 5 ? y + 28 + (expert === second ? 13 : 0) : y + 28 + i * 13}
                <g data-expert-record={`${node}-${expert}`} data-weight={LOADS[expert]} data-logcnt={record.logcnt} data-score={record.score}>
                  {#if copied}<rect x={x + 2} y={rowY - 8} width="125" height="10" rx="2" fill="var(--gen-soft)" />{/if}
                  <text x={x + 5} y={rowY} class="compact">E{expert}·{LOADS[expert]}</text>
                  <text data-record-logcnt x={x + 62} y={rowY} class="compact strong">{record.logcnt}</text>
                  <text data-record-score x={x + 88} y={rowY} class="compact strong">{fmt(record.score)}</text>
                </g>
              {/if}
            {/each}
            <g data-copy-round={`${node}-1`} data-state={phase === 1 ? 'selected' : 'updated'} opacity={phase >= 1 ? 1 : 0} class="reveal">
              <text x={x + 5} y={y + (phase >= 5 ? 57 : 109)} class="compact strong">{phase === 1 ? `1·E${first} max=${firstUpdate.beforeScore}` : `1·E${first} 1→2 ${firstUpdate.beforeScore}→${fmt(firstUpdate.afterScore)}`}</text>
            </g>
            <text data-round2-candidates={node} x={x + 5} y={y + 70} class="compact" opacity={phase >= 5 ? 1 : 0}>{secondUpdate.candidateScores.join(' ')}</text>
            <g data-copy-round={`${node}-2`} data-state={phase === 3 ? 'selected' : 'updated'} opacity={phase >= 3 ? 1 : 0} class="reveal">
              <text x={x + 5} y={y + (phase >= 5 ? 83 : 124)} class="compact strong">{phase === 3 ? `2·E${second} ${secondUpdate.beforeScore}>${firstUpdate.afterScore}` : phase >= 5 ? `max=${secondUpdate.beforeScore}→E${second} ${secondUpdate.beforeCount}→${secondUpdate.afterCount},${fmt(secondUpdate.afterScore)}` : `2·E${second} 1→2 ${secondUpdate.beforeScore}→${fmt(secondUpdate.afterScore)}`}</text>
            </g>
            <text data-node-replica-count={node} x={x + 5} y={y + 140} class="compact strong" opacity={phase >= 4 && phase < 5 ? 1 : 0}>6+2=8</text>
          {/each}
          <g data-tie-example data-index={TIE_INDEX} data-runtime={TIE_RUNTIME} opacity={phase >= 5 ? 1 : 0} class="reveal">
            <rect x="18" y="170" width="264" height="55" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="24" y="180" class="compact strong">{t('CONSTRUCTED TIE', '构造并列例')}</text>
            <text x="24" y="192" class="compact">[{TIE_WEIGHT.join(',')}]÷[{TIE_LOGCNT.join(',')}]=[{TIE_SCORES.join(',')}]</text>
            <text x="24" y="204" class="compact">.max(dim=-1).indices→{TIE_INDEX}</text>
            <text x="24" y="216" class="compact strong">{t(`observed · ${TIE_RUNTIME} · no general tie rule`, `实测 · ${TIE_RUNTIME} · 不推广为通则`)}</text>
          </g>
          <text data-replica-total x={W / 2} y="239" text-anchor="middle" class="compact strong" opacity={phase >= 5 ? 1 : 0}>12+4=16 physical</text>
          <text x={W / 2} y="254" text-anchor="middle" class="compact" opacity={phase >= 5 ? 1 : 0}>{t('Which two per GPU?', '每张 GPU 放哪两份？')}</text>
        {:else}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('logcnt = replica count · score = weight ÷ logcnt', 'logcnt = 副本数 · 分数 = weight ÷ logcnt') : t('logcnt = current replica count · selection score = weight ÷ logcnt', 'logcnt = 当前副本数 · 选择分数 = weight ÷ logcnt')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('Each node: 6 logical + 2 copies = 8 physical', '每节点：6 原有 + 2 副本 = 8 份') : t('Each node turns six logical experts into eight physical replicas, two rounds per node', '每个节点把六个 logical expert 变成八份 physical replica，共两轮')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--gen)">■</tspan> {phone ? t('copied expert record · score updates in place', '已复制记录 · 分数在原行更新') : t('copied expert record · its score updates in place', '已复制的 expert 记录 · 分数在原行更新')}</text>
        {#each [0, 1] as node}
          {@const x = phone ? 18 : 30 + node * 340}
          {@const y = phone ? 130 + node * 325 : 140}
          {@const panelH = phone ? 305 : 320}
          {@const first = NODE_COPY_ROUNDS[node][0]}
          {@const second = NODE_COPY_ROUNDS[node][1]}
          {@const firstUpdate = REPLICATION[node].rounds[0]}
          {@const secondUpdate = REPLICATION[node].rounds[1]}
          <rect {x} {y} width={phone ? 264 : 320} height={panelH} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={x + 16} y={y + 28} class="small strong">N{node} · {NODE_GROUPS[node].map((group) => `G${group}`).join('+')}</text>
          <text x={x + 16} y={y + 52} class="tiny">{t('expert · weight', 'expert · 负载')}</text>
          <text x={x + (phone ? 132 : 150)} y={y + 52} class="tiny">logcnt</text>
          <text x={x + (phone ? 195 : 225)} y={y + 52} class="tiny">score</text>
          {#each NODE_EXPERTS[node] as expert, i}
            {@const rowY = y + 76 + i * 22}
            {@const record = replicationRecord(node, expert)}
            {@const copied = (phase >= 2 && expert === first) || (phase >= 4 && expert === second)}
            <g data-expert-record={`${node}-${expert}`} data-weight={LOADS[expert]} data-logcnt={record.logcnt} data-score={record.score}>
              {#if copied}<rect x={x + 10} y={rowY - 14} width={phone ? 244 : 300} height="19" rx="3" fill="var(--gen-soft)" />{/if}
              <text x={x + 16} y={rowY} class="tiny">E{expert} · {LOADS[expert]}</text>
              <text data-record-logcnt x={x + (phone ? 132 : 150)} y={rowY} class="tiny strong">{record.logcnt}</text>
              <text data-record-score x={x + (phone ? 195 : 225)} y={rowY} class="tiny strong">{fmt(record.score)}</text>
            </g>
          {/each}
          <g data-copy-round={`${node}-1`} data-state={phase === 1 ? 'selected' : 'updated'} opacity={phase >= 1 ? 1 : 0} class="reveal">
            {#if phase === 1}
              <text x={x + 16} y={y + 214} class="tiny strong">1 · E{first}: {LOADS[first]} ÷ 1 = {firstUpdate.beforeScore} = max</text>
            {:else}
              <text x={x + 16} y={y + 214} class="tiny strong">1 · E{first}: logcnt {firstUpdate.beforeCount}→{firstUpdate.afterCount} · {firstUpdate.beforeScore}→{fmt(firstUpdate.afterScore)}</text>
            {/if}
          </g>
          <g data-copy-round={`${node}-2`} data-state={phase === 3 ? 'selected' : 'updated'} opacity={phase >= 3 ? 1 : 0} class="reveal">
            {#if phase === 3}
              <text x={x + 16} y={y + 240} class="tiny strong">2 · E{second}: {secondUpdate.beforeScore} &gt; {firstUpdate.afterScore} = max</text>
            {:else}
              <text x={x + 16} y={y + 240} class="tiny strong">2 · E{second}: logcnt {secondUpdate.beforeCount}→{secondUpdate.afterCount} · {secondUpdate.beforeScore}→{fmt(secondUpdate.afterScore)}</text>
            {/if}
          </g>
          <text data-node-replica-count={node} x={x + 16} y={y + 278} class="small strong" opacity={phase >= 4 ? 1 : 0}>6 logical + 2 copies = 8 physical</text>
        {/each}
        <g data-tie-example data-index={TIE_INDEX} data-runtime={TIE_RUNTIME} opacity={phase >= 5 ? 1 : 0} class="reveal">
          <rect x={phone ? 18 : 30} y={phone ? 770 : 475} width={phone ? 264 : 660} height={phone ? 100 : 95} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 30 : 44} y={phone ? 785 : 490} class="tiny strong">{t('CONSTRUCTED TIE · separate from public input', '构造并列例 · 独立于公开输入')}</text>
          <text x={phone ? 30 : 44} y={phone ? 802 : 507} class="tiny">weight=[{TIE_WEIGHT.join(',')}] · logcnt=[{TIE_LOGCNT.join(',')}]</text>
          <text x={phone ? 30 : 44} y={phone ? 819 : 524} class="tiny">(weight/logcnt) = [{TIE_SCORES.join(',')}]</text>
          <text x={phone ? 30 : 44} y={phone ? 836 : 541} class="tiny">.max(dim=-1).indices → {TIE_INDEX}</text>
          <text x={phone ? 30 : 44} y={phone ? 853 : 558} class="tiny strong">{t(`observed: ${TIE_RUNTIME} · no general tie rule`, `实测：${TIE_RUNTIME} · 不推广到其他设备或版本`)}</text>
        </g>
        <text data-replica-total x={W / 2} y={phone ? 885 : 600} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>12 logical + 4 copies = 16 physical</text>
        <text x={W / 2} y={phone ? 905 : 645} text-anchor="middle" class="small" opacity={phase >= 5 ? 1 : 0}>{t('Which two replicas belong on each GPU?', '每张 GPU 应该放哪两份副本？')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={phone ? 18 : 30} y={phone ? 47 : 58} class="label">{phone && phase >= 17 ? `N0: ${sequence(0)}` : phone ? t('p = slot · N0 → GPU0–3 · N1 → GPU4–7', 'p = 槽位 · N0 → GPU0–3 · N1 → GPU4–7') : t('p = physical slot · N0 job → GPU0–3 · N1 job → GPU4–7', 'p = 物理槽位 · N0 任务 → GPU0–3 · N1 任务 → GPU4–7')}</text>
        <text x={phone ? 18 : 30} y={phone ? (phase >= 17 ? 64 : 67) : 86} class="small">{phone && phase >= 17 ? `N1: ${sequence(1)}` : phone ? t('Heaviest left → lightest GPU with space', '最重剩余副本 → 有空位的最轻 GPU') : t('Greedy rule: heaviest remaining replica → lightest GPU with a free slot', '贪心规则：最重剩余副本 → 有空位的最轻 GPU')}</text>
        <text x={phone ? 18 : 30} y={phone ? (phase >= 17 ? 82 : 87) : 114} class="tiny">{phone && phase >= 17 ? t('p=slot · full GPUs sit out · tie→lower ID', 'p=槽位 · 已满 GPU 不参选 · 并列选小编号') : t('Tie → lower GPU ID · full GPUs sit out', '负载并列 → 编号较小的 GPU · 已满 GPU 不再参选')}</text>

        {#if !(phone && phase >= 17)}
          <rect x={phone ? 18 : 30} y={phone ? 100 : 130} width={phone ? 264 : 660} height={phone ? 86 : 105} rx="9" fill="var(--bg)" stroke="var(--line)" />
          {#if placing}
            {@const before = placing.beforeLoads[placing.localGpu]}
            {@const after = placing.afterLoads[placing.localGpu]}
            {@const beforeFree = placing.beforeFree[placing.localGpu]}
            {@const afterFree = placing.afterFree[placing.localGpu]}
            <g data-placement={placing.order} data-expert={placing.expert} data-gpu={placing.gpu} data-slot={placing.slot} data-before-loads={placing.beforeLoads.join(',')} data-before-free={placing.beforeFree.join(',')} data-after-load={after}>
              <text x={phone ? 28 : 44} y={phone ? 120 : 152} class="result">N{placing.node} · {(placing.order % 8) + 1}/8 · E{placing.expert}: {LOADS[placing.expert]} ÷ {LOGCNT[placing.expert]} = {fmt(placing.load)}</text>
              <text x={phone ? 28 : 44} y={phone ? 140 : 174} class="tiny">{t('loads', '负载')} GPU{placing.node * 4}–{placing.node * 4 + 3}: {placing.beforeLoads.map(fmt).join(',')}</text>
              <text x={phone ? 28 : 44} y={phone ? 160 : 195} class="tiny">{t('free', '空位')} GPU{placing.node * 4}–{placing.node * 4 + 3}: {placing.beforeFree.join(',')} → {t('best', '最轻')} = GPU{placing.gpu}</text>
              <text x={phone ? 28 : 44} y={phone ? 180 : 216} class="tiny strong">GPU{placing.gpu}: {fmt(before)} + {fmt(placing.load)} = {fmt(after)} · {t('free', '空位')} {beforeFree} → {afterFree}</text>
            </g>
          {:else if phase === 0}
            <text x={phone ? 28 : 44} y={phone ? 124 : 158} class="result">N0: 8 {t('replicas', '份副本')} → 4 GPUs</text>
            <text x={phone ? 28 : 44} y={phone ? 148 : 184} class="small">{t('Every GPU starts at 0 with two free slots.', '每张 GPU 从 0 负载、两个空位开始。')}</text>
            <text x={phone ? 28 : 44} y={phone ? 172 : 208} class="tiny">{t('N1 is the second job in one batched call.', 'N1 是同一批调用中的第二个任务。')}</text>
          {:else}
            <text x={44} y="153" class="result">16/16 {t('replicas placed · two node-local jobs', '份副本已放好 · 两个节点内任务')}</text>
            <text x={44} y="176" class="tiny">N0: {sequence(0)}</text>
            <text x={44} y="197" class="tiny">N1: {sequence(1)}</text>
            <text x={44} y="218" class="tiny">{t('Every choice used the lightest open GPU; ties kept the lower ID.', '每次选择有空位的最轻 GPU；并列时选编号较小者。')}</text>
          {/if}
        {/if}

        {#if phone && phase >= 17}
          {#each GPU_REPLICAS as gpu}
            {@const x = 18 + (gpu.gpu % 2) * 138}
            {@const y = 88 + Math.floor(gpu.gpu / 2) * 34}
            <g data-gpu-card={gpu.gpu} data-total={gpu.total} data-free="0" data-slot-ids={gpu.slots.join(',')} data-experts={gpu.experts.join(',')}>
              <rect {x} {y} width="126" height="32" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 5} y={y + 13} class="compact strong">GPU{gpu.gpu} p{gpu.slots[0]},p{gpu.slots[1]} {gpu.experts.map((expert) => `E${expert}`).join('+')}</text>
              <text x={x + 5} y={y + 27} class="compact">{gpu.loads.map(fmt).join('+')} = {fmt(gpu.total)}</text>
            </g>
          {/each}
        {:else}
          {#each activeGpus as gpu, i}
            {@const items = gpuItems(gpu.gpu)}
            {@const x = phone ? 18 : 30 + (gpu.gpu % 4) * 170}
            {@const y = phone ? 190 : 255 + Math.floor(gpu.gpu / 4) * 170}
            {@const load = items.reduce((sum, item) => sum + item.load, 0)}
            <g data-gpu-card={gpu.gpu} data-total={load} data-free={2 - items.length}>
              <rect {x} {y} width={phone ? 264 : 155} height={phone ? 58 : 145} rx="8" fill="var(--bg)" stroke={placing?.gpu === gpu.gpu ? 'var(--accent)' : 'var(--line)'} stroke-width={placing?.gpu === gpu.gpu ? 2.5 : 1} />
              <text x={x + (phone ? 8 : 10)} y={y + (phone ? 18 : 21)} class="tiny strong">GPU{gpu.gpu} · {t('load', '负载')} = {fmt(load)}{phone ? ` · ${t('free', '空位')} ${2 - items.length}` : ''}</text>
              {#if !phone}<text x={x + 10} y={y + 42} class="tiny">{t('free', '空位')} = {2 - items.length}</text>{/if}
              {#each gpu.slots as slot, slotIndex}
                {@const item = items.find((candidate) => candidate.slot === slot)}
                {@const slotY = y + (phone ? 30 : 52 + slotIndex * 43)}
                <rect data-gpu-slot={slot} data-expert={item?.expert} x={x + (phone ? 6 + slotIndex * 129 : 9)} y={slotY} width={phone ? 123 : 137} height={phone ? 20 : 34} rx="4" fill={item ? 'var(--accent-soft)' : 'var(--bg)'} stroke={item ? 'var(--accent)' : 'var(--line)'} stroke-width={placing?.slot === slot ? 2.5 : 1} stroke-dasharray={item ? undefined : '3 3'} />
                <text x={x + (phone ? 11 + slotIndex * 129 : 15)} y={slotY + (phone ? 14 : 22)} class="tiny">p{slot} · {item ? `E${item.expert} · ${fmt(item.load)}` : t('free', '空位')}</text>
              {/each}
            </g>
          {/each}
        {/if}

        {#if phase >= 17}
          {#if phone}
            <text data-gpu-total data-gpu-range x={W / 2} y="242" text-anchor="middle" class="small">Σ = {TOTAL} · {t('ideal', '理想')} = {IDEAL.toFixed(1)} · {t('range', '范围')} = {minGpuLoad}–{maxGpuLoad}</text>
          {:else}
            <text data-gpu-total x={W / 2} y="615" text-anchor="middle" class="result">Σ {t('GPU loads', 'GPU 负载')} = {TOTAL} · {t('ideal', '理想')} = {IDEAL.toFixed(1)}</text>
            <text data-gpu-range x={W / 2} y="645" text-anchor="middle" class="small strong">{t('actual range', '实际范围')} = {minGpuLoad}–{maxGpuLoad} · {t('greedy, not optimal', '贪心结果，不保证最优')}</text>
          {/if}
          <text x={W / 2} y={phone ? 264 : 680} text-anchor="middle" class="small">{t('How does the code record this layout?', '代码怎样记录这张布局？')}</text>
        {/if}
      {/if}

      {#if step === 4}
        {#if !phone}
          <text x="30" y="58" class="label">{t('physical slot = where a copy sits · logical expert = which expert that copy serves', '物理槽位 = 副本的位置 · logical expert = 副本属于哪个 expert')}</text>
          <text x="30" y="78" class="small">{t('Three outputs describe the same placement', '三个输出描述同一张布局')}</text>
          <text x="30" y="100" class="tiny" opacity={phase >= 3 ? 1 : 0}>{t('groups % nodes ≠ 0 → global · choose copies from all groups · placement not expanded', '组数 % 节点数 ≠ 0 → global · 跨组选择要复制的 expert · 摆放不展开')}</text>
          <rect x="30" y="120" width="660" height="180" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="46" y="150" class="small strong">{t('phy2log · physical slot → logical expert', 'phy2log · 物理槽位 → logical expert')}</text>
          <text x="46" y="190" class="tiny">N0 · p0–p7</text>
          <text data-phy2log-node="0" x="46" y="222" class="result">[{PHY2LOG.slice(0, 8).join(',')}]</text>
          <text x="46" y="255" class="tiny">N1 · p8–p15</text>
          <text data-phy2log-node="1" x="46" y="282" class="result">[{PHY2LOG.slice(8).join(',')}]</text>

          <rect x="30" y="325" width="320" height="235" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="46" y="355" class="small strong">{t('logcnt · copies per expert', 'logcnt · 每个 expert 的副本数')}</text>
          <g data-logcnt opacity={phase >= 1 ? 1 : 0} class="reveal">
            <text x="46" y="400" class="tiny">E0 E1 E2 E3 E4 E5</text>
            <text x="46" y="430" class="result">{LOGCNT.slice(0, 6).join(' ')}</text>
            <text x="46" y="470" class="tiny">E6 E7 E8 E9 E10 E11</text>
            <text x="46" y="505" class="result">{LOGCNT.slice(6).join(' ')}</text>
          </g>

          <rect x="370" y="325" width="320" height="235" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="386" y="355" class="small strong">{t('log2phy · expert → slots', 'log2phy · expert → 物理槽位')}</text>
          {#each log2phyRows as [expert, slots], i}
            {@const visible = phase >= 3 || (phase >= 2 && i < 2)}
            <text data-log2phy={expert} x="386" y={400 + i * 42} class="result" opacity={visible ? 1 : 0}>{expert} → [{slots.join(',')}]</text>
          {/each}
          <text x="386" y="552" class="tiny" opacity={phase >= 3 ? 1 : 0}>{t('r0 = original · r1 = extra · not slot order', 'r0 = 原有副本 · r1 = 新增副本 · 不按槽位排序')}</text>

          <g data-consumer-chain={`E${consumerExpert}-r${consumerReplica}-p${consumerSlot}-GPU${consumerGpu}`} opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect data-consumer-panel x="30" y="575" width="660" height="92" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="42" y="593" class="tiny strong">{t('CONSTRUCTED · r0 = original · r1 = extra copy', '构造消费例 · r0 = 原有副本 · r1 = 新增副本')}</text>
            {#each [0, 1, 2, 3, 4, 5] as i}
              {@const x = 30 + i * 112}
              <g data-consumer-node={['router', 'logcnt', 'log2phy', 'gpu', 'phy2log', 'dispatch'][i]} opacity={i < 5 || phase >= 5 ? 1 : 0}>
                <rect {x} y="605" width="96" height="50" rx="5" fill={i === 5 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={i === 5 ? 'var(--gen)' : 'var(--accent)'} />
                {#if i === 0}
                  <text x={x + 7} y="624" class="tiny">router</text><text x={x + 7} y="644" class="tiny strong">E{consumerExpert} · r={consumerReplica}</text>
                {:else if i === 1}
                  <text x={x + 7} y="624" class="tiny">r={consumerReplica} &lt; logcnt</text><text x={x + 7} y="644" class="tiny strong">{LOGCNT[consumerExpert]} ✓</text>
                {:else if i === 2}
                  <text x={x + 7} y="624" class="tiny">log2phy</text><text x={x + 7} y="644" class="tiny strong">[E{consumerExpert},{consumerReplica}]=p{consumerSlot}</text>
                {:else if i === 3}
                  <text x={x + 7} y="624" class="tiny">⌊10÷2⌋={consumerGpu}</text><text x={x + 7} y="644" class="tiny strong">GPU{consumerGpu}·{slotsPerGpu} {t('slots', '槽')}</text>
                {:else if i === 4}
                  <text x={x + 7} y="624" class="tiny">phy2log[p{consumerSlot}]</text><text x={x + 7} y="644" class="tiny strong">= E{consumerExpert} ✓</text>
                {:else}
                  <text data-dispatch-consumer={`E${consumerExpert}-r${consumerReplica}-GPU${consumerGpu}-p${consumerSlot}`} x={x + 7} y="624" class="tiny">dispatch</text><text x={x + 7} y="644" class="tiny strong">x→GPU{consumerGpu}/p{consumerSlot}</text>
                {/if}
              </g>
              {#if i < 5}<text x={x + 97} y="635" class="tiny" opacity={i < 4 || phase >= 5 ? 1 : 0}>→</text>{/if}
            {/each}
          </g>
        {:else}
          <text x="18" y="48" class="label">{t('physical = copy slot · logical = expert ID', '物理槽位 = 副本位置 · logical = expert 编号')}</text>
          {#if phase < 4}
            <text x="18" y="64" class="small">{t('Three outputs describe the same placement', '三个输出描述同一张布局')}</text>
          {/if}
          {#if phase < 2}
            <rect x="18" y="74" width="264" height="100" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="30" y="92" class="small strong">{t('phy2log · slot → expert', 'phy2log · 槽位 → expert')}</text>
            <text x="30" y="110" class="tiny">N0 · p0–p7</text>
            <text data-phy2log-node="0" x="30" y="127" class="result">[{PHY2LOG.slice(0, 8).join(',')}]</text>
            <text x="30" y="149" class="tiny">N1 · p8–p15</text>
            <text data-phy2log-node="1" x="30" y="166" class="result">[{PHY2LOG.slice(8).join(',')}]</text>
            <rect x="18" y="184" width="264" height="76" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="30" y="202" class="small strong">logcnt · E0–E5 / E6–E11</text>
            <g data-logcnt opacity={phase >= 1 ? 1 : 0} class="reveal">
              <text x="30" y="226" class="result">{LOGCNT.slice(0, 6).join(' ')}</text>
              <text x="30" y="250" class="result">{LOGCNT.slice(6).join(' ')}</text>
            </g>
          {:else if phase < 4}
            <rect x="18" y="74" width="264" height="146" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="30" y="92" class="small strong">{t('log2phy · expert → slots', 'log2phy · expert → 槽位')}</text>
            {#each log2phyRows as [expert, slots], i}
              {@const visible = phase >= 3 || i < 2}
              <text data-log2phy={expert} x="30" y={114 + i * 22} class="result" opacity={visible ? 1 : 0}>{expert} → [{slots.join(',')}]</text>
            {/each}
            <text x="30" y="206" class="tiny" opacity={phase >= 3 ? 1 : 0}>{t('r0 = original · r1 = extra · not slot order', 'r0 = 原有 · r1 = 新增 · 不按槽位排序')}</text>
            <text x="30" y="236" class="tiny">logcnt[E10] = 2 · r=0,1 {t('valid', '合法')}</text>
            <text x="30" y="258" class="tiny" opacity={phase >= 3 ? 1 : 0}>{t('groups % nodes ≠ 0 → global · not drawn', '组数 % 节点数 ≠ 0 → global · 不展开')}</text>
          {:else}
            <text x="18" y="64" class="small">{t('r0 = original · r1 = extra · constructed route', 'r0 = 原有 · r1 = 新增 · 构造路由')}</text>
            <g data-consumer-chain={`E${consumerExpert}-r${consumerReplica}-p${consumerSlot}-GPU${consumerGpu}`} class="reveal">
              <rect data-consumer-panel x="18" y="74" width="264" height="160" rx="9" fill="var(--bg)" stroke="var(--accent)" />
              <text data-consumer-node="router" x="30" y="92" class="tiny strong">router: E{consumerExpert} · r={consumerReplica}</text>
              <text data-consumer-node="logcnt" x="30" y="112" class="tiny">logcnt[E{consumerExpert}]={LOGCNT[consumerExpert]} → r={consumerReplica} {t('valid', '合法')} ✓</text>
              <text data-consumer-node="log2phy" x="30" y="132" class="tiny">log2phy[E{consumerExpert},{consumerReplica}] = p{consumerSlot}</text>
              <text data-consumer-node="gpu" x="30" y="152" class="tiny">⌊10÷2⌋={consumerGpu} → GPU{consumerGpu} · {slotsPerGpu} {t('slots/GPU', '槽/GPU')}</text>
              <text data-consumer-node="phy2log" x="30" y="172" class="tiny">phy2log[p{consumerSlot}] = E{consumerExpert} ✓</text>
              <g data-consumer-node="dispatch" opacity={phase >= 5 ? 1 : 0}>
                <text data-dispatch-consumer={`E${consumerExpert}-r${consumerReplica}-GPU${consumerGpu}-p${consumerSlot}`} x="30" y="194" class="tiny strong">dispatch: x → E{consumerExpert} r{consumerReplica} · GPU{consumerGpu}/p{consumerSlot}</text>
                <text x="30" y="212" class="tiny">{t('constructed · Ch. 29 Step 3 interface', '构造例 · Ch.29 Step 3 同接口')}</text>
                <text x="30" y="228" class="tiny">{t('new request, not Ch. 29 t0–t3', '新请求，不是 Ch.29 的 t0–t3')}</text>
              </g>
            </g>
            <text x="30" y="254" class="tiny">{t('groups % nodes ≠ 0 → global · not drawn', '组数 % 节点数 ≠ 0 → global · 不展开')}</text>
          {/if}
        {/if}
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
  .result { font-family: var(--mono); font-size: 16px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: none; }
  rect[data-load-bar] { transition: width 500ms ease, fill 500ms ease; }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step] :is(.label, .tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 12px; }
    .compact { font-size: 10px; fill: var(--fg); }
  }
</style>
