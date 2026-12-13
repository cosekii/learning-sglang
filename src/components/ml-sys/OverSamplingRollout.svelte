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
  const T = N.OVER_SAMPLE;
  const steps = [{
    caption: `In this failure-free run, over-sampling starts ${T.requestIds.length} requests and keeps ${T.target} real results. Reward and training need not wait for E and F to finish naturally.`,
    captionZh: `无失败例中，超额采样启动 ${T.requestIds.length} 个，保留 ${T.target} 份真实结果。reward 和 trainer 不必等 E、F 自然完成。`,
    title: 'Four results versus waiting for all six', titleZh: '只要 4 份结果与等待全部 6 份',
    mobileTitle: '4 results · or wait for all 6', mobileTitleZh: '4 份结果 · 或等待全部 6 份',
    foot: 'Failure-free constructed seconds · target time is not total runtime.', footZh: '无失败构造例 · 达到目标的时刻不是总运行时间。',
    mobileFoot: 'Failure-free example · runtime not measured.', mobileFootZh: '无失败例 · 未测总运行时间。',
    phaseCount: 4, desktopH: 600, phoneH: 750,
  }, {
    caption: `The experiment starts ${T.requestIds.length} request tasks and one monitor. The target is int(${T.requestIds.length} × ${T.rate}) = ${T.target} counted task endings, not ${T.target} real results.`,
    captionZh: `实验启动 ${T.requestIds.length} 个请求任务和 1 个监控。目标是 int(${T.requestIds.length} × ${T.rate}) = ${T.target} 次计数结束，不是 ${T.target} 份真实结果。`,
    title: 'Start six tasks and one monitor', titleZh: '启动 6 个任务和 1 个监控',
    mobileTitle: '6 request tasks + 1 monitor', mobileTitleZh: '6 个请求任务 + 1 个监控',
    foot: 'OVER_SAMPLE_RATE = 0.8 is constructed · pinned default is 1.', footZh: 'OVER_SAMPLE_RATE = 0.8 是构造值 · 固定源码默认是 1。',
    mobileFoot: 'Constructed rate 0.8 · pinned default 1.', mobileFootZh: '构造比率 0.8 · 固定默认 1。',
    phaseCount: 4, desktopH: 690, phoneH: 920,
  }, {
    caption: 'A lock lets one task update the count at a time. In a separate race, late L becomes padding after the target.',
    captionZh: '锁让 task 逐个更新计数。独立竞态中，晚到的 L 在目标后变成 padding。',
    title: 'Four real results, late L as padding', titleZh: '4 份真实结果，晚到 L 变 padding',
    mobileTitle: '4 real · late L = padding', mobileTitleZh: '4 份真实 · 晚到 L 变 padding',
    foot: 'Failure-free main example · late L is a separate race.', footZh: '主例没有失败 · 晚到 L 是独立的竞态例。',
    mobileFoot: 'No failures · late L is separate.', mobileFootZh: '主例无失败 · 晚到 L 例独立。',
    phaseCount: 7, desktopH: 700, phoneH: 800,
  }, {
    caption: 'At the next poll, the monitor requests cancellation for E and F. `abort_all=True` also stops unrelated engine work.',
    captionZh: '下一次轮询时，监控请求取消 E 和 F。abort_all=True 还会停止无关的 engine 工作。',
    title: 'Request cancellation, then gather results', titleZh: '请求取消，再收集结果',
    mobileTitle: 'requested → padding → gathered', mobileTitleZh: '请求取消 → padding → gather',
    foot: 'cancel() requests cancellation · abort_all is engine-wide · tool cleanup not shown.', footZh: 'cancel() 只请求取消 · abort_all 影响整个 engine · 未画 tool 清理。',
    mobileFoot: 'cancel() = request only · engine-wide abort.', mobileFootZh: 'cancel() 只请求取消 · engine 全量中止。',
    phaseCount: 7, desktopH: 590, phoneH: 210,
  }, {
    caption: 'Padding keeps six rows. Zero masks exclude pads from attention and per-token loss terms.',
    captionZh: 'padding 保留 6 行。两种 0 mask 让补格不参与 model attention 和逐 token loss。',
    title: 'Six rows: four real, two padding', titleZh: '6 行：4 行真实结果，2 行 padding',
    mobileTitle: '4 real + 2 padding = 6 rows', mobileTitleZh: '4 真实 + 2 padding = 6 行',
    foot: 'calculate_log_probs=False · constructed response_length=4 · loss aggregation not claimed.', footZh: 'calculate_log_probs=False · 构造 response_length=4 · 不声称 loss 聚合结果。',
    mobileFoot: 'log probs off · 4 pads here · no aggregation claim.', mobileFootZh: '关闭 log prob · 本例补 4 格 · 不声称聚合结果。',
    phaseCount: 5, desktopH: 660, phoneH: 1040,
  }, {
    caption: `An ordinary exception also increments the counter before the target. ${T.target} task endings can contain only ${T.failureRealRows} real results.`,
    captionZh: `普通异常在目标前也增加计数。${T.target} 次 task 结束可以只有 ${T.failureRealRows} 份真实结果。`,
    title: 'Count 4, but only 3 real results', titleZh: '计数到 4，却只有 3 份真实结果',
    mobileTitle: '4 task ends · 3 real', mobileTitleZh: '4 次 task 结束 · 3 份真实',
    foot: 'Separate failure example · exception increments only below target.', footZh: '独立失败例 · 只有计数低于目标时，异常才计数。',
    mobileFoot: 'Separate failure · exception counts below target.', mobileFootZh: '独立失败例 · 异常在目标前计数。',
    phaseCount: 8, desktopH: 700, phoneH: 840,
  }, {
    caption: 'The metric drops rows with no response tokens. Four real rewards sum to 2, so the mean is 2 ÷ 4 = 0.5.',
    captionZh: '奖励均值不计没有 response token 的行。4 份真实奖励之和为 2，所以均值是 2 ÷ 4 = 0.5。',
    title: 'Four rows enter the reward mean', titleZh: '4 行进入奖励均值',
    mobileTitle: '4 rows enter the reward mean', mobileTitleZh: '4 行进入奖励均值',
    foot: 'Constructed rewards · all-empty batch returns no reward mean.', footZh: '构造奖励 · 全部为空时不返回奖励均值。',
    mobileFoot: 'Constructed rewards · all empty: no reward mean.', mobileFootZh: '构造奖励 · 全部为空：无奖励均值。',
    phaseCount: 5, desktopH: 660, phoneH: 1060,
  }, {
    caption: 'The completed mean describes four rows, not all six. Harder cancelled requests can make it look too high.',
    captionZh: '0.50 只描述完成的 4 行，不代表全部 6 行。若取消的请求更难，这个均值可能偏高。',
    title: 'What the completed mean leaves out', titleZh: '完成行均值漏掉了什么',
    mobileTitle: 'Completed mean · excluded rows', mobileTitleZh: '完成行均值 · 被排除行',
    foot: 'Interpretation only · E/F rewards unknown · zero case constructed.', footZh: '仅讨论指标解释 · E/F 真实奖励未知 · 零奖励为构造例。',
    mobileFoot: 'E/F rewards unknown · zero case constructed.', mobileFootZh: 'E/F 奖励未知 · 零奖励为构造例。',
    phaseCount: 5, desktopH: 660, phoneH: 950,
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
  const barX = $derived(phone ? 55 : 110);
  const timeScale = $derived(phone ? 24 : 55);
  const resultKind = (i: number) => i < T.target ? (phase > i ? 'real' : 'running') : 'running';
  const failureKind = (i: number) => {
    if (i === 0) return phase >= 1 ? 'real' : 'running';
    if (i === 1) return phase >= 2 ? 'exception' : 'running';
    if (i === 2) return phase >= 3 ? 'real' : 'running';
    if (i === 3) return phase >= 4 ? 'real' : 'running';
    if (phase >= 7) return 'padding';
    return phase >= i + 1 ? 'cancelled' : 'running';
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        {#if phone}
          <text x="18" y="46" class="label">{t(`over-sampling = start ${T.requestIds.length}, target ${T.target} endings`, `超额采样 = 启动 ${T.requestIds.length} 个，目标 ${T.target} 次结束`)}</text>
          <text x="18" y="68" class="tiny">{t('request = one prompt in, one response out', 'request = 输入一个 prompt，输出一份回答')}</text>
          <text x="18" y="90" class="tiny">{t('rollout = model writes responses', 'rollout = 当前模型写回答')}</text>
          <text x="18" y="112" class="tiny">{t('Each bar ends when that request finishes.', '每条横线的右端就是该请求的完成时刻。')}</text>
        {:else}
          <text x="30" y="56" class="label">{t(`over-sampling = start ${T.requestIds.length}, target ${T.target} endings · rollout = model writes responses`, `超额采样 = 启动 ${T.requestIds.length} 个，目标 ${T.target} 次结束 · rollout = 当前模型写回答`)}</text>
          <text x="30" y="80" class="tiny">{t('request = one prompt in, one response out · each bar ends at completion', 'request = 输入一个 prompt，输出一份回答 · 横线右端是完成时刻')}</text>
        {/if}
        {#each T.requestIds as id, i}
          {@const y = (phone ? 142 : 112) + i * (phone ? 40 : 40)}
          {@const shownAt = i < T.target ? 1 : 2}
          <text x={phone ? 18 : 30} y={y + 4} class="small strong">{id}</text>
          <rect data-request-bar={id} x={barX} y={y - 16} width={phase >= shownAt ? T.completionS[i] * timeScale : 0} height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          {#if phase >= shownAt}
            <text data-request-time={id} x={barX + T.completionS[i] * timeScale + 7} y={y + 4} class="tiny">{T.completionS[i]} s</text>
          {:else}
            <text data-request-time={id} x={barX + 7} y={y + 4} class="tiny">{t('running', '运行中')}</text>
          {/if}
        {/each}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <g data-purpose-flow>
            {#if phone}
              <text x={W / 2} y="366" text-anchor="middle" class="small strong">PROMPT BATCH → ROLLOUT</text>
              <text x={W / 2} y="388" text-anchor="middle" class="small strong">→ REWARD → TRAINER</text>
              <text x={W / 2} y="408" text-anchor="middle" class="tiny">{t('from Ch. 6 Steps 1–4, 7', '回指第 6 章第 1–4、7 步')}</text>
            {:else}
              <text x={W / 2} y="342" text-anchor="middle" class="small strong">PROMPT BATCH → ROLLOUT → REWARD → TRAINER</text>
              <text x={W / 2} y="366" text-anchor="middle" class="tiny">{t('from Ch. 6 Steps 1–4, 7', '回指第 6 章第 1–4、7 步')}</text>
            {/if}
          </g>
          <rect x={phone ? 20 : 30} y={phone ? 420 : 390} width={phone ? 260 : 315} height="108" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 34 : 46} y={phone ? 450 : 420} class="small strong">{t(`TARGET ${T.target} ENDINGS → REWARD → TRAINER`, `目标 ${T.target} 次结束 → reward → trainer`)}</text>
          <text x={phone ? 34 : 46} y={phone ? 480 : 450} class="result">{T.targetTimeS} s · {t('all real here', '全部为真实结果')}</text>
          <text x={phone ? 34 : 46} y={phone ? 508 : 480} class="tiny">{t(`count check at ${T.monitorPollS} s · repeats every 0.1 s`, `检查数量：${T.monitorPollS} 秒 · 每 0.1 秒一次`)}</text>
          <rect x={phone ? 20 : 375} y={phone ? 550 : 390} width={phone ? 260 : 315} height="108" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x={phone ? 34 : 391} y={phone ? 580 : 420} class="small strong">{t('WAIT FOR ALL 6', '等待全部 6 份')}</text>
          <text x={phone ? 34 : 391} y={phone ? 610 : 450} class="result">{T.lastTimeS} s</text>
          <text x={phone ? 34 : 391} y={phone ? 638 : 480} class="tiny">{t('only this rule waits for E and F', '只有这种规则要等 E、F')}</text>
          <text x={W / 2} y={phone ? 704 : 548} text-anchor="middle" class="small strong">{t('Next: who watches the count and stops the rest?', '下一步：谁盯着数量并停掉其余请求？')}</text>
        </g>
      {/if}
      {#if step === 1}
        {#if phone}
          <text x="18" y="58" class="label">{t(`task = one request · ${T.rate} = ending share`, `task = 一个请求 · ${T.rate} = 目标结束比例`)}</text>
          <text x="18" y="80" class="tiny">completed_count = task endings</text>
          <text x="18" y="98" class="tiny">{t('ordinary exception = task error', '普通异常 = task 出错')}</text>
        {:else}
          <text x="30" y="58" class="label">{t(`task = one request's work · ${T.rate} = target ending share`, `task = 一个请求的工作 · ${T.rate} = 目标结束事件比例`)}</text>
          <text x="30" y="82" class="tiny">{t('completed_count = task endings · ordinary exception = task error', 'completed_count = task 结束事件 · ordinary exception = task 出错')}</text>
        {/if}
        <rect x={phone ? 20 : 190} y={phone ? 112 : 100} width={phone ? 260 : 340} height="68" rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={W / 2} y={phone ? 136 : 130} text-anchor="middle" class="small strong">{t('target_completion · default 1 = all 6', 'target_completion · 默认 1 = 全部 6 个')}</text>
        <text x={W / 2} y={phone ? 160 : 154} text-anchor="middle" class="result">int({T.requestIds.length} × {T.rate}) = {T.target}</text>
        {#each T.requestIds as id, i}
          {@const x = phone ? 20 : 30 + (i % 2) * 345}
          {@const y = phone ? 194 + i * 82 : 198 + Math.floor(i / 2) * 92}
          <rect {x} {y} width={phone ? 260 : 315} height={phone ? 64 : 70} rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          {#if i === 0}<rect x={x + 14} y={y + 13} width="13" height="13" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />{/if}
          <text x={x + (i === 0 ? 35 : 14)} y={y + 26} class="small strong">task {id}</text>
          <text data-task-status={id} x={x + (phone ? 246 : 301)} y={y + 26} text-anchor="end" class="tiny">{phase >= 1 ? t('running', '运行中') : t('waiting', '等待启动')}</text>
          <text x={x + 14} y={y + (phone ? 50 : 52)} class="tiny">{t('one request', '一个请求')}</text>
        {/each}
        <g data-monitor-task opacity={phase >= 2 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 190} y={phone ? 700 : 488} width={phone ? 260 : 340} height="72" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <rect x={W / 2 - 91} y={phone ? 714 : 502} width="13" height="13" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2 + 10} y={phone ? 730 : 518} text-anchor="middle" class="small strong">monitor_task</text>
          <text x={W / 2} y={phone ? 754 : 542} text-anchor="middle" class="tiny">{t('monitor = watches completed_count', 'monitor = 盯着 completed_count')}</text>
        </g>
        <g data-count-rule opacity={phase >= 3 ? 1 : 0} class="reveal">
          {#if phone}
            <text x={W / 2} y="790" text-anchor="middle" class="result">6 tasks + 1 monitor · count 0 / {T.target}</text>
            <text x={W / 2} y="812" text-anchor="middle" class="tiny">{t('success + ordinary exception count', '成功 + 普通异常会计数')}</text>
            <text x={W / 2} y="834" text-anchor="middle" class="tiny">{t('before target only', '仅在达到目标前')}</text>
            <text x={W / 2} y="856" text-anchor="middle" class="tiny">{t('late success + cancellation = not counted', '晚到成功 + 取消 = 不计数')}</text>
            <text x={W / 2} y="882" text-anchor="middle" class="small strong">{t('Next: how does the count change without conflicts?', '下一步：数量怎样更新而不互相冲突？')}</text>
          {:else}
            <text x={W / 2} y="580" text-anchor="middle" class="result">6 tasks + 1 monitor · count 0 / {T.target}</text>
            <text x={W / 2} y="604" text-anchor="middle" class="tiny">{t('success + ordinary exception count before target', '成功 + 普通异常在目标前会计数')}</text>
            <text x={W / 2} y="626" text-anchor="middle" class="tiny">{t('late success + cancellation = not counted', '晚到成功 + 取消 = 不计数')}</text>
            <text x={W / 2} y="652" text-anchor="middle" class="small strong">{t('Next: how does the count change without conflicts?', '下一步：数量怎样更新而不互相冲突？')}</text>
          {/if}
        </g>
      {/if}
      {#if step === 2}
        <text x={phone ? 18 : 30} y={phone ? 48 : 58} class="label">{phone ? t('completion_lock = one task at a time', '锁 = 每次一个 task') : t('completion_lock = one task checks and increments at a time', 'completion_lock = 每次只有一个 task 检查并增加计数')}</text>
        {#if phone}<text x="18" y="70" class="tiny">{t('checks and increments the count', '检查并增加计数')}</text>{/if}
        <rect x={phone ? 20 : 110} y={phone ? 82 : 84} width={phone ? 260 : 500} height="70" rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text data-result-count x={W / 2} y={phone ? 112 : 114} text-anchor="middle" class="result">completed_count = {Math.min(phase, T.target)} / {T.target}</text>
        <text x={W / 2} y={phone ? 138 : 140} text-anchor="middle" class="tiny">{t('constructed lock-entry order: A → B → C → D', '构造的进锁顺序：A → B → C → D')}</text>
        {#each T.requestIds as id, i}
          {@const kind = resultKind(i)}
          {@const x = phone ? 20 : 30}
          {@const y = phone ? 174 + i * 82 : 180 + i * 66}
          <rect data-result-row={id} {x} {y} width={phone ? 260 : 660} height={phone ? 64 : 52} rx="8" fill={kind === 'real' ? 'var(--accent-soft)' : kind === 'padding' ? 'var(--bg)' : 'var(--panel)'} stroke={kind === 'real' ? 'var(--accent)' : kind === 'padding' ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={kind === 'padding' ? '5 3' : '0'} />
          {#if i === 0}<rect x={x + 14} y={y + 12} width="13" height="13" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />{/if}
          {#if i === 4 && kind === 'padding'}<rect x={x + 14} y={y + 12} width="13" height="13" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />{/if}
          <text x={x + (i === 0 || (i === 4 && kind === 'padding') ? 35 : 14)} y={y + 25} class="small strong">{id}</text>
          <text data-result-status={id} x={x + (phone ? 246 : 646)} y={y + 25} text-anchor="end" class="tiny">{kind === 'real' ? t('real result', '真实结果') : kind === 'padding' ? 'padding' : t('running', '运行中')}</text>
          <text x={x + 14} y={y + (phone ? 50 : 44)} class="tiny">{i === 4 && kind === 'padding' ? (phone ? t('SEPARATE RACE · padding = placeholder', '独立竞态 · padding = 占位') : t('SEPARATE RACE · padding = placeholder for the late result', '独立竞态 · padding = 晚到结果的占位')) : kind === 'real' ? t('kept', '保留') : t('not counted yet', '尚未计数')}</text>
        {/each}
        <g data-late-race="L" data-state={phase >= 6 ? 'padding' : phase >= 5 ? 'late-success' : 'waiting'} opacity={phase >= 5 ? 1 : 0} class="reveal">
          {#if phone}
            <rect x="20" y="692" width="260" height="44" rx="8" fill={phase >= 6 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 6 ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={phase >= 6 ? '5 3' : '0'} />
            <text x="34" y="712" class="tiny strong">{t('SEPARATE RACE · L', '独立竞态 · L')}</text>
            <text x="34" y="730" class="tiny">{phase >= 6 ? t('padding = placeholder', 'padding = 占位') : t('late success', '晚到成功')}</text>
          {:else}
            <rect x="375" y="580" width="315" height="52" rx="8" fill={phase >= 6 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 6 ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={phase >= 6 ? '5 3' : '0'} />
            <text x="391" y="602" class="tiny strong">{t('SEPARATE RACE · L', '独立竞态 · L')}</text>
            <text x="391" y="626" class="tiny">{phase >= 6 ? t('padding = placeholder', 'padding = 占位') : t('late success', '晚到成功')}</text>
          {/if}
        </g>
        <g data-main-result-summary opacity={phase >= 6 ? 1 : 0} class="reveal">
          <text x={phone ? W / 2 : 46} y={phone ? 674 : 606} text-anchor={phone ? 'middle' : 'start'} class="result">{t(`4 real · E/F running · count stays ${T.target}`, `4 真实 · E/F 运行中 · 计数保持 ${T.target}`)}</text>
          <text x={W / 2} y={phone ? 760 : 650} text-anchor="middle" class="small strong">{t('Next: what if E and F are still running?', '下一步：如果 E 和 F 还在运行呢？')}</text>
        </g>
      {/if}
      {#if step === 3}
        {#if phone}
          <text x="18" y="50" class="label">4.1 s · count 4 / 4</text>
          <text x="18" y="66" class="tiny">{t('gather = collect every result', 'gather = 收齐每个结果')}</text>
          <text x="18" y="84" class="tiny">{phase >= 1 ? t('monitor · awake at 4.1 s', '监控 · 4.1 秒醒来') : t('monitor · sleeping', '监控 · 等待轮询')}</text>
          <text x="18" y="100" class="mono">1 · task.cancel() · 2 · abort_request()</text>
          {#each [{ id: 'E', at: 1 }, { id: 'F', at: 2 }] as item, i}
            {@const requested = phase >= item.at}
            {@const padded = phase >= item.at + 3}
            {@const y = 108 + i * 20}
            <rect data-cancel-card={item.id} x="12" {y} width="276" height="18" rx="4" fill={padded ? 'var(--bg)' : requested ? 'var(--gen-soft)' : 'var(--panel)'} stroke={padded ? 'var(--muted)' : requested ? 'var(--gen)' : 'var(--line)'} />
            <text x="18" y={y + 14} class="tiny strong">task {item.id}</text>
            <text data-cancel-status={item.id} x="70" y={y + 14} class="tiny">{padded ? 'padding' : requested ? t('cancel requested', '已请求取消') : t('running', '运行中')}</text>
            <text data-cancel-detail={item.id} x="170" y={y + 14} class="tiny">{padded ? 'catch CancelledError' : requested ? t('not done yet', '尚未完成') : t('unfinished', '尚未完成')}</text>
          {/each}
          <rect x="12" y="148" width="276" height="18" rx="4" fill={phase >= 3 ? 'var(--bg)' : 'var(--panel)'} stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} />
          <text x="18" y="162" class="tiny strong">engine X</text>
          <text data-cancel-status="X" x="76" y="162" class="tiny">{phase >= 3 ? t('aborted', '已中止') : t('running', '运行中')}</text>
          <text x="130" y="162" class="tiny">{phase >= 3 ? t('unrelated · abort_all=True', '无关请求 · abort_all=True') : t('unrelated request', '无关请求')}</text>
          <g opacity={phase >= 6 ? 1 : 0} class="reveal">
            <text data-gather-complete="true" x={W / 2} y="184" text-anchor="middle" class="result">gather completed · {T.realRows} real + {T.paddingRows} padding</text>
            <text x={W / 2} y="202" text-anchor="middle" class="tiny strong">{t(`Next: inspect the ${T.requestIds.length} gathered rows.`, `下一步：检查 gather 收集的 ${T.requestIds.length} 行。`)}</text>
          </g>
        {:else}
        <text x={phone ? 18 : 30} y={phone ? 52 : 58} class="label">{phone ? t('4.1 s · count 4 / 4', '4.1 秒 · 计数 4 / 4') : t(`4.1 s · count 4 / 4 · abort = stop unfinished generation`, `4.1 秒 · 计数 4 / 4 · abort = 停止未完成的生成`)}</text>
        {#if phone}<text x="18" y="76" class="tiny">{t('abort = stop unfinished generation', 'abort = 停止未完成的生成')}</text>{/if}
        <text x={phone ? 18 : 30} y={phone ? 92 : 82} class="tiny">{t('gather = collect every task result', 'gather = 收齐每个 task 的结果')}</text>
        <rect x={phone ? 20 : 30} y={phone ? 100 : 110} width={phone ? 260 : 190} height={phone ? 100 : 160} rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
        <rect x={phone ? 34 : 44} y={phone ? 114 : 124} width="13" height="13" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 55 : 65} y={phone ? 130 : 140} class="small strong">monitor</text>
        <text x={phone ? 34 : 44} y={phone ? 158 : 170} class="tiny">{phase >= 1 ? t('awake at 4.1 s', '4.1 秒醒来') : t('sleeping', '等待轮询')}</text>
        <text x={phone ? 34 : 44} y={phone ? 184 : 204} class="tiny">1 · task.cancel()</text>
        {#if !phone}<text x="44" y="234" class="tiny">2 · abort_request()</text>{/if}
        {#each [{ id: 'E', at: 1 }, { id: 'F', at: 2 }] as item, i}
          {@const requested = phase >= item.at}
          {@const padded = phase >= item.at + 3}
          {@const x = phone ? 20 : 270}
          {@const y = phone ? 230 + i * 90 : 110 + i * 110}
          <rect data-cancel-card={item.id} {x} {y} width={phone ? 260 : 190} height={phone ? 70 : 86} rx="9" fill={padded ? 'var(--bg)' : requested ? 'var(--gen-soft)' : 'var(--panel)'} stroke={padded ? 'var(--muted)' : requested ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={requested ? '5 3' : '0'} />
          {#if requested}<rect x={x + 14} y={y + 14} width="13" height="13" rx="3" fill={padded ? 'var(--bg)' : 'var(--gen-soft)'} stroke={padded ? 'var(--muted)' : 'var(--gen)'} stroke-dasharray="3 2" />{/if}
          <text x={x + (requested ? 35 : 14)} y={y + 28} class="small strong">task {item.id}</text>
          <text data-cancel-status={item.id} x={x + (phone ? 246 : 176)} y={y + 28} text-anchor="end" class="tiny">{padded ? 'padding' : requested ? t('cancel requested', '已请求取消') : t('running', '运行中')}</text>
          <text data-cancel-detail={item.id} x={x + 14} y={y + (phone ? 54 : 62)} class="tiny">{padded ? 'catch CancelledError' : requested ? t('task.cancel() · not done yet', 'task.cancel() · 尚未完成') : t('unfinished', '尚未完成')}</text>
        {/each}
        <rect x={phone ? 20 : 510} y={phone ? 430 : 110} width={phone ? 260 : 180} height={phone ? 170 : 250} rx="11" fill={phase >= 3 ? 'var(--bg)' : 'var(--panel)'} stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} />
        <text x={phone ? 34 : 524} y={phone ? 460 : 140} class="small strong">engine</text>
        <text x={phone ? 34 : 524} y={phone ? 486 : 168} class="tiny">{phase >= 3 ? 'abort_all = True' : t('shared by other work', '还有其他工作')}</text>
        <rect x={phone ? 34 : 524} y={phone ? 506 : 194} width={phone ? 232 : 152} height="62" rx="7" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} />
        <text x={phone ? 46 : 536} y={phone ? 532 : 220} class="small strong">X</text>
        <text data-cancel-status="X" x={phone ? 254 : 664} y={phone ? 532 : 220} text-anchor="end" class="tiny">{phase >= 3 ? t('aborted', '已中止') : t('running', '运行中')}</text>
        <text x={phone ? 46 : 536} y={phone ? 554 : 244} class="tiny">{t('unrelated request', '无关请求')}</text>
        <g opacity={phase >= 6 ? 1 : 0} class="reveal">
          <text data-gather-complete="true" x={W / 2} y={phone ? 650 : 430} text-anchor="middle" class="result">gather completed · {T.realRows} real + {T.paddingRows} padding</text>
          <text x={W / 2} y={phone ? 680 : 466} text-anchor="middle" class="small">{phone ? 'E/F · requested → catch CancelledError' : 'E/F · requested → catch CancelledError → return padding'}</text>
          {#if phone}<text x={W / 2} y="704" text-anchor="middle" class="small">→ return padding</text>{/if}
          <text x={W / 2} y={phone ? 730 : 498} text-anchor="middle" class="tiny">{t('X shows why abort_all is broader than this batch.', 'X 说明 abort_all 的范围超出本批请求。')}</text>
          <text x={W / 2} y={phone ? 754 : 536} text-anchor="middle" class="small strong">{t(`Next: inspect the ${T.requestIds.length} gathered rows.`, `下一步：检查 gather 收集的 ${T.requestIds.length} 行。`)}</text>
        </g>
        {/if}
      {/if}
      {#if step === 4}
        <text x={phone ? 18 : 30} y={phone ? 48 : 58} class="label">{phone ? t('gather keeps input order', 'gather 保持输入顺序') : t('gather = collect task results in input order, not completion order', 'gather = 按输入顺序收集 task 结果，不按完成顺序')}</text>
        {#if phone}<text x="18" y="70" class="tiny">{t('not completion order', '不按完成顺序')}</text>{/if}
        {#each T.requestIds as id, i}
          {@const real = i < T.realRows}
          {@const padded = !real}
          {@const x = phone ? 20 : 30}
          {@const y = phone ? 110 + i * 68 : 100 + i * 62}
          <rect data-gather-row={id} {x} {y} width={phone ? 260 : 400} height={phone ? 54 : 48} rx="8" fill={real ? 'var(--accent-soft)' : padded ? 'var(--bg)' : 'var(--panel)'} stroke={real ? 'var(--accent)' : padded ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={padded ? '5 3' : '0'} />
          {#if i === 0}<rect x={x + 14} y={y + 11} width="13" height="13" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />{/if}
          {#if i === 4 && padded}<rect x={x + 14} y={y + 11} width="13" height="13" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />{/if}
          <text x={x + (i === 0 || (i === 4 && padded) ? 35 : 14)} y={y + 24} class="small strong">{id}</text>
          <text data-gather-status={id} x={x + (phone ? 246 : 386)} y={y + 24} text-anchor="end" class="tiny">{real ? t('real', '真实') : padded ? 'padding' : t('cancelled', '已取消')}</text>
          <text x={x + 14} y={y + (phone ? 43 : 40)} class="tiny">{real ? t('kept result', '保留结果') : padded ? t('placeholder row', '占位行') : t('awaiting replacement', '等待替换')}</text>
        {/each}
        <rect x={phone ? 20 : 470} y={phone ? 550 : 100} width={phone ? 260 : 220} height={phone ? 310 : 330} rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 34 : 484} y={phone ? 578 : 128} class="small strong">E / F · padding</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 34 : 484} y={phone ? 606 : 160} class="tiny">response · {T.responseLength} pads</text>
          <text x={phone ? 34 : 484} y={phone ? 632 : 188} class="mono">p p p p</text>
          <text x={phone ? 34 : 484} y={phone ? 660 : 224} class="tiny">response_attention_mask</text>
          <text data-padding-attention x={phone ? 34 : 484} y={phone ? 686 : 252} class="mono">0 0 0 0</text>
          <text data-attention-consumer x={phone ? 34 : 484} y={phone ? 712 : 280} class="tiny">→ attention_mask → model</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={phone ? 34 : 484} y={phone ? 738 : 316} class="tiny">response_loss_mask</text>
          <text data-padding-loss x={phone ? 34 : 484} y={phone ? 764 : 344} class="mono">0 0 0 0</text>
          <text data-loss-consumer x={phone ? 34 : 484} y={phone ? 790 : 372} class="tiny">→ final response_mask</text>
          <text x={phone ? 34 : 484} y={phone ? 814 : 396} class="tiny">→ training loss</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text data-mask-reference x={phone ? 34 : 484} y={phone ? 838 : 420} class="tiny">Ch. 21 Step 6</text>
          <text x={W / 2} y={phone ? 900 : 508} text-anchor="middle" class="result">4 real + 2 padding = 6 rows</text>
          <text x={W / 2} y={phone ? 930 : 546} text-anchor="middle" class="small">finally · monitor_task.cancel() + await</text>
          <text x={W / 2} y={phone ? 960 : 580} text-anchor="middle" class="tiny">{t('the batch does not shrink · the monitor is cleaned up', '批次行数不减少 · 监控被清理')}</text>
          <text x={W / 2} y={phone ? 1000 : 616} text-anchor="middle" class="small strong">{t('Next: can an exception count like a success?', '下一步：异常也能像成功一样计数吗？')}</text>
        </g>
      {/if}
      {#if step === 5}
        <text x={phone ? 18 : 30} y={phone ? 48 : 58} class="label">{phone ? t('completed_count = task endings, not real results', 'completed_count = task 结束数，不是真实结果数') : t('B fails before target · completed_count = task endings, not real results', 'B 在目标前失败 · completed_count = task 结束数，不是真实结果数')}</text>
        {#if phone}<text x="18" y="70" class="tiny">{t('B fails first · ordinary exception = task error', 'B 先失败 · 普通异常 = task 出错')}</text>{/if}
        <rect x={phone ? 20 : 110} y="84" width={phone ? 260 : 500} height={phone ? 90 : 70} rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text data-completed-count x={W / 2} y="114" text-anchor="middle" class="result">completed_count = {Math.min(phase, T.target)} / {T.target}</text>
        {#if phone}
          <text x={W / 2} y="140" text-anchor="middle" class="tiny">{t('success + ordinary exception', '成功 + 普通异常')}</text>
          <text x={W / 2} y="160" text-anchor="middle" class="tiny">{t('increment before target only', '仅在目标前增加计数')}</text>
        {:else}
          <text x={W / 2} y="140" text-anchor="middle" class="tiny">{t('success + ordinary exception increment before target only', '成功 + 普通异常仅在目标前增加计数')}</text>
        {/if}
        {#each T.requestIds as id, i}
          {@const kind = failureKind(i)}
          {@const x = phone ? 20 : 30}
          {@const y = phone ? 194 + i * 82 : 180 + i * 66}
          <rect data-failure-row={id} {x} {y} width={phone ? 260 : 660} height={phone ? 64 : 52} rx="8" fill={kind === 'real' ? 'var(--accent-soft)' : kind === 'running' ? 'var(--panel)' : 'var(--bg)'} stroke={kind === 'real' ? 'var(--accent)' : kind === 'exception' || kind === 'cancelled' ? 'var(--eos)' : kind === 'padding' ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={kind === 'running' || kind === 'real' ? '0' : '5 3'} />
          {#if i === 0}<rect x={x + 14} y={y + 12} width="13" height="13" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />{/if}
          {#if i === 1 && kind === 'exception'}<rect x={x + 14} y={y + 12} width="13" height="13" rx="3" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="3 2" />{/if}
          <text x={x + (i === 0 || (i === 1 && kind === 'exception') ? 35 : 14)} y={y + 25} class="small strong">{id}</text>
          <text data-failure-status={id} x={x + (phone ? 246 : 646)} y={y + 25} text-anchor="end" class="tiny">{kind === 'real' ? t('real result', '真实结果') : kind === 'exception' ? 'exception → padding' : kind === 'cancelled' ? t('cancelled', '已取消') : kind === 'padding' ? 'padding' : t('running', '运行中')}</text>
          <text x={x + 14} y={y + (phone ? 50 : 44)} class="tiny">{kind === 'exception' ? t('error counted as second task end', '异常计为第 2 次 task 结束') : kind === 'real' ? t('kept', '保留') : kind === 'cancelled' ? 'task.cancel()' : kind === 'padding' ? t('cancelled → placeholder', '取消 → 占位') : t('not counted yet', '尚未计数')}</text>
        {/each}
        <g data-failure-summary opacity={phase >= 7 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 716 : 596} text-anchor="middle" class="result">4 task ends = {T.failureRealRows} real + 1 exception</text>
          <text x={W / 2} y={phone ? 748 : 626} text-anchor="middle" class="small">6 rows = {T.failureRealRows} real + {T.failurePaddingRows} padding</text>
          <text x={W / 2} y={phone ? 790 : 662} text-anchor="middle" class="small strong">{t('Next: which rows enter the reward mean?', '下一步：哪些行进入奖励均值？')}</text>
        </g>
      {/if}
      {#if step === 6}
        <text x={phone ? 18 : 30} y="48" class="label">{t('FAILURE-FREE RUN · B is real again', '无失败主例 · B 恢复为真实结果')}</text>
        {#if phone}
          <text x="18" y="70" class="tiny">{t('reward 1/0 = constructed answer quality', 'reward 1/0 = 构造的回答质量分')}</text>
          <text x="18" y="90" class="tiny">{t('answer + label → reward · Ch. 6 Step 4', 'answer + label → reward · 第 6 章第 4 步')}</text>
          <text x="18" y="110" class="tiny">{t('response tokens > 0 → keep the row', '有 response token → 保留该行')}</text>
          <text x="18" y="130" class="tiny">{t('0 response tokens → leave it out of the mean', '没有 response token → 不计入均值')}</text>
        {:else}
          <text x="30" y="70" class="tiny">{t('reward 1/0 = constructed answer quality · answer + label → reward (Ch. 6 Step 4)', 'reward 1/0 = 构造的回答质量分 · answer + label → reward（第 6 章第 4 步）')}</text>
          <text x="30" y="90" class="tiny">{t('response_attention_mask sum > 0 → the row has response tokens', 'response_attention_mask 之和 > 0 → 该行有 response token')}</text>
        {/if}
        {#each T.requestIds as id, i}
          {@const real = i < T.realRows}
          {@const excluded = !real && phase >= 2}
          {@const x = phone ? 20 : 30}
          {@const y = phone ? 146 + i * 68 : 100 + i * 62}
          <rect data-reward-row={id} {x} {y} width={phone ? 260 : 400} height={phone ? 54 : 48} rx="8" fill={real ? 'var(--accent-soft)' : 'var(--bg)'} stroke={real ? 'var(--accent)' : excluded ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={real ? '0' : '5 3'} />
          {#if i === 0}<rect x={x + 14} y={y + 11} width="13" height="13" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />{/if}
          {#if i === 4}<rect x={x + 14} y={y + 11} width="13" height="13" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />{/if}
          <text x={x + (i === 0 || i === 4 ? 35 : 14)} y={y + 24} class="small strong">{id}</text>
          <text data-reward-filter={id} x={x + (phone ? 246 : 386)} y={y + 24} text-anchor="end" class="tiny">{real ? (phase >= 2 ? t('included', '计入') : t('real', '真实')) : excluded ? t('excluded', '排除') : 'padding'}</text>
          <text x={x + 14} y={y + (phone ? 43 : 40)} class="tiny">{real ? `reward ${T.rewards[i]}` : t('reward not used', '奖励不参与')}</text>
          <text data-response-tokens={id} x={x + (phone ? 246 : 386)} y={y + (phone ? 43 : 40)} text-anchor="end" class="tiny">{phase >= 1 ? `${real ? T.responseLength : 0} ${t('response tokens', 'response token')}` : t('response tokens ?', 'response token ?')}</text>
        {/each}
        <rect x={phone ? 20 : 440} y={phone ? 550 : 100} width={phone ? 260 : 250} height={phone ? 210 : 330} rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 34 : 454} y={phone ? 578 : 128} class="small strong">critic/rewards/mean</text>
        <text x={phone ? 34 : 454} y={phone ? 600 : 150} class="tiny">{t('log label · not critic output or loss', '日志指标键 · 不是 critic 输出或 loss')}</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 34 : 454} y={phone ? 624 : 174} class="tiny">{t('non-empty rows', '非空行')} = {T.realRows}</text>
          <text data-reward-sum x={phone ? 34 : 454} y={phone ? 660 : 224} class="tiny">reward sum = {T.rewards.join(' + ')} = {T.rewardSum}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text data-reward-mean x={phone ? 34 : 454} y={phone ? 700 : 286} class="result">{T.rewardSum} ÷ {T.realRows} = {T.completedRewardMean.toFixed(2)}</text>
          <text x={phone ? 34 : 454} y={phone ? 736 : 330} class="tiny">{t('only these 4 rows enter', '只有这 4 行进入均值')}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 30} y={phone ? 790 : 480} width={phone ? 260 : 315} height={phone ? 90 : 120} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 34 : 46} y={phone ? 818 : 510} class="small strong">{t('PINNED METRIC · 4 rows', '固定实现 · 4 行')}</text>
          <text x={phone ? 34 : 46} y={phone ? 852 : 552} class="result">{T.rewardSum} ÷ {T.realRows} = {T.completedRewardMean.toFixed(2)}</text>
          {#if !phone}<text x="46" y="580" class="tiny">{t('empty responses excluded', '空 response 已排除')}</text>{/if}
          <rect x={phone ? 20 : 375} y={phone ? 890 : 480} width={phone ? 260 : 315} height={phone ? 90 : 120} rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x={phone ? 34 : 391} y={phone ? 918 : 510} class="small strong">{t('NOT THIS METRIC · 6 rows', '不是该指标 · 6 行')}</text>
          <text data-zero-filled-mean x={phone ? 34 : 391} y={phone ? 952 : 552} class="result">{T.rewardSum} ÷ {T.requestIds.length} ≈ {T.zeroFilledRewardMean.toFixed(2)}</text>
          {#if !phone}<text x="391" y="580" class="tiny">{t('only if padding added zero rewards', '仅当 padding 以零奖励计入')}</text>{/if}
          <text x={W / 2} y={phone ? 1010 : 630} text-anchor="middle" class="small strong">{t('Next: can 0.50 describe all six requests?', '下一步：0.50 能代表全部 6 个请求吗？')}</text>
        </g>
      {/if}
      {#if step === 7}
        <text x={phone ? 18 : 30} y={phone ? 48 : 58} class="label">{phone ? t('4 known · 2 unknown', '4 份已知 · 2 份未知') : t('The four completed rewards are known; the two cancelled rewards are not.', '4 份完成奖励已知，2 份取消奖励的真实值未知。')}</text>
        <rect x={phone ? 20 : 30} y={phone ? 110 : 100} width={phone ? 260 : 315} height={phone ? 230 : 270} rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 34 : 46} y={phone ? 138 : 130} class="small strong">{t('COMPLETED · used by metric', '已完成 · 计入指标')}</text>
        {#each T.rewards as reward, i}
          <rect x={phone ? 34 : 46} y={phone ? 150 + i * 38 : 150 + i * 40} width={phone ? 232 : 283} height={phone ? 30 : 32} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 46 : 58} y={phone ? 171 + i * 38 : 171 + i * 40} class="tiny">{T.requestIds[i]}</text>
          <text x={phone ? 254 : 315} y={phone ? 171 + i * 38 : 171 + i * 40} text-anchor="end" class="tiny">reward {reward}</text>
        {/each}
        <text x={phone ? 34 : 46} y={phone ? 322 : 345} class="result">2 ÷ 4 = {T.completedRewardMean.toFixed(2)}</text>
        <rect x={phone ? 20 : 375} y={phone ? 360 : 100} width={phone ? 260 : 315} height={phone ? 170 : 270} rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 34 : 391} y={phone ? 388 : 130} class="small strong">{t('CANCELLED · excluded', '已取消 · 被排除')}</text>
        {#each [4, 5] as i, row}
          <rect x={phone ? 34 : 391} y={phone ? 405 + row * 55 : 150 + row * 60} width={phone ? 232 : 283} height={phone ? 42 : 46} rx="7" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="5 3" />
          <text x={phone ? 46 : 403} y={phone ? 432 + row * 55 : 179 + row * 60} class="small strong">{T.requestIds[i]}</text>
          <text data-unknown-reward={T.requestIds[i]} x={phone ? 254 : 660} y={phone ? 432 + row * 55 : 179 + row * 60} text-anchor="end" class="tiny">{phase >= 1 ? t('true reward ?', '真实奖励 ?') : t('no real result', '没有真实结果')}</text>
        {/each}
        <text x={phone ? 34 : 391} y={phone ? 510 : 330} class="tiny">{t('excluded from critic/rewards/mean', '不计入 critic/rewards/mean')}</text>
        <rect x={phone ? 20 : 30} y={phone ? 560 : 420} width={phone ? 260 : 660} height={phone ? 280 : 150} rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 34 : 46} y={phone ? 590 : 450} class="small strong">{t('ALL SIX · interpretation, not the pinned metric', '全部 6 行 · 仅作解释，不是固定指标')}</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text data-all-six-mean x={phone ? 34 : 46} y={phone ? 640 : 495} class="result">(2 + rE + rF) ÷ 6 = ?</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={phone ? 34 : 46} y={phone ? 690 : 530} class="tiny">{t('CONSTRUCTED ZERO CASE · not measured', '构造零奖励例 · 不是实测')}</text>
          <text data-selection-example x={phone ? 34 : 46} y={phone ? 730 : 556} class="result">(2 + 0 + 0) ÷ 6 ≈ {T.zeroFilledRewardMean.toFixed(2)} &lt; {T.completedRewardMean.toFixed(2)}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          {#if phone}
            <text x={W / 2} y="880" text-anchor="middle" class="small strong">{t('If excluded mean < 0.50,', '若被排除行的均值 < 0.50，')}</text>
            <text x={W / 2} y="910" text-anchor="middle" class="small strong">{t('the all-six mean is below 0.50.', '全部 6 行的均值就低于 0.50。')}</text>
          {:else}
            <text x={W / 2} y="610" text-anchor="middle" class="small strong">{t('If the excluded mean is below 0.50, the all-six mean is below 0.50 too.', '若被排除行的均值低于 0.50，全部 6 行的均值也低于 0.50。')}</text>
          {/if}
        </g>
      {/if}
      {#if !(phone && step === 3)}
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
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) {
    .footnote { font-size: 13px; }
    .viz[data-animation-step="1"] :is(.label, .small, .tiny, .footnote),
    .viz[data-animation-step="2"] :is(.label, .small, .tiny, .footnote),
    .viz[data-animation-step="5"] :is(.label, .small, .tiny, .footnote) { font-size: 14px; }
    .viz[data-animation-step="4"] .tiny, .viz[data-animation-step="4"] .mono { font-size: 14px; }
    .viz[data-animation-step="5"] .tiny { font-size: 14px; }
    .viz[data-animation-step="6"] .tiny { font-size: 13px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
