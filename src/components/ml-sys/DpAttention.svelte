<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DP_ATTENTION as D } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Row-parallel TP sums four activation partials. Four copies per request turn 4 GB of history into 16 GB of KV.',
    captionZh: 'row-parallel TP 把四个激活部分积求和。四路复制把 4 GB 历史变成 16 GB KV。',
    title: 'TP partial sums and copied MLA history', titleZh: 'TP 部分积求和与 MLA 历史副本',
    mobileTitle: 'Partial sums · copied history', mobileTitleZh: '部分积求和 · 历史副本',
    foot: 'Constructed scalars and 1 GB request KV · replication belongs to this pinned head-sharded TP path.',
    footZh: '标量与每请求 1 GB KV 均为构造值 · 复制只指固定的按 head 分片 TP 路径。',
    mobileFoot: 'Constructed example · pinned head-sharded TP only.', mobileFootZh: '构造例 · 只指固定的按 head 分片 TP。',
    phaseCount: 12, desktopH: 714, phoneH: 252,
  }, {
    caption: 'DP attention gives each GPU a different request in this example. Its KV cache keeps only that request\'s history.',
    captionZh: 'DP attention 让每卡负责不同请求。每卡只留自己请求的历史。',
    title: 'Different requests, different GPUs', titleZh: '不同请求，分给不同 GPU',
    mobileTitle: 'One request per GPU', mobileTitleZh: '每张 GPU 一个请求',
    foot: 'Initial PR1970 example · requests stay with their attention worker.',
    footZh: '初版 PR1970 构造例 · 请求留在自己的 attention worker。',
    mobileFoot: '', mobileFootZh: '',
    phaseCount: 5, desktopH: 650, phoneH: 290,
  }, {
    caption: 'Each GPU holds four 1 GB requests, giving 4× capacity. Throughput still needs a separate measurement.',
    captionZh: '每卡 4 GB 预算能装四个 1 GB 请求。容量可到 4 倍，吞吐仍需另测。',
    title: 'Room for more requests, not a speed promise', titleZh: '能装更多请求，不代表更快',
    mobileTitle: 'More room · speed still unknown', mobileTitleZh: '空间更多 · 速度未知',
    foot: 'KV only · equal-size requests · weights, buffers and uneven load excluded.',
    footZh: '只算 KV · 请求等长 · 权重、缓冲区与负载不均另计。',
    mobileFoot: '', mobileFootZh: '',
    phaseCount: 4, desktopH: 680, phoneH: 290,
  }, {
    caption: 'One rank prefills E, two decode, one idles. Their activation rows are 3, 1, 0, and 2.',
    captionZh: '一卡 prefill E，两卡 decode，一卡空闲。激活行数是 3、1、0、2。',
    title: 'Different local batches, different row counts', titleZh: '各卡批次不同，激活行数也不同',
    mobileTitle: 'Prefill · decode · idle', mobileTitleZh: 'prefill · decode · 空闲',
    foot: 'New constructed example · initial scheduler · no wall-clock timing.',
    footZh: '新构造例 · 初版 scheduler · 不表示实际耗时。',
    mobileFoot: '', mobileFootZh: '',
    phaseCount: 6, desktopH: 680, phoneH: 290,
  }, {
    caption: 'Padding makes every local tensor three rows. All-gather collects six real rows and six padding rows.',
    captionZh: '每份本地张量都补到 3 行。all-gather 收到 6 行真数据和 6 行补格。',
    title: 'Pad, gather, then remove the padding', titleZh: '先补格，再收集，最后去掉补格',
    mobileTitle: 'Pad · gather · keep real rows', mobileTitleZh: '补格 · 收集 · 留下真数据',
    foot: 'Buffer sizes only · not network traffic or time measurements.',
    footZh: '只算缓冲区大小 · 不是网络流量或耗时实测。',
    mobileFoot: 'Buffer bytes · traffic and time unmeasured.', mobileFootZh: '只算字节 · 流量与耗时不测。',
    phaseCount: 7, desktopH: 760, phoneH: 1120,
  }, {
    caption: 'Four 6-row activation partials sum into one output. Each rank then keeps its own slice, even an empty one.',
    captionZh: '四个 6 行激活部分矩阵求和成输出。随后各卡切回自己的行，空闲卡留下空切片。',
    title: 'Real FFN partials, toy reduce, local slices', titleZh: '真实 FFN 部分积，教学归约，再切回本地',
    mobileTitle: 'FFN partials · reduce · slice', mobileTitleZh: 'FFN 部分积 · 归约 · 切片',
    foot: 'Constructed matrix shapes and scalar values · no FFN timing measured.',
    footZh: '矩阵形状与标量均为构造例 · 未测 FFN 耗时。',
    mobileFoot: '', mobileFootZh: '',
    phaseCount: 5, desktopH: 700, phoneH: 286,
  }, {
    caption: 'This example saves 12 GB of KV. Attention weights, padding and collective waits remain.',
    captionZh: '本例 KV 省 12 GB。attention 权重、补格和集合等待仍在。',
    title: 'Less KV, other costs remain', titleZh: 'KV 少了，其他成本仍在',
    mobileTitle: 'KV saved · costs remain', mobileTitleZh: 'KV 省下 · 成本仍在',
    foot: 'Constructed account · attention-weight bytes, network traffic and elapsed time not measured.',
    footZh: '构造账 · attention 权重字节、网络流量和耗时均未实测。',
    mobileFoot: 'Constructed · weight bytes, traffic and time unmeasured.', mobileFootZh: '构造账 · 权重字节、流量和耗时不测。',
    phaseCount: 9, desktopH: 680, phoneH: 1000,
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
  const stepOneCopies = $derived(Math.min(Math.max(phase - 6, 0), D.worldSize));
  const stepOnePhysicalGb = $derived(stepOneCopies * D.worldSize * D.requestKvGb);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const gpuPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 338 + Math.floor(rank / 2) * 74, w: 124, h: 64 }
    : { x: 25 + rank * 172, y: 420, w: 150, h: 166 };
  const dpPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 198 + Math.floor(rank / 2) * 410, w: 124, h: 380 }
    : { x: 25 + rank * 172, y: 198, w: 150, h: 380 };
  const capacityPosition = (after: boolean) => phone
    ? { x: 20, y: after ? 500 : 140, w: 260, h: 330 }
    : { x: after ? 380 : 40, y: 150, w: 300, h: 340 };
  const capacityBarMax = $derived(phone ? 220 : 260);
  const gatherLocalPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 140 + Math.floor(rank / 2) * 140, w: 124, h: 120 }
    : { x: 25 + rank * 172, y: 140, w: 150, h: 130 };
  const gatherBufferPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 480 + Math.floor(rank / 2) * 200, w: 124, h: 180 }
    : { x: 25 + rank * 172, y: 340, w: 150, h: 180 };
  const tpInput = [1, 2, 3, 4, 5, 6];
  const tpSliceStartText = ['0 = 0', '3 = 3', '3+1 = 4', '3+1+0 = 4'];
  const tpOutput = tpInput.map((value) => 10 * value);
  const tpSlices = D.localRows.map((_, rank) => tpOutput.slice(D.sliceStarts[rank], D.sliceEnds[rank]));
  const summaryPanel = (panel: 'kv' | 'weights' | 'gather' | 'reduce') => {
    if (phone) return {
      kv: { x: 18, y: 88, w: 264, h: 170 },
      weights: { x: 18, y: 276, w: 264, h: 154 },
      gather: { x: 18, y: 448, w: 264, h: 250 },
      reduce: { x: 18, y: 716, w: 264, h: 230 },
    }[panel];
    return {
      kv: { x: 30, y: 88, w: 660, h: 150 },
      weights: { x: 30, y: 256, w: 660, h: 96 },
      gather: { x: 30, y: 372, w: 320, h: 220 },
      reduce: { x: 370, y: 372, w: 320, h: 220 },
    }[panel];
  };
  const summaryPartialsReady = $derived(Math.min(Math.max(phase - 4, 0), D.worldSize));
  const localBatches = [
    { mode: 'prefill E', work: '3 prompt positions', workZh: '3 个 prompt 位置', kv: 'write 3 new histories', kvZh: '写入 3 份新历史' },
    { mode: 'decode F', work: '1 request × 1 position', workZh: '1 个请求 × 1 个位置', kv: 'read F · append 1', kvZh: '读 F · 追加 1' },
    { mode: 'idle', work: 'no local request', workZh: '没有本地请求', kv: 'no local KV work', kvZh: '没有本地 KV 工作' },
    { mode: 'decode G + H', work: '2 requests × 1 position', workZh: '2 个请求 × 各 1 个位置', kv: 'read G, H · append 1 each', kvZh: '读 G、H · 各追加 1' },
  ];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        {@const column = phone ? { x: 18, y: 64, w: 126, h: 150 } : { x: 30, y: 82, w: 280, h: 180 }}
        {@const row = phone ? { x: 156, y: 64, w: 126, h: 150 } : { x: 330, y: 82, w: 360, h: 180 }}
        {@const mla = phone ? { x: 18, y: 64, w: 264, h: 100 } : { x: 30, y: 282, w: 660, h: 104 }}
        {#if phone}
          <text x="18" y="52" class="label" opacity={phase < 7 ? 1 : 0}>{t('TP = split matrix work across GPUs', 'TP = 把矩阵计算分给多卡')}</text>
        {:else}
          <text x="30" y="58" class="label">{t('TP = split matrix work across GPUs · the cut decides what happens next', 'TP = 把矩阵计算分给多卡 · 切法决定下一步')}</text>
        {/if}

        {#if !phone || phase <= 5}
        <rect x={column.x} y={column.y} width={column.w} height={column.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={column.x + 12} y={column.y + 25} class="tiny strong">{t('COLUMN CUT · 2 RANKS', '按输出列切 · 2 卡')}</text>
        <text x={column.x + 12} y={column.y + 49} class="tiny">{t('split W output columns', '切 W 的输出列')}</text>
        {#if !phone}<text x={column.x + 12} y={column.y + 73} class="tiny">{t('different output slices', '每卡得到不同切片')}</text>{/if}
        <text x={column.x + 12} y={column.y + (phone ? 68 : 95)} class="tiny">{phone ? t('no rank sum', '跨卡不求和') : t('one per rank · no sum', '每卡一片 · 不相加')}</text>
        {#each [0, 1] as rank}
          <rect x={column.x + 12 + rank * (phone ? 56 : 126)} y={column.y + (phone ? 94 : 112)} width={phone ? 50 : 116} height={phone ? 22 : 40} rx="5" fill="var(--panel)" stroke="var(--line)" />
          <text x={column.x + (phone ? 37 : 70) + rank * (phone ? 56 : 126)} y={column.y + (phone ? 110 : 137)} text-anchor="middle" class="tiny">r{rank} → y{rank}</text>
        {/each}

        <rect x={row.x} y={row.y} width={row.w} height={row.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={row.x + 12} y={row.y + 25} class="tiny strong">{t('ROW CUT', '按输入行切')}</text>
        <text x={row.x + 12} y={row.y + 49} class="tiny">{t('split W input rows', '切 W 的输入行')}</text>
        {#if !phone}<text x={row.x + 12} y={row.y + 73} class="tiny">{t('one partial per rank', '每卡算一个部分积')}</text>{/if}
        {#if phone}
          <text x={row.x + 12} y={row.y + 68} class="tiny">{t('x = input numbers', 'x = 输入的数')}</text>
          <text x={row.x + 12} y={row.y + 86} class="tiny">{t('w = toy weights', 'w = 教学权重')}</text>
          <text x={row.x + 12} y={row.y + 104} class="tiny">x,w = [{D.tpInput.join(',')}]</text>
        {:else}
          <text x={row.x + 12} y={row.y + 98} class="tiny">x = {t('input numbers', '输入的数')} [{D.tpInput.join(',')}]</text>
          <text x={row.x + 12} y={row.y + 123} class="tiny">w = {t('toy weights', '教学权重')} [{D.tpWeight.join(',')}]</text>
        {/if}
        {#each D.tpPartials as partial, rank}
          {@const visible = phase >= rank + 1}
          <rect data-row-partial={rank} x={row.x + (phone ? 6 + rank * 29 : 12 + rank * 84)} y={row.y + (phone ? 112 : 128)} width={phone ? 26 : 76} height={phone ? 20 : 26} rx="5" fill={visible ? 'var(--accent-soft)' : 'var(--panel)'} stroke={visible ? 'var(--accent)' : 'var(--line)'} />
          <text x={row.x + (phone ? 19 + rank * 29 : 20 + rank * 84)} y={row.y + (phone ? 127 : 146)} text-anchor={phone ? 'middle' : undefined} class="tiny">{phone ? `r${rank}=${visible ? partial : '?'}` : `r${rank}:${D.tpInput[rank]}×${D.tpWeight[rank]}=${visible ? partial : '?'}`}</text>
        {/each}
        <text data-row-sum x={row.x + 12} y={row.y + (phone ? 146 : 174)} class="tiny strong">{phase >= 5 ? phone ? `1+4+9+16 = ${D.tpSum}` : `1 + 4 + 9 + 16 = ${D.tpSum}` : phone ? t('sum: need 4', '求和：需 4 个') : t('sum waits for four partials', '等四个部分积再求和')}</text>
        {/if}

        {#if !phone || phase === 6}
        <rect x={mla.x} y={mla.y} width={mla.w} height={mla.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={mla.x + 12} y={mla.y + (phone ? 20 : 23)} class="tiny strong">{phone ? 'DeepSeek-V2 MLA' : t('DeepSeek-V2 MLA · query heads = attention parts that read history', 'DeepSeek-V2 MLA · query heads = 读取历史的 attention 部分')}</text>
        {#if phone}<text data-row-sum x={mla.x + mla.w - 12} y={mla.y + 20} text-anchor="end" class="tiny strong">sum = {D.tpSum}</text>{/if}
        <g data-latent-chain opacity={phase >= 6 ? 1 : 0} class="reveal">
          <rect x={mla.x + (phone ? 10 : 20)} y={mla.y + (phone ? 28 : 40)} width={phone ? 44 : 80} height={phone ? 26 : 34} rx="5" fill="var(--panel)" stroke="var(--line)" />
          <text x={mla.x + (phone ? 32 : 60)} y={mla.y + (phone ? 46 : 62)} text-anchor="middle" class="tiny">token A</text>
          <text x={mla.x + (phone ? 61 : 120)} y={mla.y + (phone ? 47 : 63)} class="tiny">→</text>
          <rect x={mla.x + (phone ? 72 : 140)} y={mla.y + (phone ? 28 : 40)} width={phone ? 90 : 190} height={phone ? 26 : 34} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={mla.x + (phone ? 117 : 235)} y={mla.y + (phone ? 46 : 62)} text-anchor="middle" class="tiny">{t('one latent K/V', '一个 latent K/V')}</text>
          <text x={mla.x + (phone ? 169 : 350)} y={mla.y + (phone ? 47 : 63)} class="tiny">→</text>
          <rect x={mla.x + (phone ? 182 : 380)} y={mla.y + (phone ? 28 : 40)} width={phone ? 72 : 240} height={phone ? 26 : 34} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={mla.x + (phone ? 218 : 500)} y={mla.y + (phone ? 46 : 62)} text-anchor="middle" class="tiny">{phone ? t('4 TP copies ↓', '4 份 TP 副本 ↓') : t('4 rank copies ↓', '4 个 rank 副本 ↓')}</text>
          {#if phone}
            <text x={W / 2} y={mla.y + 70} text-anchor="middle" class="tiny">{t('query heads = history readers', 'query heads = 查历史的部分')}</text>
            <text x={W / 2} y={mla.y + 88} text-anchor="middle" class="tiny">{t('latent = compressed history · head-sharded', 'latent = 压缩历史 · 按 head 分片')}</text>
          {:else}
            <text x={W / 2} y={mla.y + 94} text-anchor="middle" class="tiny">{t('latent K/V = compressed history per token · pinned head-sharded TP copies', 'latent K/V = 每 token 的压缩历史 · 固定的按 head 分片 TP 副本')}</text>
          {/if}
        </g>
        {/if}

        {#if !phone || phase >= 7}
        {#if phone}
          <text data-row-sum x="18" y="52" class="tiny strong">{t('row sum', '求和')}: 1+4+9+16 = {D.tpSum}</text>
          <text data-latent-chain x="18" y="74" class="tiny">{t("token A → query heads' latent K/V → 4 rank copies", 'token A → query heads 的 latent K/V → 4 个 rank 副本')}</text>
        {/if}
        <text x={phone ? 18 : 30} y={phone ? 96 : 404} class="tiny">{t('1 GB = KV per request · whole model', '1 GB = 每请求全模型 KV')}</text>
        <text data-physical-total x={phone ? 282 : 690} y={phone ? 96 : 404} text-anchor="end" class="tiny">{t('total', '总量')} = {stepOnePhysicalGb} GB</text>
        {#if phone}
          <text x="18" y="118" class="tiny strong">request</text>
          {#each D.requests as _, rank}<text x={110 + rank * 46} y="118" text-anchor="middle" class="tiny strong">r{rank}</text>{/each}
          {#each D.requests as request, i}
            <text x="18" y={138 + i * 18} class="tiny">{request}</text>
            {#each D.requests as _, rank}
              {@const visible = phase >= i + 7}
              <rect data-kv-cell={`${rank}-${request}`} x={90 + rank * 46} y={126 + i * 18} width="40" height="15" rx="4" fill={visible ? 'var(--accent-soft)' : 'var(--panel)'} stroke={visible ? 'var(--accent)' : 'var(--line)'} opacity={visible ? 1 : 0.45} />
            {/each}
          {/each}
        {:else}
        {#each D.requests as _, rank}
          {@const p = gpuPosition(rank)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 10} y={p.y + (phone ? 18 : 23)} class="tiny strong">GPU {rank}</text>
          <text x={p.x + p.w - 10} y={p.y + (phone ? 18 : 23)} text-anchor="end" class="tiny">{phone ? `r${rank} · ${stepOneCopies}×1GB` : `rank ${rank}`}</text>
          {#each D.requests as request, i}
            {@const visible = phase >= i + 7}
            {@const col = i % 2}
            {@const line = Math.floor(i / 2)}
            <rect data-kv-cell={`${rank}-${request}`} x={p.x + (phone ? 8 + i * 27 : 10 + col * 68)} y={p.y + (phone ? 27 : 38 + line * 43)} width={phone ? 24 : 60} height={phone ? 22 : 34} rx="5" fill={visible ? 'var(--accent-soft)' : 'var(--panel)'} stroke={visible ? 'var(--accent)' : 'var(--line)'} opacity={visible ? 1 : 0.45} />
            <text x={p.x + (phone ? 20 + i * 27 : 40 + col * 68)} y={p.y + (phone ? 43 : 61 + line * 43)} text-anchor="middle" class="tiny">{phone ? request : `${request}·${visible ? '1GB' : '—'}`}</text>
          {/each}
          {#if !phone}<text data-gpu-count={rank} x={p.x + p.w / 2} y={p.y + 154} text-anchor="middle" class="tiny">{stepOneCopies} × 1 GB</text>{/if}
        {/each}
        {/if}
        <g opacity={phase >= 11 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 204 : 608} text-anchor="middle" class="result">4 × 1 GB × 4 = {D.baselinePhysicalKvGb} GB</text>
          {#if !phone}<text x={W / 2} y="638" text-anchor="middle" class="small">{t('requests × KV per request × copies = physical KV', '请求数 × 每请求 KV × 副本数 = 实际 KV')}</text>{/if}
          <text x={W / 2} y={phone ? 226 : 672} text-anchor="middle" class="result">{t(`only ${D.dpPhysicalKvGb} GB of different history`, `不同历史只有 ${D.dpPhysicalKvGb} GB`)}</text>
        </g>
        {/if}
      {/if}
      {#if step === 1}
        {#if phone}
          <text x="18" y="52" class="label">{t('decoder = attention + matrix · rank = worker #', 'decoder = attention + 矩阵 · rank = worker 编号')}</text>
          <text x="18" y="74" class="tiny">{t('activation = current numbers · all GPUs get all', '激活 = 当前的数 · 每卡都收全')}</text>
          <text x="18" y="96" class="tiny">{t('TP MLP/MoE = next matrix · local slice = own rows', 'TP MLP/MoE = 下一矩阵 · 本地 slice = 本卡行')}</text>
          <text x="18" y="118" class="tiny"><tspan fill="var(--accent)">{t('local attention (DP)', '本地 attention (DP)')}</tspan>{t(' → activation all-gather', ' → 激活 all-gather')}</text>
          <text x="18" y="140" class="tiny">{t('→ TP MLP/MoE → local slice → next local attention', '→ TP MLP/MoE → 本地 slice → 下一次本地 attention')}</text>
        {:else}
          <text x="30" y="58" class="label">{t('decoder layer = attention + the next matrix block', 'decoder layer = attention + 后面的矩阵块')}</text>
          <text data-dp-total x="690" y="58" text-anchor="end" class="tiny">{t('DP total', 'DP 总量')} = {D.baselinePhysicalKvGb - phase * 3} GB</text>
          <text x="30" y="82" class="small">{t(`rank = GPU worker number · the same ${D.worldSize} GPUs share the later TP work`, `rank = GPU worker 编号 · 同样 ${D.worldSize} 张 GPU 分担后面的 TP 工作`)}</text>
          <text x="30" y="108" class="tiny"><tspan fill="var(--accent)">{t('local attention (DP)', '本地 attention (DP)')}</tspan>{t(' → activation all-gather', ' → 激活 all-gather')}</text>
          <text x="30" y="132" class="tiny">{t('activation = current numbers · all-gather sends every local activation to every GPU', '激活 = 当前的数 · all-gather 把每份本地激活发到每卡')}</text>
          <text x="30" y="156" class="tiny">{t('TP MLP/MoE = next matrix work after attention', 'TP MLP/MoE = attention 后的矩阵计算')}</text>
          <text x="30" y="180" class="tiny">{t('local slice = own rows → next local attention', '本地 slice = 本卡行 → 下一次本地 attention')}</text>
        {/if}
        {#if phone}
          {@const rank = Math.min(phase, 3)}
          {@const assigned = phase >= rank + 1}
          <rect x="18" y="164" width="264" height="104" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="182" class="tiny strong">GPU {rank} of 4 · DP+TP</text>
          <text data-dp-total x="270" y="182" text-anchor="end" class="tiny">= {D.baselinePhysicalKvGb - phase * 3} GB</text>
          <text x="30" y="200" class="tiny strong">{t('TP · four copies', 'TP · 四份历史')}</text>
          {#each D.requests as request, i}
            <rect x={30 + i * 60} y="206" width="52" height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={56 + i * 60} y="219" text-anchor="middle" class="tiny">{request}</text>
          {/each}
          <text x="30" y="242" class="tiny strong">{assigned ? t('DP · local owner', 'DP · 本地负责') : t('DP · not assigned yet', 'DP · 尚未分配')}</text>
          {#each D.requests as request, i}
            {@const own = i === rank}
            <rect data-dp-cell={`${rank}-${request}`} x={30 + i * 60} y="248" width="52" height="18" rx="4" fill={assigned && own ? 'var(--accent-soft)' : 'var(--panel)'} stroke={assigned && own ? 'var(--accent)' : 'var(--line)'} opacity={assigned && !own ? 0.45 : 1} />
            <text x={56 + i * 60} y="261" text-anchor="middle" class="tiny">{assigned ? own ? request : '×' : request}</text>
          {/each}
        {:else}
        {#each D.requests as _, rank}
          {@const p = dpPosition(rank)}
          {@const assigned = phase >= rank + 1}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 12} y={p.y + 26} class="small strong">GPU {rank}</text>
          <text x={p.x + 12} y={p.y + 52} class="tiny strong">{t('TP · four copies', 'TP · 四份历史')}</text>
          {#each D.requests as request, i}
            <rect x={p.x + 12} y={p.y + 68 + i * 34} width={p.w - 24} height="27" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={p.x + 21} y={p.y + 87 + i * 34} class="tiny">{request} · 1 GB</text>
          {/each}
          <text x={p.x + 12} y={p.y + 216} class="tiny strong">{assigned ? t('DP · local owner', 'DP · 本地负责') : t('DP · not assigned yet', 'DP · 尚未分配')}</text>
          {#each D.requests as request, i}
            {@const own = i === rank}
            <rect data-dp-cell={`${rank}-${request}`} x={p.x + 12} y={p.y + 236 + i * 34} width={p.w - 24} height="27" rx="5" fill={assigned && own ? 'var(--accent-soft)' : assigned ? 'var(--panel)' : 'var(--accent-soft)'} stroke={assigned && own ? 'var(--accent)' : assigned ? 'var(--line)' : 'var(--accent)'} opacity={assigned && !own ? 0.45 : 1} />
            <text x={p.x + 21} y={p.y + 255 + i * 34} class="tiny">{request} · {assigned ? own ? '1 GB' : t('removed', '删除') : '1 GB'}</text>
          {/each}
        {/each}
        {/if}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 286 : 604} text-anchor="middle" class="result">{phone ? t(`PR1970 example · 16 − 4×3 = ${D.dpPhysicalKvGb} GB`, `PR1970 例 · 16 − 4×3 = ${D.dpPhysicalKvGb} GB`) : t(`16 − 4 requests × 3 extra copies = ${D.dpPhysicalKvGb} GB`, `16 − 4 个请求 × 3 份额外副本 = ${D.dpPhysicalKvGb} GB`)}</text>
        </g>
      {/if}
      {#if step === 2}
        <text x={phone ? 18 : 30} y={phone ? 52 : 58} class="label">{phone ? t('KV = 4 GB/GPU · 1 GB/request', '每卡 KV = 4 GB · 每请求 1 GB') : t('KV budget on each GPU = 4 GB · each request = 1 GB', '每张 GPU 的 KV 预算 = 4 GB · 每个请求 = 1 GB')}</text>
        <text data-capacity-count x={phone ? 282 : 690} y={phone ? 52 : 58} text-anchor="end" class="tiny">{phone ? 'DP' : t('DP different requests', 'DP 不同请求')} = {D.baselineUniqueRequests + phase * D.worldSize}</text>
        <text x={phone ? 18 : 30} y={phone ? 74 : 82} class="small">{t('KV saved locally · activations still cross GPUs', 'KV 留在本地 · 激活仍跨卡')}</text>
        <text x={phone ? 18 : 30} y={phone ? 96 : 108} class="tiny">{phone ? '' : 'decoder layer: '}{t('local attention (DP) → ', '本地 attention (DP) → ')}<tspan fill="var(--gen)">{t('activation all-gather', '激活 all-gather')}</tspan></text>
        <text x={phone ? 18 : 30} y={phone ? 118 : 132} class="tiny">{t('→ TP MLP/MoE → local slice → next local attention', '→ TP MLP/MoE → 本地 slice → 下一次本地 attention')}</text>
        {#if phone}
          <rect x="18" y="140" width="264" height="112" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="156" class="tiny strong">TP · 4 / 4 GB · unique = 4</text>
          <rect data-capacity-bar="tp" x="30" y="166" width="220" height="10" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="192" class="tiny strong">DP · local requests on each rank</text>
          {#each D.requests as _, rank}
            {@const col = rank % 2}
            {@const line = Math.floor(rank / 2)}
            <text x={30 + col * 122} y={210 + line * 18} class="tiny">r{rank}</text>
            <rect x={52 + col * 122} y={201 + line * 18} width="88" height="10" rx="4" fill="var(--panel)" stroke="var(--line)" />
            <rect data-capacity-bar={`dp-${rank}`} x={52 + col * 122} y={201 + line * 18} width={88 * (phase + 1) / D.kvBudgetPerGpuGb} height="10" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={142 + col * 122} y={210 + line * 18} text-anchor="end" class="tiny">{phase + 1}</text>
          {/each}
          <text x="30" y="250" class="tiny strong">unique = {D.baselineUniqueRequests + phase * D.worldSize} · KV only</text>
        {:else}
        {#each [false, true] as after}
          {@const p = capacityPosition(after)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 20} y={p.y + 30} class="small strong">{after ? t('DP · local requests', 'DP · 本地请求') : t('TP · replicated requests', 'TP · 重复请求')}</text>
          <text x={p.x + 20} y={p.y + 60} class="tiny">{t('KV used on one GPU', '一张 GPU 已用 KV')}</text>
          <rect x={p.x + 20} y={p.y + 78} width={capacityBarMax} height="34" rx="6" fill="var(--panel)" stroke="var(--line)" />
          <rect data-capacity-bar={after ? 'dp' : 'tp'} x={p.x + 20} y={p.y + 78} width={after ? capacityBarMax * (phase + 1) / D.kvBudgetPerGpuGb : capacityBarMax} height="34" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={p.x + 30} y={p.y + 101} class="tiny strong">{after ? phase + 1 : D.kvBudgetPerGpuGb} GB / {D.kvBudgetPerGpuGb} GB</text>
          <text x={p.x + 20} y={p.y + 145} class="tiny strong">{t('different requests across the service', '整个服务的不同请求')}</text>
          {#if !after}
            <text x={p.x + 20} y={p.y + 176} class="tiny">A · B · C · D</text>
            <text x={p.x + 20} y={p.y + 208} class="tiny">{t('the same four on every GPU', '每张 GPU 都是同样四个')}</text>
            <text x={p.x + 20} y={p.y + 250} class="result">4</text>
          {:else}
            {#each D.requests as _, rank}
              <text x={p.x + 20} y={p.y + 177 + rank * 40} class="tiny">GPU {rank}</text>
              {#each Array(4) as _, slot}
                <g opacity={slot <= phase ? 1 : 0} class="reveal">
                  <rect data-capacity-slot={`${rank}-${slot}`} x={p.x + (phone ? 70 : 80) + slot * (phone ? 40 : 45)} y={p.y + 158 + rank * 40} width={phone ? 30 : 36} height="28" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
                </g>
              {/each}
            {/each}
            <text x={p.x + 20} y={p.y + (phone ? 315 : 325)} class="tiny">{D.baselineUniqueRequests + phase * D.worldSize} / {D.dpUniqueRequests}</text>
          {/if}
        {/each}
        {/if}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 266 : 538} text-anchor="middle" class="result">4 → {D.dpUniqueRequests} {t('different requests', '个不同请求')}</text>
          {#if !phone}<text x={W / 2} y="578" text-anchor="middle" class="small">4 × (4 GB ÷ 1 GB) = {D.dpUniqueRequests}</text>{/if}
          <text x={W / 2} y={phone ? 284 : 624} text-anchor="middle" class="result">{t('capacity ×4 · throughput = ?', '容量 ×4 · 吞吐 = ?')}</text>
        </g>
      {/if}
      {#if step === 3}
        <text x={phone ? 18 : 30} y={phone ? 52 : 54} class="label">{phone ? t('constructed · activation = current numbers', '构造例 · 激活 = 当前的数') : t('New constructed example · activation row = current numbers for one token position', '新构造例 · 激活行 = 一个 token 位置当前的数')}</text>
        <text x={phone ? 18 : 30} y={phone ? 74 : 78} class="small">E → 0 · F → 1 · G + H → 3 · rank 2 {t('idle', '空闲')}</text>
        <text x={phone ? 18 : 30} y={phone ? 96 : 102} class="small">{phone ? t(`rank = worker # · DP+TP on same ${D.worldSize}`, `rank = worker 编号 · 同 ${D.worldSize} 卡 DP+TP`) : t(`rank = GPU worker number · the same ${D.worldSize} GPUs use DP attention and TP MLP/MoE`, `rank = GPU worker 编号 · 同样 ${D.worldSize} 张 GPU 做 DP attention 和 TP MLP/MoE`)}</text>
        <text x={phone ? 18 : 30} y={phone ? 118 : 126} class="tiny">{phone ? '' : 'decoder layer: '}{t('local attention (DP) → ', '本地 attention (DP) → ')}<tspan fill="var(--accent)">{t('activation all-gather', '激活 all-gather')}</tspan></text>
        <text x={phone ? 18 : 30} y={phone ? 140 : 150} class="tiny">{phone ? t('→ TP MLP/MoE → local slice → next attention', '→ TP MLP/MoE → 本地 slice → 下一次 attention') : t('→ TP MLP/MoE → local slice → next local attention', '→ TP MLP/MoE → 本地 slice → 下一次本地 attention')}</text>
        {#if phone}
          {@const rank = Math.min(phase, 3)}
          {@const batch = localBatches[rank]}
          <g opacity={phase >= rank + 1 ? 1 : 0.3}>
            <rect data-local-batch={rank} x="18" y="156" width="264" height="124" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="30" y="176" class="tiny strong">rank {rank} · {batch.mode}</text>
            <text data-local-rows={rank} x="270" y="176" text-anchor="end" class="tiny strong">{D.localRows[rank]} {D.localRows[rank] === 1 ? t('row', '行') : t('rows', '行')}</text>
            <text x="30" y="198" class="tiny">{t(batch.work, batch.workZh)}</text>
            <text x="30" y="218" class="tiny">{t(batch.kv, batch.kvZh)}</text>
            {#each D.localRows as _, receiver}
              {@const col = receiver % 2}
              {@const line = Math.floor(receiver / 2)}
              <text data-count-gather={receiver} x={30 + col * 122} y={240 + line * 16} class="tiny">r{receiver}[{D.localRows.map((count, sender) => phase >= sender + 1 ? count : '?').join(',')}]</text>
            {/each}
            {#if phase >= 5}<text x="150" y="278" text-anchor="middle" class="tiny strong">global = [{D.localRows.join(',')}] · {D.validRows} {t('rows', '行')}</text>{/if}
          </g>
        {:else}
        {#each localBatches as batch, rank}
          {@const y = 166 + rank * 82}
          <g opacity={phase >= rank + 1 ? 1 : 0} class="reveal">
            <rect data-local-batch={rank} x={phone ? 18 : 40} {y} width={phone ? 264 : 640} height={phone ? 108 : 66} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={phone ? 32 : 58} y={y + 25} class="small strong">rank {rank} · {batch.mode}</text>
            <text x={phone ? 32 : 240} y={y + (phone ? 52 : 25)} class="tiny">{t(batch.work, batch.workZh)}</text>
            <text x={phone ? 32 : 240} y={y + (phone ? 76 : 49)} class="tiny">{t(batch.kv, batch.kvZh)}</text>
            <text data-local-rows={rank} x={phone ? 166 : 560} y={y + (phone ? 98 : 42)} text-anchor="end" class="small strong">{D.localRows[rank]} {D.localRows[rank] === 1 ? t('row', '行') : t('rows', '行')}</text>
            {#each Array(D.localRows[rank]) as _, j}
              <rect data-activation-row={`${rank}-${j}`} x={phone ? 180 + j * 22 : 580 + j * 22} y={y + (phone ? 82 : 28)} width="18" height="20" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
            {/each}
          </g>
        {/each}
        <text x={W / 2} y={phone ? 690 : 510} text-anchor="middle" class="small strong">{phase === 0 ? phone ? t('count all-gather · every rank shares its count', '计数 all-gather · 每卡都共享计数') : t('count all-gather · each rank will send its count to every rank', '计数 all-gather · 每卡将把自己的计数发给所有卡') : t(`count all-gather · rank ${Math.min(phase - 1, 3)} sends ${D.localRows[Math.min(phase - 1, 3)]} to every rank`, `计数 all-gather · rank ${Math.min(phase - 1, 3)} 把 ${D.localRows[Math.min(phase - 1, 3)]} 发给所有卡`)}</text>
        {#each D.localRows as _, rank}
          <rect data-count-gather={rank} x={phone ? 18 + (rank % 2) * 140 : 40 + rank * 160} y={phone ? 720 + Math.floor(rank / 2) * 55 : 540} width={phone ? 124 : 150} height="42" rx="7" fill="var(--panel)" stroke="var(--line)" />
          <text x={phone ? 30 + (rank % 2) * 140 : 52 + rank * 160} y={phone ? 738 + Math.floor(rank / 2) * 55 : 566} class="tiny">rank {rank} · [{D.localRows.map((count, sender) => phase >= sender + 1 ? count : '?').join(',')}]</text>
        {/each}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 850 : 620} text-anchor="middle" class="result">global_num_tokens = [{D.localRows.join(', ')}]</text>
          <text x={W / 2} y={phone ? 892 : 652} text-anchor="middle" class="small strong">{D.validRows} {t('valid rows · every rank has the complete list', '个有效行 · 每卡都有完整列表')}</text>
        </g>
        {/if}
      {/if}
      {#if step === 4}
        <text x={phone ? 18 : 30} y="54" class="label">{phone ? t('all-gather = every GPU receives every local tensor', 'all-gather = 每卡都收到每份本地张量') : t('all-gather = every GPU receives every padded local tensor', 'all-gather = 每张 GPU 都收到每份补格后的本地张量')}</text>
        <text x={phone ? 18 : 30} y="82" class="small">hidden = {D.hiddenSize} · BF16 = {D.bf16Bytes} B · 1 {t('row', '行')} = {D.rowBytes} B</text>
        <text x={phone ? 18 : 30} y="110" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('real activation', '真激活')} <tspan fill="var(--muted)">■</tspan> {t('padding', '补格')}</text>
        {#each D.localRows as count, rank}
          {@const p = gatherLocalPosition(rank)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 12} y={p.y + 24} class="small strong">rank {rank} · {count} {count === 1 ? t('row', '行') : t('rows', '行')}</text>
          {#each Array(D.maxLocalRows) as _, slot}
            {@const real = slot < count}
            <rect data-local-pad={`${rank}-${slot}`} x={p.x + 12 + slot * (phone ? 34 : 44)} y={p.y + 44} width={phone ? 28 : 36} height="30" rx="5" fill={real ? 'var(--accent-soft)' : phase >= 1 ? 'var(--panel)' : 'var(--bg)'} stroke={real ? 'var(--accent)' : 'var(--line)'} />
            <text x={p.x + (phone ? 26 : 30) + slot * (phone ? 34 : 44)} y={p.y + 64} text-anchor="middle" class="tiny">{real ? D.localLabels[rank][slot] : phase >= 1 ? 'pad' : '·'}</text>
          {/each}
          <text x={p.x + 12} y={p.y + 105} class="tiny">{count} {t('real', '真')} + {phase >= 1 ? D.paddedRowsPerRank[rank] : 0} pad</text>
        {/each}
        <text x={W / 2} y={phone ? 440 : 310} text-anchor="middle" class="small strong">{phase === 0 ? t(`max(3,1,0,2) = ${D.maxLocalRows} · count local rows`, `max(3,1,0,2) = ${D.maxLocalRows} · 先数本地行`) : phase === 1 ? t('pad every local tensor to 3 rows', '每份本地张量都补到 3 行') : phase < 6 ? t(`rank ${phase - 2} sends ${D.maxLocalRows} padded rows to every GPU`, `rank ${phase - 2} 把 ${D.maxLocalRows} 行补格张量发给每卡`) : t('all four padded tensors received', '四份补格张量全部到齐')}</text>
        <text x={W / 2} y={phone ? 466 : 330} text-anchor="middle" class="tiny">gathered_buffer · {t('one 12-row buffer on every GPU', '每张 GPU 一个 12 行缓冲区')}</text>
        {#each D.localRows as _, receiver}
          {@const p = gatherBufferPosition(receiver)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 12} y={p.y + 24} class="tiny strong">GPU {receiver} · buffer</text>
          {#each D.localRows as count, sender}
            <text x={p.x + 10} y={p.y + 60 + sender * 30} class="tiny">r{sender}</text>
            {#each Array(D.maxLocalRows) as _, slot}
              {@const real = slot < count}
              {@const arrived = phase >= sender + 2}
              <rect data-gather-cell={`${receiver}-${sender}-${slot}`} x={p.x + (phone ? 32 : 38) + slot * (phone ? 29 : 32)} y={p.y + 42 + sender * 30} width={phone ? 24 : 26} height="22" rx="4" fill={arrived ? real ? 'var(--accent-soft)' : 'var(--panel)' : 'var(--bg)'} stroke={arrived && real ? 'var(--accent)' : 'var(--line)'} />
            {/each}
          {/each}
        {/each}
        <g opacity={phase >= 6 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 920 : 560} text-anchor="middle" class="small strong">{t('valid rows in rank order', '按 rank 顺序留下有效行')}</text>
          {#each D.gatheredOrder as label, i}
            <rect data-valid-order={label} x={phone ? 20 + i * 43 : 200 + i * 60} y={phone ? 940 : 580} width={phone ? 36 : 48} height="32" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={phone ? 38 + i * 43 : 224 + i * 60} y={phone ? 961 : 602} text-anchor="middle" class="tiny">{label}</text>
          {/each}
          <text x={W / 2} y={phone ? 1010 : 650} text-anchor="middle" class="result">3 × 4 × 2 × 2 B = {D.bufferBytesPerGpu} B</text>
          <text x={W / 2} y={phone ? 1048 : 686} text-anchor="middle" class="small">{t('padded buffer on each GPU', '每张 GPU 的补格缓冲区')}</text>
          <text x={W / 2} y={phone ? 1084 : 724} text-anchor="middle" class="result">6 × 2 × 2 B = {D.validActivationBytes} B · 12 − 6 = 6 pad</text>
        </g>
      {/if}
      {#if step === 5}
        {@const real = phone ? { x: 18, y: 64, w: 264, h: 192 } : { x: 30, y: 70, w: 660, h: 180 }}
        {@const toy = phone ? { x: 18, y: 268, w: 264, h: 206 } : { x: 30, y: 270, w: 660, h: 330 }}
        <text x={phone ? 18 : 30} y={phone ? 48 : 52} class="label">{phone ? t('FFN after attention · Step 1 cuts · h = full width', 'FFN 在 attention 后 · 沿用第 1 步切法 · h = 全宽') : t('FFN = next matrix block after attention · h = full matrix width in this shape sketch', 'FFN = attention 后的矩阵块 · h = 本形状图的矩阵全宽')}</text>

        {#if phone}
          <rect x="18" y="56" width="264" height="116" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text data-real-gateup x="30" y="70" class="tiny strong">{t('REAL FFN · gate_up_proj = first matrix · COLUMN', '真实 FFN · gate_up_proj = 第一个矩阵 · 按列切')}</text>
          <text x="30" y="84" class="tiny">{t('local change → X_r activations · P_r = 6-row partial', '本地变换 → X_r = 激活 · P_r = 6 行部分矩阵')}</text>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <text data-real-down x="30" y="98" class="tiny strong">{t('down_proj = last matrix · ROW · W_r = shard', 'down_proj = 最后的矩阵 · 按行切 · W_r = 分片')}</text>
            <text x="30" y="112" class="tiny">X_r[6,h/4] × W_r[h/4,h] → P_r[6,h]</text>
            {#each D.localRows as _, rank}
              <rect x={30 + rank * 60} y="148" width="56" height="16" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text data-real-partial={rank} data-tp-partial={rank} x={33 + rank * 60} y="159" class="tiny">P{rank}·p{rank}={rank + 1}x</text>
            {/each}
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <text data-real-reduce x="30" y="126" class="tiny strong">Y = P₀+P₁+P₂+P₃</text>
            <text x="30" y="140" class="tiny">{t('every rank gets activation sum · not weights', '每卡得到激活求和 · 不是权重')}</text>
          </g>

          <rect x="18" y="174" width="264" height="82" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text data-tp-input x="30" y="188" class="tiny" fill="var(--accent)">{t(`TOY · x = [${tpInput.join(',')}] · not real weights`, `教学 · x = [${tpInput.join(',')}] · 不是真实权重`)}</text>
          <text data-tp-output x="30" y="202" class="tiny">= {D.gatheredOrder.join(',')}{phase >= 2 ? ' · y = 10x' : ''}</text>
          {#each D.localRows as _, rank}
            {@const x = rank % 2 === 0 ? 30 : 158}
            {@const y = 216 + Math.floor(rank / 2) * 24}
            <text x={x} y={y} class="tiny strong">r{rank} · {tpSliceStartText[rank]} · {D.localRows[rank]} {D.localRows[rank] === 1 ? t('row', '行') : t('rows', '行')}</text>
            <text data-tp-slice={rank} x={x} y={y + 12} class="tiny" fill="var(--accent)">[{D.sliceStarts[rank]},{D.sliceEnds[rank]})→{phase >= 3 ? tpSlices[rank].length ? `[${tpSlices[rank].join(',')}]` : '[]' : '?'}</text>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <text data-local-next x="150" y="268" text-anchor="middle" class="small strong">{t('next layer · local slices → attention', '下一层 · 本地切片 → attention')}</text>
            <text x="150" y="282" text-anchor="middle" class="tiny">{t('rank 2 joined reduce · empty slice · KV stays with owner', 'rank 2 参加归约 · 空切片 · KV 留在 owner')}</text>
          </g>
        {:else}
        <rect x={real.x} y={real.y} width={real.w} height={real.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text data-real-gateup x={real.x + 12} y={real.y + 20} class="tiny strong">{phone ? t('REAL FFN · gate_up_proj = first matrix · COLUMN', '真实 FFN · gate_up_proj = 第一个矩阵 · 按列切') : t('REAL FFN · gate_up_proj = first matrix · COLUMN CUT → local change → X_r[6,h/4]', '真实 FFN · gate_up_proj = 第一个矩阵 · 按输出列切 → 本地变换 → X_r[6,h/4]')}</text>
        <text x={real.x + 12} y={real.y + (phone ? 42 : 52)} class="tiny">{phone ? t('local change → X_r = activations · P_r = 6-row partial', '本地变换 → X_r = 激活 · P_r = 6 行部分矩阵') : t('column gives different activation slices · P_r = 6-row activation partial', '按列切得到不同激活切片 · P_r = 6 行激活部分矩阵')}</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text data-real-down x={real.x + 12} y={real.y + (phone ? 64 : 82)} class="tiny strong">{phone ? t('down_proj = last matrix · ROW · W_r = rank shard', 'down_proj = 最后的矩阵 · 按行切 · W_r = 本卡分片') : t('down_proj = last matrix · ROW CUT: X_r[6,h/4] × W_r[h/4,h] → P_r[6,h]', 'down_proj = 最后的矩阵 · 按输入行切：X_r[6,h/4] × W_r[h/4,h] → P_r[6,h]')}</text>
          {#if phone}
            <text x={real.x + 12} y={real.y + 84} class="tiny">X_r[6,h/4] × W_r[h/4,h] → P_r[6,h]</text>
            {#each D.localRows as _, rank}
              {@const x = real.x + 12 + (rank % 2) * 126}
              {@const y = real.y + 94 + Math.floor(rank / 2) * 26}
              <rect data-real-partial={rank} x={x} y={y} width="112" height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 6} y={y + 14} class="tiny">P{rank} ↔ p{rank}={rank + 1}x</text>
            {/each}
          {:else}
            <text x={real.x + 16} y={real.y + 106} class="tiny">{t('ROW splits input width · W_r = this rank\'s weight shard · P_r = 6-row activation partial', '按行切分输入宽度 · W_r = 本卡权重分片 · P_r = 6 行激活部分矩阵')}</text>
          {/if}
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text data-real-reduce x={real.x + 12} y={real.y + (phone ? 156 : 136)} class="tiny strong">Y = P₀ + P₁ + P₂ + P₃</text>
          <text x={real.x + (phone ? 12 : 320)} y={real.y + (phone ? 178 : 136)} class="tiny">{phone ? t('all-reduce: every rank gets activation Y, not weights', 'all-reduce：每卡得到激活 Y，不是权重') : t('all-reduce: every rank gets activations, not weights', 'all-reduce：每卡得到激活求和，不是权重')}</text>
        </g>
        {#if !phone}<text x={real.x + 16} y={real.y + 162} class="tiny">h = {t('full matrix width in this shape sketch', '本形状图的矩阵全宽')}</text>{/if}

        <rect x={toy.x} y={toy.y} width={toy.w} height={toy.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text data-tp-input x={toy.x + 12} y={toy.y + (phone ? 22 : 30)} class="tiny" fill="var(--accent)">{phone ? `TOY · x = [${tpInput.join(',')}]` : `TOY ANALOGUE · x = [${tpInput.join(',')}] = ${D.gatheredOrder.join(',')}`}</text>
        <text x={toy.x + 12} y={toy.y + (phone ? 44 : 52)} class="tiny">{phone ? t(`= ${D.gatheredOrder.join(',')} · not real weights`, `= ${D.gatheredOrder.join(',')} · 不是真实权重`) : t('TOY ANALOGUE · same reduce → slice order, not a real weight matrix', '教学类比 · 只沿用归约再切片顺序，不是真实权重矩阵')}</text>
        <text data-tp-output x={toy.x + 12} y={toy.y + (phone ? 66 : 82)} class="tiny strong" opacity={phase >= 1 ? 1 : 0}>{phase >= 2 ? 'p_r = (r+1)x → y = 10x' : t('p_r = (r+1)x · stands for real P_r', 'p_r = (r+1)x · 代表真实 P_r')}</text>
        <text x={toy.x + 12} y={toy.y + (phone ? 88 : 108)} class="tiny">{phone ? t('start=earlier rows · end=start+own', '起点=前面行数 · 终点=起点+本地') : t('slice after reduce · start = earlier row counts · end = start + own rows', '归约后切片 · 起点 = 前面行数 · 终点 = 起点 + 本地行数')}</text>
        {#if !phone}
          <text x={toy.x + 16} y={toy.y + 138} class="tiny strong">rank</text>
          <text x={toy.x + 80} y={toy.y + 138} class="tiny strong">{t('toy partial', '教学部分积')}</text>
          <text x={toy.x + 215} y={toy.y + 138} class="tiny strong">start</text>
          <text x={toy.x + 350} y={toy.y + 138} class="tiny strong">{t('local slice of y', 'y 的本地切片')}</text>
          <text x={toy.x + 590} y={toy.y + 138} class="tiny strong">{t('rows', '行数')}</text>
        {/if}
        {#each D.localRows as _, rank}
          {@const y = toy.y + (phone ? 114 + rank * 26 : 174 + rank * 42)}
          <text x={toy.x + 12} y={y} class="tiny strong">r{rank}{phone ? ` · ${tpSliceStartText[rank]}` : ''}</text>
          {#if !phone}
            <text data-tp-partial={rank} x={toy.x + 80} y={y} class="tiny" fill="var(--accent)">p{rank} = {phase >= 1 ? `${rank + 1}x` : '?'}</text>
            <text x={toy.x + 215} y={y} class="tiny">{tpSliceStartText[rank]}</text>
          {/if}
          <text data-tp-slice={rank} x={toy.x + (phone ? 98 : 350)} y={y} class="tiny" fill="var(--accent)">[{D.sliceStarts[rank]},{D.sliceEnds[rank]})→{phase >= 3 ? tpSlices[rank].length ? `[${tpSlices[rank].join(',')}]` : '[]' : '?'}</text>
          <text x={toy.x + toy.w - 12} y={y} text-anchor="end" class="tiny">{D.localRows[rank]} {D.localRows[rank] === 1 ? t('row', '行') : t('rows', '行')}</text>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text data-local-next x={W / 2} y={phone ? 498 : 630} text-anchor="middle" class="small strong">{t('next decoder layer · local slices feed attention', '下一个 decoder layer · 本地切片回到 attention')}</text>
          <text x={W / 2} y={phone ? 522 : 660} text-anchor="middle" class="tiny">{t('rank 2 joined the reduction · empty slice · historical KV stays with its owner', 'rank 2 仍参加归约 · 切片为空 · 历史 KV 留在各自 owner')}</text>
        </g>
        {/if}
      {/if}
      {#if step === 6}
        {@const kv = summaryPanel('kv')}
        {@const weights = summaryPanel('weights')}
        {@const gather = summaryPanel('gather')}
        {@const reduce = summaryPanel('reduce')}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Closing account · same constructed examples', '收尾账本 · 同一构造例') : t('Closing account · the same constructed KV and activation examples', '收尾账本 · 沿用前面的 KV 与激活构造例')}</text>

        <rect x={kv.x} y={kv.y} width={kv.w} height={kv.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x={kv.x + 20} y={kv.y + 28} class="small strong">{t('KV storage · same 16 GB scale', 'KV 占用 · 共用 16 GB 刻度')}</text>
        <text x={kv.x + 20} y={kv.y + 62} class="tiny">TP</text>
        <rect x={kv.x + (phone ? 70 : 120)} y={kv.y + 47} width={phone ? 140 : 400} height="20" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={kv.x + kv.w - 16} y={kv.y + 62} text-anchor="end" class="tiny">16 GB</text>
        <text x={kv.x + 20} y={kv.y + 96} class="tiny">DP</text>
        <rect x={kv.x + (phone ? 70 : 120)} y={kv.y + 81} width={phone ? 140 : 400} height="20" rx="5" fill="var(--panel)" stroke="var(--line)" />
        <rect data-summary-dp-kv x={kv.x + (phone ? 70 : 120)} y={kv.y + 81} width={(phone ? 140 : 400) * (phase >= 1 ? D.dpPhysicalKvGb : D.baselinePhysicalKvGb) / D.baselinePhysicalKvGb} height="20" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text data-summary-dp-value x={kv.x + kv.w - 16} y={kv.y + 96} text-anchor="end" class="tiny">{phase >= 1 ? D.dpPhysicalKvGb : D.baselinePhysicalKvGb} GB</text>
        <text data-summary-kv-saved x={W / 2} y={kv.y + 132} text-anchor="middle" class="result" opacity={phase >= 1 ? 1 : 0}>16 − 4 = {D.savedPhysicalKvGb} GB {t('saved', '省下')}</text>

        <rect x={weights.x} y={weights.y} width={weights.w} height={weights.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x={weights.x + 20} y={weights.y + 28} class="small strong">{t('Attention weights · one full copy per DP rank', 'attention 权重 · 每个 DP rank 一份完整副本')}</text>
        {#each D.localRows as _, rank}
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect data-summary-weight={rank} x={weights.x + 20 + (phone ? (rank % 2) * 112 : rank * 155)} y={weights.y + (phone ? 54 + Math.floor(rank / 2) * 38 : 46)} width={phone ? 104 : 140} height="26" rx="5" fill="var(--panel)" stroke="var(--fg)" />
            <text x={weights.x + 30 + (phone ? (rank % 2) * 112 : rank * 155)} y={weights.y + (phone ? 72 + Math.floor(rank / 2) * 38 : 64)} class="tiny">r{rank} · {t('full copy', '完整副本')}</text>
          </g>
        {/each}
        <text x={weights.x + 20} y={weights.y + (phone ? 138 : 86)} class="tiny" opacity={phase >= 2 ? 1 : 0}>{t('attention only · FFN weights stay TP-sharded', '只指 attention · FFN 权重仍按 TP 分片')}</text>

        <rect x={gather.x} y={gather.y} width={gather.w} height={gather.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x={gather.x + 20} y={gather.y + 28} class="small strong">{t('Padded all-gather · each GPU receives', '补格 all-gather · 每张 GPU 收到')}</text>
        <text x={gather.x + 20} y={gather.y + 52} class="tiny">6 {t('real rows', '行真数据')} + 6 pad · 1 row = {D.rowBytes} B</text>
        {#each Array(D.paddedRows) as _, i}
          {@const real = i < D.validRows}
          {@const visible = phase >= (real ? 3 : 4)}
          {@const col = i % 6}
          {@const row = Math.floor(i / 6)}
          <rect data-summary-gather={i} x={gather.x + 20 + col * (phone ? 36 : 44)} y={gather.y + 70 + row * 40} width={phone ? 28 : 36} height="30" rx="5" fill={visible ? 'var(--panel)' : 'var(--bg)'} stroke={visible ? 'var(--fg)' : 'var(--line)'} stroke-dasharray={real ? undefined : '4 3'} />
          <text x={gather.x + 20 + col * (phone ? 36 : 44) + (phone ? 14 : 18)} y={gather.y + 90 + row * 40} text-anchor="middle" class="tiny" opacity={visible ? 1 : 0.25}>{visible ? real ? D.gatheredOrder[i] : 'pad' : '·'}</text>
        {/each}
        <text data-summary-buffer x={gather.x + gather.w / 2} y={gather.y + 166} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{D.validActivationBytes} B + {D.paddingBufferBytesPerGpu} B = {D.bufferBytesPerGpu} B</text>
        <text x={gather.x + gather.w / 2} y={gather.y + 194} text-anchor="middle" class="tiny" opacity={phase >= 4 ? 1 : 0}>{t('real + padding · one buffer per GPU', '真数据 + 补格 · 每卡一个缓冲区')}</text>

        <rect x={reduce.x} y={reduce.y} width={reduce.w} height={reduce.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x={reduce.x + 20} y={reduce.y + 28} class="small strong">{t('TP reduction · collective wait', 'TP 归约 · 集合等待')}</text>
        <text x={reduce.x + 20} y={reduce.y + 52} class="tiny">{t('output waits for all four rank partials', '输出要等四个 rank 的部分结果')}</text>
        {#each D.localRows as _, rank}
          {@const ready = summaryPartialsReady > rank}
          <rect data-summary-partial={rank} x={reduce.x + 20 + (rank % 2) * (phone ? 112 : 140)} y={reduce.y + 70 + Math.floor(rank / 2) * 40} width={phone ? 104 : 128} height="30" rx="5" fill={ready ? 'var(--panel)' : 'var(--bg)'} stroke={ready ? 'var(--fg)' : 'var(--line)'} />
          <text x={reduce.x + 30 + (rank % 2) * (phone ? 112 : 140)} y={reduce.y + 90 + Math.floor(rank / 2) * 40} class="tiny">r{rank} · p{rank} = {ready ? `${rank + 1}x` : '?'}</text>
        {/each}
        <text data-summary-reduction x={reduce.x + reduce.w / 2} y={reduce.y + 166} text-anchor="middle" class="result">{summaryPartialsReady} / 4 · y = {summaryPartialsReady === 4 ? '10x' : t('waiting', '等待')}</text>
        <text x={reduce.x + reduce.w / 2} y={reduce.y + 194} text-anchor="middle" class="tiny">{t('rank r produces p_r = (r + 1)x', 'rank r 产生 p_r = (r + 1)x')}</text>

        <text x={W / 2} y={phone ? 972 : 628} text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0}>{t('capacity ×4 · throughput still needs measurement', '容量 ×4 · 吞吐仍需实测')}</text>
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
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step="0"] :is(.label, .tiny, .small, .footnote) { font-size: 15px; }
    figure[data-animation-step="1"] :is(.label, .tiny, .small, .footnote) { font-size: 14px; }
    figure[data-animation-step="2"] :is(.label, .tiny, .small, .footnote),
    figure[data-animation-step="3"] :is(.label, .tiny, .small, .footnote),
    figure[data-animation-step="4"] :is(.label, .tiny, .small, .footnote) { font-size: 15px; }
    figure[data-animation-step="5"] :is(.label, .tiny, .small, .footnote),
    figure[data-animation-step="6"] :is(.label, .tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    figure[data-animation-step="5"] .tiny { font-size: 10px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
