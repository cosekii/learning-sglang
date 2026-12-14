<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DP_BALANCE as D } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Padding makes 24 buffer rows per GPU, but MLP reads only the 8 real rows. Each rank then takes its local slice.',
    captionZh: '每卡补成 24 行，MLP 只读八行真数据。随后各卡取回自己的行。',
    title: 'Requests become rows for shared TP work', titleZh: '请求成行，再一起做 TP 计算',
    mobileTitle: 'Requests → rows → shared TP', mobileTitleZh: '请求 → 行 → 共享 TP',
    foot: 'Pinned DeepSeek-V2 path · constructed rows, not network traffic or elapsed time.',
    footZh: '固定 DeepSeek-V2 路径 · 构造行数，不是网络流量或耗时。',
    mobileFoot: 'Pinned DeepSeek-V2 path · constructed rows only.', mobileFootZh: '固定 DeepSeek-V2 路径 · 只算构造行数。',
    phaseCount: 10, desktopH: 650, phoneH: 255,
  }, {
    caption: 'Round robin sends A, B, C and D by arrival order, ignoring their prompt sizes. The counter wraps to 0 after D.',
    captionZh: 'round robin 按到达顺序发请求，不看 prompt 大小。D 后 counter 回绕到 0。',
    title: 'Round robin sends, then advances', titleZh: 'round robin 先发一个，再前进一格',
    mobileTitle: 'Send · advance · wrap', mobileTitleZh: '发送 · 前进 · 回绕',
    foot: 'Implemented round_robin_scheduler · request sizes are constructed.',
    footZh: '已实现 round_robin_scheduler · 请求大小为构造值。',
    mobileFoot: 'Implemented round robin · constructed request sizes.', mobileFootZh: '已实现 round robin · 构造请求大小。',
    phaseCount: 6, desktopH: 640, phoneH: 290,
  }, {
    caption: 'E/F/G/H each have two rows; their separate batch needs no padding. The A/B/C batch needs sixteen padding rows.',
    captionZh: '另一批 E/F/G/H 各有 2 行，不用补格。A/B/C 这批要补 16 行。',
    title: 'Two different batches, same eight rows', titleZh: '两批不同请求，各有八行',
    mobileTitle: 'Different batches · 8 rows', mobileTitleZh: '不同两批 · 各 8 行',
    foot: 'Separate constructed batch · no request migration or throughput measurement.',
    footZh: '另一批构造请求 · 不迁移请求，也不测吞吐。',
    mobileFoot: 'Separate batch · no migration or speed claim.', mobileFootZh: '另一批请求 · 不迁移，不断言速度。',
    phaseCount: 4, desktopH: 540, phoneH: 310,
  }, {
    caption: 'Two tokenized classes use dispatching for one rank. Other classes visit every worker without advancing the counter.',
    captionZh: '两个 tokenized 请求类经 dispatching 进一个 rank。其他类遍历所有 worker，不推进 counter。',
    title: 'Message class selects the delivery path', titleZh: '消息类别决定分配路径',
    mobileTitle: 'Message class → path', mobileTitleZh: '消息类别 → 路径',
    foot: 'Control-message types are not named; only their pinned branch is shown.',
    footZh: '不点名控制消息类型，只展示固定源码中的分支。',
    mobileFoot: 'Unnamed control type · pinned branch only.', mobileFootZh: '不点名类型 · 只画固定分支。',
    phaseCount: 4, desktopH: 600, phoneH: 307,
  }, {
    caption: 'The first tokenized SHORTEST_QUEUE request raises, with zero deliveries. The controller logs the error, then calls kill_parent_process().',
    captionZh: '首个 tokenized 请求报错，没有 worker 收到。controller 记录错误，再调用 kill_parent_process()。',
    title: 'A named option that is not implemented', titleZh: '有名字，但没有实现的选项',
    mobileTitle: 'Named · not implemented', mobileTitleZh: '有名字 · 未实现',
    foot: 'Pinned calls only · no queue policy, exit codes, or final process states inferred.',
    footZh: '只画固定调用 · 不推测队列策略、退出码或进程终态。',
    mobileFoot: 'Pinned calls · no exit codes or final states inferred.', mobileFootZh: '只画固定调用 · 不推测退出码或进程终态。',
    phaseCount: 7, desktopH: 650, phoneH: 300,
  }, {
    caption: 'Only ROUND_ROBIN delivers, ignoring load; SHORTEST_QUEUE raises. E/F/G/H compares shapes, not scheduling.',
    captionZh: '只有 ROUND_ROBIN 送达且不看负载，SHORTEST_QUEUE 抛错。E/F/G/H 是形状对照，不是调度结果。',
    title: 'Only ROUND_ROBIN delivers; input shape sets buffer rows', titleZh: '只有 ROUND_ROBIN 能送达；输入形状决定缓冲行数',
    mobileTitle: 'Only ROUND_ROBIN delivers', mobileTitleZh: '只有 ROUND_ROBIN 能送达',
    foot: 'Pinned source · constructed input-shape comparison · no throughput or production recommendation.',
    footZh: '固定源码 · 构造输入形状对照 · 不测吞吐，也不给生产配置建议。',
    mobileFoot: '2 pinned options · constructed shapes · speed unmeasured', mobileFootZh: '两个固定选项 · 构造形状 · 速度未测',
    phaseCount: 4, desktopH: 650, phoneH: 264,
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
  const repeats = (index: number) => [0, 1, 3, 4].includes(index);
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
  const requestNames = ['A', 'B', 'C'];
  const requestAtRank = [...requestNames, ''];
  const rrCounter = (p: number) => p >= 5 ? 0 : Math.min(p, 3);
  const rrTransition = (i: number) => `c=${i} → send ${requestNames[i]} to rank ${i} → c=${i + 1}`;
  const localPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 160 + Math.floor(rank / 2) * 76, w: 124, h: 68 }
    : { x: 25 + rank * 172, y: 160, w: 150, h: 132 };
  const receivePosition = (rank: number) => phone
    ? { x: 18, y: 370 + rank * 30, w: 264, h: 28 }
    : { x: 25, y: 366 + rank * 42, w: 670, h: 34 };
  const receiveCells = D.unevenRows.flatMap((count, rank) =>
    Array.from({ length: D.unevenMax }, (_, i) => ({
      rank,
      real: i < count,
      label: i < count ? requestAtRank[rank] : 'p',
    })),
  );
  const rrWorkerPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 500 + Math.floor(rank / 2) * 120, w: 124, h: 100 }
    : { x: 390, y: 150 + rank * 82, w: 290, h: 64 };
  const comparePosition = (even: boolean) => phone
    ? { x: 18, y: even ? 200 : 126, w: 264, h: 66 }
    : { x: even ? 370 : 30, y: 140, w: 320, h: 300 };
  const messageWorkerPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 490 + Math.floor(rank / 2) * 130, w: 124, h: 110 }
    : { x: 25 + rank * 172, y: 360, w: 150, h: 120 };
  const failureRequestStates = [
    { en: 'waiting for event_loop', zh: '等待进入 event_loop' },
    { en: 'event_loop → dispatching(req)', zh: 'event_loop → dispatching(req)' },
    { en: 'raise NotImplementedError()', zh: 'raise NotImplementedError()' },
    { en: 'NotImplementedError · 0 deliveries', zh: 'NotImplementedError · 0 次送达' },
    { en: 'raise NotImplementedError()', zh: 'raise NotImplementedError()' },
    { en: 'raise NotImplementedError()', zh: 'raise NotImplementedError()' },
    { en: 'raise NotImplementedError()', zh: 'raise NotImplementedError()' },
  ];
  const closePosition = (panel: 'batch' | 'dispatch') => ({
    batch: { x: 30, y: 130, w: 320, h: 400 },
    dispatch: { x: 370, y: 130, w: 320, h: 400 },
  })[panel];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && repeats(step)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        {#if !phone}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Constructed prefill · A, B and C are requests', '构造 prefill · A、B、C 是请求') : t('Pinned DeepSeek-V2 path · constructed requests A, B and C', '固定 DeepSeek-V2 路径 · 构造请求 A、B、C')}</text>
        <text x={phone ? 18 : 30} y={phone ? 80 : 86} class="small">{t('prefill: 1 prompt position = 1 row = 1 cell', 'prefill：1 个 prompt 位置 = 1 行 = 1 格')}</text>
        <text x={phone ? 18 : 30} y={phone ? 104 : 110} class="small">{t('decode: 1 active request = 1 row', 'decode：1 个活跃请求 = 1 行')}</text>
        <text x={phone ? 18 : 30} y={phone ? 126 : 136} class="tiny">{phone ? t('worker r = rank r = GPU r · H = values per row', 'worker r = rank r = GPU r · H = 每行的数') : t('DP worker r = rank r = GPU r · H = numbers per activation row', 'DP worker r = rank r = GPU r · H = 每个激活行的数')}</text>
        {#if !phone}
          <text x="690" y="136" text-anchor="end" class="tiny"><tspan fill="var(--accent)">■</tspan> real <tspan fill="var(--muted)">■</tspan> p = pad</text>
        {:else}
          <text x="18" y="148" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('real row', '真数据行')} <tspan fill="var(--muted)">■</tspan> p = {t('pad', '补格')}</text>
        {/if}
        {#each D.unevenRows as count, rank}
          {@const p = localPosition(rank)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 10} y={p.y + (phone ? 18 : 24)} class="small strong">{rank < 3 && phase < rank + 1 ? `${requestAtRank[rank]} · ${count}` : `${rank < 3 ? `${requestAtRank[rank]} → ` : phase < 4 ? '' : t('idle → ', '空闲 → ')}${phone ? '' : 'DP '}worker ${rank}`}</text>
          <text x={p.x + 10} y={p.y + (phone ? 35 : 48)} class="tiny" opacity={phase >= 5 ? 0 : 1}>{rank < 3 && phase < rank + 1 ? t('prompt positions', 'prompt 位置') : `rank ${rank} = GPU ${rank}`}</text>
          <text data-real-local-count={rank} x={p.x + 10} y={p.y + (phone ? 35 : 48)} class="tiny" opacity={phase >= 5 ? 1 : 0}>local [{count},H]</text>
          {#if rank < 3 && phase < rank + 1}
            <text x={p.x + 10} y={p.y + (phone ? 52 : 72)} class="tiny">{t('waiting', '等待')}</text>
          {/if}
          <text data-local-count={rank} x={p.x + 10} y={p.y + (phone ? 52 : 72)} class="tiny" opacity={phase >= rank + 1 ? 1 : 0}>{phase >= 5 ? `→ padded [${D.unevenMax},H]` : `local [${count},H]${count === 0 ? t(' · idle', ' · 空闲') : ''}`}</text>
          {#each Array(D.unevenMax) as _, i}
            {@const real = i < count}
            {@const visible = real ? phase >= rank + 1 : phase >= 5}
            <rect data-row-cell={`${rank}-${i}`} x={p.x + 10 + i * (phone ? 17 : 20)} y={p.y + (phone ? 58 : 88)} width={phone ? 15 : 18} height={phone ? 8 : 26} rx="2" fill={real ? 'var(--accent-soft)' : 'var(--panel)'} stroke={real ? 'var(--accent)' : 'var(--line)'} opacity={visible ? 1 : 0} />
            {#if !phone}
              <text x={p.x + 19 + i * 20} y={p.y + 106} class="tiny" text-anchor="middle" opacity={visible ? 1 : 0}>{real ? requestAtRank[rank] : 'p'}</text>
            {/if}
          {/each}
        {/each}
        <text x={phone ? 18 : 30} y={phone ? 328 : 322} class="small" opacity={phase >= 5 ? 1 : 0}>{phone ? t('n_r = rank r\'s real rows · pad to L = max(n_r) = 6', 'n_r = rank r 的真数据行 · 补到 L = max(n_r) = 6') : t('n_r = real rows from rank r · pad each [n_r,H] to L = max(n_r) = 6', 'n_r = rank r 的真数据行数 · 每份 [n_r,H] 补到 L = max(n_r) = 6')}</text>
        <text x={phone ? 18 : 30} y={phone ? 350 : 344} class="small" opacity={phase >= 6 ? 1 : 0}>{phone ? t('all-gather = every GPU gets every local tensor', 'all-gather = 每卡收到所有本地张量') : t('all-gather = every GPU receives every padded local tensor', 'all-gather = 每张 GPU 都收到每份补格后的本地张量')}</text>
        {#each D.unevenRows as _, gpu}
          {@const p = receivePosition(gpu)}
          <g opacity={phase >= 6 ? 1 : 0}>
            <text x={p.x + (phone ? 0 : 5)} y={p.y + (phone ? 10 : 14)} class="tiny strong">GPU {gpu} · {phone ? '' : 'raw '}receive [4L,H] = [24,H]</text>
            {#each receiveCells as cell, i}
              <rect data-receive-cell={`${gpu}-${i}`} x={p.x + (phone ? i * 11 : 275 + i * 16)} y={p.y + (phone ? 14 : 18)} width={phone ? 10 : 15} height={phone ? 12 : 14} fill={cell.real ? 'var(--accent-soft)' : 'var(--panel)'} stroke={cell.real ? 'var(--accent)' : 'var(--line)'} />
              <text x={p.x + (phone ? i * 11 + 5 : 275 + i * 16 + 7.5)} y={p.y + (phone ? 24 : 29)} class="tiny" text-anchor="middle">{cell.label}</text>
            {/each}
          </g>
        {/each}
        <text x={phone ? 18 : 30} y={phone ? 508 : 540} class="small" opacity={phase >= 7 ? 1 : 0}>{phone ? t('concat = join real rows → [8,H]', 'concat = 拼接真数据行 → [8,H]') : t('concat = join only real rows in rank order · [6,H] + [1,H] + [1,H] = [8,H]', 'concat = 按 rank 顺序只拼接真数据行 · [6,H] + [1,H] + [1,H] = [8,H]')}</text>
        <text data-mlp-path x={phone ? 18 : 30} y={phone ? 532 : 568} class="result" opacity={phase >= 8 ? 1 : 0}>{phone ? t('→ TP MLP [8,H] · real rows only', '→ TP MLP [8,H] · 只读真数据行') : t('→ TP MLP [8,H] → local slice = this rank\'s [n_r,H]', '→ TP MLP [8,H] → local slice = 本卡的 [n_r,H]')}</text>
        <text data-padding-total x={phone ? 18 : 30} y={phone ? 556 : 594} class="small" opacity={phase >= 9 ? 1 : 0}>{phone ? t('→ local slice = this rank\'s [n_r,H]', '→ local slice = 本卡的 [n_r,H]') : t('24 − 8 = 16 padding rows per GPU · padding does not enter this MLP', '每卡 24 − 8 = 16 行补格 · 补格不进入这个 MLP')}</text>
        <text data-buffer-elements x={W / 2} y={phone ? 580 : 620} text-anchor="middle" class="result" opacity={phase >= 9 ? 1 : 0}>{t('elements/GPU = 4×max(n_r)×H = 24H · 24÷8=3× slots', '每卡元素 = 4×max(n_r)×H = 24H · 24÷8=3× 槽位')}</text>
        {:else}
        {#if phase <= 5}
          <text x="18" y="52" class="small">{t('prefill: 1 position = 1 row = 1 cell', 'prefill：1 个 prompt 位置 = 1 行 = 1 格')}</text>
          <text x="18" y="74" class="small">{t('decode: 1 active request = 1 row', 'decode：1 个活跃请求 = 1 行')}</text>
          <text x="18" y="96" class="tiny">{t('worker r = rank r = GPU r · H = values per row', 'worker r = rank r = GPU r · H = 每行的数')}</text>
          <text x="18" y="116" class="tiny">A/B/C = 6/1/1 · <tspan fill="var(--accent)">■</tspan> {t('real', '真')} <tspan fill="var(--muted)">■</tspan> p = {t('pad', '补格')}</text>
          {#each D.unevenRows as count, rank}
            {@const y = 126 + rank * 23}
            <rect x="18" {y} width="264" height="20" rx="4" fill={phase > rank && count > 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--line)" />
            <text x="26" y={y + 10} class="tiny strong">{rank < 3 ? `${requestAtRank[rank]} · ${count} ${t('positions', '个 prompt 位置')}` : t('idle · 0', '空闲 · 0')}</text>
            <text data-local-count={rank} x="145" y={y + 10} class="tiny">{phase < rank + 1 ? t('waiting', '等待') : phase < 5 ? `worker ${rank} · [${count},H]` : `[${count},H] → [${D.unevenMax},H]`}</text>
            {#if phase > rank}
              {#each Array(D.unevenMax) as _, i}
                {@const real = i < count}
                <rect data-row-cell={`${rank}-${i}`} x={150 + i * 20} y={y + 12} width="18" height="7" fill={real ? 'var(--accent-soft)' : 'var(--panel)'} stroke={real ? 'var(--accent)' : 'var(--line)'} opacity={real || phase >= 5 ? 1 : 0} />
              {/each}
            {/if}
          {/each}
          <text x="18" y="228" class="small" opacity={phase >= 5 ? 1 : 0}>{t('pad to L = max(6,1,1,0) = 6 rows', '补到 L = max(6,1,1,0) = 6 行')}</text>
        {:else}
          <text x="18" y="56" class="small">{t('n_r = rank r\'s real rows · pad to L = 6', 'n_r = rank r 的真数据行 · 补到 L = 6')}</text>
          <text x="18" y="80" class="tiny">{t('all-gather → GPU 0-3 · raw [4L,H]=[24,H]', 'all-gather → GPU 0-3 · 原始 [4L,H]=[24,H]')}</text>
          {#each receiveCells as cell, i}
            <rect data-receive-cell={`0-${i}`} x={18 + i * 11} y="90" width="10" height="12" fill={cell.real ? 'var(--accent-soft)' : 'var(--panel)'} stroke={cell.real ? 'var(--accent)' : 'var(--line)'} />
            <text x={18 + i * 11 + 5} y="100" class="tiny" text-anchor="middle">{cell.label}</text>
          {/each}
          <text x="18" y="126" class="small" opacity={phase >= 7 ? 1 : 0}>{t('concat real rows → [8,H]', '拼接真数据行 → [8,H]')}</text>
          <text data-mlp-path x="18" y="152" class="result" opacity={phase >= 8 ? 1 : 0}>{t('→ TP MLP [8,H] · real rows only', '→ TP MLP [8,H] · 只读真数据行')}</text>
          <text data-local-slice x="18" y="176" class="small" opacity={phase >= 8 ? 1 : 0}>{t('→ local slice = this rank\'s [n_r,H]', '→ local slice = 本卡的 [n_r,H]')}</text>
          <text data-buffer-elements x="18" y="202" class="tiny" opacity={phase >= 9 ? 1 : 0}>{t('elements/GPU = 4×max(n_r)×H = 24H', '每卡元素 = 4×max(n_r)×H = 24H')}</text>
          <text data-padding-total x="18" y="226" class="tiny" opacity={phase >= 9 ? 1 : 0}>24÷8=3× {t('slots', '槽位')} · 24−8={D.unevenPaddingRows} {t('pad', '行补格')}</text>
        {/if}
        {/if}
      {/if}
      {#if step === 1}
        {#if !phone}
        <text x="30" y="58" class="label">{t('round robin = send to the next rank, then wrap to 0', 'round robin = 发给下一个 rank，再回绕到 0')}</text>
        <text x="30" y="86" class="small">{t('A, B and C bring 6, 1 and 1 prompt positions', 'A、B、C 分别带来 6、1、1 个 prompt 位置')}</text>
        <text x="30" y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('assigned by arrival order only · prompt size does not choose rank', '只按请求到达序号分配 · prompt 大小不参与选 rank')}</text>
        <text data-rr-counter x="690" y="114" text-anchor="end" class="tiny strong">c = {rrCounter(phase)}</text>
        {#each D.requestRows as count, i}
          {@const y = 150 + i * 100}
          <rect x="35" {y} width="310" height="76" rx="10" fill={phase > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase > i ? 'var(--accent)' : 'var(--line)'} />
          <text x="52" y={y + 27} class="small strong">{requestNames[i]} · {count} {count === 1 ? t('row', '行') : t('rows', '行')}</text>
          <text data-rr-request={i} x="52" y={y + 55} class="tiny">{phase > i ? rrTransition(i) : t('waiting', '等待')}</text>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0}>
          <rect x="35" y="450" width="310" height="76" rx="10" fill={phase >= 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} />
          <text x="52" y="477" class="small strong">D · 2 {t('prompt positions', 'prompt 位置')}</text>
          <text data-rr-request="3" x="52" y="505" class="tiny">{phase >= 5 ? 'c=3 → send D to rank 3 → c=0' : t('waiting · c=3', '等待 · c=3')}</text>
        </g>
        {#each D.unevenRows as count, rank}
          {@const p = rrWorkerPosition(rank)}
          {@const assigned = rank < 3 ? phase > rank : phase >= 5}
          {@const workerRows = rank === 3 && phase >= 5 ? 2 : count}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="10" fill={assigned ? 'var(--accent-soft)' : 'var(--bg)'} stroke={assigned ? 'var(--accent)' : 'var(--line)'} />
          <text x={p.x + 12} y={p.y + 26} class="small strong">rank {rank}</text>
          <text data-rr-worker={rank} x={p.x + 12} y={p.y + 45} class="tiny">{assigned ? `${workerRows} ${workerRows === 1 ? t('row', '行') : t('rows', '行')}${workerRows === 0 ? t(' · idle', ' · 空闲') : ''}` : rank === 3 && phase >= 4 ? t('D waiting · 0 rows', 'D 等待 · 0 行') : rank === 3 ? t('no fourth request yet', '还没有第四个请求') : t('no assignment yet', '尚未分配')}</text>
        {/each}
        <text x={W / 2} y="560" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('before D', 'D 之前')} · local [n_r,H] · {t('rows', '行数')} = [6,1,1,0]</text>
        <text x={W / 2} y="600" text-anchor="middle" class="tiny" opacity={phase >= 4 ? 1 : 0}>{t('before D', 'D 之前')} · {t('pad to 6', '补到 6 行')} → all-gather [24,H] / GPU → {t('concat real', '拼接真数据')} [8,H] → {t('shared TP work', '共享 TP 计算')}</text>
        {:else}
        <text x="18" y="56" class="label">{t('round robin = send, advance, then wrap to 0', 'round robin = 发送、前进，再回绕到 0')}</text>
        <text x="18" y="80" class="small">{t('arrival order only · prompt size ignored', '只看到达序号 · prompt 大小不参与选 rank')}</text>
        <text data-rr-counter x="282" y="102" text-anchor="end" class="tiny strong">c = {rrCounter(phase)}</text>
        <text x="18" y="102" class="tiny" opacity={phase >= 4 ? 1 : 0}>{t('before D', 'D 之前')} · {t('local rows', '本地行数')} = [6,1,1,0]</text>
        {#each D.unevenRows as count, rank}
          {@const y = 110 + rank * 32}
          {@const assigned = rank < 3 ? phase > rank : phase >= 5}
          <rect x="18" {y} width="264" height="26" rx="5" fill={assigned && (rank < 3 || phase >= 5) ? 'var(--accent-soft)' : 'var(--bg)'} stroke={assigned ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y={y + 17} class="tiny strong">{rank < 3 ? `${requestAtRank[rank]} · ${count} ${count === 1 ? t('row', '行') : t('rows', '行')}` : phase >= 4 ? `D · 2 ${t('prompt positions', 'prompt 位置')}` : t('no fourth request', '没有第四个请求')}</text>
          <text data-rr-worker={rank} x="154" y={y + 17} class="tiny">{rank < 3 && phase > rank ? `c${rank}→send ${requestAtRank[rank]}→${rank}→c${rank + 1}` : rank === 3 && phase >= 5 ? 'c3→send D→3→c0' : rank === 3 && phase >= 4 ? t('D waiting · c3', 'D 等待 · c3') : t('waiting', '等待')}</text>
        {/each}
        <text x="18" y="244" class="tiny" opacity={phase >= 4 ? 1 : 0}>{t('local [n_r,H] → pad 6 → all-gather [24,H]/GPU', '本地 [n_r,H] → 补 6 行 → all-gather [24,H]/GPU')}</text>
        <text x="18" y="266" class="tiny" opacity={phase >= 4 ? 1 : 0}>{t('concat [8,H] → shared TP work · 16 pad', '拼接 [8,H] → 共享 TP 计算 · 16 行补格')}</text>
        {/if}
      {/if}
      {#if step === 2}
        {#if phone}
          <text x="18" y="46" class="label">{t('Two different batches', '两批不同请求')}</text>
          <text x="18" y="68" class="small strong">{t('NOT A REBALANCING OF A/B/C', '不是把 A/B/C 重新均衡')}</text>
          <text x="18" y="90" class="tiny">{t('E/F/G/H = new requests · 8 rows per batch', 'E/F/G/H = 新请求 · 两批各 8 行')}</text>
          <text x="18" y="112" class="tiny">{t('pad to max · 24-row scale', '补到最大值 · 24 行刻度')} · <tspan fill="var(--accent)">■</tspan> {t('real', '真')} <tspan fill="var(--muted)">■</tspan> {t('pad', '补')}</text>
        {:else}
          <text x="30" y="58" class="label">{t('Two different batches · NOT A REBALANCING OF A/B/C', '两批不同请求 · 不是把 A/B/C 重新均衡')}</text>
          <text x="30" y="86" class="small">{t('E/F/G/H are new requests · 8 rows per batch · same 24-row scale', 'E/F/G/H 是新请求 · 两批各 8 行 · 共用 24 行刻度')}</text>
          <text x="30" y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('real rows', '真数据行')} <tspan fill="var(--muted)">■</tspan> {t('padding', '补格')}</text>
        {/if}
        {#each [false, true] as even}
          {@const p = comparePosition(even)}
          {@const rows = even ? D.evenRows : D.unevenRows}
          {@const maxRows = even ? D.evenMax : D.unevenMax}
          {@const bufferRows = even ? D.evenBufferRows : D.unevenBufferRows}
          {@const padRows = even ? D.evenPaddingRows : D.unevenPaddingRows}
          {@const visible = phase >= (even ? 2 : 1)}
          {@const barMax = phone ? 100 : 260}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          {#if phone}
            <text x={p.x + 10} y={p.y + 16} class="small strong">{even ? '2 · E/F/G/H' : '1 · A/B/C'}</text>
            <text x={p.x + 10} y={p.y + 36} class="tiny">[{rows.join(',')}] · max={maxRows}</text>
            <rect data-compare-track={even ? 'even' : 'uneven'} x={p.x + 145} y={p.y + 12} width={barMax * bufferRows / D.unevenBufferRows} height="12" rx="3" fill="var(--panel)" stroke="var(--line)" />
            <g opacity={visible ? 1 : 0} class="reveal">
              <rect data-compare-valid={even ? 'even' : 'uneven'} x={p.x + 145} y={p.y + 12} width={barMax * D.validRows / D.unevenBufferRows} height="12" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
              {#if padRows > 0}
                <rect data-compare-padding={even ? 'even' : 'uneven'} x={p.x + 145 + barMax * D.validRows / D.unevenBufferRows} y={p.y + 12} width={barMax * padRows / D.unevenBufferRows} height="12" fill="var(--panel)" stroke="var(--muted)" />
              {/if}
              <text x={p.x + 145} y={p.y + 36} class="tiny strong">{bufferRows} {t('rows/GPU', '行/每卡')}</text>
              <text data-compare-label={even ? 'even' : 'uneven'} x={p.x + 145} y={p.y + 54} class="tiny">{t(`8 real + ${padRows} pad`, `8 行真 + ${padRows} 行补`)}</text>
              <text data-batch-requests={even ? 'even' : 'uneven'} x={p.x + 10} y={p.y + 56} class="tiny">{even ? 'E→0 F→1 G→2 H→3' : 'A→0 B→1 C→2'}</text>
            </g>
          {:else}
            <text x={p.x + 20} y={p.y + 28} class="small strong">{even ? t('BATCH 2 · E/F/G/H', '第 2 批 · E/F/G/H') : t('BATCH 1 · A/B/C', '第 1 批 · A/B/C')}</text>
            <text x={p.x + 20} y={p.y + 56} class="tiny">local = [{rows.join(',')}] · max = {maxRows}</text>
            <text x={p.x + 20} y={p.y + 84} class="tiny">{t('each local tensor pads to max', '每份本地张量补到最大值')}</text>
            <rect data-compare-track={even ? 'even' : 'uneven'} x={p.x + 20} y={p.y + 120} width={barMax * bufferRows / D.unevenBufferRows} height="34" rx="6" fill="var(--panel)" stroke="var(--line)" />
            <g opacity={visible ? 1 : 0} class="reveal">
              <rect data-compare-valid={even ? 'even' : 'uneven'} x={p.x + 20} y={p.y + 120} width={barMax * D.validRows / D.unevenBufferRows} height="34" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              {#if padRows > 0}
                <rect data-compare-padding={even ? 'even' : 'uneven'} x={p.x + 20 + barMax * D.validRows / D.unevenBufferRows} y={p.y + 120} width={barMax * padRows / D.unevenBufferRows} height="34" fill="var(--panel)" stroke="var(--muted)" />
              {/if}
              <text x={p.x + 20} y={p.y + 184} class="result">{bufferRows} {t('rows per GPU', '行 / 每卡')}</text>
              <text data-compare-label={even ? 'even' : 'uneven'} x={p.x + 20} y={p.y + 216} class="tiny">8 real + {padRows} pad</text>
              <text data-batch-requests={even ? 'even' : 'uneven'} x={p.x + 20} y={p.y + 244} class="tiny">{even ? 'E→0 · F→1 · G→2 · H→3' : t('A→0 · B→1 · C→2 · no split', 'A→0 · B→1 · C→2 · 不拆分')}</text>
            </g>
          {/if}
        {/each}
        <text x={W / 2} y={phone ? 286 : 490} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>24 − 8 = 16 {t('fewer buffered rows per GPU', '每卡少缓冲的行数')}</text>
      {/if}
      {#if step === 3}
        {#if phone}
          <text x="18" y="46" class="tiny">{t('message class = the message\'s Python type', 'message class = 消息的 Python 类型')}</text>
          <text x="18" y="62" class="tiny classname">TokenizedGenerateReqInput = D</text>
          <text x="18" y="76" class="tiny classname">TokenizedEmbeddingReqInput</text>
          <text x="18" y="92" class="tiny">{t('both → dispatching → one rank', '两个类 → dispatching → 一个 rank')}</text>
          <text x="18" y="108" class="tiny">{t('other class → every worker', '其他类 → 每个 worker')}</text>
          <text x="18" y="124" class="tiny"><tspan fill="var(--accent)">■</tspan> D: tokenized · <tspan fill="var(--gen)">■</tspan> CTRL: other</text>
          <text data-message-counter x="282" y="124" text-anchor="end" class="tiny strong">counter = {phase >= 1 ? 0 : 3}</text>
          <rect x="18" y="132" width="264" height="42" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="146" class="tiny strong">{t('D · Step 2 · 2 prompt positions', 'D · 第 2 步 · 2 个 prompt 位置')}</text>
          <text data-request-destination x="28" y="164" class="tiny strong">{phase >= 1 ? 'round_robin_scheduler → rank 3 · c=3→0' : t('waiting for dispatching', '等待 dispatching')}</text>
          <rect x="18" y="180" width="264" height="54" rx="8" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="28" y="194" class="tiny strong">CTRL · {t('other class · outside both', '其他类 · 不属于这两个类')}</text>
          <text data-control-destination x="28" y="210" class="tiny strong">{phase >= 2 ? t('for each worker → ranks 0,1,2,3', '遍历 worker → rank 0,1,2,3') : t('waiting for its class branch', '等待进入对应类分支')}</text>
          <text data-control-counter-reason x="28" y="226" class="tiny">{phase >= 2 ? 'no round_robin_scheduler → counter stays 0' : 'no round_robin_scheduler in this branch'}</text>
        {:else}
          <text x="30" y="58" class="label">{t('message class = the message\'s Python type', 'message class = 消息的 Python 类型')}</text>
          <text x="30" y="86" class="small">TokenizedGenerateReqInput | TokenizedEmbeddingReqInput → dispatching → one rank</text>
          <text x="30" y="114" class="tiny">{t('other class → for each worker · no round_robin_scheduler call', '其他类 → 遍历每个 worker · 不调用 round_robin_scheduler')}</text>
          <text x="30" y="136" class="tiny"><tspan fill="var(--accent)">■</tspan> D = tokenized example · <tspan fill="var(--gen)">■</tspan> CTRL = other class</text>
          <text data-message-counter x="690" y="136" text-anchor="end" class="tiny strong">counter = {phase >= 1 ? 0 : 3}</text>
          <rect x="40" y="160" width="300" height="140" rx="11" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="58" y="188" class="small strong">D · TokenizedGenerateReqInput</text>
          <text x="58" y="216" class="tiny">{t('same D as Step 2 · 2 prompt positions', '第 2 步的同一个 D · 2 个 prompt 位置')}</text>
          <text data-request-destination x="58" y="242" class="tiny strong">{phase >= 1 ? t('dispatching → rank 3 only', 'dispatching → 只到 rank 3') : t('waiting for dispatching', '等待 dispatching')}</text>
          <text data-request-counter-reason x="58" y="268" class="tiny">{phase >= 1 ? 'round_robin_scheduler → c=3→0' : 'round_robin_scheduler selected'}</text>
          <rect x="380" y="160" width="300" height="140" rx="11" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="398" y="188" class="small strong">CTRL · {t('other message class', '其他消息类')}</text>
          <text x="398" y="216" class="tiny">{t('outside both tokenized classes', '不属于两个 tokenized 类')}</text>
          <text data-control-destination x="398" y="242" class="tiny strong">{phase >= 2 ? t('for each worker → ranks 0,1,2,3', '遍历 worker → rank 0,1,2,3') : t('waiting for its class branch', '等待进入对应类分支')}</text>
          <text data-control-counter-reason x="398" y="268" class="tiny">{phase >= 2 ? 'no round_robin_scheduler → c=0' : 'no round_robin_scheduler in this branch'}</text>
        {/if}
        {#each D.unevenRows as count, rank}
          {@const p = messageWorkerPosition(rank)}
          {@const newCount = count + (rank === 3 && phase >= 1 ? 2 : 0)}
          {#if phone}
            {@const x = rank % 2 === 0 ? 18 : 150}
            {@const y = 248 + Math.floor(rank / 2) * 16}
            <text data-message-worker={rank} {x} {y} class="tiny strong">r{rank} · {newCount}</text>
            {#if phase >= 1 && rank === 3}<text x={x + 52} {y} class="tiny" fill="var(--accent)">D ✓</text>{/if}
            {#if phase >= 2}<text x={x + (rank === 3 ? 82 : 52)} {y} class="tiny" fill="var(--gen)">CTRL ✓</text>{/if}
          {:else}
            <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--gen)' : phase >= 1 && rank === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x={p.x + 12} y={p.y + 26} class="small strong">rank {rank}</text>
            <text data-message-worker={rank} x={p.x + 12} y={p.y + 52} class="tiny">{newCount} {newCount === 1 ? t('row', '行') : t('rows', '行')}</text>
            {#if phase >= 1 && rank === 3}<text x={p.x + 12} y={p.y + 78} class="tiny" fill="var(--accent)">D ✓</text>{/if}
            {#if phase >= 2}<text x={p.x + 12} y={p.y + 102} class="tiny" fill="var(--gen)">CTRL ✓</text>{/if}
          {/if}
        {/each}
        {#if phone}
          <text x={W / 2} y="283" text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>{t('1 rank / 4 workers · CTRL: c=0', '1 个 rank / 4 个 worker · CTRL：c=0')}</text>
        {:else}
          <text x={W / 2} y="526" text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>{t('tokenized → 1 rank · other class → every worker', 'tokenized → 1 个 rank · 其他类 → 每个 worker')}</text>
          <text x={W / 2} y="552" text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>{t('CTRL: counter stays 0', 'CTRL：counter 保持 0')}</text>
        {/if}
      {/if}
      {#if step === 4}
        {#if phone}
          <rect x="18" y="42" width="264" height="114" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="56" class="tiny strong">{t('1 · REQUEST FAILURE', '1 · 请求失败')}</text>
          <text data-failure-config x="28" y="72" class="tiny">SHORTEST_QUEUE → dispatching</text>
          <text x="28" y="86" class="tiny">= shortest_queue_scheduler</text>
          {#if phase >= 1}
            <text data-failure-request x="28" y="102" class="tiny strong">TokenizedGenerateReqInput</text>
            <text data-failure-status x="28" y="118" class="tiny" fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'}>{phase === 1 ? t('event_loop → dispatching(req)', 'event_loop → dispatching(req)') : 'raise NotImplementedError()'}</text>
          {/if}
          {#if phase >= 3}
            <text data-failure-deliveries x="28" y="134" class="tiny strong">{t('this dispatch · 0 deliveries', '这次 dispatch · 0 次送达')}</text>
            <text x="28" y="150" class="tiny">r0=0 · r1=0 · r2=0 · r3=0 · {t('no queue choice', '没有队长选择')}</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="178" class="tiny strong">{t('2 · OUTER RUNNER', '2 · 外层 runner')}</text>
            <text x="28" y="192" class="tiny">{t('process = a running program', 'process = 正在运行的程序')}</text>
            <text data-controller-parent x="28" y="206" class="tiny">launch_engine = {t("DP controller's actual parent", 'DP controller 的实际 parent')}</text>
            <text data-worker-parent x="28" y="220" class="tiny">DP controller = {t("scheduler workers' parent", 'scheduler worker 的 parent')}</text>
            <text x="28" y="234" class="tiny">↓ {t('launches', '启动')} run_scheduler_process</text>
            <text x="28" y="248" class="tiny">run_data_parallel_controller_process</text>
            <text data-controller-catch x="28" y="262" class="tiny">except Exception{#if phase >= 5} → logger.error(msg){/if}</text>
            {#if phase >= 6}<text data-controller-kill x="28" y="276" class="tiny" fill="var(--eos)">kill_parent_process()</text>{/if}
          {/if}
        {:else}
          <rect x="30" y="100" width="350" height="480" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="128" class="small strong">{t('1 · REQUEST FAILURE', '1 · 请求失败')}</text>
          <rect x="48" y="150" width="314" height="90" rx="9" fill="var(--panel)" stroke="var(--line)" />
          <text data-failure-config x="64" y="176" class="tiny">LoadBalanceMethod.SHORTEST_QUEUE</text>
          <text x="64" y="202" class="tiny">dispatching = shortest_queue_scheduler</text>
          <text x="64" y="224" class="tiny">{t('lookup selects a function; it does not implement it', '查找只选择函数，并不实现函数')}</text>
          {#if phase >= 1}
            <rect x="48" y="260" width="314" height="110" rx="9" fill={phase >= 2 ? 'var(--eos-soft)' : 'var(--panel)'} stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
            <text data-failure-request x="64" y="286" class="tiny strong">TokenizedGenerateReqInput</text>
            <text x="64" y="310" class="tiny">{t('first tokenized request', '首个 tokenized 请求')}</text>
            <text data-failure-status x="64" y="342" class="tiny strong" fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'}>{t(failureRequestStates[phase].en, failureRequestStates[phase].zh)}</text>
          {/if}
          {#if phase >= 2}
            <rect x="48" y="390" width="314" height="64" rx="9" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="64" y="416" class="tiny">shortest_queue_scheduler(req)</text>
            <text x="64" y="438" class="tiny strong">raise NotImplementedError()</text>
          {/if}
          {#if phase >= 3}
            <rect x="48" y="474" width="314" height="86" rx="9" fill="var(--panel)" stroke="var(--line)" />
            <text data-failure-deliveries x="64" y="500" class="tiny strong">{t('deliveries from this dispatch = 0', '这次 dispatch 的送达数 = 0')}</text>
            <text x="64" y="524" class="tiny">r0=0 · r1=0 · r2=0 · r3=0</text>
            <text x="64" y="546" class="tiny">{t('no queue-length comparison or worker send', '没有队长比较，也没有发送给 worker')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="400" y="100" width="300" height="480" rx="11" fill="var(--bg)" stroke="var(--eos)" />
            <text x="418" y="128" class="small strong">{t('2 · OUTER RUNNER', '2 · 外层 runner')}</text>
            <text x="418" y="152" class="tiny">{t('process = a running program', 'process = 正在运行的程序')}</text>
            <rect x="418" y="170" width="264" height="58" rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text x="434" y="194" class="tiny strong">launch_engine process</text>
            <text data-controller-parent x="434" y="216" class="tiny">{t("= DP controller's actual parent", '= DP controller 的实际 parent')}</text>
            <text x="550" y="244" text-anchor="middle" class="tiny">↓ {t('launches', '启动')}</text>
            <rect x="418" y="250" width="264" height="160" rx="8" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="434" y="274" class="tiny strong">DP controller process</text>
            <text data-worker-parent x="434" y="296" class="tiny">{t("= scheduler workers' parent", '= scheduler worker 的 parent')}</text>
            <text x="434" y="322" class="tiny">run_data_parallel_controller_process</text>
            <text data-controller-catch x="434" y="350" class="tiny">except Exception</text>
            {#if phase >= 5}<text data-controller-log x="434" y="376" class="tiny">logger.error(msg)</text>{/if}
            {#if phase >= 6}<text data-controller-kill x="434" y="400" class="tiny strong" fill="var(--eos)">kill_parent_process()</text>{/if}
            <text x="550" y="436" text-anchor="middle" class="tiny">↓ {t('launches', '启动')}</text>
            <rect x="418" y="450" width="264" height="68" rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text x="434" y="476" class="tiny strong">scheduler workers</text>
            <text x="434" y="500" class="tiny">run_scheduler_process</text>
          {/if}
        {/if}
      {/if}
      {#if step === 5}
        {@const batch = closePosition('batch')}
        {@const dispatch = closePosition('dispatch')}
        {#if !phone}<text x="30" y="58" class="label">{t('Pinned DeepSeek-V2 path · tokenized-request dispatch', '固定 DeepSeek-V2 路径 · tokenized 请求分配')}</text>{/if}
        {#if !phone}<text x="30" y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('real rows or delivered request', '真数据或已送达请求')} <tspan fill="var(--eos)">■</tspan> {t('error', '错误')}</text>{/if}

        {#if phone}
          <text data-buffer-row-rule x="18" y="50" class="tiny strong">buffer rows/GPU = {D.worldSize}×max(local rows)</text>
          <text x="18" y="70" class="tiny">A/B/C · [{D.unevenRows.join(',')}]</text>
          <rect x="18" y="80" width="120" height="12" rx="3" fill="var(--panel)" stroke="var(--line)" />
          <rect data-close-uneven-valid x="18" y="80" width="40" height="12" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          <rect data-close-uneven-pad x="58" y="80" width="80" height="12" fill="var(--panel)" stroke="var(--muted)" />
          <text x="18" y="104" class="tiny strong">{D.worldSize}×{D.unevenMax}={D.unevenBufferRows} · {D.unevenPaddingRows} {t('pad', '行补格')}</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <text x="160" y="70" class="tiny">E/F/G/H · [{D.evenRows.join(',')}]</text>
            <rect data-close-even-track x="160" y="80" width="40" height="12" rx="3" fill="var(--panel)" stroke="var(--line)" />
            <rect data-close-even-valid x="160" y="80" width="40" height="12" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="160" y="104" class="tiny strong">{D.worldSize}×{D.evenMax}={D.evenBufferRows} · {D.evenPaddingRows} {t('pad', '行补格')}</text>
            <text x="18" y="126" class="tiny">{t('E/F/G/H = independent input shape', 'E/F/G/H = 独立输入形状对照')}</text>
            <text data-independent-input x="18" y="142" class="tiny strong">{t('not a scheduler result', '不是调度结果')}</text>
            <text data-mlp-path x="18" y="158" class="tiny">{t('raw[24,H] → concat real[8,H] → MLP[8,H]', '原始[24,H] → 拼接真数据[8,H] → MLP[8,H]')}</text>
            <text data-local-slice x="18" y="174" class="tiny">{t('→ local slice[n_r,H] · padding stays out', '→ local slice[n_r,H] · 补格不进入')}</text>
            <text data-buffer-elements data-slot-amplification x="18" y="190" class="tiny">{t(`elements/GPU = ${D.worldSize}×max(n_r)×H = ${D.unevenBufferRows}H = 3×${D.validRows}H`, `每卡元素 = ${D.worldSize}×max(n_r)×H = ${D.unevenBufferRows}H = 3×${D.validRows}H`)}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <text data-round-robin-result x="18" y="206" class="tiny strong" fill="var(--accent)">ROUND_ROBIN</text>
            <text x="18" y="222" class="tiny">A → rank 0 ✓</text>
            <text x="18" y="238" class="tiny">{t('no load inspection', '不检查负载')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <text x="160" y="206" class="tiny strong" fill="var(--eos)">SHORTEST_QUEUE</text>
            <text data-close-shortest x="160" y="222" class="tiny" fill="var(--eos)">NotImplementedError</text>
            <text x="160" y="238" class="tiny">0 {t('delivered', '次送达')}</text>
          </g>
        {:else}
        <rect x={batch.x} y={batch.y} width={batch.w} height={batch.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x={batch.x + 18} y={batch.y + 28} class="small strong">{t('INPUT SHAPES → BUFFER ROWS', '输入形状 → 缓冲行数')}</text>
        <text x={batch.x + 18} y={batch.y + 64} class="tiny">A/B/C · local [{D.unevenRows.join(',')}]</text>
        <rect x={batch.x + 18} y={batch.y + 82} width={batch.w - 36} height="28" rx="5" fill="var(--panel)" stroke="var(--line)" />
        <rect data-close-uneven-valid x={batch.x + 18} y={batch.y + 82} width={(batch.w - 36) * D.validRows / D.unevenBufferRows} height="28" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
        <rect data-close-uneven-pad x={batch.x + 18 + (batch.w - 36) * D.validRows / D.unevenBufferRows} y={batch.y + 82} width={(batch.w - 36) * D.unevenPaddingRows / D.unevenBufferRows} height="28" fill="var(--panel)" stroke="var(--muted)" />
        <text x={batch.x + 18} y={batch.y + 140} class="result">{D.unevenBufferRows} rows · {D.unevenPaddingRows} pad</text>
        <text x={batch.x + 18} y={batch.y + 168} class="tiny">A/B/C: {D.worldSize}×{D.unevenMax}={D.unevenBufferRows}</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={batch.x + 18} y={batch.y + 208} class="tiny strong">{t('E/F/G/H = independent input shape', 'E/F/G/H = 独立输入形状对照')}</text>
          <text data-independent-input x={batch.x + 18} y={batch.y + 230} class="tiny">{t('not a scheduler result · no request migration', '不是调度结果 · 没有请求迁移')}</text>
          <text x={batch.x + 18} y={batch.y + 252} class="tiny">local [{D.evenRows.join(',')}]</text>
          <rect data-close-even-track x={batch.x + 18} y={batch.y + 270} width={(batch.w - 36) * D.evenBufferRows / D.unevenBufferRows} height="28" rx="5" fill="var(--panel)" stroke="var(--line)" />
          <rect data-close-even-valid x={batch.x + 18} y={batch.y + 270} width={(batch.w - 36) * D.validRows / D.unevenBufferRows} height="28" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={batch.x + 18} y={batch.y + 328} class="result">{D.evenBufferRows} rows · {D.evenPaddingRows} pad</text>
          <text x={batch.x + 18} y={batch.y + 356} class="tiny">E/F/G/H: {D.worldSize}×{D.evenMax}={D.evenBufferRows}</text>
        </g>
        <text data-buffer-row-rule x={batch.x + 18} y={batch.y + 384} class="tiny strong">buffer rows/GPU = {D.worldSize}×max(local rows)</text>

        <rect x={dispatch.x} y={dispatch.y} width={dispatch.w} height={dispatch.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x={dispatch.x + 18} y={dispatch.y + 28} class="small strong">{t('2 PINNED TOKENIZED OPTIONS', '两个固定 tokenized 选项')}</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={dispatch.x + 18} y={dispatch.y + 64} class="tiny strong">ROUND_ROBIN</text>
          <text x={dispatch.x + 18} y={dispatch.y + 98} class="tiny">A → rank 0 · {t('delivered', '已送达')} ✓</text>
          <text data-round-robin-result x={dispatch.x + 18} y={dispatch.y + 128} class="tiny strong" fill="var(--accent)">{t('only option that delivers', '唯一能送达的选项')}</text>
          <text x={dispatch.x + 18} y={dispatch.y + 156} class="tiny">{t('counter chooses rank · no load inspection', 'counter 选择 rank · 不检查负载')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={dispatch.x + 18} y={dispatch.y + 226} class="tiny strong">SHORTEST_QUEUE</text>
          <text data-close-shortest x={dispatch.x + 18} y={dispatch.y + 260} class="tiny" fill="var(--eos)">NotImplementedError</text>
          <text x={dispatch.x + 18} y={dispatch.y + 290} class="tiny">0 {t('delivered · raises before any send', '次送达 · 发送前抛错')}</text>
          <text x={dispatch.x + 18} y={dispatch.y + 370} class="tiny strong">2 options · 1 delivers · 1 raises</text>
        </g>
          <text data-mlp-path x={W / 2} y="556" text-anchor="middle" class="small" opacity={phase >= 1 ? 1 : 0}>{t('raw [24,H] → concat only real [8,H] → MLP [8,H] → local slice [n_r,H]', '原始 [24,H] → 只拼接真数据 [8,H] → MLP [8,H] → local slice [n_r,H]')}</text>
          <text data-buffer-elements x={W / 2} y="586" text-anchor="middle" class="result" opacity={phase >= 1 ? 1 : 0}>{t(`elements/GPU = ${D.worldSize}×max(n_r)×H = ${D.unevenBufferRows}H · ${D.unevenBufferRows}÷${D.validRows}=3× slots`, `每卡元素 = ${D.worldSize}×max(n_r)×H = ${D.unevenBufferRows}H · ${D.unevenBufferRows}÷${D.validRows}=3× 槽位`)}</text>
          <text x={W / 2} y="620" text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>{t('ROUND_ROBIN delivers · SHORTEST_QUEUE raises · speed unmeasured', 'ROUND_ROBIN 能送达 · SHORTEST_QUEUE 抛错 · 速度未测')}</text>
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
  .result { font-family: var(--mono); font-size: 17px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: none; }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step="0"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="1"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="2"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="3"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="4"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="5"] :is(.tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .classname { font-size: 10px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
