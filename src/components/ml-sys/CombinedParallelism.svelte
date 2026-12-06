<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { COMBINE_PREFILL as P, COMBINE_DECODE as D, COMBINE_COUNTS as C, COMBINE_LOAD_TOKENS as LOAD, COMBINE_LOAD_PER_COPY as SPLIT } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `Prefill uses ${C.prefillGpus} GPUs, not ${C.prefillNaiveProduct.toLocaleString()}: attention and MoE share them.`,
    captionZh: `prefill 用 ${C.prefillGpus} 张 GPU，不是 ${C.prefillNaiveProduct.toLocaleString()} 张。attention 和 MoE 共用它们。`,
    title: 'Thirty-two GPUs, not 1,024', titleZh: '32 张 GPU，不是 1,024 张',
    mobileTitle: '32 GPUs, not 1,024', mobileTitleZh: '32 张，不是 1,024 张',
    foot: 'DeepSeek-V3 report §3.4.1 · deployment counts, not a benchmark.',
    footZh: 'DeepSeek-V3 报告 §3.4.1 · 部署数量，不是性能测量。',
    mobileFoot: 'Reported deployment · not a benchmark.', mobileFootZh: '公开部署 · 不是性能测量。',
    phaseCount: 4, desktopH: 650, phoneH: 790,
  }, {
    caption: `TP${P.tp} puts four GPUs in one attention group; DP${P.dp} makes eight groups.`,
    captionZh: `TP${P.tp} 每组 ${P.tp} 张卡，DP${P.dp} 分成 ${P.dp} 组。`,
    title: 'Eight attention groups of four GPUs', titleZh: '八个 attention 组，每组四张卡',
    mobileTitle: '8 groups × 4 GPUs', mobileTitleZh: '8 组 × 4 张卡',
    foot: 'TP4 with Sequence Parallelism + DP8 · KV shown at group scope.',
    footZh: 'TP4 带 Sequence Parallelism，再加 DP8 · KV 按组标注。',
    mobileFoot: 'TP4 + DP8 · KV at group scope.', mobileFootZh: 'TP4 + DP8 · KV 按组标注。',
    phaseCount: 4, desktopH: 710, phoneH: 900,
  }, {
    caption: `The same ${C.prefillGpus} GPUs each hold eight original experts: ${C.prefillOriginalExpertInstances} in total.`,
    captionZh: `同 ${C.prefillGpus} 张卡各放 ${P.originalExpertsPerGpu} 个原有 expert，共 ${C.prefillOriginalExpertInstances} 份。`,
    title: 'The same GPUs now hold experts', titleZh: '同一批 GPU 改放 expert',
    mobileTitle: 'Same GPUs · 256 experts', mobileTitleZh: '同批 GPU · 256 份 expert',
    foot: 'EP32 · original experts only · redundant copies come next.',
    footZh: 'EP32 · 只算原有 expert · 冗余副本在下一步加入。',
    mobileFoot: 'Original experts · copies come next.', mobileFootZh: '原有 expert · 下步加副本。',
    phaseCount: 4, desktopH: 710, phoneH: 900,
  }, {
    caption: `One redundant expert per GPU adds ${C.prefillRedundantInstances} copies, balancing busy experts.`,
    captionZh: `每卡多放 ${P.redundantExpertsPerGpu} 个冗余 expert，新增 ${C.prefillRedundantInstances} 份，分担热点。`,
    title: 'Add copies for busy experts', titleZh: '给热点 expert 加副本',
    mobileTitle: '32 redundant copies', mobileTitleZh: '32 份冗余副本',
    foot: 'Reported expert counts · 12-token load is constructed · adjustment example: every 10 min.',
    footZh: 'expert 数量来自报告 · 12-token 负载是构造例 · 调整周期举例为 10 分钟。',
    mobileFoot: 'Load is constructed · counts are reported.', mobileFootZh: '负载是构造例 · 数量来自报告。',
    phaseCount: 4, desktopH: 700, phoneH: 900,
  }, {
    caption: `Shallow dense MLPs use TP${P.denseTp}, so they need no TP communication.`,
    captionZh: `浅层 dense MLP 用 TP${P.denseTp}，不做 TP 通信。`,
    title: 'Dense MLPs keep one GPU per computation', titleZh: 'dense MLP 每次计算留在一张卡',
    mobileTitle: 'Dense MLP · TP1', mobileTitleZh: 'dense MLP · TP1',
    foot: 'TP1 applies inside shallow dense MLPs · surrounding layers can still communicate.',
    footZh: 'TP1 只讲浅层 dense MLP 内部 · 前后其他层仍可通信。',
    mobileFoot: 'No TP link inside this MLP.', mobileFootZh: '这个 MLP 内没有 TP 连接。',
    phaseCount: 4, desktopH: 680, phoneH: 850,
  }, {
    caption: `Decode reuses ${C.decodeGpus} GPUs across TP${D.tp}, DP${D.dp} and EP${D.ep}.`,
    captionZh: `decode 的 ${C.decodeGpus} 张卡同时属于 TP${D.tp}、DP${D.dp} 和 EP${D.ep}。`,
    title: 'Decode reuses 320 GPUs the same way', titleZh: 'decode 也复用同 320 张 GPU',
    mobileTitle: 'Decode · 320 shared GPUs', mobileTitleZh: 'decode · 320 张共享 GPU',
    foot: 'Separate reported prefill and decode units · bar length uses one GPU scale.',
    footZh: '报告把 prefill 和 decode 分开部署 · 柱长共用一把 GPU 尺。',
    mobileFoot: 'One GPU scale · no timing claim.', mobileFootZh: '共用 GPU 尺 · 不讲快慢。',
    phaseCount: 5, desktopH: 700, phoneH: 850,
  }, {
    caption: 'Count physical GPUs by deployment groups, not by multiplying layout names.',
    captionZh: '按实际部署组数 GPU，别把不同分工的名字相乘。',
    title: 'Choose by the object that needs splitting', titleZh: '按需要拆分的对象选择布局',
    mobileTitle: 'Split objects · count hardware', mobileTitleZh: '拆分对象 · 数物理卡',
    foot: 'Selection map from zero-to-sglang §6 · PP comes from Ch. 30, not report §3.4.',
    footZh: '选择地图来自 zero-to-sglang §6 · PP 来自第 30 章，不来自报告 §3.4。',
    mobileFoot: 'PP: Ch. 30 · not in report §3.4.', mobileFootZh: 'PP：第 30 章 · 不在报告 §3.4。',
    phaseCount: 5, desktopH: 780, phoneH: 850,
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
  const PHASE_MS = 1250, REST_MS = 3000;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  const repeats = (index: number) => [0, 1, 2, 3, 4, 5].includes(index);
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
  const gpuIds = Array.from({ length: C.prefillGpus }, (_, i) => i);
  const dpGroups = Array.from({ length: P.dp }, (_, i) => i);
  const tpRanks = Array.from({ length: P.tp }, (_, i) => i);
  const layerActive = (index: number) => phase === index || (phase >= 3 && index === 2);
  const strategyRows = [
    { id: 'TP', splits: 'one layer’s weights + compute', splitsZh: '一层的权重和计算', use: 'layer too large', useZh: '单层放不下', cost: 'TP communication', costZh: 'TP 通信' },
    { id: 'DP Attention', splits: 'requests + their KV', splitsZh: '请求和它们的 KV', use: 'duplicated KV', useZh: 'KV 重复', cost: 'activation exchange', costZh: '激活交换' },
    { id: 'EP', splits: 'MoE experts', splitsZh: 'MoE expert', use: 'expert weights', useZh: 'expert 权重', cost: 'dispatch + combine', costZh: 'dispatch + combine' },
    { id: 'PP', splits: 'consecutive layers', splitsZh: '连续模型层', use: 'model across nodes', useZh: '模型跨节点', cost: 'fill + drain bubbles', costZh: '填入和收尾气泡' },
  ];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && repeats(step)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Prefill · attention + MoE', 'prefill · attention 和 MoE') : t('DeepSeek-V3 prefill · one deployment, two model parts', 'DeepSeek-V3 prefill · 一套部署，两个模型部分')}</text>
        <text x={phone ? 18 : 30} y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('physical deployment', '实际部署')} <tspan fill="var(--eos)">■</tspan> {t('rejected calculation', '被否决的计算')}</text>

        <rect x={phone ? 18 : 30} y="120" width={phone ? 264 : 320} height={phone ? 250 : 430} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 34 : 46} y="150" class="small strong">{t('NAIVE LABEL PRODUCT', '把布局名字直接相乘')}</text>
        <text x={phone ? 34 : 46} y="182" class="tiny">{t('Different model parts, same hardware', '不同模型部分，同一批硬件')}</text>
        <text data-naive-count x={phone ? 150 : 190} y={phone ? 245 : 275} text-anchor="middle" class="equation" fill="var(--eos)">TP{P.tp} × DP{P.dp} × EP{P.ep}</text>
        <text x={phone ? 150 : 190} y={phone ? 285 : 325} text-anchor="middle" class="equation" fill="var(--eos)">= {C.prefillNaiveProduct.toLocaleString()} {t('GPUs', '张 GPU')}</text>
        <text x={phone ? 150 : 190} y={phone ? 320 : 370} text-anchor="middle" class="small">{t('This counts labels, not physical cards.', '算到的是标签，不是物理卡。')}</text>
        <g opacity={phase >= 3 ? 1 : 0}>
          <line x1={phone ? 48 : 60} y1={phone ? 218 : 235} x2={phone ? 252 : 320} y2={phone ? 305 : 345} stroke="var(--eos)" stroke-width="4" />
          <text x={phone ? 150 : 190} y={phone ? 350 : 425} text-anchor="middle" class="small strong" fill="var(--eos)">{t('REJECTED', '否决')}</text>
        </g>

        <rect x={phone ? 18 : 370} y={phone ? 395 : 120} width={phone ? 264 : 320} height={phone ? 330 : 430} rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 34 : 386} y={phone ? 425 : 150} class="small strong">{t('PHYSICAL DEPLOYMENT', '实际物理部署')}</text>
        <text x={phone ? 34 : 386} y={phone ? 453 : 182} class="tiny">{P.nodes} {t('nodes', '个节点')} × {P.gpusPerNode} {t('GPUs per node', '张卡每节点')} = {C.prefillGpus}</text>
        <g data-layout-role={phase >= 2 ? 'attention-and-moe' : phase >= 1 ? 'attention' : 'nodes'}>
          {#each gpuIds as id}
            {@const columns = phone ? 8 : 8}
            {@const cellW = phone ? 27 : 31}
            {@const cellH = phone ? 18 : 27}
            {@const x = (phone ? 34 : 386) + (id % columns) * (phone ? 28 : 32)}
            {@const y = (phone ? 475 : 215) + Math.floor(id / columns) * (phone ? 22 : 34)}
            <rect data-prefill-gpu={id} x={x} {y} width={cellW} height={cellH} rx="3" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--canvas)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + cellW / 2} y={y + (phone ? 13 : 18)} text-anchor="middle" class="gpu">g{id}</text>
          {/each}
        </g>
        <text x={phone ? 150 : 530} y={phone ? 680 : 385} text-anchor="middle" class="small strong" opacity={phase >= 1 ? 1 : 0}>attention · TP{P.tp} × DP{P.dp} = {C.prefillAttentionGpus}</text>
        <text data-prefill-shared x={phone ? 150 : 530} y={phone ? 708 : 425} text-anchor="middle" class="small strong" opacity={phase >= 2 ? 1 : 0}>MoE · EP{P.ep} = {t('the same', '同样')} {C.prefillGpus}</text>
        <text x={phone ? 150 : 530} y={phone ? 745 : 490} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>{C.prefillGpus} {t('physical GPUs', '张物理 GPU')}</text>
        <text x={W / 2} y={phone ? 765 : 580} text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Which four GPUs form one attention group?', '哪四张 GPU 组成一个 attention 组？')}</text>
      {/if}

      {#if step === 1}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('DP8 groups · TP4 GPUs per group', 'DP8 分组 · 每组 TP4 张卡') : t('DP8 separates requests · TP4 shares each group’s attention work', 'DP8 分开请求 · TP4 让每组四张卡分担 attention')}</text>
        <text x={phone ? 18 : 30} y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('one attention group', '一个 attention 组')} · {t('dashed = not grouped yet', '虚线 = 尚未分组')}</text>
        {#each dpGroups as group}
          {@const cardX = (phone ? 18 : 38) + (group % (phone ? 2 : 4)) * (phone ? 138 : 167)}
          {@const cardY = (phone ? 140 : 150) + Math.floor(group / (phone ? 2 : 4)) * (phone ? 165 : 225)}
          <rect data-attention-group={group} data-grouped={phase >= 1} x={cardX} y={cardY} width={phone ? 126 : 155} height={phone ? 150 : 200} rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--canvas)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 1 ? undefined : '5 4'} />
          <text x={cardX + 12} y={cardY + 25} class="small strong">{phase >= 1 ? `DP group ${group}` : t('4 GPUs', '4 张卡')}</text>
          {#each tpRanks as rank}
            {@const id = group * P.tp + rank}
            {@const cellW = phone ? 48 : 60}
            {@const cellH = phone ? 32 : 48}
            {@const x = cardX + (phone ? 10 : 12) + (rank % 2) * (phone ? 64 : 68)}
            {@const y = cardY + (phone ? 48 : 56) + Math.floor(rank / 2) * (phone ? 40 : 56)}
            <rect data-attention-gpu={id} x={x} {y} width={cellW} height={cellH} rx="5" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + cellW / 2} y={y + (phone ? 22 : 31)} text-anchor="middle" class="result">g{id}</text>
          {/each}
          <text x={cardX + 12} y={cardY + (phone ? 139 : 182)} class="tiny" opacity={phase >= 2 ? 1 : 0}>
            {group === 0 ? t('request A + its KV', '请求 A + 它的 KV') : group === 1 ? t('request B + its KV', '请求 B + 它的 KV') : t('another request group', '另一组请求')}
          </text>
        {/each}
        <text data-attention-count x={W / 2} y={phone ? 830 : 630} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>{P.dp} {t('groups', '组')} × {P.tp} {t('GPUs', '张卡')} = {C.prefillAttentionGpus} {t('physical GPUs', '张物理 GPU')}</text>
        <text x={W / 2} y={phone ? 870 : 675} text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('What do these same GPUs hold for MoE?', '同一些 GPU 为 MoE 保存什么？')}</text>
      {/if}

      {#if step === 2}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('EP32 · 8 original experts per GPU', 'EP32 · 每卡 8 个原有 expert') : t('EP32 distributes original experts over the same 32 physical GPUs', 'EP32 把原有 expert 分到同 32 张物理 GPU')}</text>
        <text x={phone ? 18 : 30} y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('original expert instances', '原有 expert 实例')} · {t('GPU IDs stay fixed', 'GPU 编号不变')}</text>
        {#each gpuIds as id}
          {@const columns = phone ? 4 : 8}
          {@const cardW = phone ? 60 : 75}
          {@const cardH = phone ? 64 : 90}
          {@const x = (phone ? 18 : 25) + (id % columns) * (phone ? 66 : 85)}
          {@const y = (phone ? 140 : 150) + Math.floor(id / columns) * (phone ? 78 : 110)}
          <rect data-expert-gpu={id} x={x} {y} width={cardW} height={cardH} rx="7" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--canvas)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x={x + 8} y={y + (phone ? 19 : 23)} class="gpu">g{id}</text>
          <text data-expert-range={id} x={x + cardW / 2} y={y + (phone ? 45 : 58)} text-anchor="middle" class="expert" opacity={phase >= 1 ? 1 : 0}>E{id * P.originalExpertsPerGpu}–{id * P.originalExpertsPerGpu + P.originalExpertsPerGpu - 1}</text>
        {/each}
        <text data-original-expert-count x={W / 2} y={phone ? 810 : 630} text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0}>{P.ep} × {P.originalExpertsPerGpu} = {C.prefillOriginalExpertInstances} {t('original expert instances', '份原有 expert 实例')}</text>
        <text x={W / 2} y={phone ? 855 : 675} text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('What happens when one expert receives too many tokens?', '一个 expert 收到太多 token 时会怎样？')}</text>
      {/if}

      {#if step === 3}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('redundant expert = an extra copy', '冗余 expert = 额外副本') : t('redundant expert = an extra copy of a busy expert', '冗余 expert = 热点 expert 的额外副本')}</text>
        <text x={phone ? 18 : 30} y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('original', '原有')} <tspan fill="var(--gen)">■</tspan> {t('redundant copy', '冗余副本')}</text>
        <rect x={phone ? 18 : 30} y="130" width={phone ? 264 : 320} height={phone ? 350 : 400} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 34 : 46} y="160" class="small strong">{t('CONSTRUCTED LOAD', '构造负载')}</text>
        <text x={phone ? 34 : 46} y="188" class="tiny">{t('One busy expert, then two copies', '先一个热点，再有两个副本')}</text>
        <rect x={phone ? 34 : 46} y="215" width={phone ? 232 : 288} height={phone ? 85 : 100} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 46 : 62} y={phone ? 245 : 250} class="small strong">g0 · E7 · {t('original', '原有')}</text>
        <text data-original-load x={phone ? 46 : 62} y={phone ? 278 : 290} class="result">{phase >= 2 ? SPLIT : LOAD} {t('tokens', '个 token')}</text>
        <text x={phone ? 150 : 190} y={phone ? 322 : 335} text-anchor="middle" class="small" opacity={phase >= 2 ? 1 : 0}>{LOAD} → {SPLIT} + {SPLIT} {t('tokens', '个 token')}</text>
        <rect data-redundant-copy x={phone ? 34 : 46} y={phone ? 335 : 355} width={phone ? 232 : 288} height={phone ? 85 : 100} rx="7" fill={phase >= 1 ? 'var(--gen-soft)' : 'var(--canvas)'} stroke={phase >= 1 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={phase >= 1 ? undefined : '5 4'} />
        <text x={phone ? 46 : 62} y={phone ? 365 : 390} class="small strong">g1 · E7′ · {t('redundant', '冗余')}</text>
        <text data-copy-load x={phone ? 46 : 62} y={phone ? 398 : 430} class="result">{phase >= 2 ? `${SPLIT} ${t('tokens', '个 token')}` : phase >= 1 ? t('copy ready', '副本就绪') : t('not placed', '尚未放置')}</text>

        <rect x={phone ? 18 : 370} y={phone ? 500 : 130} width={phone ? 264 : 320} height={phone ? 300 : 400} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 34 : 386} y={phone ? 530 : 160} class="small strong">{t('REPORTED DEPLOYMENT', '公开部署数量')}</text>
        <text x={phone ? 34 : 386} y={phone ? 560 : 190} class="tiny">{t('One redundant expert per GPU', '每张 GPU 多一个冗余 expert')}</text>
        <text data-redundant-count x={phone ? 150 : 530} y={phone ? 615 : 265} text-anchor="middle" class="result" opacity={phase >= 1 ? 1 : 0}>{P.ep} × {P.redundantExpertsPerGpu} = {C.prefillRedundantInstances}</text>
        <text x={phone ? 150 : 530} y={phone ? 645 : 295} text-anchor="middle" class="small" opacity={phase >= 1 ? 1 : 0}>{t('redundant copies', '份冗余副本')}</text>
        <text x={phone ? 150 : 530} y={phone ? 700 : 365} text-anchor="middle" class="small" opacity={phase >= 2 ? 1 : 0}>{C.prefillOriginalExpertInstances} {t('original', '原有')} + {C.prefillRedundantInstances} {t('redundant', '冗余')}</text>
        <text data-expert-total x={phone ? 150 : 530} y={phone ? 755 : 440} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>= {C.prefillExpertInstances} {t('expert instances', '份 expert 实例')}</text>
        <text x={W / 2} y={phone ? 850 : 600} text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Do dense layers use this EP layout too?', 'dense layer 也使用这种 EP 布局吗？')}</text>
      {/if}

      {#if step === 4}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('dense MLP = ordinary feed-forward block', 'dense MLP = 普通前馈块') : t('dense MLP = an ordinary feed-forward block, without routed experts', 'dense MLP = 普通前馈块，没有路由 expert')}</text>
        <text x={phone ? 18 : 30} y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('layer being inspected', '正在查看的层')} · {t('same physical GPUs', '同一批物理 GPU')}</text>
        <rect data-layer-row="attention" x={phone ? 18 : 30} y="130" width={phone ? 264 : 660} height={phone ? 170 : 120} rx="9" fill={layerActive(0) ? 'var(--accent-soft)' : 'var(--bg)'} stroke={layerActive(0) ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 34 : 46} y="160" class="small strong">ATTENTION</text>
        <text data-attention-layout x={phone ? 34 : 480} y="160" class="result">TP{P.tp} + DP{P.dp}</text>
        <text x={phone ? 34 : 46} y={phone ? 190 : 190} class="tiny">{t('four GPUs share one request group', '四张卡分担一个请求组')}</text>
        {#each tpRanks as rank}
          <rect x={(phone ? 34 : 46) + rank * (phone ? 55 : 70)} y={phone ? 215 : 205} width={phone ? 48 : 60} height={phone ? 45 : 30} rx="4" fill="var(--bg)" stroke={layerActive(0) ? 'var(--accent)' : 'var(--line)'} />
          <text x={(phone ? 34 : 46) + rank * (phone ? 55 : 70) + (phone ? 24 : 30)} y={phone ? 243 : 226} text-anchor="middle" class="gpu">g{rank}</text>
        {/each}
        <text x={phone ? 34 : 350} y={phone ? 282 : 226} class="tiny" opacity={phase >= 0 ? 1 : 0}>{t('TP communication inside the group', '组内有 TP 通信')}</text>

        <rect data-layer-row="moe" x={phone ? 18 : 30} y={phone ? 330 : 280} width={phone ? 264 : 660} height={phone ? 170 : 120} rx="9" fill={layerActive(1) ? 'var(--accent-soft)' : 'var(--bg)'} stroke={layerActive(1) ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 34 : 46} y={phone ? 360 : 310} class="small strong">MoE</text>
        <text data-moe-layout x={phone ? 34 : 480} y={phone ? 360 : 310} class="result">EP{P.ep}</text>
        <text x={phone ? 34 : 46} y={phone ? 390 : 340} class="tiny">{t('tokens visit selected expert GPUs', 'token 去找选中的 expert GPU')}</text>
        <rect x={phone ? 34 : 46} y={phone ? 415 : 355} width={phone ? 65 : 85} height={phone ? 45 : 30} rx="4" fill="var(--bg)" stroke={layerActive(1) ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 66 : 88} y={phone ? 443 : 376} text-anchor="middle" class="gpu">g0</text>
        <text data-moe-communication x={phone ? 150 : 220} y={phone ? 443 : 376} text-anchor="middle" class="small" opacity={phase >= 1 ? 1 : 0}>⇄ {t('dispatch + combine', 'dispatch + combine')}</text>
        <rect x={phone ? 199 : 430} y={phone ? 415 : 355} width={phone ? 65 : 85} height={phone ? 45 : 30} rx="4" fill="var(--bg)" stroke={layerActive(1) ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 231 : 472} y={phone ? 443 : 376} text-anchor="middle" class="gpu">g8</text>

        <rect data-layer-row="dense" x={phone ? 18 : 30} y={phone ? 530 : 430} width={phone ? 264 : 660} height={phone ? 170 : 120} rx="9" fill={layerActive(2) ? 'var(--accent-soft)' : 'var(--bg)'} stroke={layerActive(2) ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 34 : 46} y={phone ? 560 : 460} class="small strong">SHALLOW DENSE MLP</text>
        <text data-dense-layout x={phone ? 34 : 480} y={phone ? 560 : 460} class="result">TP{P.denseTp}</text>
        <text x={phone ? 34 : 46} y={phone ? 590 : 490} class="tiny">{t('one GPU computes the whole MLP', '一张 GPU 算完整个 MLP')}</text>
        <rect x={phone ? 34 : 46} y={phone ? 615 : 505} width={phone ? 232 : 350} height={phone ? 45 : 30} rx="4" fill="var(--bg)" stroke={layerActive(2) ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 150 : 221} y={phone ? 643 : 526} text-anchor="middle" class="small">g0 · x → MLP → y</text>
        <text data-dense-no-tp x={phone ? 34 : 430} y={phone ? 685 : 526} class="tiny" opacity={phase >= 2 ? 1 : 0}>{t('no TP link inside', '内部没有 TP 连接')}</text>
        <text x={W / 2} y={phone ? 745 : 585} text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('Same GPUs · a different layout for each layer type', '同一批 GPU · 每种层各用一种布局')}</text>
        <text x={W / 2} y={phone ? 790 : 625} text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('How does decode change these counts?', 'decode 会怎样改变这些数量？')}</text>
      {/if}

      {#if step === 5}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Prefill and decode deploy separately', 'prefill 和 decode 分开部署') : t('The report uses separate minimum deployment units for prefill and decode', '报告让 prefill 和 decode 使用分开的最小部署单元')}</text>
        <text x={phone ? 18 : 30} y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('physical GPUs · both bars use the same scale', '物理 GPU · 两柱同尺')}</text>
        <text x={phone ? 18 : 30} y="140" class="small strong">prefill</text>
        <rect data-prefill-bar x={phone ? 85 : 160} y="120" width={C.prefillGpus / C.decodeGpus * (phone ? 200 : 480)} height="30" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 85 + C.prefillGpus / C.decodeGpus * 200 + 10 : 160 + C.prefillGpus / C.decodeGpus * 480 + 10} y="142" class="small">{C.prefillGpus}</text>
        <g opacity={phase >= 1 ? 1 : 0}>
          <text x={phone ? 18 : 30} y="190" class="small strong">decode</text>
          <rect data-decode-bar x={phone ? 85 : 160} y="170" width={phone ? 200 : 480} height="30" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 275 : 650} y="192" text-anchor={phone ? 'end' : undefined} class="small">{C.decodeGpus}</text>
        </g>
        <text x={phone ? 34 : 46} y="250" class="tiny">{D.nodes} {t('nodes', '个节点')} × {D.gpusPerNode} {t('GPUs per node', '张卡每节点')} = {C.decodeGpus}</text>

        <text x={phone ? 34 : 46} y="300" class="tiny strong">{t('LAYOUT', '布局')}</text>
        <text x={phone ? 155 : 360} y="300" class="tiny strong">prefill</text>
        <text x={phone ? 230 : 550} y="300" class="tiny strong">decode</text>
        <text x={phone ? 34 : 46} y="340" class="small">{t('physical GPUs', '物理 GPU')}</text>
        <text x={phone ? 155 : 360} y="340" class="small" opacity={phase >= 1 ? 1 : 0}>{C.prefillGpus}</text>
        <text data-decode-physical x={phone ? 230 : 550} y="340" class="small" opacity={phase >= 1 ? 1 : 0}>{C.decodeGpus}</text>
        <text x={phone ? 34 : 46} y="390" class="small">attention</text>
        <text x={phone ? 155 : 360} y="390" class="small" opacity={phase >= 2 ? 1 : 0}>TP{P.tp} + DP{P.dp}</text>
        <text data-decode-attention x={phone ? 230 : 550} y="390" class="small" opacity={phase >= 2 ? 1 : 0}>TP{D.tp} + DP{D.dp}</text>
        <text x={phone ? 34 : 46} y="440" class="small">MoE</text>
        <text x={phone ? 155 : 360} y="440" class="small" opacity={phase >= 3 ? 1 : 0}>EP{P.ep}</text>
        <text data-decode-moe x={phone ? 230 : 550} y="440" class="small" opacity={phase >= 3 ? 1 : 0}>EP{D.ep}</text>
        <text x={phone ? 34 : 46} y="490" class="small">{t('experts / GPU', 'expert / 卡')}</text>
        <text x={phone ? 155 : 360} y="490" class="small" opacity={phase >= 3 ? 1 : 0}>{P.originalExpertsPerGpu} + {P.redundantExpertsPerGpu}</text>
        <text data-decode-experts x={phone ? 230 : 550} y="490" class="small" opacity={phase >= 3 ? 1 : 0}>{D.expertsPerGpu}</text>
        <text data-decode-specialists x={W / 2} y={phone ? 550 : 535} text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>{phone ? `${D.redundantOrSharedGpus} / ${C.decodeGpus} = ${C.decodeRedundantOrSharedPercent}% · ${t('redundant + shared', '冗余或 shared')}` : `${t('decode:', 'decode：')} ${D.redundantOrSharedGpus} / ${C.decodeGpus} = ${C.decodeRedundantOrSharedPercent}% ${t('hold redundant or shared experts', '负责冗余或 shared expert')}`}</text>
        <text data-decode-naive x={W / 2} y={phone ? 615 : 580} text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>TP{D.tp} × DP{D.dp} × EP{D.ep} = {C.decodeNaiveProduct.toLocaleString()} ≠ {C.decodeGpus}</text>
        <text data-decode-equality x={W / 2} y={phone ? 675 : 625} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>TP{D.tp} × DP{D.dp} = {C.decodeAttentionGpus} = EP{D.ep}</text>
        <text x={W / 2} y={phone ? 755 : 665} text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>{t('How should you count a mixed deployment?', '组合部署应该怎样数 GPU？')}</text>
      {/if}

      {#if step === 6}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Each strategy splits a different object', '每种布局拆不同对象') : t('Choose a layout by the object that needs splitting, then count its cost', '先看要拆什么，再数这种布局带来的成本')}</text>
        <text x={phone ? 18 : 30} y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('strategy being mapped', '正在对应的布局')}</text>
        {#if !phone}
          <text x="46" y="125" class="tiny strong">STRATEGY</text>
          <text x="170" y="125" class="tiny strong">SPLITS</text>
          <text x="400" y="125" class="tiny strong">USE WHEN</text>
          <text x="560" y="125" class="tiny strong">COST</text>
        {/if}
        {#each strategyRows as row, i}
          {@const y = (phone ? 150 : 150) + i * (phone ? 120 : 95)}
          <rect data-strategy-row={row.id} x={phone ? 18 : 30} {y} width={phone ? 264 : 660} height={phone ? 100 : 75} rx="8" fill={phase === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 34 : 46} y={y + (phone ? 26 : 43)} class="small strong">{row.id}</text>
          <text x={phone ? 34 : 170} y={y + (phone ? 52 : 43)} class="small" opacity={phase > i ? 1 : 0}>{t(row.splits, row.splitsZh)}</text>
          {#if !phone}
            <text x="400" y={y + 43} class="small" opacity={phase > i ? 1 : 0}>{t(row.use, row.useZh)}</text>
            <text x="560" y={y + 43} class="small" opacity={phase > i ? 1 : 0}>{t(row.cost, row.costZh)}</text>
          {:else}
            <text x="34" y={y + 79} class="tiny" opacity={phase > i ? 1 : 0}>{t(row.use, row.useZh)} · {t(row.cost, row.costZh)}</text>
          {/if}
        {/each}
        <text data-final-prefill x={W / 2} y={phone ? 660 : 580} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>prefill · TP{P.tp} × DP{P.dp} = {C.prefillAttentionGpus} = EP{P.ep}</text>
        <text data-final-decode x={W / 2} y={phone ? 710 : 630} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>decode · TP{D.tp} × DP{D.dp} = {C.decodeAttentionGpus} = EP{D.ep}</text>
        <text x={W / 2} y={phone ? 760 : 680} text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0}>{t('Count physical deployment groups, not layout names.', '数实际部署组，不把布局名字相乘。')}</text>
        <text data-chapter-close x={W / 2} y={phone ? 810 : 730} text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>{t('Different layers can reuse the same GPUs.', '不同层可以复用同一批 GPU。')}</text>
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
  .result { font-family: var(--mono); font-size: 18px; font-weight: 650; fill: var(--fg); }
  .equation { font-family: var(--mono); font-size: 21px; font-weight: 650; }
  .gpu, .expert { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step] :is(.tiny, .small, .footnote) { font-size: 14px; }
    .gpu { font-size: 10px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 14px; }
    .equation { font-size: 17px; }
  }
</style>
