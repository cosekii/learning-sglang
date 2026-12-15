<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DIFFUSION_COUNTS as C, DIFFUSION_EXAMPLE as D, DIFFUSION_FORWARD_VALUES as F, DIFFUSION_UNMASK_ORDER as U } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `One block needs five forwards, not one. Each selection pass fills one mask before output.`,
    captionZh: `一个块需要五次前向，不是一次。每次选择填一个掩码，然后才输出。`,
    title: 'One block needs five forwards', titleZh: '一个块需要五次前向',
    mobileTitle: '5 forwards, 4 jobs', mobileTitleZh: '五次前向，四道工序',
    foot: 'Constructed r0 · chapter map · each job is expanded on Steps 2–8.',
    footZh: '构造请求 r0 · 本章地图 · 第 2–8 步逐道工序展开。',
    mobileFoot: 'Constructed r0 · chapter map.', mobileFootZh: '构造请求 r0 · 本章地图。',
    phaseCount: 9, desktopH: 650, phoneH: 231,
  }, {
    caption: `The request keeps p0, p1 and four masks. This forward receives only the masks, using block-local positions 0–3.`,
    captionZh: `请求记录保留 p0、p1 和 4 个掩码。这次前向只接收掩码，块内位置是 0–3。`,
    title: 'Append one masked block', titleZh: '接上一个掩码块',
    mobileTitle: 'Append 4 masks', mobileTitleZh: '接上 4 个掩码',
    foot: 'Constructed block_size = 4 · cached-prefix example · uncached first-chunk splitting not expanded.',
    footZh: '构造 block_size = 4 · 已缓存前缀例 · 未展开首次未缓存分块。',
    mobileFoot: '', mobileFootZh: '',
    phaseCount: 9, desktopH: 650, phoneH: 266,
  }, {
    caption: `Each forward recomputes only the current block. Cached prompt KV is reread, not reinjected as token IDs.`,
    captionZh: `每次前向只重算当前块。缓存 prompt KV 会重新读取，prompt ID 不会重新拼进输入。`,
    title: 'Recompute the block, reread cached KV', titleZh: '重算当前块，重读缓存 KV',
    mobileTitle: 'Block + cached KV', mobileTitleZh: '重算块 + 重读 KV',
    foot: 'Pinned LowConfidence · schedule scope in the deep dive.',
    footZh: '固定 LowConfidence · 版本范围见深入讲解。',
    mobileFoot: 'Schedule scope: deep dive.', mobileFootZh: '版本范围见深入讲解。',
    phaseCount: 12, desktopH: 720, phoneH: 264,
  }, {
    caption: `Each pass selects one mask, then reveals its candidate. ${C.selectionPasses} selection passes plus a final pass make ${C.forwards} forwards.`,
    captionZh: `每次先选一个掩码，再揭开它的候选。${C.selectionPasses} 次选择加 ${C.finalPasses} 次完成前向，共 ${C.forwards} 次。`,
    title: 'A block is not a one-pass shortcut', titleZh: '一个块不是一次前向就能算完',
    mobileTitle: '4 + 1 forwards', mobileTitleZh: '4 + 1 次前向',
    foot: 'LowConfidence · fresh r0 block · call count, not time.',
    footZh: 'LowConfidence · r0 的四掩码新块 · 调用数，不是耗时。',
    mobileFoot: 'Fresh r0 block · call count, not time.', mobileFootZh: 'r0 的四掩码新块 · 调用数，不是耗时。',
    phaseCount: 11, desktopH: 650, phoneH: 264,
  }, {
    caption: `One forward gives every masked position a candidate and its probability. These four rows are constructed.`,
    captionZh: `一次前向给每个掩码位置一个候选 token 和概率。这四行是构造值。`,
    title: 'A candidate and confidence for every mask', titleZh: '每个掩码都有候选和置信度',
    mobileTitle: 'Candidate + confidence', mobileTitleZh: '候选 + 置信度',
    foot: 'Constructed candidates and probabilities · no model run.',
    footZh: '构造的候选 token 与概率 · 没有运行模型。',
    mobileFoot: '', mobileFootZh: '',
    phaseCount: 5, desktopH: 700, phoneH: 264,
  }, {
    caption: `Each pass selects one mask, then writes its candidate. Revealed positions leave the next choice; the next forward recomputes the rest.`,
    captionZh: `每次先选一个掩码，再写入它的候选。已揭开的位置退出后续选择，下一次前向重算其余位置。`,
    title: 'Unmask one, then recompute', titleZh: '揭开一个，再重算',
    mobileTitle: 'One winner per pass', mobileTitleZh: '每次只选一个',
    foot: 'Constructed per-pass winners · selected and revealed are separate states.',
    footZh: '构造的逐次胜出者 · 已选与已揭开是两个不同状态。',
    mobileFoot: '', mobileFootZh: '',
    phaseCount: 13, desktopH: 720, phoneH: 264,
  }, {
    caption: `Every attention layer reuses the same four KV slots. New values replace the old ones.`,
    captionZh: `每层 attention 都复用同样四个 KV 槽。新值覆盖旧值。`,
    title: 'Rewrite the same KV slots', titleZh: '重写同一组 KV 槽',
    mobileTitle: 'Same 4 KV slots', mobileTitleZh: '同样 4 个 KV 槽',
    foot: 'CUDA + bf16 KV · fused RoPE writes; other paths not expanded.',
    footZh: 'CUDA + bf16 KV · fused RoPE 写入；其他路径不展开。',
    mobileFoot: 'CUDA + bf16 KV · fused RoPE.', mobileFootZh: 'CUDA + bf16 KV · fused RoPE。',
    phaseCount: 6, desktopH: 720, phoneH: 264,
  }, {
    caption: `The final forward returns all four current-input IDs from start = 0. EOS stops the commit after two tokens.`,
    captionZh: `最终前向从 start = 0 返回当前输入的四个 ID。EOS 让提交在两个 token 后停止。`,
    title: 'Commit the block until EOS', titleZh: '提交整个块，直到 EOS',
    mobileTitle: 'Commit until EOS', mobileTitleZh: '提交到 EOS',
    foot: 'One request · max_new_tokens = 4 · EOS at block position 1 · ignore_eos is false.',
    footZh: '单请求例 · max_new_tokens = 4 · EOS 位于块位置 1 · ignore_eos 为 false。',
    mobileFoot: '', mobileFootZh: '',
    phaseCount: 6, desktopH: 720, phoneH: 230,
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
  const repeats = (index: number) => [0, 1, 2, 3, 4, 5, 6, 7].includes(index);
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && repeats(step) && (!phone || step < 3)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y={phone ? step === 0 || step >= 3 ? 18 : (step === 1 || step === 2) ? 22 : 30 : 30} class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
        {@const mapStage = phase === 0 ? -1 : phase === 1 ? 0 : phase === 2 ? 1 : phase < 8 ? 2 : 3}
        <text x={phone ? 18 : 30} y={phone ? 34 : 58} class="label">{t('r0 = one request · block = positions made together', 'r0 = 一个请求 · block = 一起生成的一组位置')}</text>
        <text x={phone ? 18 : 30} y={phone ? 49 : 86} class="small">{phone ? t('bN = block position N · mask = blank input', 'bN = 块内第 N 位 · mask = 待填空位') : t('mask = blank input · forward = one model calculation · bN = block-local position N', 'mask = 待填的输入空位 · forward = 一次模型计算 · bN = 块内第 N 位')}</text>
        {#if phone}
          <text x="18" y="64" class="tiny">{t('forward = one model calculation', 'forward = 一次模型计算')}</text>
          <text x="18" y="79" class="tiny">{t('EOS = end token · decode = fill masks', 'EOS = 结束 token · decode = 填满掩码')}</text>
        {:else}
          <text x="30" y="112" class="tiny">{t('EOS = end token · decode = fill masks over several forwards', 'EOS = 结束 token · decode = 多轮前向填满掩码')}</text>
        {/if}
        <text x={phone ? 18 : 30} y={phone ? 92 : 136} class="tiny"><tspan fill="var(--accent)">■</tspan> {t('current job', '当前工序')} <tspan fill="var(--gen)">■</tspan> {t('revealed token', '已揭开 token')} <tspan fill="var(--muted)">■</tspan> {t('waiting mask', '等待掩码')}</text>
        {#each [
          { name: 'SETUP', nameZh: '准备', detail: t('4 mask inputs', '4 个掩码输入'), more: t('one new block', '一个新块'), phoneDetail: t('4 mask inputs', '4 个掩码输入') },
          { name: 'SCHEDULE', nameZh: '调度', detail: t('new block + saved work', '新块 + 已存工作'), more: t('prompt work is reread', '重读 prompt 工作'), phoneDetail: t('block + saved work', '新块 + 已存工作') },
          { name: 'DECODE', nameZh: '解码', detail: t('4 selection forwards', '4 次选择前向'), more: t('+ 1 final forward', '+ 1 次完成前向'), phoneDetail: t('4 selects + final', '4 次选择 + 完成') },
          { name: 'OUTPUT', nameZh: '输出', detail: t('append until EOS', '加入到 EOS'), more: t('stream once', '发送一次'), phoneDetail: t('stop at EOS · send', '停在 EOS · 发送') },
        ] as item, index}
          {@const state = index < mapStage ? 'done' : index === mapStage ? 'current' : 'waiting'}
          {@const x = phone ? 18 + (index % 2) * 138 : 30 + index * 170}
          {@const y = phone ? 102 + Math.floor(index / 2) * 30 : 160}
          <g data-map-stage={item.name} data-map-state={state}>
            <rect {x} {y} width={phone ? 126 : 150} height={phone ? 26 : 120} rx="7" fill={state === 'current' ? 'var(--accent-soft)' : 'var(--panel)'} stroke={state === 'current' ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + (phone ? 7 : 12)} y={y + (phone ? 6 : 27)} class="tiny strong">{index + 1} · {$lang === 'zh' ? item.nameZh : item.name}</text>
            {#if phone}
              <text x={x + 7} y={y + 22} class="tiny">{phase >= 2 && index === 1 ? t('p0,p1 · reread', 'p0,p1 · 重读') : item.phoneDetail}</text>
            {:else}
              <text x={x + 12} y={y + 59} class="tiny">{item.detail}</text>
              <text x={x + 12} y={y + 88} class="tiny">{item.more}</text>
            {/if}
          </g>
        {/each}
        {#if !phone && phase >= 2}
          <text x={W / 2} y="338" text-anchor="middle" class="tiny">{t('p0, p1 = saved prompt work · reread, not new input', 'p0、p1 = 已存 prompt 工作 · 只重读，不是新输入')}</text>
        {/if}
        {#if phase === 0}
          <text x={W / 2} y={phone ? 190 : 425} text-anchor="middle" class="small strong">{t('r0 · no block yet', 'r0 · 还没有新块')}</text>
        {:else}
          {#each D.positions as index}
            {@const revealed = phase >= 3 && U.slice(0, phase - 2).includes(index)}
            {@const x = phone ? 18 + index * 68 : 60 + index * 150}
            {@const y = phone ? 166 : 370}
            <g data-map-token={index} data-map-value={revealed ? D.candidateTokens[index] : 'mask_id'}>
              <rect {x} {y} width={phone ? 60 : 120} height={phone ? 28 : 100} rx="7" fill={revealed ? 'var(--gen-soft)' : 'var(--panel)'} stroke={revealed ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={revealed ? undefined : '4 3'} />
              {#if phone}
                <text x={x + 30} y={y + 18} text-anchor="middle" class="tiny strong">b{index} · {revealed ? D.candidateTokens[index] : 'mask'}</text>
              {:else}
                <text x={x + 60} y={y + 28} text-anchor="middle" class="tiny strong">b{index}</text>
                <text x={x + 60} y={y + 68} text-anchor="middle" class="result">{revealed ? D.candidateTokens[index] : 'mask_id'}</text>
              {/if}
              {#if !phone}<text x={x + 60} y={y + 88} text-anchor="middle" class="tiny">{phase === 8 ? index <= D.eosIndex ? t('appended', '已加入') : t('not appended', '未加入') : revealed ? t('revealed', '已揭开') : t('waiting', '等待')}</text>{/if}
            </g>
          {/each}
        {/if}
        <text data-map-output={phase === 8 ? 'complete' : undefined} x={W / 2} y={phone ? 208 : 520} text-anchor="middle" class="small strong">
          {phase === 0 ? t('START · r0 needs a new block', '开始 · r0 需要一个新块')
            : phase === 1 ? t('SETUP · four mask inputs are ready', '准备 · 四个掩码输入就绪')
            : phase === 2 ? phone ? t('SCHEDULE · compute masks + reread p0,p1', '调度 · 算掩码 + 重读 p0,p1') : t('SCHEDULE · compute four masks and reread saved work', '调度 · 计算四个掩码，重读已存工作')
            : phase < 7 ? t(`DECODE ${phase - 2} / 4 · reveal b${U[phase - 3]} = ${D.candidateTokens[U[phase - 3]]}`, `解码 ${phase - 2} / 4 · 揭开 b${U[phase - 3]} = ${D.candidateTokens[U[phase - 3]]}`)
            : phase === 7 ? t('DECODE · 4 selection + 1 final = 5 forwards', '解码 · 4 次选择 + 1 次完成 = 5 次前向')
            : t('r0.output_ids = [A, EOS] · B and C not appended', 'r0.output_ids = [A, EOS] · B 和 C 未加入')}
        </text>
        {#if !phone}
          <text x={W / 2} y="575" text-anchor="middle" class="result">SETUP → SCHEDULE → DECODE → OUTPUT</text>
          <text x={W / 2} y="620" text-anchor="middle" class="small">{t('One block at a time · several selections fill each block', '每次一个块 · 多轮选择填满每个块')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={phone ? 18 : 30} y={phone ? 36 : 58} class="label">{phone ? t('r0 · 1 pass = select, then reveal', 'r0 · 每次先选，再揭开') : t('r0 · LowConfidence = select one mask, then reveal its candidate', 'r0 · LowConfidence = 每次选一个掩码，再揭开它的候选')}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 86} class="small">{phone ? t('selected = chosen, not written', 'selected = 已选，尚未写入') : t('selected = chosen, not written · revealed = written, no longer a candidate', 'selected = 已选尚未写入 · revealed = 已写入，退出后续选择')}</text>
        {#if phone}<text x="18" y="70" class="small">{t('revealed = written · leaves later choices', 'revealed = 已写入 · 退出后续选择')}</text>{/if}
        <text x={phone ? 18 : 30} y={phone ? 86 : 114} class="tiny"><tspan fill="var(--muted)">■</tspan> {t('mask', '掩码')} <tspan fill="var(--gen)">■</tspan> {t('selected', '已选')} <tspan fill="var(--accent)">■</tspan> {t('revealed', '已揭开')}</text>
        {#each D.positions as index}
          {@const rank = U.indexOf(index)}
          {@const selected = phase === rank * 2 + 1}
          {@const revealed = phase >= rank * 2 + 2}
          {@const x = phone ? 18 + (index % 2) * 138 : 60 + index * 150}
          {@const y = phone ? 96 + Math.floor(index / 2) * 46 : 160}
          <g data-mask-position={index} data-selected-position={selected ? index : undefined} data-revealed-position={revealed ? index : undefined}>
            <rect data-selection-card={index} data-selection-state={selected ? 'selected' : revealed ? 'revealed' : 'masked'} {x} {y} width={phone ? 126 : 120} height={phone ? 40 : 104} rx="8" fill={selected ? 'var(--gen-soft)' : revealed ? 'var(--accent-soft)' : 'var(--panel)'} stroke={selected ? 'var(--gen)' : revealed ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + (phone ? 63 : 60)} y={y + (phone ? 11 : 27)} text-anchor="middle" class="small strong">b{index}</text>
            <text x={x + (phone ? 63 : 60)} y={y + (phone ? 29 : 57)} text-anchor="middle" class="result">{revealed ? D.candidateTokens[index] : 'mask_id'}</text>
            {#if !phone}<text data-candidate-state={selected ? 'selected' : revealed ? 'out' : 'in'} x={x + 60} y={y + 84} text-anchor="middle" class="tiny">{selected ? t(`selected: ${D.candidateTokens[index]} · not written`, `已选：${D.candidateTokens[index]} · 尚未写入`) : revealed ? t(`revealed · pass ${rank + 1}`, `已揭开 · 第 ${rank + 1} 次`) : t('waiting', '等待')}</text>{/if}
          </g>
        {/each}
        <g opacity={phase >= 9 ? 1 : 0} class="reveal">
          {#if phone}
            <text data-final-forward x={W / 2} y="194" text-anchor="middle" class="small strong">{t('final forward · completed block', '最终前向 · 完整块')}</text>
          {:else}
            <rect data-final-forward x="180" y="340" width="360" height="72" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={W / 2} y="375" text-anchor="middle" class="small strong">{t('final forward · completed block', '最终前向 · 完整块')}</text>
            <text x={W / 2} y="398" text-anchor="middle" class="tiny">{t('runs after every mask is replaced', '所有掩码都被替换后运行')}</text>
          {/if}
          <text data-forward-count x={W / 2} y={phone ? 218 : 470} text-anchor="middle" class="result">{C.selectionPasses} + {C.finalPasses} = {C.forwards} {t('forwards', '次前向')}</text>
        </g>
        <g opacity={phase >= 10 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 240 : 535} text-anchor="middle" class="small">{t('NEXT · give every mask a candidate and probability', '接下来 · 给每个掩码一个候选和概率')}</text>
          {#if !phone}<text x={W / 2} y="565" text-anchor="middle" class="small">{t('Then choose one mask at a time.', '然后每次选择一个掩码。')}</text>{/if}
        </g>
      {/if}

      {#if step === 1}
        {#if phone}
          <text x="18" y="42" class="label">DllmConfig.block_size = 4 → chunk = 4</text>
          <text x="18" y="60" class="small">{t('mask_id = an input placeholder', 'mask_id = 输入占位符')}</text>
          <text x="18" y="78" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('cached prompt KV', '已缓存 prompt KV')} <tspan fill="var(--muted)">■</tspan> {t('new mask input', '新掩码输入')}</text>
          <text x="18" y="96" class="small strong">{D.requestId} · req.fill_ids = [p0, p1, mask_id × 4]</text>
          <text x="18" y="114" class="small strong">forward_batch.input_ids = [mask_id × 4]</text>
          {#each [
            { role: 'config', file: 'config.py', job: t('block settings', '块的设置') },
            { role: 'scheduler', file: 'scheduler.py', job: t('chunk = 4', '分块大小 = 4') },
            { role: 'schedule-batch', file: 'schedule_batch.py', job: t('add masks · drop p0,p1', '加掩码 · 去掉 p0,p1') },
            { role: 'forward-batch', file: 'forward_batch_info.py', job: t('positions', '位置编号') },
            { role: 'flashinfer', file: 'flashinfer_backend.py', job: t('block + cached KV reads', '读取当前块和缓存 KV') },
            { role: 'algorithm', file: 'tp_worker.py →', job: 'algorithm/low_confidence.py' },
          ] as item, index}
            {@const x = 14 + (index % 2) * 138}
            {@const y = 126 + Math.floor(index / 2) * 28}
            <g data-dllm-module={item.role} opacity={phase >= 6 + Math.floor(index / 2) ? 1 : 0} class="reveal">
              <rect {x} {y} width="134" height="26" rx="4" fill="var(--panel)" stroke="var(--line)" />
              <text x={x + 4} y={y + 10} class="module">{item.file}</text>
              <text x={x + 4} y={y + 23} class={item.role === 'algorithm' ? 'module module-path' : 'module'}>{item.job}</text>
            </g>
          {/each}
          {#each Array(6) as _, index}
            {@const prompt = index < 2}
            {@const position = index - 2}
            {@const x = 18 + index * 45}
            <g data-mask-input={prompt ? undefined : position} opacity={prompt || phase >= position + 1 ? 1 : 0} class="reveal">
              <rect {x} y="216" width="42" height="24" rx="4" fill={prompt ? 'var(--accent-soft)' : 'var(--panel)'} stroke={prompt ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={prompt ? undefined : '4 3'} />
              <text data-block-position={prompt ? undefined : position} x={x + 21} y="232" text-anchor="middle" class="tiny">{prompt ? D.promptTokens[index] : `b${position}`}</text>
            </g>
          {/each}
          <g opacity={phase >= 5 ? 1 : 0} class="reveal">
            <text x={W / 2} y="256" text-anchor="middle" class="result">positions = range(0, 4) = [0, 1, 2, 3]</text>
          </g>
        {:else}
          <text x="30" y="58" class="label">DllmConfig.block_size = 4 → chunked_prefill_size = 4</text>
          <text x="30" y="86" class="small">{t('mask_id = an input placeholder, not a grammar mask', 'mask_id = 输入占位符，不是语法掩码')}</text>
          <text x="30" y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('cached prompt KV', '已缓存 prompt KV')} <tspan fill="var(--muted)">■</tspan> {t('new mask input', '新掩码输入')}</text>
          <text x="30" y="150" class="small strong">{D.requestId} · req.fill_ids = [p0, p1, mask_id × 4]</text>
          {#each D.promptTokens as token, index}
            {@const x = 60 + index * 150}
            <rect {x} y="175" width="120" height="72" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 60} y="218" text-anchor="middle" class="result">{token}</text>
          {/each}
          <text x="360" y="290" class="small strong">forward_batch.input_ids = [mask_id × 4]</text>
          {#each D.positions as index}
            {@const visible = phase >= index + 1}
            {@const x = 60 + index * 150}
            <g data-mask-input={index} opacity={visible ? 1 : 0} class="reveal">
              <rect {x} y="330" width="120" height="82" rx="8" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="4 3" />
              <text x={x + 60} y="364" text-anchor="middle" class="result">mask_id</text>
              <text data-block-position={index} x={x + 60} y="392" text-anchor="middle" class="tiny">b{index}</text>
            </g>
          {/each}
          <g opacity={phase >= 5 ? 1 : 0} class="reveal">
            <text x={W / 2} y="490" text-anchor="middle" class="result">positions = range(0, 4) = [0, 1, 2, 3]</text>
            <text x={W / 2} y="520" text-anchor="middle" class="small">{t('The override is block-local, not prompt-length absolute.', '覆盖值是块局部编号，不是按 prompt 长度续排。')}</text>
            <g opacity={phase >= 6 ? 1 : 0} class="reveal">
              <text data-dllm-module="config scheduler" x={W / 2} y="550" text-anchor="middle" class="small">{t('config.py: DllmConfig = block settings · scheduler.py: chunk = 4', 'config.py：DllmConfig = 块的设置 · scheduler.py：分块大小 = 4')}</text>
            </g>
            <g opacity={phase >= 7 ? 1 : 0} class="reveal">
              <text data-dllm-module="schedule-batch forward-batch" x={W / 2} y="580" text-anchor="middle" class="small">{t('schedule_batch.py: add masks + drop cached IDs · forward_batch_info.py: positions', 'schedule_batch.py：加掩码，去掉缓存 ID · forward_batch_info.py：位置编号')}</text>
            </g>
            <g opacity={phase >= 8 ? 1 : 0} class="reveal">
              <text data-dllm-module="flashinfer algorithm" x={W / 2} y="615" text-anchor="middle" class="small">{t('flashinfer_backend.py: block + cached KV reads · tp_worker.py → algorithm/low_confidence.py', 'flashinfer_backend.py：读取当前块和缓存 KV · tp_worker.py → algorithm/low_confidence.py')}</text>
            </g>
          </g>
        {/if}
      {/if}

      {#if step === 2}
        {@const forwardPass = phase < 6 ? 1 : 2}
        {@const localPhase = phase % 6}
        {#if phone}
          <text x="18" y="42" class="label">{t(`FORWARD ${forwardPass} · current Q/K/V only`, `第 ${forwardPass} 次前向 · 只算当前块 Q/K/V`)}</text>
          <text x="18" y="60" class="small">{t(`${D.requestId} · cache reread · no prompt IDs`, `${D.requestId} · 重读缓存 · 不加 prompt ID`)}</text>
          <text x="18" y="78" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('readable by the current query', '当前 query 可读')}</text>
          <text data-cache-read-marker={forwardPass} x="190" y="78" class="tiny strong" opacity={localPhase === 0 ? 1 : 0}>{t('READ PREFIX', '读缓存')}</text>
          <text x="30" y="98" class="tiny strong">{t('CACHED KV', '缓存 KV')}</text>
          <text x="142" y="98" class="tiny strong">{t('CURRENT BLOCK', '当前块')}</text>
          {#each [...D.promptTokens, ...D.positions.map((index) => `b${index}`)] as token, column}
            {@const x = 60 + column * 38}
            {#if column < 2}<rect data-cache-read={forwardPass} data-cache-read-active={localPhase === 0 ? forwardPass : undefined} {x} y="104" width="34" height="20" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" opacity={localPhase === 0 ? 1 : 0.12} />{/if}
            <text x={x + 17} y="116" text-anchor="middle" class="tiny">{token}</text>
          {/each}
          {#each D.positions as row}
            {@const visible = localPhase >= row + 1}
            {@const y = 126 + row * 18}
            <g data-attention-row={row} data-forward-pass={forwardPass} opacity={visible ? 1 : 0} class="reveal">
              <text x="30" y={y + 13} class="tiny strong">q{row}</text>
              {#each Array(6) as _, column}
                {@const x = 60 + column * 38}
                <rect data-attention-cell={`${row}-${column}`} {x} {y} width="34" height="16" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
              {/each}
            </g>
          {/each}
          <g opacity={localPhase >= 5 ? 1 : 0} class="reveal">
            <text x={W / 2} y="212" text-anchor="middle" class="result">4 × (2 + 4) = 24 {t('cells / forward', '格 / 次前向')}</text>
          </g>
        {:else}
          <text x="30" y="58" class="label">{t(`FORWARD ${forwardPass} · new Q/K/V for the current block`, `第 ${forwardPass} 次前向 · 为当前块生成新的 Q/K/V`)}</text>
          <text x="30" y="86" class="small">{t(`${D.requestId} · cached prompt KV is reread · prompt IDs are not appended again`, `${D.requestId} · 重读缓存 prompt KV · 不再追加 prompt ID`)}</text>
          <text x="30" y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('readable by the current query', '当前 query 可读')}</text>
          <text data-cache-read-marker={forwardPass} x="500" y="114" class="tiny strong" opacity={localPhase === 0 ? 1 : 0}>{t('READ CACHED KV', '读取缓存 KV')}</text>
          <text x="130" y="150" class="tiny strong">{t('CACHED KV', '缓存 KV')}</text>
          <text x="290" y="150" class="tiny strong">{t('CURRENT BLOCK', '当前块')}</text>
          {#each [...D.promptTokens, ...D.positions.map((index) => `b${index}`)] as token, column}
            {@const x = 130 + column * 80}
            {#if column < 2}<rect data-cache-read={forwardPass} data-cache-read-active={localPhase === 0 ? forwardPass : undefined} {x} y="164" width="72" height="26" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" opacity={localPhase === 0 ? 1 : 0.12} />{/if}
            <text x={x + 35} y="180" text-anchor="middle" class="tiny">{token}</text>
          {/each}
          {#each D.positions as row}
            {@const visible = localPhase >= row + 1}
            {@const y = 205 + row * 75}
            <g data-attention-row={row} data-forward-pass={forwardPass} opacity={visible ? 1 : 0} class="reveal">
              <text x="80" y={y + 35} class="tiny strong">q{row}</text>
              {#each Array(6) as _, column}
                {@const x = 130 + column * 80}
                <rect data-attention-cell={`${row}-${column}`} {x} {y} width="72" height="62" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
              {/each}
            </g>
          {/each}
          <g opacity={localPhase >= 5 ? 1 : 0} class="reveal">
            <text x={W / 2} y="545" text-anchor="middle" class="result">4 × (2 + 4) = 24 {t('readable cells / forward', '个可读格 / 次前向')}</text>
            <text x={W / 2} y="580" text-anchor="middle" class="small">{t('Current Q/K/V are new; cached-prefix K/V comes from the KV cache.', '当前 Q/K/V 是新的；缓存前缀 K/V 来自 KV cache。')}</text>
            <text x={W / 2} y="630" text-anchor="middle" class="small">{t('A full rectangle, not a left-to-right triangle.', '完整矩形，不是从左到右的三角形。')}</text>
            <text x={W / 2} y="665" text-anchor="middle" class="tiny">{t('Later blocks are not inputs to this forward.', '后续块不是这次前向的输入。')}</text>
          </g>
        {/if}
      {/if}

      {#if step === 4}
        <text data-request-record data-forward-batch="current-input-4" x={phone ? 18 : 30} y={phone ? 38 : 58} class="label">{D.requestId} · prefix_len = {C.prefixLen} · {t('current input', '当前输入')} = {C.currentInputIds} · output_ids = []</text>
        {#if phone}
          <text x="18" y="56" class="small">{t('logits = vocabulary scores', 'logits = 词表分数')}</text>
          <text x="18" y="74" class="small">{t('argmax picks · softmax gives probability', 'argmax 选候选 · softmax 给概率')}</text>
        {:else}
          <text x="30" y="86" class="small">{t('full_logits = vocabulary scores · argmax picks a token · softmax gives its probability', 'full_logits = 词表分数 · argmax 选候选 · softmax 给概率')}</text>
        {/if}
        <text x={phone ? 18 : 30} y={phone ? 92 : 114} class="tiny"><tspan fill="var(--accent)">■</tspan> {t('candidate token', '候选 token')} <tspan fill="var(--gen)">■</tspan> {phone ? t('confidence = probability', '置信度 = 概率') : t('confidence = candidate probability', '置信度 = 候选概率')}</text>
        {#if !phone}
          <text x="30" y="150" class="tiny strong">{t('MASKED POSITION', '掩码位置')}</text>
          <text x="290" y="150" class="tiny strong">{t('CANDIDATE', '候选')}</text>
          <text x="535" y="150" class="tiny strong">{t('CONFIDENCE', '置信度')}</text>
        {/if}
        {#each D.positions as index}
          {@const x = phone ? 18 + (index % 2) * 138 : 30}
          {@const y = phone ? 104 + Math.floor(index / 2) * 58 : 175 + index * 92}
          <g data-logits-row={index}>
            <rect {x} {y} width={phone ? 126 : 660} height={phone ? 52 : 76} rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text x={x + (phone ? 7 : 18)} y={y + (phone ? 16 : 45)} class="small strong">b{index} · mask_id</text>
            <text data-candidate={index} x={phone ? x + 62 : 290} y={y + (phone ? 43 : 45)} text-anchor={phone ? 'middle' : undefined} class="result candidate">{phase >= 1 ? D.candidateTokens[index] : '?'}</text>
            <text data-confidence={index} x={phone ? x + 105 : 535} y={y + (phone ? 43 : 45)} text-anchor={phone ? 'middle' : undefined} class="result confidence">{phase >= 2 ? D.confidence[index].toFixed(2) : '?'}</text>
          </g>
        {/each}
        {#if phone}
          {#if phase >= 1 && phase < 3}
            <text x={W / 2} y="240" text-anchor="middle" class="tiny">{t('EOS = a token that ends the response', 'EOS = 结束回答的 token')}</text>
          {:else if phase === 3}
            <text x={W / 2} y="230" text-anchor="middle" class="tiny">argmax → token · softmax → probability</text>
            <text x={W / 2} y="248" text-anchor="middle" class="tiny">{t('EOS = a token that ends the response', 'EOS = 结束回答的 token')}</text>
          {:else if phase >= 4}
            <text x={W / 2} y="230" text-anchor="middle" class="tiny">{t('EOS = end token · 4 candidates ready', 'EOS = 结束 token · 4 个候选就绪')}</text>
            <text x={W / 2} y="250" text-anchor="middle" class="small strong">{t('NEXT · choose one mask', '接下来 · 选一个掩码')}</text>
          {/if}
        {:else}
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <text x={W / 2} y="625" text-anchor="middle" class="tiny">{t('EOS = a token that ends the response', 'EOS = 结束回答的 token')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x={W / 2} y="565" text-anchor="middle" class="small">xᵢ = argmax(logitsᵢ) · pᵢ = softmax(logitsᵢ)[xᵢ]</text>
            <text x={W / 2} y="600" text-anchor="middle" class="tiny">{t('One candidate and one probability per masked position.', '每个掩码位置都有一个候选和一份概率。')}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <text x={W / 2} y="650" text-anchor="middle" class="small strong">{t('NEXT · replace only one mask, not all four.', '接下来 · 只替换一个掩码，不是四个。')}</text>
          </g>
        {/if}
      {/if}

      {#if step === 5}
        <text x={phone ? 18 : 30} y={phone ? 38 : 58} class="label">{t('topk(confidence, k=1) = select one current mask', 'topk(confidence, k=1) = 选一个当前掩码')}</text>
        <text data-request-record x={phone ? 18 : 30} y={phone ? 56 : 86} class="small">{D.requestId} · prefix_len = {C.prefixLen} · {t('current input', '当前输入')} = {C.currentInputIds} · output_ids = []</text>
        <text data-forward-batch="not-committed" x={phone ? 18 : 30} y={phone ? 74 : 110} class="tiny">{phone ? t('current ForwardBatch · not output_ids', '当前 ForwardBatch · 不是 output_ids') : t('These cards are r0’s current ForwardBatch; nothing is committed yet.', '这些卡片是 r0 的当前 ForwardBatch，还没有提交输出。')}</text>
        {#if phone}
          <text x="18" y="90" class="tiny"><tspan fill="var(--gen)">■</tspan> {t('selected = not written', '已选 = 未写入')}</text>
          <text x="18" y="108" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('revealed = leaves topk', '已揭开 = 退出 topk')} <tspan fill="var(--muted)">■</tspan> {t('masked', '掩码')}</text>
        {:else}
          <text x="30" y="134" class="tiny"><tspan fill="var(--gen)">■</tspan> {t('selected = not written', '已选 = 未写入')} <tspan fill="var(--accent)">■</tspan> {t('revealed = written, leaves topk', '已揭开 = 已写入，退出 topk')} <tspan fill="var(--muted)">■</tspan> {t('masked', '掩码')}</text>
        {/if}
        {@const values = F[Math.min(Math.floor(phase / 3), F.length - 1)]}
        {#if phase === 0}
          <text x={W / 2} y={phone ? 126 : 165} text-anchor="middle" class="small strong">{t('FORWARD 1 · candidates before the first choice', '第 1 次前向 · 首次选择前的候选')}</text>
        {:else if phase < 12 && phase % 3 === 1}
          {@const rank = (phase - 1) / 3}
          {@const selected = U[rank]}
          <text data-pass-winner x={W / 2} y={phone ? 126 : 165} text-anchor="middle" class="small strong">PASS {rank + 1} · SELECT b{selected} · {values.candidateTokens[selected]} · {values.confidence[selected].toFixed(2)}</text>
        {:else if phase < 12 && phase % 3 === 2}
          {@const rank = (phase - 2) / 3}
          {@const selected = U[rank]}
          <text data-reveal x={W / 2} y={phone ? 126 : 165} text-anchor="middle" class="small strong">PASS {rank + 1} · REVEAL b{selected} = {D.candidateTokens[selected]} · {t('leaves later topk', '退出后续 topk')}</text>
        {:else if phase < 12}
          <text data-recompute x={W / 2} y={phone ? 126 : 165} text-anchor="middle" class="small strong">{t('NEXT FORWARD · only surviving masks recomputed', '下一次前向 · 只重算剩余掩码')}</text>
        {:else}
          <text x={W / 2} y={phone ? 126 : 165} text-anchor="middle" class="small strong">{t('4 selections and reveals in 4 selection passes', '4 次选择前向完成 4 次选择与揭开')}</text>
        {/if}
        {#each D.positions as index}
          {@const rank = U.indexOf(index)}
          {@const selected = phase === rank * 3 + 1}
          {@const revealed = phase >= rank * 3 + 2}
          {@const x = phone ? 18 + (index % 2) * 138 : 60 + index * 150}
          {@const y = phone ? 136 + Math.floor(index / 2) * 56 : 190}
          <g data-unmask-position={index} data-selected-position={selected ? index : undefined} data-revealed-position={revealed ? index : undefined}>
            <rect data-selection-card={index} data-selection-state={selected ? 'selected' : revealed ? 'revealed' : 'masked'} {x} {y} width={phone ? 126 : 120} height={phone ? 46 : 150} rx="8"
              fill={selected ? 'var(--gen-soft)' : revealed ? 'var(--accent-soft)' : 'var(--panel)'}
              stroke={selected ? 'var(--gen)' : revealed ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + (phone ? 63 : 60)} y={y + (phone ? 13 : 24)} text-anchor="middle" class="small strong">b{index}</text>
            <text x={x + (phone ? revealed ? 63 : 38 : 60)} y={y + (phone ? 31 : 56)} text-anchor="middle" class="result">{revealed ? D.candidateTokens[index] : 'mask_id'}</text>
            {#if !phone}<text data-candidate-state={selected ? 'selected' : revealed ? 'out' : 'in'} x={x + 60} y={y + 84} text-anchor="middle" class="tiny">{selected ? t('selected', '已选') : revealed ? t(`revealed · pass ${rank + 1}`, `已揭开 · 第 ${rank + 1} 次`) : t('in topk', '参加 topk')}</text>{/if}
            {#if !phone}
              {#if revealed}
                <text x={x + 60} y={y + 112} text-anchor="middle" class="tiny">{t('out of later topk', '退出后续 topk')}</text>
              {:else}
                <text data-surviving-candidate={index} x={x + 60} y={y + 110} text-anchor="middle" class="tiny">candidate {values.candidateTokens[index]}</text>
                <text data-surviving-confidence={index} x={x + 60} y={y + 134} text-anchor="middle" class="tiny">{values.confidence[index].toFixed(2)}</text>
              {/if}
            {:else if !revealed}
              <text data-surviving-candidate={index} x={x + 86} y={y + 31} text-anchor="middle" class="tiny">{values.candidateTokens[index]}</text>
              <text data-surviving-confidence={index} x={x + 113} y={y + 31} text-anchor="middle" class="tiny">{values.confidence[index].toFixed(2)}</text>
            {/if}
          </g>
        {/each}
        {#if phone}
          {#if phase >= 12}<text x={W / 2} y="252" text-anchor="middle" class="tiny">b1 → b3 → b0 → b2 · [A, EOS, B, C]</text>{/if}
        {:else}
          <g opacity={phase >= 12 ? 1 : 0} class="reveal">
            <text x={W / 2} y="430" text-anchor="middle" class="result">{t('selection order', '选择顺序')} · {U.map((index) => `b${index}`).join(' → ')}</text>
            <text x={W / 2} y="480" text-anchor="middle" class="small">{t('Selection order is not left-to-right text order.', '选择顺序不是从左到右的文字顺序。')}</text>
            <text x={W / 2} y="525" text-anchor="middle" class="small">{t('The block by position is A, EOS, B, C.', '按位置排列的块是 A、EOS、B、C。')}</text>
            <text x={W / 2} y="610" text-anchor="middle" class="small strong">{t('NEXT · every forward reuses the same KV slots.', '接下来 · 每次前向复用同一组 KV 槽。')}</text>
          </g>
        {/if}
      {/if}

      {#if step === 6}
        <text x={phone ? 18 : 30} y={phone ? 38 : 58} class="label">{phone ? t('KV slots = cache locations for K and V', 'KV 槽 = 存放 K 和 V 的缓存位置') : t('KV slots = cache locations for the current block’s keys and values', 'KV 槽 = 存放当前块 key 和 value 的缓存位置')}</text>
        <text x={phone ? 18 : 30} y={phone ? 56 : 86} class="small">{phone ? t('out_cache_loc = [s0…s3] · unchanged', 'out_cache_loc = [s0…s3] · 不变') : t('out_cache_loc = [s0, s1, s2, s3] · same on every forward', 'out_cache_loc = [s0, s1, s2, s3] · 每次前向都相同')}</text>
        <text data-request-record x={phone ? 18 : 30} y={phone ? 74 : 580} class="tiny">{D.requestId} · prefix_len = {C.prefixLen} · {t('current input', '当前输入')} = {C.currentInputIds} · output_ids = []</text>
        {#if phase === 0}
          <text x={phone ? 18 : 30} y={phone ? 92 : 114} class="tiny"><tspan fill="var(--panel)" stroke="var(--muted)">■</tspan> {t('not written by r0 yet', 'r0 尚未写入')}</text>
        {:else if phase < 5}
          <text x={phone ? 18 : 30} y={phone ? 92 : 114} class="tiny"><tspan fill="var(--gen)">■</tspan> {phone ? t('new value', '新值') : t('new value this selection forward', '本次选择前向的新值')}</text>
        {:else}
          <text x={phone ? 18 : 30} y={phone ? 92 : 114} class="tiny"><tspan fill="var(--accent)">■</tspan> {phone ? t('final value', '最终值') : t('new value in the final forward', '最终前向的新值')}</text>
        {/if}
        <text x={W / 2} y={phone ? 110 : 155} text-anchor="middle" class="small strong">{phase === 0 ? t('BEFORE THE LOOP · r0 has not written these slots', '循环前 · r0 尚未写入这些槽') : phase < 5 ? t(`FORWARD ${phase} · replace all four values`, `第 ${phase} 次前向 · 替换四个值`) : t('FINAL FORWARD · replace all four values', '最终前向 · 替换四个值')}</text>
        {#each D.positions as index}
          {@const x = phone ? 18 + (index % 2) * 138 : 60 + index * 150}
          {@const y = phone ? 120 + Math.floor(index / 2) * 50 : 190}
          <g data-kv-slot={index}>
            <rect {x} {y} width={phone ? 126 : 120} height={phone ? 44 : 140} rx="8"
              fill={phase === 0 ? 'var(--panel)' : phase === 5 ? 'var(--accent-soft)' : 'var(--gen-soft)'}
              stroke={phase === 0 ? 'var(--line)' : phase === 5 ? 'var(--accent)' : 'var(--gen)'} />
            <text x={x + (phone ? 63 : 60)} y={y + (phone ? 12 : 34)} text-anchor="middle" class="small strong">s{index} · b{index}</text>
            <text data-kv-value={index} x={x + (phone ? 63 : 60)} y={y + (phone ? 28 : 82)} text-anchor="middle" class="result">{phase === 0 ? '—' : `v${phase}`}</text>
            {#if !phone}<text x={x + 60} y={y + 116} text-anchor="middle" class="tiny">{t('K and V together', 'K 和 V 一起更新')}</text>{/if}
          </g>
        {/each}
        {#if phone}
          {#if phase >= 5}<text x={W / 2} y="232" text-anchor="middle" class="tiny">5 × 4 = 20 {t('updates / layer · same 4 slots', '次更新 / 层 · 同样 4 槽')}</text>{/if}
        {:else}
          <g opacity={phase >= 5 ? 1 : 0} class="reveal">
            <text x={W / 2} y="430" text-anchor="middle" class="result">{C.forwards} × {D.blockSize} = {C.kvSlotUpdates} {t('updates per layer', '每层更新')}</text>
            <text x={W / 2} y="480" text-anchor="middle" class="small">{t('Each attention layer has its own K/V buffers.', '每层 attention 都有自己的 K/V 缓冲区。')}</text>
            <text x={W / 2} y="525" text-anchor="middle" class="small">{t('Each layer still uses the same 4 locations.', '每层仍然使用同样 4 个位置。')}</text>
            <text x={W / 2} y="610" text-anchor="middle" class="small strong">{t('NEXT · the final forward returns the block for commit.', '接下来 · 最终前向返回整个块，等待提交。')}</text>
          </g>
        {/if}
      {/if}

      {#if step === 7}
        <text x={phone ? 18 : 30} y={phone ? 36 : 58} class="label">start = {C.currentInputIds} current input IDs − {D.blockSize} masks = {C.blockStart}</text>
        <text x={phone ? 18 : 30} y={phone ? 52 : 86} class="small">{phone ? t('commit = append + stop · ignore_eos = false', '提交 = 加入并检查停止 · ignore_eos = false') : t('commit = append each ID to output_ids and check for a stop', '提交 = 把每个 ID 加入 output_ids，并检查是否停止')}</text>
        {#if phone}
          <text data-request-record x="18" y="68" class="tiny">batch.reqs[0] = {D.requestId} · max_new_tokens = 4</text>
          <text data-forward-batch="current-input-4" x="18" y="84" class="tiny">prefix_len = {C.prefixLen} · current input = {C.currentInputIds}</text>
        {:else}
          <text data-request-record data-forward-batch="current-input-4" x="30" y="114" class="tiny">batch.reqs[0] = {D.requestId} · prefix_len = {C.prefixLen} · current input = {C.currentInputIds}</text>
        {/if}
        {#if phase >= 1}
          <text x={phone ? 18 : 30} y={phone ? 100 : 136} class="tiny">
            {#if phase >= 2}<tspan fill="var(--accent)">■</tspan> {phone ? t('kept', '已加入') : t('appended', '已加入')} {/if}
            {#if phase >= 3}<tspan fill="var(--gen)">■</tspan> EOS {/if}
            <tspan fill="var(--panel)" stroke="var(--muted)">■</tspan> {phase >= 4 ? t('not appended', '未加入') : t('waiting', '等待')}
          </text>
        {/if}
        <text x={W / 2} y={phone ? 114 : 165} text-anchor="middle" class="small strong">
          {phase === 0 ? t('FINAL FORWARD · all masks are gone', '最终前向 · 所有掩码都已替换')
            : phase === 1 ? t('SLICE · return the four block IDs', '切片 · 返回四个块内 ID')
            : phase === 2 ? t('A · append and keep the unfinished KV', 'A · 加入并保留未完成请求的 KV')
            : phase === 3 ? t('EOS · append and find the stop', 'EOS · 加入并发现停止条件')
            : phase === 4 ? t('release KV and break the loop', '释放 KV 并跳出循环')
            : phone ? t(`stream_output([${D.requestId}]) · send result once`, `stream_output([${D.requestId}]) · 结果发送一次`) : t('stream the finished result once', '把完成结果发送一次')}
        </text>
        {#if phase === 0}
          <rect x={phone ? 18 : 180} y={phone ? 124 : 220} width={phone ? 264 : 360} height={phone ? 74 : 110} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={W / 2} y={phone ? 144 : 260} text-anchor="middle" class="small strong">{t('final forward', '最终前向')}</text>
          {#if phone}
            <text x={W / 2} y="166" text-anchor="middle" class="result">forward_batch.input_ids =</text>
            <text x={W / 2} y="190" text-anchor="middle" class="result">[{D.candidateTokens.join(', ')}]</text>
          {:else}
            <text x={W / 2} y="300" text-anchor="middle" class="result">forward_batch.input_ids = [{D.candidateTokens.join(', ')}]</text>
          {/if}
        {/if}
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          {#if !phone}<text x={W / 2} y="195" text-anchor="middle" class="small">next_token_ids = [{D.candidateTokens.join(', ')}]</text>{/if}
          {#each D.positions as index}
            {@const appended = index < D.eosIndex ? phase >= 2 + index : index === D.eosIndex && phase >= 3}
            {@const skipped = index > D.eosIndex && phase >= 4}
            {@const x = phone ? 18 + (index % 2) * 138 : 60 + index * 150}
            {@const y = phone ? 126 + Math.floor(index / 2) * 38 : 225}
            <g data-commit-token={index}>
              <rect data-commit-state={appended ? 'appended' : skipped ? 'skipped' : 'waiting'} {x} {y} width={phone ? 126 : 120} height={phone ? 36 : 140} rx="8"
                fill={appended ? index === D.eosIndex ? 'var(--gen-soft)' : 'var(--accent-soft)' : 'var(--panel)'}
                stroke={appended ? index === D.eosIndex ? 'var(--gen)' : 'var(--accent)' : 'var(--line)'} />
              <text x={x + (phone ? 63 : 60)} y={y + (phone ? 13 : 35)} text-anchor="middle" class="small strong">b{index}</text>
              <text x={x + (phone ? 63 : 60)} y={y + (phone ? 31 : 76)} text-anchor="middle" class="result">{D.candidateTokens[index]}</text>
              {#if !phone}<text data-commit-state={index} x={x + 60} y={y + 112} text-anchor="middle" class="tiny">{appended ? t('appended', '已加入') : skipped ? t('not appended', '未加入') : t('waiting', '等待')}</text>{/if}
              {#if skipped}<line x1={x + 12} y1={y + (phone ? 24 : 70)} x2={x + (phone ? 114 : 108)} y2={y + (phone ? 24 : 70)} stroke="var(--muted)" stroke-width="3" />{/if}
            </g>
          {/each}
        </g>
        {#if phone}
          {#if phase === 2}
            <text data-request-output x={W / 2} y="212" text-anchor="middle" class="small">{D.requestId}.output_ids = [A] · KV kept</text>
          {:else if phase === 3}
            <text data-request-output x={W / 2} y="212" text-anchor="middle" class="small">{D.requestId}.output_ids = [A, EOS]</text>
            <text x={W / 2} y="226" text-anchor="middle" class="tiny">req.finished() = true · finished_len = 2</text>
          {:else if phase === 4}
            <text data-request-output x={W / 2} y="212" text-anchor="middle" class="small">release_kv_cache({D.requestId}) · break</text>
            <text x={W / 2} y="226" text-anchor="middle" class="tiny">{t('B and C not appended', 'B 和 C 未加入')}</text>
          {:else if phase >= 5}
            <text data-request-output x={W / 2} y="212" text-anchor="middle" class="small">{D.requestId}.output_ids = [A, EOS] · finished_len = 2</text>
            <text x={W / 2} y="226" text-anchor="middle" class="tiny">FINISH_MATCHED_TOKEN · {C.committedAfterEos} {t('committed', '个已提交')} · {C.skippedAfterEos} {t('skipped', '个跳过')}</text>
          {/if}
        {:else}
          {#if phase === 2}
            <text data-request-output x={W / 2} y="450" text-anchor="middle" class="small">{D.requestId}.output_ids = [A] · {t('request not finished · KV kept', '请求未完成 · 保留 KV')}</text>
          {:else if phase === 3}
            <text data-request-output x={W / 2} y="450" text-anchor="middle" class="small">{D.requestId}.output_ids = [A, EOS] · req.finished() = true · finished_len = 2</text>
          {:else if phase === 4}
            <text data-request-output x={W / 2} y="450" text-anchor="middle" class="small">release_kv_cache({D.requestId}) · {t('break before B and C', '在 B 和 C 之前跳出')}</text>
          {:else if phase >= 5}
            <text data-request-output x={W / 2} y="450" text-anchor="middle" class="result">{D.requestId}.output_ids = [A, EOS] · finished_len = 2</text>
            <text x={W / 2} y="490" text-anchor="middle" class="result">{C.committedAfterEos} {t('committed', '个已提交')} · {C.skippedAfterEos} {t('skipped', '个跳过')}</text>
            <text x={W / 2} y="540" text-anchor="middle" class="small">stream_output([{D.requestId}]) × 1 · {t('B and C never enter output_ids', 'B 和 C 不进入 output_ids')}</text>
            <text x={W / 2} y="590" text-anchor="middle" class="small">finished_reason = FINISH_MATCHED_TOKEN</text>
            <text x={W / 2} y="640" text-anchor="middle" class="small strong">{t('Chapter closes · EOS ends the block commit early.', '本章收尾 · EOS 让块提交提前结束。')}</text>
          {/if}
        {/if}
      {/if}

      {#if step === 2}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Non-ragged not expanded.', '未展开非 ragged。') : t('Non-ragged configuration not expanded.', '未展开非 ragged 配置。')}</text>{/if}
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
  .candidate { fill: var(--accent); }
  .confidence { fill: var(--gen); }
  .reveal { transition: none; }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step] :is(.label, .tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 13px; }
    .module { font-size: 10px; fill: var(--fg); }
    .module-path { font-size: 9.5px; }
  }
</style>
