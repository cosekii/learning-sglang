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
    caption: `Two requests have ${N.AGENT_BATCH.realTokens} real tokens. Rectangular prompt and response tensors add ${N.AGENT_BATCH.padTokens} padding cells.`,
    captionZh: `两个请求共有 ${N.AGENT_BATCH.realTokens} 个真实 token。拼成矩形 batch 要加 ${N.AGENT_BATCH.padTokens} 个补格。`,
    title: 'Two loops produce one worker batch', titleZh: '两个 loop 合成一个 worker batch',
    mobileTitle: '8 real tokens + 4 pads = 12 cells', mobileTitleZh: '8 个真实 token + 4 个补格 = 12 格',
    foot: 'Constructed IDs and configured lengths · not a tokenizer run.', footZh: '构造 ID 和配置长度 · 未运行真实 tokenizer。',
    mobileFoot: 'Constructed IDs and lengths · no tokenizer run.', mobileFootZh: '构造 ID 和长度 · 未运行 tokenizer。',
    phaseCount: 4, desktopH: 600, phoneH: 760,
  }, {
    caption: `Prompts use left padding. ${N.AGENT_BATCH.promptLength - N.AGENT_BATCH.rows[1].prompt.length} p cells precede Q0; prompt attention marks them 0.`,
    captionZh: `prompt 从左侧补 ${N.AGENT_BATCH.promptLength - N.AGENT_BATCH.rows[1].prompt.length} 格，放在 Q0 前。对应 prompt attention 都是 0。`,
    title: 'Left-pad prompts, then mask the pads', titleZh: 'prompt 从左侧补格，再标 mask',
    mobileTitle: 'p p Q0 · attention 0 0 1', mobileTitleZh: 'p p Q0 · attention 0 0 1',
    foot: 'p = tokenizer pad ID · the worker chooses the left side.', footZh: 'p 是 tokenizer 的填充 ID · worker 选择从左侧补格。',
    mobileFoot: 'p = pad ID · worker pads on the left.', mobileFootZh: 'p 是填充 ID · worker 从左侧补格。',
    phaseCount: 4, desktopH: 600, phoneH: 760,
  }, {
    caption: `Responses use right padding. ${N.AGENT_BATCH.responseLength - N.AGENT_BATCH.rows[1].response.length} p cells follow B0; multiplication clears their raw mask values.`,
    captionZh: `response 从右侧补 ${N.AGENT_BATCH.responseLength - N.AGENT_BATCH.rows[1].response.length} 格，放在 B0 后。原始 mask 乘以 attention 后，两格都变 0。`,
    title: 'Right-pad responses, then clear their masks', titleZh: 'response 从右侧补格，再把补格 mask 清零',
    mobileTitle: 'B0 p p · final mask 1 0 0', mobileTitleZh: 'B0 p p · 最终 mask 1 0 0',
    foot: 'p = tokenizer pad ID · raw response-mask padding uses it too · p need not be 0.', footZh: 'p 是填充 ID；原始 response mask 也用它补格，不假设 p=0。',
    mobileFoot: 'p = pad ID · raw mask uses it too · p ≠ 0 allowed.', mobileFootZh: 'p 是填充 ID · 原始 mask 也用它 · 允许 p≠0。',
    phaseCount: 5, desktopH: 600, phoneH: 760,
  }, {
    caption: `Concatenation joins each prompt to its response. The two rows now share ${N.AGENT_BATCH.promptLength + N.AGENT_BATCH.responseLength} positions.`,
    captionZh: `拼接把每个 prompt 和对应 response 连成一行。两行现在各有 ${N.AGENT_BATCH.promptLength + N.AGENT_BATCH.responseLength} 格。`,
    title: 'Join prompt and response along each row', titleZh: '把 prompt 和 response 沿每一行拼接',
    mobileTitle: '3 prompt + 3 response = 6 cells', mobileTitleZh: '3 格 prompt + 3 格 response = 6 格',
    foot: 'Constructed IDs · dim=1 joins columns within each request row.', footZh: '构造 ID · dim=1 在每个请求行内拼接各列。',
    mobileFoot: 'Constructed IDs · join within each row.', mobileFootZh: '构造 ID · 在每一行内拼接。',
    phaseCount: 4, desktopH: 640, phoneH: 900,
  }, {
    caption: 'Cumulative attention counts real tokens so far. Subtract one and multiply by attention: every pad gets position 0.',
    captionZh: '累计 attention 数出目前见过的真实 token。减 1 再乘 attention，补格的位置编号都为 0。',
    title: 'Turn attention into position IDs', titleZh: '把 attention 算成 position ID',
    mobileTitle: 'running total − 1, then × attention', mobileTitleZh: '先算累计值 − 1，再乘 attention',
    foot: 'Constructed IDs · positions come from attention, not from pad ID values.', footZh: '构造 ID · 位置编号由 attention 推导，不看填充 ID 的数值。',
    mobileFoot: 'Constructed · positions come from attention.', mobileFootZh: '构造例 · 位置编号由 attention 推导。',
    phaseCount: 6, desktopH: 650, phoneH: 920,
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg class:position-step={step === 4} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="58" class="label">{t(phone ? 'One loop per request · gather waits for both' : 'Each request gets its own loop; gather waits for both.', phone ? '每个请求各走一个 loop · gather 等两个结果' : '每个请求各走一个 loop；gather 等两个结果都出来。')}</text>
        {#each N.AGENT_BATCH.rows as row, i}
          {@const x = phone ? 18 : 36 + i * 348}
          {@const y = phone ? 90 + i * 180 : 100}
          <g opacity={phase >= i ? 1 : 0} class="reveal" data-request={row.id}>
            <rect {x} {y} width={phone ? 264 : 300} height="160" rx="11" fill="var(--panel)" stroke={i === 0 ? 'var(--accent)' : 'var(--gen)'} />
            <text x={x + 16} y={y + 30} class="small strong">{row.id} · {t('one AgentLoop', '一个 AgentLoop')}</text>
            <text x={x + 16} y={y + 64} class="tiny">{t('prompt', 'prompt')} · {row.prompt.length}</text>
            <text x={x + 16} y={y + 88} class="mono">{row.prompt.join(' ')}</text>
            <text x={x + 16} y={y + 120} class="tiny">{t('response', 'response')} · {row.response.length}</text>
            <text x={x + 16} y={y + 144} class="mono">{row.response.join(' ')}</text>
          </g>
        {/each}
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          {#if phone}
            <line x1="150" y1="430" x2="150" y2="452" stroke="var(--muted)" stroke-width="2" />
            <rect x="45" y="456" width="210" height="60" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="482" text-anchor="middle" class="small strong">asyncio.gather</text>
            <text x="150" y="504" text-anchor="middle" class="tiny">{t('both outputs ready', '两个输出都就绪')}</text>
          {:else}
            <line x1="186" y1="260" x2="300" y2="320" stroke="var(--muted)" stroke-width="2" />
            <line x1="534" y1="260" x2="420" y2="320" stroke="var(--muted)" stroke-width="2" />
            <rect x="210" y="320" width="300" height="66" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="360" y="348" text-anchor="middle" class="small strong">asyncio.gather</text>
            <text x="360" y="372" text-anchor="middle" class="tiny">{t('both outputs ready', '两个输出都就绪')}</text>
          {/if}
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x={phone ? 18 : 36} y={phone ? 550 : 430} width={phone ? 264 : 648} height={phone ? 124 : 108} rx="11" fill="var(--bg)" stroke="var(--line)" />
          {#if phone}
            <text x="150" y="578" text-anchor="middle" class="tiny">2 × 3 prompt + 2 × 3 response</text>
            <text x="150" y="602" text-anchor="middle" class="small strong">= {N.AGENT_BATCH.batchCells} {t('cells', '格')}</text>
            <text x="150" y="630" text-anchor="middle" class="result">{N.AGENT_BATCH.realTokens} real + {N.AGENT_BATCH.padTokens} pad = 12</text>
            <text x="150" y="656" text-anchor="middle" class="tiny">{t('rectangular = same cells per row', '矩形 = 每一行都有相同格数')}</text>
          {:else}
            <text x="360" y="460" text-anchor="middle" class="small">2 × {N.AGENT_BATCH.promptLength} {t('prompt cells', '个 prompt 格')} + 2 × {N.AGENT_BATCH.responseLength} {t('response cells', '个 response 格')} = {N.AGENT_BATCH.batchCells}</text>
            <text x="360" y="492" text-anchor="middle" class="result">{N.AGENT_BATCH.realTokens} real + {N.AGENT_BATCH.padTokens} pad = {N.AGENT_BATCH.batchCells}</text>
            <text x="360" y="520" text-anchor="middle" class="tiny">{t('rectangular = every row has the same number of cells', '矩形 = 每一行都有相同格数')}</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small strong">{t('Next: which side gets the prompt pads?', '下一步：prompt 的补格放在哪边？')}</text>
      {/if}
      {#if step === 1}
        <text x={phone ? 18 : 36} y="58" class="label">{t('padding_side = left · pads come before real tokens', 'padding_side = left · 补格放在真实 token 前面')}</text>
        <text x={phone ? 18 : 36} y="94" class="small strong">prompt_ids</text>
        {#each N.AGENT_BATCH.rows as row, i}
          {@const rowY = phone ? 120 + i * 130 : 110 + i * 100}
          {@const cellX = (j: number) => phone ? 36 + j * 72 : 170 + j * 150}
          <text x={phone ? 18 : 36} y={rowY + 34} class="small strong">{row.id}</text>
          {#if i === 1 && phase === 0}
            <rect x={cellX(0)} y={rowY} width={phone ? 206 : 430} height="54" rx="7" fill="var(--panel)" stroke="var(--line)" />
            <text data-prompt-initial={row.id} x={cellX(0) + (phone ? 103 : 215)} y={rowY + 34} text-anchor="middle" class="mono">Q0 · {t('1 real prompt token', '1 个真实 prompt token')}</text>
          {:else}
            {#each row.promptIds as id, j}
              {@const isPad = j < N.AGENT_BATCH.promptLength - row.prompt.length}
              <rect x={cellX(j)} y={rowY} width={phone ? 62 : 130} height="54" rx="7" fill={isPad ? 'var(--bg)' : 'var(--accent-soft)'} stroke={isPad ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={isPad ? '4 3' : '0'} />
              <text data-prompt-id={`${row.id}-${j}`} x={cellX(j) + (phone ? 31 : 65)} y={rowY + 34} text-anchor="middle" class="mono">{id}</text>
            {/each}
          {/if}
        {/each}
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y={phone ? 410 : 340} class="small strong">prompt_attention_mask</text>
          {#each N.AGENT_BATCH.rows as row, i}
            {@const y = phone ? 450 + i * 90 : 380 + i * 70}
            {@const cellX = (j: number) => phone ? 36 + j * 72 : 170 + j * 150}
            <text x={phone ? 18 : 36} {y} class="small strong">{row.id}</text>
            {#each row.promptAttention as value, j}
              <text data-prompt-attention={`${row.id}-${j}`} x={cellX(j) + (phone ? 31 : 65)} {y} text-anchor="middle" class="result">{value}</text>
            {/each}
          {/each}
          <text x={phone ? 18 : 36} y={phone ? 560 : 470} class="tiny">{t('0 = left pad · 1 = real prompt token', '0 = 左侧补格 · 1 = 真实 prompt token')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          {#if phone}
            <text x="150" y="614" text-anchor="middle" class="small strong">r1: 2 left pads + Q0 = 3 cells</text>
            <text x="150" y="644" text-anchor="middle" class="tiny">{t('Q0 stays in the last column', 'Q0 仍在最后一列')}</text>
          {:else}
            <text x="360" y="520" text-anchor="middle" class="result">r1: 2 left pads + Q0 = 3 cells</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small strong">{t('Next: which side gets the response pads?', '下一步：response 的补格放在哪边？')}</text>
      {/if}
      {#if step === 2}
        <text x={phone ? 18 : 36} y="58" class="label">{t('padding_side = right · pads come after real tokens', 'padding_side = right · 补格放在真实 token 后面')}</text>
        {#each N.AGENT_BATCH.rows as row, i}
          {@const cardX = phone ? 18 : 36 + i * 348}
          {@const cardY = phone ? 90 + i * 280 : 100}
          {@const cellX = (j: number) => cardX + 12 + j * (phone ? 76 : 88)}
          <rect x={cardX} y={cardY} width={phone ? 264 : 300} height="260" rx="11" fill="var(--panel)" stroke={i === 0 ? 'var(--accent)' : 'var(--gen)'} />
          <text x={cardX + 12} y={cardY + 28} class="small strong">{row.id}</text>
          <text x={cardX + 12} y={cardY + 56} class="tiny">response_ids</text>
          {#each (i === 1 && phase === 0 ? row.response : row.responseIds) as id, j}
            {@const isPad = j >= row.response.length}
            <rect x={cellX(j)} y={cardY + 64} width={phone ? 68 : 80} height="30" rx="5" fill={isPad ? 'var(--bg)' : row.responseMask[j] === 1 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={isPad ? 'var(--muted)' : row.responseMask[j] === 1 ? 'var(--accent)' : 'var(--gen)'} stroke-dasharray={isPad ? '4 3' : '0'} />
            <text data-response-id={`${row.id}-${j}`} x={cellX(j) + (phone ? 34 : 40)} y={cardY + 85} text-anchor="middle" class="mono">{id}</text>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <text x={cardX + 12} y={cardY + 106} class="tiny">padded raw response_mask</text>
            {#each row.rawResponseMask as value, j}
              {@const isPad = j >= row.response.length}
              <rect x={cellX(j)} y={cardY + 114} width={phone ? 68 : 80} height="30" rx="5" fill={isPad ? 'var(--bg)' : value === 1 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={isPad ? 'var(--muted)' : value === 1 ? 'var(--accent)' : 'var(--gen)'} stroke-dasharray={isPad ? '4 3' : '0'} />
              <text data-raw-response-mask={`${row.id}-${j}`} x={cellX(j) + (phone ? 34 : 40)} y={cardY + 135} text-anchor="middle" class="mono">{value ?? 'p'}</text>
            {/each}
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x={cardX + 12} y={cardY + 156} class="tiny">response_attention_mask</text>
            {#each row.responseAttention as value, j}
              <rect x={cellX(j)} y={cardY + 164} width={phone ? 68 : 80} height="30" rx="5" fill="var(--bg)" stroke="var(--line)" />
              <text data-response-attention={`${row.id}-${j}`} x={cellX(j) + (phone ? 34 : 40)} y={cardY + 185} text-anchor="middle" class="mono">{value}</text>
            {/each}
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <text x={cardX + 12} y={cardY + 206} class="tiny">final response_mask</text>
            {#each row.finalResponseMask as value, j}
              {@const isPad = j >= row.response.length}
              <rect x={cellX(j)} y={cardY + 214} width={phone ? 68 : 80} height="30" rx="5" fill={isPad ? 'var(--bg)' : value === 1 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={isPad ? 'var(--muted)' : value === 1 ? 'var(--accent)' : 'var(--gen)'} stroke-dasharray={isPad ? '4 3' : '0'} />
              <text data-final-response-mask={`${row.id}-${j}`} x={cellX(j) + (phone ? 34 : 40)} y={cardY + 235} text-anchor="middle" class="mono">{value}</text>
            {/each}
          </g>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          {#if phone}
            <text x="150" y="662" text-anchor="middle" class="tiny">final mask = padded raw mask</text>
            <text x="150" y="684" text-anchor="middle" class="tiny">× response_attention_mask</text>
          {:else}
            <text x="360" y="410" text-anchor="middle" class="small">final response_mask = padded raw mask × response_attention_mask</text>
            <text x="360" y="464" text-anchor="middle" class="result">r1: B0 + 2 right pads = 3 cells · final mask 1 0 0</text>
            <text x="360" y="500" text-anchor="middle" class="tiny">{t('blue = model · orange = tool · dashed grey = pad', '蓝 = 模型 · 橙 = 工具 · 灰色虚线 = 补格')}</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small strong">{t('Next: how do prompt and response become one row?', '下一步：prompt 和 response 怎样拼成一行？')}</text>
      {/if}
      {#if step === 3}
        <text x={phone ? 18 : 36} y="58" class="label">{t('torch.cat(..., dim=1) = join to the right in the same row', 'torch.cat(..., dim=1) = 在同一行向右拼接')}</text>
        {#each N.AGENT_BATCH.rows as row, i}
          {@const cardX = phone ? 18 : 36 + i * 348}
          {@const cardY = phone ? 90 + i * 320 : 100}
          {@const inputCellX = (j: number) => cardX + 12 + j * (phone ? 76 : 88)}
          {@const outputCellX = (j: number) => cardX + 12 + j * (phone ? 38 : 44)}
          <g opacity={phase >= i ? 1 : 0} class="reveal" data-request={row.id}>
            <rect x={cardX} y={cardY} width={phone ? 264 : 300} height="300" rx="11" fill="var(--panel)" stroke={i === 0 ? 'var(--accent)' : 'var(--gen)'} />
            <text x={cardX + 12} y={cardY + 28} class="small strong">{row.id}</text>
            <text x={cardX + 12} y={cardY + 56} class="tiny">prompt_ids</text>
            {#each row.promptIds as id, j}
              {@const isPad = j < N.AGENT_BATCH.promptLength - row.prompt.length}
              <rect x={inputCellX(j)} y={cardY + 64} width={phone ? 68 : 80} height="30" rx="5" fill={isPad ? 'var(--bg)' : 'var(--accent-soft)'} stroke={isPad ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={isPad ? '4 3' : '0'} />
              <text x={inputCellX(j) + (phone ? 34 : 40)} y={cardY + 85} text-anchor="middle" class="mono">{id}</text>
            {/each}
            <text x={cardX + 12} y={cardY + 112} class="tiny">response_ids</text>
            {#each row.responseIds as id, j}
              {@const isPad = j >= row.response.length}
              <rect x={inputCellX(j)} y={cardY + 120} width={phone ? 68 : 80} height="30" rx="5" fill={isPad ? 'var(--bg)' : row.responseMask[j] === 1 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={isPad ? 'var(--muted)' : row.responseMask[j] === 1 ? 'var(--accent)' : 'var(--gen)'} stroke-dasharray={isPad ? '4 3' : '0'} />
              <text x={inputCellX(j) + (phone ? 34 : 40)} y={cardY + 141} text-anchor="middle" class="mono">{id}</text>
            {/each}
            <g opacity={phase >= 2 ? 1 : 0} class="reveal">
              <text x={cardX + 12} y={cardY + 184} class="tiny">input_ids = prompt + response</text>
              {#each row.inputIds as id, j}
                {@const isPad = id === 'p'}
                {@const isTool = j >= N.AGENT_BATCH.promptLength && row.responseMask[j - N.AGENT_BATCH.promptLength] === 0}
                <rect x={outputCellX(j)} y={cardY + 192} width={phone ? 34 : 40} height="30" rx="4" fill={isPad ? 'var(--bg)' : isTool ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={isPad ? 'var(--muted)' : isTool ? 'var(--gen)' : 'var(--accent)'} stroke-dasharray={isPad ? '4 3' : '0'} />
                <text data-input-id={`${row.id}-${j}`} x={outputCellX(j) + (phone ? 17 : 20)} y={cardY + 213} text-anchor="middle" class="mono">{id}</text>
              {/each}
            </g>
            <g opacity={phase >= 3 ? 1 : 0} class="reveal">
              <text x={cardX + 12} y={cardY + 244} class="tiny">attention_mask</text>
              {#each row.attention as value, j}
                <rect x={outputCellX(j)} y={cardY + 252} width={phone ? 34 : 40} height="30" rx="4" fill="var(--bg)" stroke="var(--line)" />
                <text data-full-attention={`${row.id}-${j}`} x={outputCellX(j) + (phone ? 17 : 20)} y={cardY + 273} text-anchor="middle" class="mono">{value}</text>
              {/each}
            </g>
          </g>
        {/each}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          {#if phone}
            <text x="150" y="752" text-anchor="middle" class="tiny">input_ids = [prompt_ids | response_ids]</text>
            <text x="150" y="778" text-anchor="middle" class="tiny">attention = [prompt attention | response attention]</text>
            <text x="150" y="824" text-anchor="middle" class="result">2 rows × 6 cells</text>
          {:else}
            <text x="360" y="460" text-anchor="middle" class="small">input_ids = [prompt_ids | response_ids]</text>
            <text x="360" y="490" text-anchor="middle" class="small">attention_mask = [prompt_attention | response_attention]</text>
            <text x="360" y="540" text-anchor="middle" class="result">2 rows × ({N.AGENT_BATCH.promptLength} prompt + {N.AGENT_BATCH.responseLength} response) = 2 × 6</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small strong">{t('Next: which position does each real token get?', '下一步：每个真实 token 分到哪个位置编号？')}</text>
      {/if}
      {#if step === 4}
        <text x={phone ? 18 : 36} y="58" class="label">{t('cumsum = running total of real tokens seen so far', 'cumsum = 到这一格为止，见过的真实 token 总数')}</text>
        {#if phone}
          <text x="18" y="86" class="tiny">position_ids = (attention.cumsum(dim=1) − 1)</text>
          <text x="18" y="110" class="tiny">× attention</text>
        {:else}
          <text x="36" y="90" class="mono">position_ids = (attention.cumsum(dim=1) − 1) × attention</text>
        {/if}
        {#each N.AGENT_BATCH.rows as row, i}
          {@const start = i * 3}
          {@const cardX = phone ? 18 : 36 + i * 348}
          {@const cardY = phone ? 150 + i * 320 : 150}
          {@const cellX = (j: number) => cardX + 12 + j * (phone ? 38 : 44)}
          <g opacity={phase >= start ? 1 : 0} class="reveal" data-request={row.id}>
            <rect x={cardX} y={cardY} width={phone ? 264 : 300} height="280" rx="11" fill="var(--panel)" stroke={i === 0 ? 'var(--accent)' : 'var(--gen)'} />
            <text x={cardX + 12} y={cardY + 28} class="small strong">{row.id}</text>
            <text x={cardX + 12} y={cardY + 56} class="tiny">input_ids</text>
            {#each row.inputIds as id, j}
              {@const isPad = id === 'p'}
              {@const isTool = j >= N.AGENT_BATCH.promptLength && row.responseMask[j - N.AGENT_BATCH.promptLength] === 0}
              <rect x={cellX(j)} y={cardY + 64} width={phone ? 34 : 40} height="30" rx="4" fill={isPad ? 'var(--bg)' : isTool ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={isPad ? 'var(--muted)' : isTool ? 'var(--gen)' : 'var(--accent)'} stroke-dasharray={isPad ? '4 3' : '0'} />
              <text data-input-id={`${row.id}-${j}`} x={cellX(j) + (phone ? 17 : 20)} y={cardY + 85} text-anchor="middle" class="mono">{id}</text>
            {/each}
            <text x={cardX + 12} y={cardY + 112} class="tiny">attention_mask</text>
            {#each row.attention as value, j}
              <rect x={cellX(j)} y={cardY + 120} width={phone ? 34 : 40} height="30" rx="4" fill="var(--bg)" stroke="var(--line)" />
              <text data-full-attention={`${row.id}-${j}`} x={cellX(j) + (phone ? 17 : 20)} y={cardY + 141} text-anchor="middle" class="mono">{value}</text>
            {/each}
            <g opacity={phase >= start + 1 ? 1 : 0} class="reveal">
              <text x={cardX + 12} y={cardY + 168} class="tiny">running = cumsum(attention)</text>
              {#each row.running as value, j}
                <rect x={cellX(j)} y={cardY + 176} width={phone ? 34 : 40} height="30" rx="4" fill="var(--bg)" stroke="var(--line)" />
                <text data-running={`${row.id}-${j}`} x={cellX(j) + (phone ? 17 : 20)} y={cardY + 197} text-anchor="middle" class="mono">{value}</text>
              {/each}
            </g>
            <g opacity={phase >= start + 2 ? 1 : 0} class="reveal">
              <text x={cardX + 12} y={cardY + 224} class="tiny">position_ids = (running − 1) × attention</text>
              {#each row.positionIds as value, j}
                {@const isPad = row.attention[j] === 0}
                <rect x={cellX(j)} y={cardY + 232} width={phone ? 34 : 40} height="30" rx="4" fill={isPad ? 'var(--bg)' : 'var(--accent-soft)'} stroke={isPad ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={isPad ? '4 3' : '0'} />
                <text data-position-id={`${row.id}-${j}`} x={cellX(j) + (phone ? 17 : 20)} y={cardY + 253} text-anchor="middle" class="mono">{value}</text>
              {/each}
            </g>
          </g>
        {/each}
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          {#if !phone}<text x="360" y="500" text-anchor="middle" class="small">{t('Every pad multiplies by attention 0, so its position is 0.', '每个补格都乘 attention 0，所以位置编号为 0。')}</text>{/if}
        </g>
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          {#if phone}
            <text x="150" y={H - 66} text-anchor="middle" class="small strong">Chapter complete · 4 pads → position 0</text>
            <text x="150" y={H - 42} text-anchor="middle" class="tiny">Q0: position 0 · B0: position 1</text>
          {:else}
            <text x="360" y={H - 42} text-anchor="middle" class="small strong">Chapter complete · 4 pads get position 0; Q0 and B0 stay 0 and 1</text>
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
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .mono, .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .result { font-size: 15px; }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) {
    .footnote { font-size: 14px; }
    .position-step .tiny { font-size: 13px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
