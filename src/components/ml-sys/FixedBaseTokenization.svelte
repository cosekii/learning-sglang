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
  const T = N.AGENT_TOKENIZATION;
  const O = N.OVER_SAMPLE;
  const nextTargetIds = O.requestIds.slice(0, O.target).join(' ');
  const nextRunningIds = O.requestIds.slice(O.target).join(' ');
  const nextRunningQuestion = O.requestIds.slice(O.target).join(' and ');
  const steps = [{
    caption: `Assistant and tool messages add ${T.totalTokens} response tokens. Only the ${T.assistantTokens} assistant tokens enter loss; tool tokens stay as context.`,
    captionZh: `assistant 和 tool 新增 ${T.totalTokens} 个 response token。只有 ${T.assistantTokens} 个 assistant token 参与 loss，tool token 只作上下文。`,
    title: 'Ten new tokens, but only seven train', titleZh: '新增 10 个 token，只有 7 个参与训练',
    mobileTitle: '10 new tokens · 7 enter loss', mobileTitleZh: '10 个新 token · 7 个参与 loss',
    foot: 'Constructed symbolic IDs · not output from a tokenizer run.', footZh: '构造的符号 ID · 未运行真实 tokenizer。',
    mobileFoot: 'Constructed IDs · no tokenizer run.', mobileFootZh: '构造 ID · 未运行 tokenizer。',
    phaseCount: 4, desktopH: 630, phoneH: 460,
  }, {
    caption: `One encode call returns ${T.newlineTogetherId} for both newlines. Two calls return ${T.newlineSeparateIds[0]} each, and joining those ID lists does not merge them.`,
    captionZh: `一次 encode 把两个换行变成 ${T.newlineTogetherId}。两次 encode 各得到 ${T.newlineSeparateIds[0]}，拼接 ID 也不会合并。`,
    title: 'One text join, two different ID lists', titleZh: '同一个文字接缝，两列不同的 ID',
    mobileTitle: 'Same text · different IDs', mobileTitleZh: '同样的文字 · 不同的 ID',
    foot: 'Documented Qwen tokenizer example · not rerun locally.', footZh: '来源文章中的 Qwen 分词例 · 本地未重跑。',
    mobileFoot: 'Documented example · not rerun.', mobileFootZh: '来源例 · 本地未重跑。',
    phaseCount: 4, desktopH: 560, phoneH: 470,
  }, {
    caption: 'Render before and after one tool message. Slice the new characters, then encode them with loss mask 0.',
    captionZh: '先渲染 tool 加入前后的文本。切出新增文字，再编码成 ID，并标 loss mask 0。',
    title: 'Slice text first, then encode the delta', titleZh: '先切文字，再编码 delta',
    mobileTitle: 'Text slice → encode → mask', mobileTitleZh: '切文字 → 编码 → mask',
    foot: 'First delta idea · schematic formatted strings, not a tokenizer run.', footZh: '最初的 delta 思路 · 格式化字符串为示意，未运行 tokenizer。',
    mobileFoot: 'First delta idea · schematic strings.', mobileFootZh: '最初思路 · 示意字符串。',
    phaseCount: 5, desktopH: 670, phoneH: 510,
  }, {
    caption: 'A new QwQ-32B example adds user U2. Old reasoning disappears, the old answer stays, and suffix extraction breaks.',
    captionZh: '新的 QwQ-32B 构造例加入 user U2。旧 reasoning 被删掉，旧回答保留，后缀切分失效。',
    title: 'When the old prefix moves', titleZh: '旧前缀发生变化',
    mobileTitle: 'The old prefix changes', mobileTitleZh: '旧前缀变了',
    foot: 'QwQ-32B documented rendering · reasoning means the model\'s scratch work.', footZh: 'QwQ-32B 的来源渲染例 · reasoning 是模型的草稿。',
    mobileFoot: 'QwQ-32B example · reasoning = scratch work.', mobileFootZh: 'QwQ-32B 例 · reasoning 是草稿。',
    phaseCount: 4, desktopH: 610, phoneH: 790,
  }, {
    caption: "Step 1's rollout returns with a fixed 22-character base. Assistant measures offset 33 with an 11-character prompt; tool uses 22.",
    captionZh: '回到第 1 步的 rollout，固定基础对话长 22 字符。assistant 用 11 字符 generation prompt 量出 33 偏移，tool 用 22。',
    title: 'Use a base that never changes', titleZh: '使用不变的基础对话',
    mobileTitle: 'One fixed base for every message', mobileTitleZh: '每条消息都用同一基础对话',
    foot: 'Constructed serialization and symbolic IDs · not template output or a tokenizer run.', footZh: '构造的序列化字符串和符号 ID · 不是模板输出，未运行 tokenizer。',
    mobileFoot: 'Constructed strings and IDs · no tokenizer run.', mobileFootZh: '构造字符串和 ID · 未运行 tokenizer。',
    phaseCount: 5, desktopH: 700, phoneH: 920,
  }, {
    caption: 'The final check compares joined deltas with full tokenization. Different IDs only warn; training still uses the joined IDs.',
    captionZh: '最后检查拼接增量与完整分词是否一致。ID 不同只报警；训练仍用拼接 ID。',
    title: 'Compare two ID lists at the end', titleZh: '最后对照两列 ID',
    mobileTitle: 'Joined IDs versus full IDs', mobileTitleZh: '拼接 ID 对照完整 ID',
    foot: 'Check finds unequal lists, not the correct one · warning frequency not measured.', footZh: '检查只发现 ID 不同，不能判断哪列正确 · 报警频率未测量。',
    mobileFoot: 'No correctness verdict · frequency unmeasured.', mobileFootZh: '不判断哪列正确 · 频率未测量。',
    phaseCount: 5, desktopH: 630, phoneH: 268,
  }, {
    caption: 'After the tool, the next prompt has eight or six response IDs. B0 B1 arrives later; training keeps ten.',
    captionZh: 'tool 后，下一轮 prompt 有 8 个或 6 个 response ID。B0 B1 随后生成；训练仍保留 10 个。',
    title: 'Choose which history rollout sees', titleZh: '选择 rollout 看到的历史',
    mobileTitle: 'Which history does rollout see?', mobileTitleZh: 'rollout 看到哪份历史？',
    foot: 'False is this config\'s default · constructed response-only counts · no timing claim.', footZh: 'False 是这份配置的默认值 · 构造的 response 计数 · 不计时。',
    mobileFoot: 'Config-specific default · response-only counts.', mobileFootZh: '默认值限这份配置 · 只数 response ID。',
    phaseCount: 5, desktopH: 700, phoneH: 230,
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
  const fillFor = (mask: number | null) => mask === null ? 'var(--panel)' : mask === 1 ? 'var(--accent-soft)' : 'var(--gen-soft)';
  const strokeFor = (mask: number | null) => mask === null ? 'var(--line)' : mask === 1 ? 'var(--accent)' : 'var(--gen)';
</script>

{#snippet tokenRow(ids: string[], mask: (number | null)[], x: number, y: number, cellW: number, name: string)}
  {#each ids as id, i}
    <rect x={x + i * cellW} {y} width={cellW - 3} height="38" rx="5" fill={fillFor(mask[i])} stroke={strokeFor(mask[i])} />
    <text data-token-row={name} x={x + i * cellW + (cellW - 3) / 2} y={y + 25} text-anchor="middle" class="mono">{id}</text>
  {/each}
{/snippet}

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg class:delta-step={step === 2} class:fixed-base-step={step === 4} class:warning-step={step === 5} class:timeline-step={step === 6} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 30} y="60" class="label">{phone ? t('Who wrote each token?', '每个 token 是谁写的？') : t('The flat IDs must remember who wrote each token.', '摊平后的 ID 仍要记住每个 token 是谁写的。')}</text>
        <rect x={phone ? 20 : 30} y={phone ? 66 : 82} width={phone ? 260 : 660} height={phone ? 116 : 174} rx="11" fill="var(--bg)" stroke="var(--line)" />
        {#if !phone}<text x="46" y="104" class="tiny strong">{t('ONE CONSTRUCTED ROLLOUT', '一个构造的 rollout')}</text>{/if}
        <text x={phone ? 32 : 674} y={phone ? 82 : 104} text-anchor={phone ? 'start' : 'end'} class="tiny">user → assistant → tool → assistant</text>
        {#each [
          { role: 'user', en: 'What is 2 + 2?', zh: '2 + 2 等于多少？', ids: ['U0', 'U1'] },
          { role: 'assistant', en: 'Think, then call calculator', zh: '先思考，再调用计算器', ids: T.firstAssistant },
          { role: 'tool', en: 'calculator: 4', zh: '计算器：4', ids: T.tool },
          { role: 'assistant', en: 'The answer is 4.', zh: '答案是 4。', ids: T.followUp },
        ] as message, i}
          {@const x = phone ? 28 : 40}
          {@const y = phone ? 88 + i * 24 : 114 + i * 32}
          <rect data-dialogue={i} data-role={message.role} {x} {y} width={phone ? 244 : 640} height={phone ? 20 : 30} rx="6" fill={message.role === 'tool' ? 'var(--gen-soft)' : message.role === 'user' ? 'var(--panel)' : 'var(--accent-soft)'} stroke={message.role === 'tool' ? 'var(--gen)' : message.role === 'user' ? 'var(--line)' : 'var(--accent)'} />
          <text x={x + 8} y={y + (phone ? 15 : 20)} class="tiny strong">{message.role}</text>
          <text x={x + (phone ? 68 : 80)} y={y + (phone ? 15 : 20)} class="tiny">{t(message.en, message.zh)}</text>
          {#if !phone || i === 0}<text x={x + (phone ? 236 : 620)} y={y + (phone ? 15 : 20)} text-anchor="end" class="mono">{message.ids.join(' ')}</text>{/if}
        {/each}
        <text x={phone ? 32 : 46} y={phone ? 196 : 278} class={phone ? 'mono' : 'tiny'}>{phone ? t('U = user prompt · R/A = first assistant', 'U = user 提问 · R/A = 第一条 assistant') : t('U = user prompt · R/A = first assistant: reasoning / call', 'U = user 提问 · R/A = 第一条 assistant：思考草稿 / 调用')}</text>
        <text x={phone ? 32 : 46} y={phone ? 212 : 298} class={phone ? 'mono' : 'tiny'}>{phone ? t('reasoning/call · T = tool · B = assistant 2', '思考草稿 / 调用 · T = tool · B = 后续 assistant') : t('T = tool result · B = follow-up assistant', 'T = tool 返回 · B = 后续 assistant')}</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={phone ? 20 : 30} y={phone ? 232 : 326} class="small strong">{phone ? t('Response IDs · U stays in prompt', 'response ID · U 留在 prompt') : t('Flattened response IDs · user U0 U1 stays in the prompt', '摊平后的 response ID · user 的 U0 U1 留在 prompt')}</text>
          {@render tokenRow(T.response, T.lossMask, phone ? 25 : 60, phone ? 248 : 342, phone ? 25 : 60, 'flat')}
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 20 : 30} y={phone ? 306 : 418} class="small strong">loss_mask</text>
          {@render tokenRow(T.response.map((_, i) => String(T.lossMask[i])), T.lossMask, phone ? 25 : 60, phone ? 322 : 434, phone ? 25 : 60, 'loss')}
          <text x={W / 2} y={phone ? 380 : 488} text-anchor="middle" class="small">{phone ? t('1 = learn · 0 = context only', '1 = 学习 · 0 = 只作上下文') : t('loss 1 = learn from this token · loss 0 = read as context only', 'loss 1 = 学习这个 token · loss 0 = 只读作上下文')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text data-context-result="true" x={W / 2} y={phone ? 402 : 540} text-anchor="middle" class="result">{phone ? t(`${T.assistantTokens} assistant → 1 · ${T.toolTokens} tool → context`, `${T.assistantTokens} assistant → 1 · ${T.toolTokens} tool → 上下文`) : t(`${T.assistantTokens} assistant → loss 1 · ${T.toolTokens} tool → context, loss 0`, `${T.assistantTokens} 个 assistant → loss 1 · ${T.toolTokens} 个 tool → 上下文，loss 0`)}</text>
          <text x={W / 2} y={phone ? 426 : 582} text-anchor="middle" class="small strong">{phone ? t('Next: IDs at a text join?', '下一步：文字接缝处的 ID？') : t('Next: what can change IDs at a text join?', '下一步：文字接缝会怎样改变 ID？')}</text>
        </g>
      {/if}
      {#if step === 1}
        <text x={phone ? 18 : 30} y={phone ? 50 : 56} class="label">{phone ? t('encode = text → IDs', 'encode = 文字 → ID') : t('encode turns text into IDs.', 'encode 把文字变成 ID。')}</text>
        <text x={phone ? 18 : 30} y={phone ? 68 : 76} class="label">{phone ? t('One call or two at the newline join?', '两个换行：一次调用，还是两次？') : t('The two newlines can share one call or split across two.', '两个换行可以在同一次调用里，也可以分到两次调用。')}</text>
        <rect x={phone ? 20 : 30} y={phone ? 80 : 88} width={phone ? 260 : 660} height={phone ? 70 : 92} rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 34 : 46} y={phone ? 100 : 114} class="mono">{t('prefix (before) = "1 + 1 = 2\\n"', 'prefix（前段）= "1 + 1 = 2\\n"')}</text>
        <text x={phone ? 34 : 46} y={phone ? 122 : 138} class="mono">{t('suffix (after) = "\\n</tool_response>"', 'suffix（后段）= "\\n</tool_response>"')}</text>
        <text x={phone ? 34 : 46} y={phone ? 142 : 162} class="mono">{phone ? '→ "1 + 1 = 2\\n\\n</tool_response>"' : 'prefix + suffix → "1 + 1 = 2\\n\\n</tool_response>"'}</text>
        {#each [0, 1] as panel}
          {@const x = phone ? 20 : 30 + panel * 345}
          {@const y = phone ? 160 + panel * 110 : 198}
          <rect {x} {y} width={phone ? 260 : 315} height={phone ? 96 : 200} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={x + 16} y={y + (phone ? 18 : 26)} class="small strong">{panel === 0 ? t('ONE CALL', '一次调用') : t('TWO CALLS, THEN JOIN IDS', '两次调用，再拼接 ID')}</text>
          <text x={x + 16} y={y + (phone ? 40 : 58)} class="mono">{panel === 0 ? 'encode(prefix + suffix)' : 'encode(prefix) ++ encode(suffix)'}</text>
          <text x={x + 16} y={y + (phone ? 60 : 86)} class="tiny">{panel === 0 ? t('one call sees both newlines', '一次调用看到两个换行') : t('++ joins ID lists · | = call boundary', '++ 拼接 ID 列 · | 是调用边界')}</text>
          <g opacity={phase >= panel + 1 ? 1 : 0} class="reveal">
            {#if !phone}<text x={x + 16} y={y + 114} class="small">{t('at the newline join', '换行接缝处')}</text>{/if}
            <text data-newline-ids={panel} x={x + 16} y={y + (phone ? 82 : 146)} class="result">{panel === 0 ? `… ${T.newlineTogetherId} …` : `… ${T.newlineSeparateIds.join(' | ')} …`}</text>
          </g>
          {#if !phone}<text x={x + 16} y={y + 178} class="tiny">{t('decodes to the same two newlines', '都解码为同样的两个换行')}</text>{/if}
        {/each}
        {#if phone}<text x={W / 2} y="386" text-anchor="middle" class="tiny">{t('Both routes decode to the same two newlines.', '两条路径都解码为同样的两个换行。')}</text>{/if}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 412 : 452} text-anchor="middle" class="result">{t('same text ≠ same IDs', '文字相同 ≠ ID 相同')}</text>
          <text x={W / 2} y={phone ? 438 : 492} text-anchor="middle" class="small strong">{t('Next: take only the suffix added by one message.', '下一步：只取一条消息新增的后缀。')}</text>
        </g>
      {/if}
      {#if step === 2}
        <text x={phone ? 18 : 30} y={phone ? 50 : 56} class="label">{t('template = messages → text', 'template = 消息 → 文字')}</text>
        <text x={phone ? 18 : 30} y={phone ? 70 : 76} class="tiny">{t('encode = text → IDs · ⏎ = newline', 'encode = 文字 → ID · ⏎ = 换行')}</text>
        <g opacity={phase >= 0 ? 1 : 0} class="reveal">
          <rect x={phone ? 12 : 30} y={phone ? 78 : 86} width={phone ? 276 : 660} height={phone ? 58 : 100} rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x={phone ? 22 : 46} y={phone ? 98 : 116} class="small strong">prev = template(messages[:i])</text>
          <text data-delta-prev="true" x={phone ? 22 : 46} y={phone ? 124 : 150} class="mono">"{T.deltaPrev}"</text>
          {#if !phone}<text x="46" y="174" class="tiny">{t('before the tool message', 'tool 消息加入前')}</text>{/if}
        </g>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <rect x={phone ? 12 : 30} y={phone ? 144 : 206} width={phone ? 276 : 660} height={phone ? 64 : 100} rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x={phone ? 22 : 46} y={phone ? 164 : 236} class="small strong">curr = template(messages[:i+1])</text>
          <text data-delta-curr="true" x={phone ? 22 : 46} y={phone ? 188 : 270} class="mono">"{T.deltaCurr}"</text>
          {#if !phone}<text x="46" y="294" class="tiny">{t('same old text + one tool suffix', '旧文字不变 + 一个 tool 后缀')}</text>{/if}
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <rect x={phone ? 12 : 30} y={phone ? 216 : 326} width={phone ? 276 : 660} height={phone ? 82 : 124} rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 22 : 46} y={phone ? 236 : 356} class="small strong">delta = curr[len(prev):]</text>
          <text x={phone ? 22 : 46} y={phone ? 260 : 386} class="mono">len(prev) = {T.deltaOffset} {t('characters', '个字符')}{phone ? t(' · not tokens', ' · 不是 token') : ''}</text>
          <text data-delta-suffix="true" x={phone ? 22 : 46} y={phone ? 284 : 416} class="mono">curr[{T.deltaOffset}:] = "{T.deltaToolSuffix}"</text>
          {#if !phone}<text x="46" y="438" class="tiny">{t(`${T.deltaOffset} counts characters, not tokens.`, `${T.deltaOffset} 数的是字符，不是 token。`)}</text>{/if}
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x={phone ? 12 : 30} y={phone ? 310 : 470} width={phone ? 276 : 315} height={phone ? 64 : 150} rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text data-delta-tool-ids="true" x={phone ? 22 : 46} y={phone ? 334 : 500} class="small strong">{phone ? `encode(delta) → ${T.tool.join(' ')}` : 'encode(delta)'}</text>
          {#if !phone}<text x="46" y="536" class="result">→ {T.tool.join(' ')}</text>{/if}
          <text x={phone ? 22 : 46} y={phone ? 358 : 570} class="small">tool → loss_mask 0 0 0</text>
          {#if !phone}<text x="46" y="600" class="tiny">{t('context only', '只作上下文')}</text>{/if}
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <rect x={phone ? 12 : 375} y={phone ? 382 : 470} width={phone ? 276 : 315} height={phone ? 76 : 150} rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 22 : 391} y={phone ? 402 : 500} class="small strong">{t('next assistant · same steps', '下一条 assistant · 同样步骤')}</text>
          <text x={phone ? 22 : 391} y={phone ? 426 : 532} class="mono">encode("{T.deltaAssistantSuffix}")</text>
          <text data-delta-assistant-ids="true" x={phone ? 22 : 391} y={phone ? 450 : 564} class={phone ? 'small' : 'result'}>{phone ? `→ ${T.followUp.join(' ')} · loss_mask 1 1` : `→ ${T.followUp.join(' ')}`}</text>
          {#if !phone}<text x="391" y="598" class="small">assistant → loss_mask 1 1</text>{/if}
          <text x={W / 2} y={phone ? 486 : 640} text-anchor="middle" class="small strong">{phone ? t('Next: what if the old text changes?', '下一步：旧文字也变了怎么办？') : t('Next: what if adding a message also changes the old prefix?', '下一步：如果新消息同时改变旧前缀呢？')}</text>
        </g>
      {/if}
      {#if step === 3}
        <text x={phone ? 18 : 30} y={phone ? 50 : 56} class="label">{t('New constructed QwQ-32B example', '新的 QwQ-32B 构造例')}</text>
        <text x={phone ? 18 : 30} y={phone ? 70 : 76} class="tiny">{t('U = old user · U2 = new user', 'U = 旧 user · U2 = 新 user')}</text>
        <g opacity={phase >= 0 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 30} y={phone ? 88 : 96} width={phone ? 260 : 315} height="226" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 34 : 46} y={phone ? 118 : 126} class="small strong">{t('OLD ASSISTANT IS LAST', '旧 assistant 在最后')}</text>
          <text x={phone ? 34 : 46} y={phone ? 154 : 164} class="tiny">{t('prev · R = old reasoning · A = old answer', 'prev · R = 旧 reasoning · A = 旧回答')}</text>
          <text x={phone ? 34 : 46} y={phone ? 190 : 202} class="mono">U → {'<think> R0 R1'}</text>
          <text x={phone ? 34 : 46} y={phone ? 220 : 232} class="mono">{'</think> A0 A1 A2'}</text>
          <text x={phone ? 34 : 46} y={phone ? 274 : 284} class="tiny">{t('old reasoning is present', '旧 reasoning 还在')}</text>
        </g>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 375} y={phone ? 342 : 96} width={phone ? 260 : 315} height="226" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x={phone ? 34 : 391} y={phone ? 372 : 126} class="small strong">{t('AFTER NEW USER U2', '新 user U2 加入后')}</text>
          <text x={phone ? 34 : 391} y={phone ? 408 : 164} class="tiny">curr</text>
          <text x={phone ? 34 : 391} y={phone ? 444 : 202} class="mono">U → A0 A1 A2 → U2</text>
          <rect x={phone ? 34 : 391} y={phone ? 474 : 228} width={phone ? 190 : 190} height="42" rx="6" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="5 3" />
          <text x={phone ? 44 : 401} y={phone ? 501 : 255} class="tiny">R0 R1 · {t('removed', '被删掉')}</text>
          <text x={phone ? 34 : 391} y={phone ? 544 : 284} class="tiny">A0 A1 A2 · {t('kept', '保留')}</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 624 : 382} text-anchor="middle" class="result">curr ≠ prev + {t('new suffix', '新增后缀')}</text>
          <text x={W / 2} y={phone ? 658 : 420} text-anchor="middle" class="small">{t('The template rewrote text before the slice.', '模板改写了切片位置之前的文字。')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 714 : 492} text-anchor="middle" class="small strong">{phone ? t('Next: remove old assistants from the base.', '下一步：基础对话不放旧 assistant。') : t('Next: keep the base free of old assistant messages.', '下一步：基础对话里不放旧 assistant 消息。')}</text>
        </g>
      {/if}
      {#if step === 4}
        {@const joinedIds = phase >= 3 ? T.response : phase >= 2 ? [...T.firstAssistant, ...T.tool] : T.firstAssistant}
        {@const joinedCount = phase === 0 ? 0 : joinedIds.length}
        <text x={phone ? 18 : 30} y="60" class="label">{phone ? t('BASE = system + user · no old assistant', 'BASE = system + user · 不含旧 assistant') : t('BASE_CHAT_HISTORY = system + user · no old assistant content', 'BASE_CHAT_HISTORY = system + user · 不含旧 assistant 内容')}</text>
        <rect x={phone ? 20 : 180} y={phone ? 84 : 90} width={phone ? 260 : 360} height="90" rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={W / 2} y={phone ? 116 : 120} text-anchor="middle" class="mono">BASE = "{T.fixedBase}"</text>
        <text x={W / 2} y={phone ? 140 : 144} text-anchor="middle" class="tiny">len(BASE) = {T.fixedBaseOffset} {t('characters', '个字符')}</text>
        <text x={W / 2} y={phone ? 164 : 168} text-anchor="middle" class="tiny">{phone ? t('R/A = reasoning / call · T = tool · B = next', 'R/A = 思考草稿 / 调用 · T = tool · B = 后续') : t('R/A = reasoning / call · T = tool · B = follow-up', 'R/A = 思考草稿 / 调用 · T = tool · B = 后续 assistant')}</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 30} y={phone ? 196 : 200} width={phone ? 260 : 315} height="170" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 34 : 46} y={phone ? 218 : 222} class="small strong">assistant · {t('fixed offset', '固定偏移')}</text>
          <text x={phone ? 34 : 46} y={phone ? 238 : 242} class="tiny">offset: add_generation_prompt=True</text>
          <text x={phone ? 34 : 46} y={phone ? 256 : 260} class="tiny">{t('reply prompt', '回复提示')} "{T.fixedGenerationPrompt}" = {T.fixedGenerationPrompt.length} {t('chars', '字符')}</text>
          <text x={phone ? 34 : 46} y={phone ? 274 : 278} class="mono">offset = {T.fixedBaseOffset} + {T.fixedGenerationPrompt.length} = {T.fixedAssistantOffset}</text>
          <text x={phone ? 34 : 46} y={phone ? 292 : 296} class="tiny">{t('new: prompt=False · role prefix stays', '新消息：prompt=False · 角色前缀保留')}</text>
          <text data-fixed-assistant-slice="true" x={phone ? 34 : 46} y={phone ? 310 : 314} class="mono">slice = "{T.fixedAssistantRender.slice(T.fixedAssistantOffset)}"</text>
          <text data-fixed-assistant-ids="true" x={phone ? 34 : 46} y={phone ? 328 : 332} class="mono">encode → {T.firstAssistant.join(' ')}</text>
          <text x={phone ? 34 : 46} y={phone ? 346 : 350} class="small">loss_mask 1 1 1 1 1</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 375} y={phone ? 386 : 200} width={phone ? 260 : 315} height="170" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 34 : 391} y={phone ? 416 : 230} class="small strong">tool · {t('fixed offset', '固定偏移')}</text>
          <text x={phone ? 34 : 391} y={phone ? 438 : 252} class="tiny">offset: add_generation_prompt=False</text>
          <text x={phone ? 34 : 391} y={phone ? 458 : 272} class="mono">offset = {T.fixedBaseOffset}</text>
          <text x={phone ? 34 : 391} y={phone ? 478 : 292} class="tiny">{t('new: prompt=False too', '新消息：也是 prompt=False')}</text>
          <text data-fixed-tool-slice="true" x={phone ? 34 : 391} y={phone ? 498 : 312} class="mono">slice = "{T.fixedToolRender.slice(T.fixedBaseOffset)}"</text>
          <text data-fixed-tool-ids="true" x={phone ? 34 : 391} y={phone ? 518 : 332} class="mono">encode → {T.tool.join(' ')}</text>
          <text x={phone ? 34 : 391} y={phone ? 538 : 352} class="small">loss_mask 0 0 0</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 190} y={phone ? 576 : 400} width={phone ? 260 : 340} height="90" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 34 : 206} y={phone ? 606 : 430} class="small strong">{t('next assistant · same 33 offset', '下一条 assistant · 同一 33 偏移')}</text>
          <text data-fixed-follow-slice="true" x={phone ? 34 : 206} y={phone ? 628 : 452} class="mono">slice = "{T.fixedFollowUpRender.slice(T.fixedAssistantOffset)}"</text>
          <text data-fixed-follow-ids="true" x={phone ? 34 : 206} y={phone ? 650 : 474} class="mono">encode → {T.followUp.join(' ')} · loss_mask 1 1</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 692 : 516} text-anchor="middle" class="small">{t('Earlier assistant deltas stay in the joined training IDs.', '旧 assistant 增量仍留在拼接后的训练 ID 里。')}</text>
        </g>
        <text data-joined-count={joinedCount} x={phone ? 20 : 30} y={phone ? 710 : 540} class="small strong">{t(`Joined training IDs · ${joinedCount} IDs`, `拼接训练 ID · ${joinedCount} 个`)}{phase === 4 ? t(' · fixed prefix removed', ' · 固定前缀已切掉') : ''}</text>
        {#if phase === 0}
          <text x={W / 2} y={phone ? 752 : 582} text-anchor="middle" class="small">{t('fixed base contributes 0 IDs', '固定基础对话贡献 0 个 ID')}</text>
        {:else}
          {@render tokenRow(joinedIds, T.lossMask.slice(0, joinedCount), phone ? 25 : 60, phone ? 726 : 556, phone ? 25 : 60, 'joined-fixed-base')}
        {/if}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 804 : 630} text-anchor="middle" class="result">{T.assistantTokens} × 1 + {T.toolTokens} × 0 · {T.totalTokens} IDs</text>
          <text x={W / 2} y={phone ? 850 : 650} text-anchor="middle" class="small strong">{phone ? t('Next: compare joined and full IDs.', '下一步：对照拼接与完整 ID。') : t('Next: compare the joined IDs with full tokenization.', '下一步：把拼接 ID 与完整分词对照。')}</text>
        </g>
      {/if}
      {#if step === 5}
        {#if phone}
          <text x="18" y="52" class="label">enable_tokenization_sanity_check = True</text>
          <g opacity={phase < 3 ? 1 : 0} class="reveal">
            <rect data-case-panel="match" x="20" y="60" width="260" height="140" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="34" y="78" class="small strong">{t('MATCHING CASE', '一致例')}</text>
            {#if phase === 0}
              <text x="34" y="94" class="tiny">joined deltas · {T.totalTokens} IDs</text>
            {:else}
              <text data-full-render="match" x="34" y="94" class="mono">{t(`chat template → ${T.totalTokens} IDs`, `chat template → ${T.totalTokens} 个 ID`)}</text>
            {/if}
            <text x="34" y="110" class="mono">{T.firstAssistant.join(' ')}</text>
            <text x="34" y="126" class="mono">{[...T.tool, ...T.followUp].join(' ')}</text>
            {#if phase >= 2}<text data-check-match="true" x="34" y="142" class="small">{t('same IDs ✓ · no warning', 'ID 相同 ✓ · 不报警')}</text>{/if}
            <text data-training-record="match" data-training-state={phase >= 2 ? 'continues' : 'waiting'} x="34" y="166" class="mono">{phase >= 2 ? t(`training ← joined response_ids · ${T.totalTokens}`, `训练 ← 拼接 response_ids · ${T.totalTokens} 个`) : t('training · waiting for check', '训练 · 等待检查')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <rect data-case-panel="mismatch" x="20" y="60" width="260" height="140" rx="11" fill="var(--bg)" stroke="var(--eos)" />
            <text x="34" y="78" class="small strong">{t('MISMATCH CASE', '不一致例')}</text>
            <text data-full-render="mismatch" x="34" y="94" class="mono">{t(`inference template → ${T.withoutOldReasoningTokens} IDs`, `inference 模板 → ${T.withoutOldReasoningTokens} 个 ID`)}</text>
            <text x="34" y="110" class="mono">{T.answer.join(' ')}</text>
            <text x="34" y="126" class="mono">{[...T.tool, ...T.followUp].join(' ')}</text>
            <text data-mismatch-arithmetic="true" x="34" y="142" class="small">{T.totalTokens} − {T.reasoning.length} = {T.withoutOldReasoningTokens} · R0 R1 {t('removed', '被删去')}</text>
            <text data-mismatch-kind="true" x="34" y="158" class="mono">{t('Step 2 call seam: 271 vs 198 | 198', '第 2 步调用接缝：271 vs 198 | 198')}</text>
            {#if phase >= 4}<text data-check-warning="true" x="34" y="174" class="small">{t('different IDs → warning only', 'ID 不同 → 只报警')}</text>{/if}
            <text data-training-record="mismatch" data-training-state={phase >= 4 ? 'continues' : 'waiting'} x="34" y="190" class="mono">{phase >= 4 ? t(`input_ids same · train joined ${T.totalTokens}`, `input_ids 不变 · 训练 ← ${T.totalTokens} 个拼接 ID`) : t('training · waiting for check', '训练 · 等待检查')}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect data-summary-panel="true" x="20" y="202" width="260" height="24" rx="9" fill="var(--panel)" stroke="var(--line)" />
            <text data-case-summary="match" x="34" y="218" class="mono">{t(`match · chat template ${T.totalTokens} = joined ${T.totalTokens} ✓`, `一致 · chat template ${T.totalTokens} = 拼接 ${T.totalTokens} ✓`)}</text>
          </g>
          <text x={W / 2} y="240" text-anchor="middle" class="small strong">{t('Next: keep old reasoning in rollout?', '下一步：rollout 保留旧 reasoning 吗？')}</text>
        {:else}
        <text x={phone ? 18 : 30} y="60" class="label">enable_tokenization_sanity_check = True</text>
        <rect data-case-panel="match" x={phone ? 20 : 30} y={phone ? 88 : 94} width={phone ? 260 : 315} height="360" rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 34 : 46} y={phone ? 118 : 124} class="small strong">{t('MATCHING CASE', '一致例')}</text>
        <text x={phone ? 34 : 46} y={phone ? 156 : 164} class="tiny">joined deltas · {T.totalTokens} IDs</text>
        <text x={phone ? 34 : 46} y={phone ? 188 : 196} class="mono">{T.firstAssistant.join(' ')}</text>
        <text x={phone ? 34 : 46} y={phone ? 216 : 224} class="mono">{[...T.tool, ...T.followUp].join(' ')}</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text data-full-render="match" x={phone ? 34 : 46} y={phone ? 260 : 268} class="mono">{t(`chat template → ${T.totalTokens} IDs`, `chat template → ${T.totalTokens} 个 ID`)}</text>
          <text x={phone ? 34 : 46} y={phone ? 292 : 300} class="mono">{T.firstAssistant.join(' ')}</text>
          <text x={phone ? 34 : 46} y={phone ? 320 : 328} class="mono">{[...T.tool, ...T.followUp].join(' ')}</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text data-check-match="true" x={phone ? 34 : 46} y={phone ? 374 : 382} class="result">{t('same IDs ✓', 'ID 相同 ✓')}</text>
          <text x={phone ? 34 : 46} y={phone ? 400 : 408} class="tiny">{t('no warning · no throw', '不报警 · 不抛错')}</text>
        </g>
        {#if phone}
          <text data-training-record="match" data-training-state={phase >= 2 ? 'continues' : 'waiting'} x="34" y="420" class="tiny">{phase >= 2 ? t('training uses joined response_ids', '训练使用拼接 response_ids') : t('training · waiting for check', '训练 · 等待检查')}</text>
          {#if phase >= 2}<text x="34" y="442" class="tiny">· {T.totalTokens} {t('IDs', '个 ID')}</text>{/if}
        {:else}
          <text data-training-record="match" data-training-state={phase >= 2 ? 'continues' : 'waiting'} x="46" y="434" class="tiny">{phase >= 2 ? t(`training uses joined response_ids · ${T.totalTokens} IDs`, `训练使用拼接 response_ids · ${T.totalTokens} 个 ID`) : t('training · waiting for check', '训练 · 等待检查')}</text>
        {/if}

        <rect data-case-panel="mismatch" x={phone ? 20 : 375} y={phone ? 478 : 94} width={phone ? 260 : 315} height={phone ? 390 : 360} rx="11" fill="var(--bg)" stroke="var(--eos)" />
        <text x={phone ? 34 : 391} y={phone ? 508 : 124} class="small strong">{t('MISMATCH CASE', '不一致例')}</text>
        <text x={phone ? 34 : 391} y={phone ? 546 : 164} class="tiny">joined deltas · {T.totalTokens} IDs</text>
        <text x={phone ? 34 : 391} y={phone ? 578 : 196} class="mono">{T.firstAssistant.join(' ')}</text>
        <text x={phone ? 34 : 391} y={phone ? 606 : 224} class="mono">{[...T.tool, ...T.followUp].join(' ')}</text>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text data-full-render="mismatch" x={phone ? 34 : 391} y={phone ? 650 : 268} class="mono">{t(`inference template → ${T.withoutOldReasoningTokens} IDs`, `inference 模板 → ${T.withoutOldReasoningTokens} 个 ID`)}</text>
          <text x={phone ? 34 : 391} y={phone ? 682 : 300} class="mono">{T.answer.join(' ')}</text>
          <text x={phone ? 34 : 391} y={phone ? 710 : 328} class="mono">{[...T.tool, ...T.followUp].join(' ')}</text>
          <text data-mismatch-arithmetic="true" x={phone ? 34 : 391} y={phone ? 734 : 350} class="small">{T.totalTokens} − {T.reasoning.length} = {T.withoutOldReasoningTokens} · R0 R1 {t('removed', '被模板删去')}</text>
          <text data-mismatch-kind="true" x={phone ? 34 : 391} y={phone ? 754 : 370} class="mono">{t('Step 2 call seam: 271 vs 198 | 198', '第 2 步调用接缝：271 vs 198 | 198')}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text data-check-warning="true" x={phone ? 34 : 391} y={phone ? 782 : 392} class="result">{t('different IDs → warning only', 'ID 不同 → 只报警')}</text>
          <text x={phone ? 34 : 391} y={phone ? 808 : 416} class="tiny">input_ids · {t('unchanged · no throw', '不改写 · 不抛错')}</text>
        </g>
        {#if phone}
          <text data-training-record="mismatch" data-training-state={phase >= 4 ? 'continues' : 'waiting'} x="34" y="830" class="tiny">{phase >= 4 ? t('training uses joined response_ids', '训练使用拼接 response_ids') : t('training · waiting for check', '训练 · 等待检查')}</text>
          {#if phase >= 4}<text x="34" y="852" class="tiny">· {T.totalTokens} {t('IDs', '个 ID')}</text>{/if}
        {:else}
          <text data-training-record="mismatch" data-training-state={phase >= 4 ? 'continues' : 'waiting'} x="391" y="440" class="tiny">{phase >= 4 ? t(`training uses joined response_ids · ${T.totalTokens} IDs`, `训练使用拼接 response_ids · ${T.totalTokens} 个 ID`) : t('training · waiting for check', '训练 · 等待检查')}</text>
        {/if}
        <text x={W / 2} y={phone ? 890 : 540} text-anchor="middle" class="small strong">{t('Next: choose whether rollout keeps old reasoning.', '下一步：选择 rollout 是否保留旧 reasoning。')}</text>
        {/if}
      {/if}
      {#if step === 6}
        {#if phone}
          <text x="18" y="50" class="label">use_inference_chat_template · ppo_trainer.yaml</text>
          {#each [
            { label: '1 generate', labelZh: '1 生成', key: 'first-generation' },
            { label: '2 tool', labelZh: '2 tool', key: 'tool' },
            { label: '3 prompt', labelZh: '3 prompt', key: 'next-prompt' },
            { label: '4 train', labelZh: '4 训练', key: 'training' },
          ] as node, i}
            <text data-timeline-node={node.key} x={[18, 98, 162, 250][i]} y="68" class="tiny strong reveal" opacity={phase >= [0, 1, 2, 4][i] ? 1 : 0}>{t(node.label, node.labelZh)}</text>
          {/each}
          {#each [0, 1, 2] as i}
            <text x={[82, 138, 234][i]} y="68" class="tiny reveal" opacity={phase >= [1, 2, 4][i] ? 1 : 0}>→</text>
          {/each}

          <rect data-rollout-record="true" x="20" y="74" width="260" height="66" rx="9" fill="var(--panel)" stroke="var(--line)" />
          <text data-record-count={phase === 0 ? T.firstAssistant.length : phase < 4 ? T.nextPromptTokens : T.totalTokens} x="30" y="92" class="small strong">{phase === 0 ? t(`first generation · ${T.firstAssistant.length} response IDs`, `第一轮生成 · ${T.firstAssistant.length} 个 response ID`) : phase === 1 ? t(`tool · ${T.firstAssistant.length} + ${T.tool.length} = ${T.nextPromptTokens} response IDs`, `tool · ${T.firstAssistant.length} + ${T.tool.length} = ${T.nextPromptTokens} 个 response ID`) : phase < 4 ? t(`next prompt · ${T.nextPromptTokens} response IDs so far`, `下一轮 prompt · 已有 ${T.nextPromptTokens} 个 response ID`) : t(`training · ${T.nextPromptTokens} + ${T.followUp.length} = ${T.totalTokens} response IDs`, `训练 · ${T.nextPromptTokens} + ${T.followUp.length} = ${T.totalTokens} 个 response ID`)}</text>
          <text data-record-first="true" x="30" y="111" class="mono">{T.firstAssistant.join(' ')}</text>
          {#if phase === 0}
            <text x="30" y="129" class="tiny">{t('assistant writes five IDs', 'assistant 写入 5 个 ID')}</text>
          {:else if phase < 4}
            <text data-record-tool="true" x="30" y="129" class="mono">{T.tool.join(' ')} · {t('tool appended', 'tool 加入')}</text>
          {:else}
            <text data-record-followup="true" x="30" y="129" class="mono">{[...T.tool, ...T.followUp].join(' ')}</text>
          {/if}

          <g data-option-panel="false" opacity={phase === 2 ? 1 : 0} class="reveal">
            <rect data-prompt-panel="false" x="20" y="146" width="260" height="64" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="164" class="small strong">FALSE · {t('default · recorded IDs', '默认 · 已记录 ID')}</text>
            <text data-next-prompt="false" x="30" y="186" class="result">{T.firstAssistant.length} + {T.tool.length} = {T.nextPromptTokens} · R0 R1 {t('kept', '保留')}</text>
            <text x="30" y="206" class="tiny">{t('full reasoning · more context', '完整 reasoning · 上下文更多')}</text>
          </g>
          <g data-option-panel="true" opacity={phase >= 3 ? 1 : 0} class="reveal">
            <rect data-prompt-panel="true" x="20" y="146" width="260" height="64" rx="9" fill="var(--panel)" stroke="var(--line)" />
            {#if phase >= 4}
              <text data-chapter-recap="true" x="30" y="164" class="tiny">{t('fixed base → loss mask → warning only', '固定基础 → loss mask → 只报警')}</text>
              <text data-next-batch="true" x="30" y="186" class="tiny strong">{t(`Next: ${nextTargetIds} = target ${O.target} · ${nextRunningIds} running`, `下一章：${nextTargetIds} = 目标 ${O.target} 份 · ${nextRunningIds} 运行中`)}</text>
              <text data-next-question="true" x="30" y="206" class="tiny">{t(`What stops ${nextRunningIds}? Where does their work go?`, `怎样停下 ${nextRunningIds}？取消的工作去哪了？`)}</text>
            {:else}
              <text x="30" y="164" class="small strong">TRUE · {t('inference render', 'inference 渲染')}</text>
              <text data-next-prompt="true" x="30" y="186" class="result">{T.nextPromptTokens} − {T.reasoning.length} = {T.nextPromptWithoutOldReasoningTokens} · R0 R1 {t('dropped', '删除')}</text>
              <text data-production-inference="true" x="30" y="206" class="tiny">{t('can match production inference history', '可匹配生产 inference 的历史')}</text>
            {/if}
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <text x={W / 2} y="226" text-anchor="middle" class="result">{t(`default False ${T.nextPromptTokens} kept · True ${T.nextPromptWithoutOldReasoningTokens} dropped`, `默认 False ${T.nextPromptTokens} 保留 · True ${T.nextPromptWithoutOldReasoningTokens} 删除`)}</text>
          </g>
        {:else}
        <text x={phone ? 18 : 30} y="60" class="label">use_inference_chat_template · ppo_trainer.yaml</text>
        {#each [
          { en: '1 · first generation', zh: '1 · 第一轮生成', shortEn: '1 · first generation', shortZh: '1 · 第一轮生成', key: 'first-generation' },
          { en: '2 · tool', zh: '2 · tool', shortEn: '2 · tool', shortZh: '2 · tool', key: 'tool' },
          { en: '3 · next rollout prompt', zh: '3 · 下一轮 rollout prompt', shortEn: '3 · next prompt', shortZh: '3 · 下一轮 prompt', key: 'next-prompt' },
          { en: '4 · training', zh: '4 · 训练', shortEn: '4 · training', shortZh: '4 · 训练', key: 'training' },
        ] as node, i}
          <text data-timeline-node={node.key} x={phone ? (i % 2 === 0 ? 18 : 182) : [30, 205, 305, 535][i]} y={phone ? (i < 2 ? 84 : 106) : 90} class="tiny strong reveal" opacity={phase >= [0, 1, 2, 4][i] ? 1 : 0}>{phone ? t(node.shortEn, node.shortZh) : t(node.en, node.zh)}</text>
        {/each}
        {#each [0, 1, 2] as i}
          {#if !phone || i !== 1}
            <text x={phone ? 156 : [178, 278, 482][i]} y={phone ? (i === 0 ? 84 : 106) : 90} class="tiny reveal" opacity={phase >= [1, 2, 4][i] ? 1 : 0}>→</text>
          {/if}
        {/each}

        <rect data-rollout-record="true" x={phone ? 20 : 110} y={phone ? 122 : 110} width={phone ? 260 : 500} height={phone ? 112 : 120} rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={W / 2} y={phone ? 148 : 136} text-anchor="middle" class="small strong">{phase === 0 ? t('first generation · R/A recorded', '第一轮生成 · 记录 R/A') : phase === 1 ? t('tool · T appended', 'tool · 加入 T') : phase < 4 ? t('next prompt · record so far', '下一轮 prompt · 目前记录') : t('training · final joined record', '训练 · 最终拼接记录')}</text>
        <text data-record-count={phase === 0 ? T.firstAssistant.length : phase < 4 ? T.nextPromptTokens : T.totalTokens} x={W / 2} y={phone ? 174 : 162} text-anchor="middle" class="small">{phase === 0 ? `${T.firstAssistant.length} ${t('response IDs', '个 response ID')}` : phase < 4 ? `${T.firstAssistant.length} + ${T.tool.length} = ${T.nextPromptTokens} ${t('response IDs', '个 response ID')}` : `${T.nextPromptTokens} + ${T.followUp.length} = ${T.totalTokens} ${t('response IDs', '个 response ID')}`}</text>
        <text data-record-first="true" x={W / 2} y={phone ? 198 : 188} text-anchor="middle" class="mono">{T.firstAssistant.join(' ')}</text>
        {#if phase === 0}
          <text x={W / 2} y={phone ? 222 : 214} text-anchor="middle" class="tiny">{t('assistant writes five IDs', 'assistant 写入 5 个 ID')}</text>
        {:else if phase < 4}
          <text data-record-tool="true" x={W / 2} y={phone ? 222 : 214} text-anchor="middle" class="mono">{T.tool.join(' ')} · {t('tool appended', 'tool 加入')}</text>
        {:else}
          <text data-record-followup="true" x={W / 2} y={phone ? 222 : 214} text-anchor="middle" class="mono">{[...T.tool, ...T.followUp].join(' ')}</text>
        {/if}

        <g data-option-panel="false" opacity={phone ? (phase === 2 ? 1 : 0) : (phase >= 2 ? 1 : 0)} class="reveal">
          <rect data-prompt-panel="false" x={phone ? 20 : 30} y={phone ? 254 : 250} width={phone ? 260 : 315} height={phone ? 250 : 280} rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 34 : 46} y={phone ? 284 : 280} class="small strong">FALSE · {t('pinned default', '固定配置默认值')}</text>
          <text x={phone ? 34 : 46} y={phone ? 318 : 314} class="tiny">{t('read recorded IDs so far', '读取目前已记录的 ID')}</text>
          <text data-next-prompt="false" x={phone ? 34 : 46} y={phone ? 352 : 352} class="result">{T.firstAssistant.length} + {T.tool.length} = {T.nextPromptTokens} {t('response IDs', '个 response ID')}</text>
          <text x={phone ? 34 : 46} y={phone ? 390 : 390} class="mono">R0 R1 · {t('kept', '保留')}</text>
          <text x={phone ? 34 : 46} y={phone ? 428 : 428} class="small">{t('next generation sees full reasoning', '下一轮生成看到完整 reasoning')}</text>
          <text x={phone ? 34 : 46} y={phone ? 468 : 468} class="tiny">{t('more context than True in this example', '本例比 True 占用更多上下文')}</text>
        </g>
        <g data-option-panel="true" opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect data-prompt-panel="true" x={phone ? 20 : 375} y={phone ? 254 : 250} width={phone ? 260 : 315} height={phone ? 250 : 280} rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x={phone ? 34 : 391} y={phone ? 284 : 280} class="small strong">TRUE · {t('inference template', 'inference 模板')}</text>
          <text x={phone ? 34 : 391} y={phone ? 318 : 314} class="tiny">{t('render current messages', '渲染当前消息')}</text>
          <text data-next-prompt="true" x={phone ? 34 : 391} y="352" class="result">{T.nextPromptTokens} − {T.reasoning.length} = {T.nextPromptWithoutOldReasoningTokens} {t('response IDs', '个 response ID')}</text>
          <rect x={phone ? 34 : 391} y={phone ? 374 : 370} width="190" height="36" rx="6" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="5 3" />
          <text x={phone ? 44 : 401} y={phone ? 397 : 393} class="tiny">R0 R1 · {t('dropped in this example', '本例删除')}</text>
          <text data-production-inference="true" x={phone ? 34 : 391} y="428" class="small">{t('can match production inference history', '可匹配生产 inference 的历史')}</text>
          <text x={phone ? 34 : 391} y="468" class="tiny">{t('less context in this example', '本例的上下文更少')}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          {#if phone}
            <text x={W / 2} y="542" text-anchor="middle" class="result">False {T.nextPromptTokens} {t('kept', '保留')} · True {T.nextPromptWithoutOldReasoningTokens} {t('dropped', '删除')}</text>
            <text x={W / 2} y="580" text-anchor="middle" class="small">{t(`training ${T.totalTokens} under either option`, `两种选项训练都为 ${T.totalTokens}`)}</text>
            <text x={W / 2} y="636" text-anchor="middle" class="small strong">{t('Chapter complete · full reasoning by default', '本章收尾 · 默认保留完整 reasoning')}</text>
          {:else}
            <text x={W / 2} y="590" text-anchor="middle" class="result">{t(`next prompt ${T.nextPromptTokens} / ${T.nextPromptWithoutOldReasoningTokens} · training ${T.totalTokens} under either option`, `下一轮 prompt ${T.nextPromptTokens} / ${T.nextPromptWithoutOldReasoningTokens} · 两种选项训练都为 ${T.totalTokens}`)}</text>
            <text data-chapter-recap="true" x={W / 2} y="616" text-anchor="middle" class="small">{t('fixed base → loss mask → warning only', '固定基础 → loss mask → 只报警')}</text>
            <text data-next-batch="true" x={W / 2} y="642" text-anchor="middle" class="small strong">{t(`Next chapter · new batch: ${nextTargetIds} = target ${O.target} · ${nextRunningIds} still running`, `下一章 · 新批次：${nextTargetIds} = 目标 ${O.target} 份 · ${nextRunningIds} 仍在运行`)}</text>
            <text data-next-question="true" x={W / 2} y="668" text-anchor="middle" class="small strong">{t(`What stops ${nextRunningQuestion}, and where does their cancelled work go?`, `怎样停下 ${nextRunningIds}？取消的工作去哪了？`)}</text>
          {/if}
        </g>
        {/if}
      {/if}
      {#if step === 3 || step === 4}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('→ = next message · schematic, not template text', '→ = 下一条消息 · 示意，不是模板原文')}</text>
      {/if}
      {#if !(phone && step === 6)}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
      {/if}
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
  .mono, .result { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .result { font-size: 15px; }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) {
    .footnote { font-size: 14px; }
    .delta-step .tiny, .delta-step .mono { font-size: 13px; }
    .fixed-base-step .label, .fixed-base-step .small, .fixed-base-step .tiny, .fixed-base-step .mono { font-size: 14px; }
    .timeline-step .label, .timeline-step .small, .timeline-step .tiny, .timeline-step .mono { font-size: 14px; }
    .warning-step .tiny, .warning-step .mono { font-size: 13px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .mono { font-size: 10px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
