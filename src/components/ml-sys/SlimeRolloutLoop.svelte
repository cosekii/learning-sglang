<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { SLIME_ROLLOUT_BATCH_SIZE, SLIME_SAMPLES_PER_PROMPT, SLIME_SAMPLES_PER_ROUND, SLIME_EXAMPLE_ANSWER_RECORDS, SLIME_EXAMPLE_REWARD_MEAN, SLIME_EXAMPLE_REWARD_STD, SLIME_GRPO_STD_EPSILON, SLIME_EXAMPLE_NORMALIZED_REWARDS } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const signed = (value: number, digits = 1) => `${value > 0 ? '+' : ''}${value.toFixed(digits)}`;
  const copies = Array.from({ length: SLIME_SAMPLES_PER_PROMPT }, (_, i) => i);
  const steps = [{
    caption: `One round generates ${SLIME_SAMPLES_PER_ROUND} answers before training. The config asks for ${SLIME_SAMPLES_PER_PROMPT} answers to each of ${SLIME_ROLLOUT_BATCH_SIZE} questions.`,
    captionZh: `一轮先生成 ${SLIME_SAMPLES_PER_ROUND} 个回答，再训练。配置让 ${SLIME_ROLLOUT_BATCH_SIZE} 道题各写 ${SLIME_SAMPLES_PER_PROMPT} 个回答。`,
  }, {
    caption: `A prompt is the question text sent to the model. The data source makes ${SLIME_SAMPLES_PER_PROMPT} copies of each prompt.`,
    captionZh: `prompt 是交给模型的问题。数据源把每个 prompt 复制 ${SLIME_SAMPLES_PER_PROMPT} 份。`,
  }, {
    caption: 'Each rollout record stores token IDs, answer length and per-token log probabilities. Reward is a separate answer score added next.',
    captionZh: '每份 rollout 记录保存 token、长度和每个回答 token 的 log probability。reward 是下一步另加的回答分。',
  }, {
    caption: `The checker fills each answer record's reward. This constructed example gives A0 a reward of 1.`,
    captionZh: '检查器把 reward 填进每份回答记录。示例中，A0 的 reward 变成 1。',
  }, {
    caption: `A0 keeps its raw reward and gains a centered value: 1 − 0.5 = +0.5.`,
    captionZh: 'A0 保留原始分，再记下居中分：1 − 0.5 = +0.5。',
  }, {
    caption: `The same A0 record gains its normalized reward: 0.5 ÷ (std + ε) ≈ +0.9354.`,
    captionZh: '同一份 A0 记录再记下归一化分：0.5 ÷ (std + ε) ≈ +0.9354。',
  }, {
    caption: `One train call turns the same ${SLIME_SAMPLES_PER_ROUND} records into a gradient and new weights. This shared-GPU config then offloads the training model.`,
    captionZh: `一次训练调用用同批 ${SLIME_SAMPLES_PER_ROUND} 条记录算出梯度和新权重。随后，这份共用 GPU 的配置 offload 训练模型。`,
  }, {
    caption: 'slime waits for the weight update before rollout 1. Rollout 1 then uses weights v1.',
    captionZh: 'slime 等权重更新完，再开始第 1 轮。第 1 轮的 SGLang 使用 v1。',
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
    update();
    updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => {
      query.removeEventListener('change', update);
      motion.removeEventListener('change', updateMotion);
    };
  });
  const PHASE_COUNTS = [4, 3, 4, 4, 3, 3, 8, 4];
  const PHASE_MS = 1000, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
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
  const H = $derived(phone ? [650, 570, 740, 310, 310, 310, 310, 610][step] : [400, 400, 530, 410, 450, 460, 520, 410][step]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="slime-arrow-blue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="slime-arrow-orange" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
      </defs>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? '256 answers, then train' : 'One round writes 256 answers before training', '一轮先写 256 个回答，再开始训练')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'slime = an RL system · score, then train' : 'slime = the RL system · RL = use scores on generated answers to change weights', phone ? 'slime = RL 系统：先打分，再训练' : 'slime = RL 系统 · RL = 给回答打分，再据此修改模型权重')}</text>
        {#each [
          { title: 'WEIGHTS v0', titleZh: '权重 v0', body: 'current number tables', bodyZh: '当前的数字表', tone: 'plain' },
          { title: '256 ANSWERS', titleZh: '256 个回答', body: '32 questions × 8', bodyZh: '32 道题 × 8', tone: 'blue' },
          { title: 'SCORE EACH', titleZh: '逐个打分', body: 'one score / answer', bodyZh: '每个回答一个分数', tone: 'blue' },
          { title: 'TRAIN → v1', titleZh: '训练 → v1', body: 'new number tables', bodyZh: '新的数字表', tone: 'orange' },
        ] as node, i}
          {@const x = phone ? 25 : 15 + i * 180}
          {@const y = phone ? 76 + i * 128 : 96}
          {@const w = phone ? 250 : 150}
          {@const h = phone ? 96 : 142}
          <g opacity={phase >= i ? 1 : 0}>
            <rect x={x} y={y} width={w} height={h} rx="12" fill={node.tone === 'blue' ? 'var(--accent-soft)' : node.tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={node.tone === 'blue' ? 'var(--accent)' : node.tone === 'orange' ? 'var(--gen)' : 'var(--line)'} />
            <text x={x + w / 2} y={y + (phone ? 27 : 38)} text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={x + w / 2} y={y + (phone ? 62 : 86)} text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
            {#if !phone && i === 1}<text x={x + w / 2} y={y + 113} text-anchor="middle" class="result">= 256</text>{/if}
            {#if i < 3}
              {#if phone}
                <line x1="150" y1={y + h} x2="150" y2={y + h + 22} stroke={i === 2 ? 'var(--gen)' : 'var(--accent)'} stroke-width="3" marker-end={i === 2 ? 'url(#slime-arrow-orange)' : 'url(#slime-arrow-blue)'} opacity={phase > i ? 1 : 0} />
              {:else}
                <line x1={x + w} y1={y + 71} x2={x + w + 20} y2={y + 71} stroke={i === 2 ? 'var(--gen)' : 'var(--accent)'} stroke-width="3" marker-end={i === 2 ? 'url(#slime-arrow-orange)' : 'url(#slime-arrow-blue)'} opacity={phase > i ? 1 : 0} />
              {/if}
            {/if}
          </g>
        {/each}
        <g opacity={phase >= 3 ? 1 : 0}>
          {#if phone}
            <text x="150" y="580" text-anchor="middle" class="result">32 × 8 = 256 {t('answers', '个回答')}</text>
            <text x="150" y="606" text-anchor="middle" class="small">{t('blue = data · orange = training', '蓝 = 数据 · 橙 = 训练')}</text>
          {:else}
            <text x="360" y="290" text-anchor="middle" class="result">32 × 8 = 256 {t('answers before the training call', '个回答都准备好，才调用训练')}</text>
            <text x="360" y="326" text-anchor="middle" class="small">{t('blue = questions, answers and scores · orange = training', '蓝 = 问题、回答和分数 · 橙 = 训练')}</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Shipped Qwen3-4B config at slime 261ecee.', 'slime 261ecee 自带的 Qwen3-4B 配置。')}</text>
      {:else if step === 1}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Eight copies per prompt' : 'The data source makes groups of eight', phone ? '每道 prompt 复制 8 份' : '数据源把每道题复制成 8 份一组')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('prompt = question text sent to the model', 'prompt = 交给模型的问题文本')}</text>
        {#if !phone}
          <rect x="40" y="88" width="220" height="205" rx="13" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="124" text-anchor="middle" class="section">PROMPT PICKER</text>
          <text x="150" y="169" text-anchor="middle" class="result">32 prompts</text>
          <text x="150" y="207" text-anchor="middle" class="small">{t('take 32 question cards', '取出 32 张问题卡')}</text>
          <text x="150" y="250" text-anchor="middle" class="code">get_samples(32)</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="260" y1="190" x2="305" y2="190" stroke="var(--accent)" stroke-width="3" marker-end="url(#slime-arrow-blue)" />
            <rect x="315" y="88" width="365" height="205" rx="13" fill="var(--bg)" stroke="var(--line)" />
            <text x="497" y="120" text-anchor="middle" class="section">ONE GROUP · SAME PROMPT × 8</text>
            {#each copies as i}
              <rect x={335 + (i % 4) * 82} y={140 + Math.floor(i / 4) * 59} width="70" height="45" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={370 + (i % 4) * 82} y={168 + Math.floor(i / 4) * 59} text-anchor="middle" class="small">copy {i}</text>
            {/each}
            <text x="497" y="273" text-anchor="middle" class="small">{t('eight independent answer sheets', '8 张独立答题纸，问题相同')}</text>
          </g>
        {:else}
          <rect x="20" y="76" width="260" height="121" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="107" text-anchor="middle" class="section">PROMPT PICKER</text>
          <text x="150" y="143" text-anchor="middle" class="result">32 prompts</text>
          <text x="150" y="175" text-anchor="middle" class="small">{t('take 32 question cards', '取出 32 张问题卡')}</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="150" y1="197" x2="150" y2="228" stroke="var(--accent)" stroke-width="3" marker-end="url(#slime-arrow-blue)" />
            <rect x="20" y="238" width="260" height="210" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="268" text-anchor="middle" class="small strong">{t('ONE GROUP · SAME PROMPT × 8', '一组 · 同一 prompt × 8')}</text>
            {#each copies as i}
              <rect x={35 + (i % 4) * 60} y={286 + Math.floor(i / 4) * 58} width="50" height="43" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={60 + (i % 4) * 60} y={313 + Math.floor(i / 4) * 58} text-anchor="middle" class="small">{i}</text>
            {/each}
            <text x="150" y="425" text-anchor="middle" class="small">{t('8 answer sheets, same question', '8 张答题纸，问题相同')}</text>
          </g>
        {/if}
        <g opacity={phase >= 2 ? 1 : 0}>
          <text x={W / 2} y={phone ? 486 : 337} text-anchor="middle" class="result">32 groups × 8 copies = 256 {t('answer sheets', '张答题纸')}</text>
          <text x={W / 2} y={phone ? 516 : 365} text-anchor="middle" class="small">{t('The copies start identical; their answers come next.', '复制时内容相同；下一步才写不同回答。')}</text>
        </g>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">RolloutDataSource.get_samples · --n-samples-per-prompt 8</text>
      {:else if step === 2}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Rollout writes answer records' : 'Rollout turns copies into answer records', 'Rollout 把副本变成回答记录')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'rollout = current model writes answers' : 'rollout = the current model writes answers with SGLang', 'rollout = 当前模型用 SGLang 写回答')}</text>
        {#if !phone}
          <rect x="30" y="91" width="180" height="177" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="120" y="124" text-anchor="middle" class="section">1 PROMPT GROUP</text>
          <text x="120" y="165" text-anchor="middle" class="result">8 copies</text>
          <text x="120" y="203" text-anchor="middle" class="small">{t('same question text', '相同的问题文本')}</text>
          <text x="120" y="239" text-anchor="middle" class="small">{t('weights not changed here', '这里还没改权重')}</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="210" y1="180" x2="255" y2="180" stroke="var(--gen)" stroke-width="3" marker-end="url(#slime-arrow-orange)" />
            <rect x="265" y="111" width="180" height="137" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="355" y="148" text-anchor="middle" class="section">SGLANG ROLLOUT</text>
            <text x="355" y="187" text-anchor="middle" class="result">weights v0</text>
            <text x="355" y="220" text-anchor="middle" class="small">{t('write 8 answers', '写出 8 个回答')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <line x1="445" y1="180" x2="490" y2="180" stroke="var(--accent)" stroke-width="3" marker-end="url(#slime-arrow-blue)" />
            <rect x="500" y="76" width="180" height="207" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="590" y="106" text-anchor="middle" class="section">8 ANSWER RECORDS</text>
            {#each SLIME_EXAMPLE_ANSWER_RECORDS as record, i}
              <g data-answer-record={record.id} data-reward="pending">
                <rect x={515 + (i % 2) * 80} y={121 + Math.floor(i / 2) * 37} width="70" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={550 + (i % 2) * 80} y={140 + Math.floor(i / 2) * 37} text-anchor="middle" class="small">{record.id}</text>
              </g>
            {/each}
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <rect x="40" y="309" width="640" height="154" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="60" y="335" class="small strong">{t('ONE ROLLOUT RECORD · A0', '一份 ROLLOUT 记录 · A0')}</text>
            <text x="60" y="362" class="code">tokens = {t('prompt token IDs + answer token IDs', '问题 token ID + 回答 token ID')}</text>
            <text x="60" y="389" class="code">response_length = {t('answer token count', '回答 token 数量')}</text>
            <text x="60" y="416" class="code">rollout_log_probs = {t("model's score for each answer token", '模型写每个回答 token 时的分数')}</text>
            <line x1="60" y1="429" x2="660" y2="429" stroke="var(--line)" />
            <text x="60" y="451" class="code">reward = ? · {t('answer checker adds it in Step 4', '第 4 步检查回答后填写')}</text>
          </g>
        {:else}
          <rect x="35" y="75" width="230" height="91" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="106" text-anchor="middle" class="section">1 GROUP · 8 COPIES</text>
          <text x="150" y="140" text-anchor="middle" class="small">{t('same question · weights v0', '问题相同 · 权重 v0')}</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="150" y1="166" x2="150" y2="199" stroke="var(--gen)" stroke-width="3" marker-end="url(#slime-arrow-orange)" />
            <rect x="35" y="209" width="230" height="91" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="241" text-anchor="middle" class="section">SGLANG ROLLOUT</text>
            <text x="150" y="275" text-anchor="middle" class="small">{t('write 8 answers', '写出 8 份回答')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <line x1="150" y1="300" x2="150" y2="333" stroke="var(--accent)" stroke-width="3" marker-end="url(#slime-arrow-blue)" />
            <rect x="35" y="343" width="230" height="126" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="373" text-anchor="middle" class="section">8 ANSWER RECORDS</text>
            {#each SLIME_EXAMPLE_ANSWER_RECORDS as record, i}
              <g data-answer-record={record.id} data-reward="pending">
                <rect x={50 + (i % 4) * 52} y={390 + Math.floor(i / 4) * 34} width="43" height="26" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={71 + (i % 4) * 52} y={408 + Math.floor(i / 4) * 34} text-anchor="middle" class="small">{record.id}</text>
              </g>
            {/each}
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <rect x="20" y="486" width="260" height="184" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="510" text-anchor="middle" class="small strong">{t('ONE ROLLOUT RECORD · A0', '一份 ROLLOUT 记录 · A0')}</text>
            <text x="150" y="536" text-anchor="middle" class="small">tokens = prompt + answer</text>
            <text x="150" y="562" text-anchor="middle" class="small">response_length = {t('answer tokens', '回答 token 数')}</text>
            <text x="150" y="588" text-anchor="middle" class="code">rollout_log_probs</text>
            <text x="150" y="614" text-anchor="middle" class="small">= {t("model's score per answer token", '模型写每个回答 token 时的分数')}</text>
            <text x="150" y="640" text-anchor="middle" class="small">reward = ? · {t('whole answer, Step 4', '整个回答，第 4 步填写')}</text>
            <text x="150" y="660" text-anchor="middle" class="small">{t('not the per-token scores above', '不是上面的逐 token 分数')}</text>
          </g>
        {/if}
        <text x={W / 2} y={phone ? 700 : 493} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>32 × 8 = 256 {t('records', '份记录')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sample fields at slime 261ecee.', 'slime 261ecee 的 Sample 字段。')}</text>
      {:else if step === 3}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Fill each record’s reward' : 'The checker fills each answer record’s reward', phone ? '把 reward 填进记录' : '检查器把 reward 填进每份回答记录')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'reward = score from answer checking' : 'reward = score from checking the answer against the expected answer', 'reward = 对照标准答案后得到的分数')}</text>
        {#if !phone}
          <rect x="30" y="91" width="190" height="190" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="125" y="124" text-anchor="middle" class="section">ANSWER + LABEL</text>
          <text x="125" y="161" text-anchor="middle" class="small">{t('model answer', '模型回答')}</text>
          <text x="125" y="194" text-anchor="middle" class="small">+</text>
          <text x="125" y="229" text-anchor="middle" class="small">{t('expected answer', '标准答案')}</text>
          <text x="125" y="259" text-anchor="middle" class="code">label</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="220" y1="186" x2="265" y2="186" stroke="var(--gen)" stroke-width="3" marker-end="url(#slime-arrow-orange)" />
            <rect x="275" y="116" width="170" height="140" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="153" text-anchor="middle" class="section">DEEPSCALER</text>
            <text x="360" y="190" text-anchor="middle" class="small">{t('check the math answer', '检查数学答案')}</text>
            <text x="360" y="225" text-anchor="middle" class="code">async_rm</text>
          </g>
          <rect x="500" y="76" width="180" height="220" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="590" y="106" text-anchor="middle" class="section">8 RECORDS · reward</text>
          {#each SLIME_EXAMPLE_ANSWER_RECORDS as record, i}
            <g data-answer-record={record.id} data-reward={phase >= 2 ? record.rawReward : 'pending'}>
              <rect x={515 + (i % 2) * 80} y={121 + Math.floor(i / 2) * 40} width="70" height="34" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={550 + (i % 2) * 80} y={143 + Math.floor(i / 2) * 40} text-anchor="middle" class="small">{record.id} · {phase >= 2 ? record.rawReward : '?'}</text>
            </g>
          {/each}
          <line x1="445" y1="186" x2="490" y2="186" stroke="var(--accent)" stroke-width="3" marker-end="url(#slime-arrow-blue)" opacity={phase >= 2 ? 1 : 0} />
        {:else}
          <rect x="20" y="72" width="112" height="64" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="76" y="96" text-anchor="middle" class="small strong">ANSWER + LABEL</text>
          <text x="76" y="120" text-anchor="middle" class="small">{t('model + expected', '回答 + 标准答案')}</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="132" y1="104" x2="160" y2="104" stroke="var(--gen)" stroke-width="3" marker-end="url(#slime-arrow-orange)" />
            <rect x="170" y="72" width="110" height="64" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="225" y="98" text-anchor="middle" class="small strong">DEEPSCALER</text>
            <text x="225" y="121" text-anchor="middle" class="small">{t('check the answer', '检查回答')}</text>
          </g>
          <rect x="15" y="153" width="270" height="108" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="174" text-anchor="middle" class="small strong">8 RECORDS · reward</text>
          {#each SLIME_EXAMPLE_ANSWER_RECORDS as record, i}
            <g data-answer-record={record.id} data-reward={phase >= 2 ? record.rawReward : 'pending'}>
              <rect x={28 + (i % 4) * 63} y={185 + Math.floor(i / 4) * 34} width="55" height="27" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={55.5 + (i % 4) * 63} y={203 + Math.floor(i / 4) * 34} text-anchor="middle" class="small">{record.id} · {phase >= 2 ? record.rawReward : '?'}</text>
            </g>
          {/each}
        {/if}
        <g opacity={phase >= 3 ? 1 : 0}>
          <text x={W / 2} y={phone ? 282 : 334} text-anchor="middle" class="small strong">1 = {t('verified match', '核对正确')} · 0 = {t('no verified match', '没有核对正确')}</text>
          {#if !phone}<text x={W / 2} y="363" text-anchor="middle" class="small">{t('blue = answer data · orange = answer checking', '蓝 = 回答数据 · 橙 = 检查回答')}</text>{/if}
        </g>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed · blue = records · orange = checking' : 'Constructed scores, not outputs from a training run.', phone ? '构造分数 · 蓝 = 记录 · 橙 = 检查' : '构造的分数，不是一次训练的真实输出。')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Add centered values' : 'GRPO adds a centered value to each record', phone ? '增加居中分' : 'GRPO 给每份记录增加居中分')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'centered = raw reward − group mean' : 'GRPO = compare answers from the same prompt · centered = raw − mean', 'GRPO = 比较同题回答 · 居中分数 = 原始分 − 平均分')}</text>
        {#if !phone}
          <text x="50" y="82" class="small strong">{t('THE SAME 8 RECORDS FROM STEP 4', '第 4 步的同一批 8 份记录')}</text>
          {#each SLIME_EXAMPLE_ANSWER_RECORDS as record, i}
            {@const x = 50 + (i % 4) * 160}
            {@const y = 96 + Math.floor(i / 4) * 105}
            <g data-answer-record={record.id} data-raw-reward={record.rawReward} data-centered-reward={phase >= 1 ? record.centeredReward : 'pending'}>
              <rect x={x} y={y} width="145" height="86" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 72.5} y={y + 25} text-anchor="middle" class="small strong">{record.id} · raw = {record.rawReward}</text>
              <text x={x + 72.5} y={y + 57} text-anchor="middle" class="result">centered = {phase >= 1 ? signed(record.centeredReward) : '?'}</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="40" y="333" width="640" height="64" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="360" y="358" text-anchor="middle" class="result">mean = (1 + 1 + 1 + 1 + 0 + 0 + 0 + 0) ÷ 8 = {SLIME_EXAMPLE_REWARD_MEAN}</text>
            <text x="360" y="384" text-anchor="middle" class="result">A0: centered = 1 − {SLIME_EXAMPLE_REWARD_MEAN} = +0.5</text>
          </g>
        {:else}
          <rect x="10" y="70" width="280" height="145" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="90" text-anchor="middle" class="small strong">8 RECORDS · raw → centered</text>
          {#each SLIME_EXAMPLE_ANSWER_RECORDS as record, i}
            {@const x = 20 + (i % 2) * 135}
            {@const y = 101 + Math.floor(i / 2) * 27}
            <g data-answer-record={record.id} data-raw-reward={record.rawReward} data-centered-reward={phase >= 1 ? record.centeredReward : 'pending'}>
              <rect x={x} y={y} width="125" height="23" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 62.5} y={y + 16} text-anchor="middle" class="small">{record.id}: {record.rawReward} → {phase >= 1 ? signed(record.centeredReward) : '?'}</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <text x="150" y="232" text-anchor="middle" class="small">mean = (1+1+1+1+0+0+0+0) ÷ 8 = 0.5</text>
            <text x="150" y="258" text-anchor="middle" class="result">A0: 1 − 0.5 = +0.5</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'The raw rewards are kept too.' : 'Each card keeps its raw reward and gains its centered value.', '每份记录保留原始分，再增加居中分。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('The same eight constructed records continue in Step 6.', '第 6 步继续使用同组 8 份构造记录。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Add normalized values' : 'The same records gain normalized rewards', phone ? '增加归一化分' : '同一批记录增加归一化分')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'std = score spread · ε = tiny division guard' : 'standard deviation (std) = score spread · ε = tiny guard against division by zero', phone ? 'std = 分数离散程度 · ε = 除法保护' : 'standard deviation (std) = 分数离散程度 · ε = 防止除以 0 的小数')}</text>
        {#if !phone}
          <text x="45" y="82" class="small strong">{t('THE SAME 8 RECORDS FROM STEP 5', '第 5 步的同一批 8 份记录')}</text>
          {#each SLIME_EXAMPLE_ANSWER_RECORDS as record, i}
            {@const x = 45 + (i % 4) * 160}
            {@const y = 92 + Math.floor(i / 4) * 108}
            <g data-answer-record={record.id} data-raw-reward={record.rawReward} data-centered-reward={record.centeredReward} data-normalized-reward={phase >= 1 ? record.normalizedReward : 'pending'}>
              <rect x={x} y={y} width="145" height="94" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 72.5} y={y + 22} text-anchor="middle" class="small">{record.id} · raw = {record.rawReward}</text>
              <text x={x + 72.5} y={y + 47} text-anchor="middle" class="small">centered = {signed(record.centeredReward)}</text>
              <text x={x + 72.5} y={y + 75} text-anchor="middle" class="small strong">normalized = {phase >= 1 ? signed(record.normalizedReward, 4) : '?'}</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="35" y="335" width="650" height="62" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="360" y="360" text-anchor="middle" class="small">std = √[(4×0.5² + 4×(−0.5)²) ÷ 7] = {SLIME_EXAMPLE_REWARD_STD.toFixed(6)}</text>
            <text x="360" y="385" text-anchor="middle" class="result">A0: 0.5 ÷ ({SLIME_EXAMPLE_REWARD_STD.toFixed(6)} + {SLIME_GRPO_STD_EPSILON.toFixed(6)}) = {SLIME_EXAMPLE_NORMALIZED_REWARDS[0].toFixed(4)}</text>
          </g>
        {:else}
          <rect x="10" y="70" width="280" height="145" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="90" text-anchor="middle" class="small strong">8 RECORDS · centered → normalized</text>
          {#each SLIME_EXAMPLE_ANSWER_RECORDS as record, i}
            {@const x = 20 + (i % 2) * 135}
            {@const y = 101 + Math.floor(i / 2) * 27}
            <g data-answer-record={record.id} data-raw-reward={record.rawReward} data-centered-reward={record.centeredReward} data-normalized-reward={phase >= 1 ? record.normalizedReward : 'pending'}>
              <rect x={x} y={y} width="125" height="23" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 62.5} y={y + 16} text-anchor="middle" class="small">{record.id}: {signed(record.centeredReward)} → {phase >= 1 ? signed(record.normalizedReward, 4) : '?'}</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <text x="150" y="222" text-anchor="middle" class="small">std = √[(4×0.5² + 4×(−0.5)²) ÷ 7]</text>
            <text x="150" y="246" text-anchor="middle" class="small">= {SLIME_EXAMPLE_REWARD_STD.toFixed(6)}</text>
            <text x="150" y="270" text-anchor="middle" class="result">A0: 0.5 ÷ (std + ε) = +0.9354</text>
          </g>
        {/if}
        {#if phone}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">torch.std: 8 − 1 = 7 · ε = {SLIME_GRPO_STD_EPSILON.toFixed(6)} · {t('4 decimals', '保留 4 位小数')}</text>
        {:else}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">torch.std: 8 − 1 = 7 · ε = {SLIME_GRPO_STD_EPSILON.toFixed(6)}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Values are rounded to four decimals on the cards.', '卡片上的结果四舍五入到 4 位小数。')}</text>
        {/if}
      {:else if step === 6}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Same batch → gradient G → v1' : 'One train call turns records into gradient G and v1', phone ? '同批记录 → gradient G → v1' : '一次训练调用把同批记录变成 gradient G 和 v1')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'gradient G = this batch’s weight-change direction' : 'RolloutController = converts answer records into training data', phone ? 'gradient G = 这批数据算出的权重变化方向' : 'RolloutController = 把回答记录转成训练数据')}</text>
        {#if !phone}
          {#each [
            { x: 30, title: '32 GROUPS', titleZh: '32 组', body: '8 records each', bodyZh: '每组 8 份记录', tone: 'blue' },
            { x: 270, title: 'CONTROLLER', titleZh: '控制器', body: 'flatten + build data', bodyZh: '展开并组成数据', tone: 'orange' },
            { x: 510, title: 'TRAIN_DATA', titleZh: '训练数据', body: '256 records', bodyZh: '256 份记录', tone: 'blue' },
          ] as node, i}
            <g opacity={phase >= i ? 1 : 0} data-train-batch={i === 2 ? SLIME_SAMPLES_PER_ROUND : undefined}>
              <rect x={node.x} y="88" width="180" height="139" rx="12" fill={node.tone === 'blue' ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={node.tone === 'blue' ? 'var(--accent)' : 'var(--gen)'} />
              <text x={node.x + 90} y="124" text-anchor="middle" class="section">{t(node.title, node.titleZh)}</text>
              <text x={node.x + 90} y={i === 2 ? 153 : 163} text-anchor="middle" class="result">{t(node.body, node.bodyZh)}</text>
              {#if i === 2}
                <text x={node.x + 90} y="180" text-anchor="middle" class="small">A0 normalized = {signed(SLIME_EXAMPLE_ANSWER_RECORDS[0].normalizedReward, 4)}</text>
                <text x={node.x + 90} y="204" text-anchor="middle" class="small">{t('tokens · lengths · rewards', 'token · 长度 · 分数')}</text>
              {:else}
                <text x={node.x + 90} y="199" text-anchor="middle" class="small">{i === 1 ? '_convert_samples…' : '32 × 8 = 256'}</text>
              {/if}
              {#if i < 2}<line x1={node.x + 180} y1="157" x2={node.x + 230} y2="157" stroke={i === 0 ? 'var(--gen)' : 'var(--accent)'} stroke-width="3" marker-end={i === 0 ? 'url(#slime-arrow-orange)' : 'url(#slime-arrow-blue)'} opacity={phase > i ? 1 : 0} />{/if}
            </g>
          {/each}
          <text x="360" y="254" text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0}>256 records = global batch for this call</text>
          <g opacity={phase >= 3 ? 1 : 0}>
            <line x1="550" y1="227" x2="550" y2="270" stroke="var(--gen)" stroke-width="3" marker-end="url(#slime-arrow-orange)" />
            <rect x="35" y="278" width="650" height="130" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="296" text-anchor="middle" class="section">{t('ONE TRAIN CALL · FIVE JOBS · MEGATRON', '一次训练调用的五项工作 · MEGATRON')}</text>
            <text x="360" y="315" text-anchor="middle" class="code">{t('main loop waits for actor_model.async_train(0, data)', '主循环等待 actor_model.async_train(0, data)')}</text>
            <text x="60" y="337" class="small strong">PACK</text>
            <text x="140" y="337" class="small">{t('the same 256 records, packed smaller', '把同批 256 条记录分成更小批次')}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0}>
            <text x="60" y="360" class="small strong">→ ACTOR LOSS</text>
            <text x="190" y="360" class="small">{t('number guiding the model being trained · same records', '指导被训练模型的数值 · 用这批记录计算')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0} data-gradient="G">
            <text x="60" y="380" class="small strong">→ BACKWARD → gradient G</text>
            <text x="275" y="380" class="small">{t('weight-change directions from this batch', '从这批数据算出的权重变化方向')}</text>
          </g>
          <g opacity={phase >= 6 ? 1 : 0} data-new-weights="v1">
            <text x="60" y="400" class="small strong">→ {t('OPTIMIZER UPDATE(S) = applies changes', '优化器更新 = 应用变化')}</text>
            <text x="430" y="400" class="result">optimizer(v0, G) → weights v1</text>
          </g>
          <g opacity={phase >= 7 ? 1 : 0}>
            <rect x="35" y="422" width="650" height="44" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="60" y="449" class="small">{t('AFTER RETURN · training model GPU → CPU (shared-GPU config) → Step 8 copies v1 to rollout', '训练返回后 · 训练模型 GPU → CPU（共用 GPU 的配置）→ 第 8 步把 v1 复制到 rollout')}</text>
          </g>
        {:else}
          <g>
            <rect x="15" y="72" width="80" height="60" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="55" y="96" text-anchor="middle" class="small strong">32 GROUPS</text>
            <text x="55" y="118" text-anchor="middle" class="small">8 each</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0}>
            <rect x="105" y="72" width="90" height="60" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="96" text-anchor="middle" class="small strong">CONTROLLER</text>
            <text x="150" y="118" text-anchor="middle" class="small">flatten</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} data-train-batch={SLIME_SAMPLES_PER_ROUND}>
            <rect x="205" y="72" width="80" height="60" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="245" y="96" text-anchor="middle" class="small strong">TRAIN_DATA</text>
            <text x="245" y="118" text-anchor="middle" class="small">256 records</text>
            <text x="150" y="148" text-anchor="middle" class="small">{SLIME_SAMPLES_PER_ROUND} = global batch · +{SLIME_SAMPLES_PER_ROUND - 1} more</text>
            <text x="150" y="166" text-anchor="middle" class="small">A0 normalized = {signed(SLIME_EXAMPLE_ANSWER_RECORDS[0].normalizedReward, 4)}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <rect x="15" y="172" width="270" height="106" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="193" text-anchor="middle" class="small strong">ONE TRAIN CALL · MEGATRON</text>
            <text x="150" y="208" text-anchor="middle" class="small">PACK · {t('same 256 records', '同批 256 条记录')}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0}>
            <text x="150" y="226" text-anchor="middle" class="small">ACTOR LOSS · {t('guides the model being trained', '指导被训练的模型')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0} data-gradient="G">
            <text x="150" y="246" text-anchor="middle" class="small strong">BACKWARD → gradient G · {t('weight-change direction', '权重变化方向')}</text>
          </g>
          <g opacity={phase >= 6 ? 1 : 0} data-new-weights="v1">
            <text x="150" y="264" text-anchor="middle" class="small">{t('OPTIMIZER UPDATE · applies changes', '优化器更新 · 应用变化')}</text>
            <text x="150" y="282" text-anchor="middle" class="result">optimizer(v0, G) → weights v1</text>
          </g>
          <g opacity={phase >= 7 ? 1 : 0}>
            <text x="150" y="300" text-anchor="middle" class="small">{t('OFFLOAD · model GPU→CPU · Step 8 copies v1', '训练返回后 · 模型 GPU→CPU · 第 8 步复制 v1')}</text>
          </g>
        {/if}
        {#if !phone}
          <text x={W / 2} y="486" text-anchor="middle" class="small" opacity={phase >= 7 ? 1 : 0}>{t('Blue = records · orange = data prep, training and offload', '蓝 = 记录 · 橙 = 数据准备、训练和 offload')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Backend = training code · Ch. 8 Steps 3 and 4 show FSDP2 · 256 is the global batch.', 'backend = 训练代码 · 第 8 章第 3、4 步展示 FSDP2 · 256 是全局批次。')}</text>
        {/if}
      {:else if step === 7}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Update weights before rollout 1' : 'Finish the weight update before rollout 1', '先完成权重更新，再开始第 1 轮')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'ray.get waits for the update to finish' : 'ray.get(actor_model.async_update_weights()) waits for completion', 'ray.get 会等 async_update_weights 完成')}</text>
        {#if !phone}
          <rect x="35" y="99" width="180" height="145" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="125" y="135" text-anchor="middle" class="section">TRAINING</text>
          <text x="125" y="177" text-anchor="middle" class="result">weights v1</text>
          <text x="125" y="213" text-anchor="middle" class="small">{t('just produced in Step 7', '第 7 步刚算出')}</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="215" y1="171" x2="260" y2="171" stroke="var(--gen)" stroke-width="3" marker-end="url(#slime-arrow-orange)" />
            <rect x="270" y="99" width="180" height="145" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="135" text-anchor="middle" class="section">UPDATE WEIGHTS</text>
            <text x="360" y="177" text-anchor="middle" class="result">copy v1</text>
            <text x="360" y="213" text-anchor="middle" class="small">{t('wait until finished', '等到更新完成')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <line x1="450" y1="171" x2="495" y2="171" stroke="var(--gen)" stroke-width="3" marker-end="url(#slime-arrow-orange)" />
            <rect x="505" y="99" width="180" height="145" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="595" y="135" text-anchor="middle" class="section">SGLANG ROLLOUT</text>
            <text x="595" y="177" text-anchor="middle" class="result">weights v1 ✓</text>
            <text x="595" y="213" text-anchor="middle" class="small">{t('ready for round 1', '可以开始第 1 轮')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <line x1="595" y1="244" x2="595" y2="280" stroke="var(--accent)" stroke-width="3" marker-end="url(#slime-arrow-blue)" />
            <rect x="390" y="290" width="295" height="62" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="537" y="317" text-anchor="middle" class="small strong">ROLLOUT 1 · NEXT 32 GROUPS</text>
            <text x="537" y="340" text-anchor="middle" class="small">{t('generate with weights v1', '用 v1 生成新回答')}</text>
            <text x="55" y="316" class="small strong">{t('LOOP ORDER', '循环顺序')}</text>
            <text x="55" y="343" class="code">generate 0 → train 0 → update → generate 1</text>
          </g>
        {:else}
          <rect x="35" y="75" width="230" height="86" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="106" text-anchor="middle" class="section">TRAINING · WEIGHTS v1</text>
          <text x="150" y="139" text-anchor="middle" class="small">{t('produced in Step 7', '第 7 步刚算出')}</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="150" y1="161" x2="150" y2="191" stroke="var(--gen)" stroke-width="3" marker-end="url(#slime-arrow-orange)" />
            <rect x="35" y="201" width="230" height="86" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="232" text-anchor="middle" class="section">UPDATE WEIGHTS · COPY v1</text>
            <text x="150" y="265" text-anchor="middle" class="small">{t('wait until finished', '等到更新完成')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <line x1="150" y1="287" x2="150" y2="317" stroke="var(--gen)" stroke-width="3" marker-end="url(#slime-arrow-orange)" />
            <rect x="35" y="327" width="230" height="86" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="358" text-anchor="middle" class="section">SGLANG · WEIGHTS v1 ✓</text>
            <text x="150" y="391" text-anchor="middle" class="small">{t('ready for round 1', '可以开始第 1 轮')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <line x1="150" y1="413" x2="150" y2="443" stroke="var(--accent)" stroke-width="3" marker-end="url(#slime-arrow-blue)" />
            <rect x="35" y="453" width="230" height="86" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="484" text-anchor="middle" class="section">ROLLOUT 1 · NEXT GROUPS</text>
            <text x="150" y="517" text-anchor="middle" class="small">{t('generate with weights v1', '用 v1 生成新回答')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Next: what carries v1 into SGLang?' : 'Next chapter: what carries weights v1 from training into the SGLang box?', phone ? '下一章：什么把 v1 送进 SGLang？' : '下一章：什么把权重 v1 从训练框送进 SGLang 框？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">train.py:56–75 · generate → train → update</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .section { font-family: var(--mono); font-size: 15px; font-weight: 700; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .delta { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .section { font-size: 13px; }
    .code { font-size: 12px; }
    .delta { font-size: 12px; }
    .result { font-size: 12px; }
  }
</style>
