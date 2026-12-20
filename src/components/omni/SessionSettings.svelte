<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    SETTINGS_MODEL,
    SETTINGS_OTHER_MODEL,
    SETTINGS_INITIAL_INSTRUCTIONS,
    SETTINGS_UPDATED_INSTRUCTIONS,
    SETTINGS_INITIAL_TEMPERATURE,
    SETTINGS_UPDATED_TEMPERATURE,
    SETTINGS_RETRY_TEMPERATURE,
    SETTINGS_INITIAL_MAX_TOKENS,
    SETTINGS_UPDATED_MAX_TOKENS,
    SETTINGS_INITIAL_MAX_SESSIONS,
    SETTINGS_UPDATED_MAX_SESSIONS,
    SETTINGS_UNIT_MS,
    SETTINGS_MAX_OUTPUT_LEAD_MS,
  } from '../../omni/numbers';

  type Scene = 'scopes' | 'hot' | 'frozen' | 'restart';
  type Step = {
    scene: Scene;
    caption: string;
    captionZh: string;
    title: string;
    titleZh: string;
    phoneTitle: string;
    phoneTitleZh: string;
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps: Step[] = [{
    scene: 'scopes',
    caption: 'Instructions reach the next prompt. Sampling, the next reply; profile, a restart.',
    captionZh: '说明到下一 prompt。采样到下一回答；profile 要重启。',
    title: 'One live reply, three setting scopes',
    titleZh: '一个运行中的回答，三种设置范围',
    phoneTitle: 'Scopes = timing',
    phoneTitleZh: '范围 = 何时生效',
  }, {
    scene: 'hot',
    caption: "Reply A's request was built before the update. Reply B reads the new settings; A is not rebuilt.",
    captionZh: '回答 A 的请求先于更新构造。回答 B 读取新设置，A 不重建。',
    title: 'Hot updates wait for their consumer',
    titleZh: '热更新等待各自的消费者',
    phoneTitle: 'A 0.2 → B 0.8',
    phoneTitleZh: 'A 0.2 → B 0.8',
  }, {
    scene: 'frozen',
    caption: 'Frozen and unsupported fields each reject their whole update. A valid retry still saves.',
    captionZh: '冻结或不支持的字段都会拒绝整次更新。合法重试仍能保存。',
    title: 'Two rejected patches, one valid retry',
    titleZh: '两次更新被拒绝，一次合法重试',
    phoneTitle: '2 rejected · 1 saved',
    phoneTitleZh: '两次拒绝 · 一次保存',
  }, {
    scene: 'restart',
    caption: 'Profile limits need a server restart. Before replies A and B, what can session S override when it is created?',
    captionZh: 'profile 上限要重启。在 A、B 之前，session S 创建时能覆盖什么？',
    title: 'Server-profile changes need a restart',
    titleZh: '服务器 profile 的修改需要重启',
    phoneTitle: 'Restart: 32 sessions',
    phoneTitleZh: '重启：32 个 session',
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_COUNTS = [6, 8, 8, 6];
  const NO_LOOP_BADGE_STEPS = new Set<number>();
  const PHASE_MS = 1400, REST_MS = 2200;
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const finalPhase = $derived(PHASE_COUNTS[step] - 1);
  const W = $derived(phone ? (cur.scene === 'hot' ? 336 : cur.scene === 'frozen' ? 320 : 300) : 720);
  const H = $derived(phone ? (cur.scene === 'scopes' ? 292 : cur.scene === 'hot' ? 325 : cur.scene === 'restart' ? 298 : cur.scene === 'frozen' ? 308 : 312) : cur.scene === 'scopes' ? 580 : cur.scene === 'hot' ? 640 : cur.scene === 'restart' ? 580 : 560);
  const stroke = (at: number) => phase === at ? 'var(--fg)' : 'var(--line)';
  const width = (at: number) => phase === at ? 3 : 1;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? (cur.scene === 'hot' ? 260 : 214) : 640} y={phone ? 6 : 20} label={t('loops', '循环')} />
      <text x={phone ? 18 : 30} y={phone ? 24 : 32} class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 47 : 57} class="small">{cur.scene === 'scopes' ? t(phone ? 'NEW SESSION = live conversation · no Ch. 17 item_1' : 'NEW CONSTRUCTED SESSION = this live conversation · not Ch. 17 item_1/history', phone ? '新 SESSION = 这场对话 · 不接 Ch. 17 的 item_1' : '新构造 SESSION = 这场对话 · 不接 Ch. 17 的 item_1／历史') : cur.scene === 'restart' ? t(phone ? 'S + A/B = model replies · scope = timing' : 'SESSION S + REPLIES A/B = model outputs · scope = when a change applies', phone ? 'S + A/B = 模型回答 · 范围 = 生效时机' : 'SESSION S + 回答 A/B = 模型输出 · 范围 = 何时生效') : t(cur.scene === 'hot' && phone ? 'hot = change after opening session · constructed profile' : phone ? 'session = live conversation · scope = change timing' : cur.scene === 'hot' ? 'constructed session = this live conversation · scope = when a change applies' : 'session = this live conversation · scope = when a change applies', cur.scene === 'hot' && phone ? '热更新 = session 打开后可改 · 构造 profile' : cur.scene === 'hot' ? '构造 session = 这场对话 · 范围 = 何时生效' : 'session = 这场对话 · 范围 = 何时生效')}</text>
      <rect x={phone ? 18 : 30} y={phone ? 57 : 69} width="10" height="10" rx="2" fill="var(--accent)" />
      <text x={phone ? 33 : 46} y={phone ? 67 : 79} class="tag">{t('accepted', '已接受')}</text>
      <rect x={phone ? 98 : 130} y={phone ? 57 : 69} width="10" height="10" rx="2" fill="var(--gen)" />
      <text x={phone ? 113 : 146} y={phone ? 67 : 79} class="tag">{t('client asks', '客户端请求')}</text>
      {#if cur.scene === 'frozen' && phase >= 2}
        <rect x={phone ? 202 : 254} y={phone ? 57 : 69} width="10" height="10" rx="2" fill="var(--eos)" />
        <text x={phone ? 217 : 270} y={phone ? 67 : 79} class="tag">{t('rejected', '被拒绝')}</text>
      {/if}

      {#if cur.scene === 'scopes' && !phone}
        <rect x="30" y="100" width="660" height="82" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="48" y="126" class="small strong">{t('REPLY A · LIVE CONVERSATION · ALREADY RUNNING', '回答 A · 这场对话 · 已在运行')}</text>
        <text x="48" y="153" class="code">temperature={SETTINGS_INITIAL_TEMPERATURE} · chat request max_tokens={SETTINGS_INITIAL_MAX_TOKENS}</text>
        <text x="48" y="173" class="tag">{t('scope = change timing · token = small text · LLM = AI language model', '范围 = 何时生效 · token = 一小段文本 · LLM = AI 语言模型')}</text>

        <rect x="30" y="198" width="660" height="76" rx="9" fill="var(--gen-soft)" stroke={stroke(1)} stroke-width={width(1)} />
        <text x="48" y="222" class="small strong">session.update</text>
        <text x="48" y="244" class="code">instructions + T {SETTINGS_INITIAL_TEMPERATURE}→{SETTINGS_UPDATED_TEMPERATURE}</text>
        <text x="48" y="265" class="code">client max_new_tokens_per_unit {SETTINGS_INITIAL_MAX_TOKENS}→{SETTINGS_UPDATED_MAX_TOKENS}</text>

        <rect x="30" y="298" width="204" height="190" rx="10" fill="var(--bg)" stroke={stroke(2)} stroke-width={width(2)} />
        <text x="48" y="325" class="small strong">1 · NEXT PROMPT</text>
        <text x="48" y="352" class="small">instructions</text>
        <text x="48" y="376" class="tag">{t('prompt = ordered messages', 'prompt = 按顺序排列的消息')}</text>
        <text x="48" y="396" class="tag">{t('the LLM reads', '由 LLM 读取')}</text>
        <text data-prompt-instructions={phase >= 2 ? SETTINGS_UPDATED_INSTRUCTIONS : 'pending'} x="48" y="430" class="result">{phase >= 2 ? SETTINGS_UPDATED_INSTRUCTIONS : t('pending', '等待')}</text>
        <text x="48" y="460" class="tag">{t('reply A does not rewind', '回答 A 不回头重读')}</text>

        <rect x="258" y="298" width="204" height="190" rx="10" fill="var(--bg)" stroke={stroke(3)} stroke-width={width(3)} />
        <text x="276" y="325" class="small strong">2 · NEXT REPLY</text>
        <text x="276" y="352" class="tag">{t('sampling = choosing tokens', 'sampling = 选择 token')}</text>
        <text x="276" y="376" class="tag">{t('temperature = randomness', 'temperature = 随机程度')}</text>
        <text x="276" y="396" class="tag">{t('higher = more random', '越高 = 选择越随机')}</text>
        <text data-reply-temperature={phase >= 3 ? SETTINGS_UPDATED_TEMPERATURE : 'pending'} x="276" y="430" class="result">{phase >= 3 ? `${SETTINGS_INITIAL_TEMPERATURE} → ${SETTINGS_UPDATED_TEMPERATURE}` : t('pending', '等待')}</text>
        <text x="276" y="454" class="tag">{t('client update = new-token limit', '客户端更新 = 新 token 数限制')}</text>
        <text data-reply-token-cap={phase >= 3 ? SETTINGS_UPDATED_MAX_TOKENS : 'pending'} x="276" y="476" class="tag">{phase >= 3 ? `${SETTINGS_INITIAL_MAX_TOKENS} → ${SETTINGS_UPDATED_MAX_TOKENS} tokens` : t('pending', '等待')}</text>

        <rect x="486" y="298" width="204" height="190" rx="10" fill="var(--bg)" stroke={stroke(4)} stroke-width={width(4)} />
        <text x="504" y="325" class="small strong">3 · NEXT SERVER RUN</text>
        <text x="504" y="352" class="tag">{t('server = session program', 'server = 运行 session 的程序')}</text>
        <text x="504" y="376" class="tag">{t('profile = launch settings', 'profile = 启动设置')}</text>
        <text x="504" y="396" class="tag">{t('not a client update', '不是客户端更新')}</text>
        <text x="504" y="430" class="result">max_sessions</text>
        <text data-profile-max-sessions={phase >= 4 ? SETTINGS_UPDATED_MAX_SESSIONS : 'pending'} x="504" y="460" class="result">{phase >= 4 ? `${SETTINGS_INITIAL_MAX_SESSIONS} → ${SETTINGS_UPDATED_MAX_SESSIONS}` : `${SETTINGS_INITIAL_MAX_SESSIONS} → ?`}</text>

        <g data-scope-map={phase >= 5} data-scope-answer={phase >= 5} opacity={phase >= 5 ? 1 : 0}>
          <text x="360" y="510" text-anchor="middle" class="small strong">instructions → next prompt · temperature + max_new_tokens_per_unit → next reply</text>
          <text x="360" y="532" text-anchor="middle" class="small strong">{t('server profile → next server run · Ch. 17 Step 5 answered field by field', 'server profile → 下次服务器运行 · 逐项回答 Ch. 17 Step 5')}</text>
        </g>
        <text x="360" y="554" text-anchor="middle" class="footnote">{t('accepted client max_new_tokens_per_unit → internal chat max_tokens', '接受的客户端 max_new_tokens_per_unit → 内部 chat max_tokens')}</text>
        <text x="360" y="570" text-anchor="middle" class="footnote">{t('Constructed settings; this chapter does not measure output quality.', '构造设置；本章不测量输出质量。')}</text>
      {:else if cur.scene === 'scopes'}
        <rect x="18" y="86" width="264" height="50" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="28" y="101" class="small strong">A · {t('constructed, running', '构造例，运行中')}</text>
        <text x="28" y="117" class="tag">T={SETTINGS_INITIAL_TEMPERATURE} · chat max_tokens={SETTINGS_INITIAL_MAX_TOKENS}</text>
        <text x="28" y="130" class="tag">{t('token = text piece · temperature = randomness', 'token = 一小段文本 · temperature = 随机选择')}</text>
        <g opacity={phase >= 1 ? 1 : 0.2}>
          <text x="18" y="149" class="code">update · T {SETTINGS_INITIAL_TEMPERATURE}→{SETTINGS_UPDATED_TEMPERATURE}</text>
          <text x="18" y="164" class="code">client max_new_tokens_per_unit {SETTINGS_INITIAL_MAX_TOKENS}→{SETTINGS_UPDATED_MAX_TOKENS}</text>
        </g>
        <g data-scope-map={phase >= 5} data-scope-answer={phase >= 5}>
          <rect x="18" y="170" width="264" height="33" rx="7" fill="var(--bg)" stroke={stroke(2)} stroke-width={width(2)} />
          <text x="28" y="184" class="small strong">{phase >= 5 ? 'instructions → next prompt' : `1 · ${t('next prompt = ordered AI-model messages', '下一 prompt = AI 模型按序读取的消息')}`}</text>
          <text data-prompt-instructions={phase >= 2 ? SETTINGS_UPDATED_INSTRUCTIONS : 'pending'} x="28" y="199" class="small">system: {phase >= 2 ? SETTINGS_UPDATED_INSTRUCTIONS : t('pending', '等待')}</text>
          <rect x="18" y="207" width="264" height="46" rx="7" fill="var(--bg)" stroke={stroke(3)} stroke-width={width(3)} />
          <text x="28" y="220" class="small strong">{phase >= 5 ? 'temperature → next reply' : `2 · ${t('next reply = new token choices', '下一回答 = 新 token 选择')}`}</text>
          <text data-reply-temperature={phase >= 3 ? SETTINGS_UPDATED_TEMPERATURE : 'pending'} x="28" y="235" class="code">{phase >= 5 ? 'temperature' : 'T'} {phase >= 3 ? `${SETTINGS_INITIAL_TEMPERATURE}→${SETTINGS_UPDATED_TEMPERATURE}` : t('pending', '等待')}</text>
          <text data-reply-token-cap={phase >= 3 ? SETTINGS_UPDATED_MAX_TOKENS : 'pending'} x="28" y="249" class="tag">{phase >= 5 ? 'max_new_tokens_per_unit → next reply' : phase >= 3 ? `cap ${SETTINGS_INITIAL_MAX_TOKENS}→${SETTINGS_UPDATED_MAX_TOKENS} tokens` : t('pending', '等待')}</text>
          <rect x="18" y="257" width="264" height="33" rx="7" fill="var(--bg)" stroke={stroke(4)} stroke-width={width(4)} />
          <text x="28" y="271" class="small strong">{phase >= 5 ? 'server profile → next server run' : `3 · server · ${t('profile = launch settings', 'profile = 启动设置')}`}</text>
          <text data-profile-max-sessions={phase >= 4 ? SETTINGS_UPDATED_MAX_SESSIONS : 'pending'} x="28" y="286" class="code">max_sessions {phase >= 4 ? `${SETTINGS_INITIAL_MAX_SESSIONS}→${SETTINGS_UPDATED_MAX_SESSIONS}` : `${SETTINGS_INITIAL_MAX_SESSIONS}→?`}</text>
        </g>
      {/if}

      {#if cur.scene === 'hot' && !phone}
        <g data-card="hot-profile">
          <rect x="30" y="96" width="315" height="64" rx="9" fill="var(--bg)" stroke={stroke(0)} stroke-width={width(0)} />
          <text x="48" y="114" class="small strong">{t('HOT = CHANGE AFTER OPENING SESSION', '热更新 = session 打开后可改')}</text>
          <text data-hot-settings="instructions,sampling" x="48" y="135" class="code">hot = ports.hot_settings</text>
          <text x="48" y="154" class="code">{`{instructions, sampling}`}</text>
        </g>
        <g data-card="sampling-capability">
          <rect x="375" y="96" width="315" height="64" rx="9" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={stroke(2)} stroke-width={width(2)} />
          <text x="393" y="114" class="small strong">{t('CAPABILITY = PROFILE SUPPORT', '能力 = PROFILE 支持')}</text>
          <text x="393" y="135" class="code">supports_sampling_updates</text>
          <text data-sampling-capability={phase >= 2 ? 'true' : 'pending'} x="393" y="154" class="code">{phase >= 2 ? t('= true · sampling declared', '= true · 已声明 sampling') : t('= pending', '= 等待')}</text>
        </g>

        <g data-card="hot-update">
          <rect x="30" y="170" width="660" height="68" rx="9" fill="var(--gen-soft)" stroke={phase === 1 || phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 1 || phase === 4 ? 3 : 1} />
          <text data-adapter-call={phase === 2 ? 'update_at_input' : phase === 3 ? 'returned' : 'pending'} x="48" y="193" class="small strong">{phase >= 4 ? 'session.updated' : phase === 3 ? t('adapter returned · runtime = record owner', 'adapter 已返回 · runtime = 记录保存者') : phase === 2 ? t('adapter.update_at_input = passes update', 'adapter.update_at_input = 传递更新') : phase >= 1 ? t('later session.update', '后续 session.update') : t('waiting for a later update', '等待后续更新')}</text>
          <text data-public-config={phase >= 4 ? 'filtered-candidate' : 'pending'} x="48" y="214" class="code">{phase >= 4 ? 'public_config = candidate − reference audio' : phase === 3 ? 'returned → runtime saves next' : phase === 2 ? 'input: candidate + accepted_samples' : `T ${SETTINGS_INITIAL_TEMPERATURE}→${SETTINGS_UPDATED_TEMPERATURE}`}</text>
          <text x="48" y="232" class="code">{phase === 3 ? 'self.config + self.granted' : phase === 2 ? `candidate: ${SETTINGS_UPDATED_INSTRUCTIONS} · T=${SETTINGS_UPDATED_TEMPERATURE} · cap=${SETTINGS_UPDATED_MAX_TOKENS}` : `client max_new_tokens_per_unit ${SETTINGS_INITIAL_MAX_TOKENS}→${SETTINGS_UPDATED_MAX_TOKENS}`}</text>
        </g>

        <g data-card="accepted-record">
          <rect x="30" y="242" width="660" height="52" rx="9" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={stroke(3)} stroke-width={width(3)} />
          <text data-adapter-input={phase >= 3 ? 'candidate,accepted_samples' : 'pending'} data-accepted-instructions={phase >= 3 ? SETTINGS_UPDATED_INSTRUCTIONS : 'pending'} x="48" y="264" class="small strong">{phase >= 3 ? t('ADAPTER RETURNED · candidate + accepted_samples', 'ADAPTER 已返回 · candidate + accepted_samples') : t('SESSION RECORD · WAITS FOR UPDATE', 'SESSION 记录 · 等待更新')}</text>
          <text data-accepted-record={phase >= 3 ? 'updated' : 'pending'} data-runtime-save={phase >= 3 ? 'self.config,self.granted' : 'pending'} x="48" y="286" class="code">{phase >= 3 ? `runtime: self.config + self.granted · ${SETTINGS_UPDATED_INSTRUCTIONS} · T=${SETTINGS_UPDATED_TEMPERATURE} · cap=${SETTINGS_UPDATED_MAX_TOKENS}` : t('pending new values', '等待新值')}</text>
        </g>

        <g data-card="reply-a">
          <rect x="30" y="306" width="315" height="154" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="328" class="small strong">{phase >= 1 ? t('REPLY A · REQUEST BUILT BEFORE UPDATE', '回答 A · 请求先于更新构造') : t('REPLY A · REQUEST BUILT', '回答 A · 请求已构造')}</text>
          <text x="48" y="351" class="code">request: {SETTINGS_INITIAL_INSTRUCTIONS}</text>
          <text x="48" y="378" class="code">temperature: {SETTINGS_INITIAL_TEMPERATURE}</text>
          <text x="48" y="405" class="code">chat max_tokens: {SETTINGS_INITIAL_MAX_TOKENS}</text>
          <text x="48" y="434" class="tag">{phase >= 1 ? t('not rebuilt after the update', '更新后不重建') : t('waiting for the later update', '等待后续更新')}</text>
        </g>

        <g data-card="next-prompt">
          <rect x="30" y="472" width="660" height="66" rx="9" fill="var(--bg)" stroke={stroke(5)} stroke-width={width(5)} />
          <text x="48" y="495" class="small strong">{t('NEXT PROMPT = ORDERED MESSAGES THE LLM READS', '下一 prompt = LLM 按顺序读取的消息')}</text>
          <text data-next-prompt={phase >= 5 ? SETTINGS_UPDATED_INSTRUCTIONS : 'pending'} x="48" y="523" class="code">system: {phase >= 5 ? SETTINGS_UPDATED_INSTRUCTIONS : t('pending', '等待')}</text>
        </g>

        <g data-card="reply-b">
          <rect x="375" y="306" width="315" height="154" rx="10" fill="var(--bg)" stroke={stroke(6)} stroke-width={width(6)} />
          <text x="393" y="328" class="small strong">{phase >= 6 ? t('REPLY B · REQUEST READS NEW SETTINGS', '回答 B · 请求读取新设置') : t('REPLY B · NEXT REQUEST', '回答 B · 下一请求')}</text>
          <text data-reply-b-instructions={phase >= 6 ? SETTINGS_UPDATED_INSTRUCTIONS : 'pending'} x="393" y="351" class="code">request: {phase >= 6 ? SETTINGS_UPDATED_INSTRUCTIONS : t('pending', '等待')}</text>
          <text data-reply-b-temperature={phase >= 6 ? SETTINGS_UPDATED_TEMPERATURE : 'pending'} x="393" y="378" class="code">temperature: {phase >= 6 ? SETTINGS_UPDATED_TEMPERATURE : t('pending', '等待')}</text>
          <text data-reply-b-max-tokens={phase >= 6 ? SETTINGS_UPDATED_MAX_TOKENS : 'pending'} x="393" y="405" class="code">chat max_tokens: {phase >= 6 ? SETTINGS_UPDATED_MAX_TOKENS : t('pending', '等待')}</text>
          <text x="393" y="434" class="tag">{phase >= 6 ? t('new prompt + sampling for this request', '这个请求的新 prompt + sampling') : t('will read the next prompt + sampling', '将读取下一 prompt + sampling')}</text>
        </g>

        <text data-hot-recap={phase >= 7} x="360" y="560" text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0}>{t('A request built → adapter(candidate, accepted_samples) → runtime saved → B reads new settings', 'A 请求先构造 → adapter(candidate, accepted_samples) → runtime 保存 → B 读取新设置')}</text>
        <text data-hot-support-boundary x="360" y="614" text-anchor="middle" class="footnote">{t('No sampling support → profile can reject · constructed values', '不支持热 sampling 的 profile 可拒绝 · 数值为构造例')}</text>
        <text x="360" y="630" text-anchor="middle" class="footnote">{t('accepted client max_new_tokens_per_unit=128 → internal chat max_tokens=128', '接受的客户端 max_new_tokens_per_unit=128 → 内部 chat max_tokens=128')}</text>
      {:else if cur.scene === 'hot'}
        <g data-card="hot-profile">
          <rect x="18" y="86" width="300" height="48" rx="7" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={stroke(2)} stroke-width={width(2)} />
          <text data-hot-settings="instructions,sampling" x="28" y="99" class="code">ports.hot_settings = {`{instructions,sampling}`}</text>
          <text data-sampling-capability={phase >= 2 ? 'true' : 'pending'} x="28" y="114" class="code">supports_sampling_updates = {phase >= 2 ? 'true' : t('pending', '等待')}</text>
          <text data-hot-support-boundary x="28" y="128" class="tag">{t('no support → profile can reject', '不支持 → profile 可拒绝')}</text>
        </g>
        <g data-card="hot-update">
          <rect x="18" y="140" width="300" height="44" rx="7" fill="var(--gen-soft)" stroke={phase === 1 || phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 1 || phase === 4 ? 3 : 1} />
          <text data-adapter-call={phase === 2 ? 'update_at_input' : phase === 3 ? 'returned' : 'pending'} x="28" y="153" class="small strong">{phase >= 4 ? 'session.updated' : phase === 3 ? t('adapter returned · runtime = record owner', 'adapter 已返回 · runtime = 记录保存者') : phase === 2 ? t('adapter.update_at_input = passes update', 'adapter.update_at_input = 传递更新') : phase >= 1 ? t('later session.update', '后续 session.update') : t('waiting', '等待')}</text>
          <text data-public-config={phase >= 4 ? 'filtered-candidate' : 'pending'} x="28" y="167" class="code">{phase >= 4 ? 'public_config = candidate − reference audio' : phase === 3 ? 'returned → runtime saves next' : phase === 2 ? 'candidate + accepted_samples' : `T ${SETTINGS_INITIAL_TEMPERATURE}→${SETTINGS_UPDATED_TEMPERATURE}`}</text>
          <text x="28" y="181" class="code">{phase === 3 ? 'self.config + self.granted' : phase === 2 ? `candidate: Chinese · T=${SETTINGS_UPDATED_TEMPERATURE} · cap=${SETTINGS_UPDATED_MAX_TOKENS}` : `client max_new_tokens_per_unit ${SETTINGS_INITIAL_MAX_TOKENS}→${SETTINGS_UPDATED_MAX_TOKENS}`}</text>
        </g>
        <g data-card="accepted-record">
          <rect x="18" y="188" width="300" height="30" rx="7" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={stroke(3)} stroke-width={width(3)} />
          <text data-adapter-input={phase >= 3 ? 'candidate,accepted_samples' : 'pending'} data-accepted-instructions={phase >= 3 ? SETTINGS_UPDATED_INSTRUCTIONS : 'pending'} x="28" y="199" class="small strong">{phase >= 3 ? t('adapter→runtime · candidate+accepted_samples', 'adapter→runtime · candidate+accepted_samples') : t('record · waits for update', '记录 · 等待更新')}</text>
          <text data-accepted-record={phase >= 3 ? 'updated' : 'pending'} data-runtime-save={phase >= 3 ? 'self.config,self.granted' : 'pending'} x="28" y="214" class="code">{phase >= 3 ? `self.config + self.granted · T=${SETTINGS_UPDATED_TEMPERATURE} cap=${SETTINGS_UPDATED_MAX_TOKENS}` : t('pending', '等待')}</text>
        </g>
        <g data-card="reply-a">
          <rect x="18" y="224" width="300" height="34" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="28" y="237" class="small strong">A · chat · {phase >= 1 ? t('built before update · not rebuilt', '先于更新构造 · 不重建') : t('request built', '请求已构造')}</text>
          <text x="28" y="252" class="code">T={SETTINGS_INITIAL_TEMPERATURE} · max_tokens={SETTINGS_INITIAL_MAX_TOKENS} · {SETTINGS_INITIAL_INSTRUCTIONS}</text>
        </g>
        <g data-card="reply-b">
          <rect x="18" y="262" width="300" height="46" rx="7" fill="var(--bg)" stroke={stroke(6)} stroke-width={width(6)} />
          <text data-reply-b-instructions={phase >= 6 ? SETTINGS_UPDATED_INSTRUCTIONS : 'pending'} x="28" y="274" class="small strong">B · {phase >= 6 ? t('reads new settings', '读取新设置') : t('next request', '下一请求')} · {phase >= 6 ? SETTINGS_UPDATED_INSTRUCTIONS : t('pending', '等待')}</text>
          <text data-reply-b-temperature={phase >= 6 ? SETTINGS_UPDATED_TEMPERATURE : 'pending'} x="28" y="289" class="code">T={phase >= 6 ? SETTINGS_UPDATED_TEMPERATURE : t('pending', '等待')}</text>
          <text data-reply-b-max-tokens={phase >= 6 ? SETTINGS_UPDATED_MAX_TOKENS : 'pending'} x="28" y="304" class="code">chat max_tokens={phase >= 6 ? SETTINGS_UPDATED_MAX_TOKENS : t('pending', '等待')}</text>
        </g>
        <text data-next-prompt={phase >= 5 ? SETTINGS_UPDATED_INSTRUCTIONS : 'pending'} data-hot-recap={phase >= 7} x="18" y="319" class="small strong" text-decoration={phase === 5 ? 'underline' : 'none'} opacity={phase >= 5 ? 1 : 0}>{phase >= 7 ? t('prompt: Answer in Chinese. · A→adapter→runtime→B', 'prompt: Answer in Chinese. · A→adapter→runtime 保存→B') : t('next prompt: Answer in Chinese.', '下一 prompt: Answer in Chinese.')}</text>
      {/if}

      {#if cur.scene === 'frozen' && !phone}
        <text x="30" y="94" class="tag">{t('session.model = Realtime deployment · work node = llm.model · patch = one change set', 'session.model = Realtime 部署名 · 工作节点 = llm.model · patch = 一组请求修改')}</text>
        <rect x="30" y="108" width="300" height="222" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="48" y="135" class="small strong">SAVED REALTIME CONFIG</text>
        <text data-model-owner="realtime-deployment" x="48" y="166" class="code">deployment model: {SETTINGS_MODEL}</text>
        <text data-saved-temperature={phase >= 6 ? SETTINGS_RETRY_TEMPERATURE : SETTINGS_UPDATED_TEMPERATURE} data-work-node="unchanged" x="48" y="196" class="code">T: {phase >= 6 ? SETTINGS_RETRY_TEMPERATURE : SETTINGS_UPDATED_TEMPERATURE} · node llm.model unchanged</text>
        <text x="48" y="226" class="code">instructions: {SETTINGS_UPDATED_INSTRUCTIONS}</text>
        <text data-history="messages-no-model" x="48" y="250" class="tag">history = messages only · no model</text>
        <g opacity={phase >= 3 ? 1 : 0}>
          <text data-rejection-history={`before=${SETTINGS_UPDATED_TEMPERATURE},frozen=${SETTINGS_UPDATED_TEMPERATURE},unsupported=${SETTINGS_UPDATED_TEMPERATURE},retry=${SETTINGS_RETRY_TEMPERATURE}`} x="48" y="283" class="tag">before {SETTINGS_UPDATED_TEMPERATURE} → u1 rejected {SETTINGS_UPDATED_TEMPERATURE}</text>
          <text data-no-update={phase < 6} x="48" y="307" class="tag">{phase >= 6 ? `u2 rejected ${SETTINGS_UPDATED_TEMPERATURE} → u3 accepted ${SETTINGS_RETRY_TEMPERATURE}` : phase >= 4 ? `→ u2 rejected ${SETTINGS_UPDATED_TEMPERATURE} → retry ?` : '→ retry ?'}</text>
        </g>

        <rect x="390" y="108" width="300" height="126" rx="10" fill={phase >= 2 ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={phase === 1 || phase === 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 1 || phase === 2 ? 3 : 1} />
        <rect x="396" y="124" width="6" height="6" rx="1" fill="var(--gen)" />
        <text x="408" y="132" class="small strong">PATCH 1 · EVENT u1</text>
        <text data-u1-candidate={phase >= 2 ? 'rejected' : phase === 1 ? 'merged' : 'requested'} x="408" y="156" class="tag">{phase >= 2 ? `C1{${SETTINGS_OTHER_MODEL},T=${SETTINGS_RETRY_TEMPERATURE}} → invalid_state` : phase === 1 ? `merge(C0,u1) → C1{${SETTINGS_OTHER_MODEL},T=${SETTINGS_RETRY_TEMPERATURE}}` : `u1: model=${SETTINGS_OTHER_MODEL} · T=${SETTINGS_RETRY_TEMPERATURE}`}</text>
        <text data-u1-save={phase >= 2 ? 'none' : 'pending'} x="408" y="180" class="tag">{phase >= 2 ? t('fixed model → reject whole C1', 'model 冻结 → 整体拒绝 C1') : phase === 1 ? t('one candidate holds model + T', '一个 candidate 同时含 model + T') : t('one requested patch', '一组请求修改')}</text>
        <g opacity={phase >= 2 ? 1 : 0} style="transition:opacity 300ms">
          <text data-u1-adapter="not-called" x="408" y="204" class="small strong">ERROR · invalid_state · adapter not called</text>
          <text data-no-update={phase >= 2} x="408" y="226" class="tag">runtime keeps C0 · no session.updated</text>
        </g>

        <g opacity={phase >= 3 ? 1 : 0} style="transition:opacity 300ms">
          <rect x="390" y="246" width="300" height="126" rx="10" fill={phase >= 4 ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={phase === 3 || phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 3 || phase === 4 ? 3 : 1} />
          <rect x="396" y="262" width="6" height="6" rx="1" fill="var(--gen)" />
          <text x="408" y="270" class="small strong">PATCH 2 · EVENT u2</text>
          <text x="408" y="294" class="code">T: {SETTINGS_RETRY_TEMPERATURE} · max_new_tokens: {SETTINGS_UPDATED_MAX_TOKENS}</text>
          <g opacity={phase >= 4 ? 1 : 0}>
            <text data-unsupported-error={phase >= 4 ? 'not_applicable' : 'pending'} x="408" y="318" class="small strong">ERROR · not_applicable</text>
            <text x="408" y="340" class="tag">param: session.sglang.sampling</text>
            <text x="408" y="362" class="tag">{t('protocol knows · profile rejects', '协议含字段 · profile 拒绝')}</text>
          </g>
        </g>

        <g opacity={phase >= 5 ? 1 : 0} style="transition:opacity 300ms">
          <rect x="390" y="384" width="300" height="92" rx="10" fill={phase >= 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 5 || phase === 6 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 5 || phase === 6 ? 3 : 1} />
          <rect x="396" y="400" width="6" height="6" rx="1" fill="var(--gen)" />
          <text x="408" y="408" class="small strong">PATCH 3 · VALID RETRY</text>
          <text x="408" y="436" class="code">T: {SETTINGS_RETRY_TEMPERATURE}</text>
          <text data-patch3-acknowledged={phase >= 6} x="408" y="461" class="tag">{phase >= 6 ? `session.updated · model ${SETTINGS_MODEL}` : t('requested · no acknowledgment yet', '已请求 · 尚未确认')}</text>
        </g>
        <text data-frozen-recap={phase >= 7} x="360" y="500" text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0}>{t('u1 + u2 rejected as whole patches · u3 accepted alone', 'u1、u2 整体被拒绝 · u3 单独被接受')}</text>
        <text x="360" y="534" text-anchor="middle" class="footnote">{t('profile allows temperature + max_new_tokens_per_unit · public max_new_tokens is different', 'profile 允许 temperature、max_new_tokens_per_unit · 公开 max_new_tokens 是另一个字段')}</text>
        <text x="360" y="550" text-anchor="middle" class="footnote">{t('internal chat uses max_tokens · frozen = fixed after OPEN · rejected patches save nothing', '内部 chat 用 max_tokens · 冻结 = OPEN 后固定 · 被拒绝的 patch 不保存')}</text>
      {:else if cur.scene === 'frozen'}
        <text x="18" y="82" class="tag">{t('model = Realtime deployment · node = llm.model', 'model = Realtime 部署名 · 节点 = llm.model')}</text>
        <rect x="18" y="90" width="284" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text data-saved-temperature={phase >= 6 ? SETTINGS_RETRY_TEMPERATURE : SETTINGS_UPDATED_TEMPERATURE} data-model-owner="realtime-deployment" x="28" y="104" class="code">saved · deployment={SETTINGS_MODEL} · T={phase >= 6 ? SETTINGS_RETRY_TEMPERATURE : SETTINGS_UPDATED_TEMPERATURE}</text>
        <text data-history="messages-no-model" x="28" y="120" class="tag">{SETTINGS_UPDATED_INSTRUCTIONS} · {t('history = messages, no model', 'history = 消息，无 model')}</text>
        <text data-rejection-history={`before=${SETTINGS_UPDATED_TEMPERATURE},frozen=${SETTINGS_UPDATED_TEMPERATURE},unsupported=${SETTINGS_UPDATED_TEMPERATURE},retry=${SETTINGS_RETRY_TEMPERATURE}`} data-no-update={phase < 6} data-frozen-recap={phase >= 7} data-work-node="unchanged" x="28" y="136" class="tag" opacity={phase >= 3 ? 1 : 0}>{phase >= 6 ? t(`node unchanged · u1,u2 kept ${SETTINGS_UPDATED_TEMPERATURE} → u3 ${SETTINGS_RETRY_TEMPERATURE}`, `节点不变 · u1、u2 保持 ${SETTINGS_UPDATED_TEMPERATURE} → u3 ${SETTINGS_RETRY_TEMPERATURE}`) : phase >= 4 ? t(`node unchanged · u1,u2 kept ${SETTINGS_UPDATED_TEMPERATURE} · retry ?`, `节点不变 · u1、u2 保持 ${SETTINGS_UPDATED_TEMPERATURE} · 重试 ?`) : t(`node unchanged · u1 kept ${SETTINGS_UPDATED_TEMPERATURE} · retry ?`, `节点不变 · u1 保持 ${SETTINGS_UPDATED_TEMPERATURE} · 重试 ?`)}</text>
        <rect x="18" y="146" width="284" height="36" rx="7" fill={phase >= 2 ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={phase === 1 || phase === 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 1 || phase === 2 ? 3 : 1} />
        <rect x="21" y="153" width="5" height="5" rx="1" fill="var(--gen)" />
        <text data-u1-candidate={phase >= 2 ? 'rejected' : phase === 1 ? 'merged' : 'requested'} x="28" y="160" class="small strong">{phase >= 2 ? `u1 C1{${SETTINGS_OTHER_MODEL},T=${SETTINGS_RETRY_TEMPERATURE}} → invalid_state` : phase === 1 ? `u1 merge → C1{${SETTINGS_OTHER_MODEL},T=${SETTINGS_RETRY_TEMPERATURE}}` : `u1: ${SETTINGS_OTHER_MODEL} + T=${SETTINGS_RETRY_TEMPERATURE}`}</text>
        <text data-u1-save={phase >= 2 ? 'none' : 'pending'} data-u1-adapter={phase >= 2 ? 'not-called' : 'pending'} x="28" y="176" class="tag">{phase >= 2 ? t('REJECT C1 · adapter skipped · no updated', '整体拒绝 C1 · 不调用 adapter · 无回执') : phase === 1 ? t('one candidate · model + T', '一个 candidate · model + T') : t('one requested patch', '一组请求修改')}</text>
        <g opacity={phase >= 3 ? 1 : 0} style="transition:opacity 300ms">
          <rect x="18" y="186" width="284" height="48" rx="7" fill={phase >= 4 ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={phase === 3 || phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 3 || phase === 4 ? 3 : 1} />
          <rect x="21" y="191" width="5" height="5" rx="1" fill="var(--gen)" />
          <text x="28" y="198" class="code">u2 · max_new_tokens={SETTINGS_UPDATED_MAX_TOKENS} + T={SETTINGS_RETRY_TEMPERATURE}</text>
          <g opacity={phase >= 4 ? 1 : 0}>
            <text data-unsupported-error={phase >= 4 ? 'not_applicable' : 'pending'} x="28" y="214" class="tag">not_applicable · session.sglang.sampling</text>
            <text x="28" y="230" class="tag">{t('protocol knows · profile rejects', '协议含字段 · profile 拒绝')}</text>
          </g>
        </g>
        <g opacity={phase >= 5 ? 1 : 0} style="transition:opacity 300ms">
          <rect x="18" y="238" width="284" height="20" rx="7" fill={phase >= 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 5 || phase === 6 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 5 || phase === 6 ? 3 : 1} />
          <rect x="21" y="245" width="5" height="5" rx="1" fill="var(--gen)" />
          <text data-patch3-acknowledged={phase >= 6} x="28" y="252" class="tag">u3 · T={SETTINGS_RETRY_TEMPERATURE} · {phase >= 6 ? 'session.updated' : t('requested', '已请求')}</text>
        </g>
        <text x="160" y="270" text-anchor="middle" class="footnote">{t('allowed = temperature + max_new_tokens_per_unit', '允许 = temperature、max_new_tokens_per_unit')}</text>
        <text x="160" y="286" text-anchor="middle" class="footnote">{t('public max_new_tokens ≠ internal chat max_tokens', '公开 max_new_tokens ≠ 内部 chat max_tokens')}</text>
        <text x="160" y="302" text-anchor="middle" class="footnote">{t('frozen = fixed after OPEN · rejected patches save nothing', '冻结 = OPEN 后固定 · 被拒绝的 patch 不保存')}</text>
      {/if}

      {#if cur.scene === 'restart' && !phone}
        <rect x="30" y="100" width="300" height="250" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="48" y="128" class="small strong">SERVER PROFILE</text>
        <text x="48" y="151" class="tag">{t('launch.yaml = launch-settings file', 'launch.yaml = 启动设置文件')}</text>
        <text x="48" y="180" class="code">max_sessions:</text>
        <text data-profile-max-sessions={phase >= 1 ? SETTINGS_UPDATED_MAX_SESSIONS : 'pending'} x="48" y="210" class="result">{phase >= 1 ? `${SETTINGS_INITIAL_MAX_SESSIONS} → ${SETTINGS_UPDATED_MAX_SESSIONS}` : `${SETTINGS_INITIAL_MAX_SESSIONS} → ?`}</text>
        <text x="48" y="238" class="tag">unit_ms={SETTINGS_UNIT_MS} ms · {t('audio, not tokens', '声音，不是 token 上限')}</text>
        <text x="48" y="264" class="code">max_output_lead_ms={SETTINGS_MAX_OUTPUT_LEAD_MS}</text>
        <text x="48" y="287" class="tag">{t('audio may lead real time by 1,000 ms', '声音最多比实时提前 1,000 ms')}</text>
        <text x="48" y="315" class="tag">{t('other launch settings', '其他启动设置')}</text>
        <text x="48" y="337" class="tag">{t('not session.update fields', '不是 session.update 字段')}</text>

        <g opacity={phase >= 2 ? 1 : 0.14} style="transition:opacity 300ms">
          <path d="M 350 218 H 402" fill="none" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width="3" />
          <path d="M 394 209 L 404 218 L 394 227" fill="none" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width="3" />
          <text x="377" y="197" text-anchor="middle" class="small strong">{t('restart', '重启')}</text>
        </g>
        <rect x="426" y="100" width="264" height="250" rx="10" fill="var(--bg)" stroke={stroke(3)} stroke-width={width(3)} />
        <text x="444" y="128" class="small strong">NEXT SERVER RUN</text>
        <text data-next-run-cap={phase >= 3 ? SETTINGS_UPDATED_MAX_SESSIONS : 'pending'} x="444" y="160" class="code">max_sessions = {phase >= 3 ? SETTINGS_UPDATED_MAX_SESSIONS : t('pending', '等待')}</text>
        <text x="444" y="190" class="tag">{t('up to 32 sessions at once', '最多同时有 32 个 session')}</text>
        <text x="444" y="224" class="tag">unit_ms={SETTINGS_UNIT_MS} ms · {t('audio, not tokens', '声音，不是 token 上限')}</text>
        <text x="444" y="252" class="code">output lead={SETTINGS_MAX_OUTPUT_LEAD_MS} ms</text>
        <text x="444" y="286" class="tag">{t('unchanged fields keep their values', '未修改字段保持原值')}</text>
        <text x="444" y="315" class="tag">{t('the new run reads the profile', '新运行读取 profile')}</text>

        <g data-session-id="S" data-reply-id="A" data-reply-role="model-output">
          <rect x="30" y="382" width="204" height="86" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="410" class="small strong">SESSION S · REPLY A</text>
          <text x="48" y="441" class="tag">{t('current model output', '当前模型输出')}</text>
        </g>
        <g data-session-id="S" data-reply-id="B" data-reply-role="model-output" data-prompt-target="reply-b">
          <rect x="258" y="382" width="204" height="86" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="276" y="410" class="small strong">NEXT PROMPT → REPLY B</text>
          <text x="276" y="441" class="tag">{t('model input → model output', '模型输入 → 模型输出')}</text>
        </g>
        <rect x="486" y="382" width="204" height="86" rx="9" fill="var(--bg)" stroke={stroke(4)} stroke-width={width(4)} />
        <text x="504" y="410" class="small strong">NEXT SERVER RUN</text>
        <text x="504" y="441" class="tag">profile limits</text>
        <text data-restart-recap={phase >= 5} x="360" y="505" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0}>{t('16 → edit profile → restart → 32 sessions at once', '16 → 修改 profile → 重启 → 同时 32 个 session')}</text>
        <text data-next-chapter-question={phase >= 5 ? 'shown' : 'hidden'} x="360" y="529" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0}>{t('Before replies A and B, what can session S override when it is created?', '在 A、B 之前，session S 创建时能覆盖什么？')}</text>
        <text x="360" y="554" text-anchor="middle" class="footnote">{t('Guide defaults: 16 sessions · 200 ms unit · 1,000 ms lead', '文档默认值：16 session · 200 ms 单元 · 1,000 ms 提前量')}</text>
        <text x="360" y="570" text-anchor="middle" class="footnote">{t('32 is the guide’s override example · Ch. 19 Step 1 answers at creation', '32 是文档覆盖示例 · Ch. 19 Step 1 回答创建时的覆盖')}</text>
      {:else if cur.scene === 'restart'}
        <rect x="18" y="86" width="264" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="28" y="100" class="small strong">profile · launch.yaml {t('file', '文件')}</text>
        <text data-profile-max-sessions={phase >= 1 ? SETTINGS_UPDATED_MAX_SESSIONS : 'pending'} x="28" y="115" class="code">max_sessions {phase >= 1 ? `${SETTINGS_INITIAL_MAX_SESSIONS}→${SETTINGS_UPDATED_MAX_SESSIONS}` : `${SETTINGS_INITIAL_MAX_SESSIONS}→?`}</text>
        <text x="28" y="130" class="tag">unit_ms={SETTINGS_UNIT_MS} ms · {t('audio, not tokens', '声音，不是 token 上限')}</text>
        <text x="28" y="146" class="tag">lead={SETTINGS_MAX_OUTPUT_LEAD_MS} ms · {t('early audio limit', '声音提前量上限')}</text>
        <g opacity={phase >= 2 ? 1 : 0.14}><text x="150" y="160" text-anchor="middle" class="small strong">↓ {t('restart server', '重启服务器')}</text></g>
        <rect x="18" y="168" width="264" height="44" rx="7" fill="var(--bg)" stroke={stroke(3)} stroke-width={width(3)} />
        <text x="28" y="182" class="small strong">{t('next server run', '下次服务器运行')}</text>
        <text data-next-run-cap={phase >= 3 ? SETTINGS_UPDATED_MAX_SESSIONS : 'pending'} x="28" y="196" class="code">max_sessions = {phase >= 3 ? SETTINGS_UPDATED_MAX_SESSIONS : t('pending', '等待')}</text>
        <text x="28" y="210" class="tag">{SETTINGS_UNIT_MS} ms input · {SETTINGS_MAX_OUTPUT_LEAD_MS} ms lead</text>
        <text x="28" y="224" class="tag">{t('other launch settings · unchanged', '其他启动设置 · 不变')}</text>
        <g data-session-id="S" data-reply-ids="A,B" data-reply-role="model-output" data-prompt-target="reply-b">
          <text x="28" y="238" class="small">{t('S · reply A = current model output', 'S · 回答 A = 当前模型输出')}</text>
          <text x="28" y="252" class="small">{t('prompt → B = next output · server = profile', 'prompt → B = 下一输出 · server = profile')}</text>
        </g>
        <text data-restart-recap={phase >= 5} x="150" y="266" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0}>{t(`${SETTINGS_INITIAL_MAX_SESSIONS} → restart → ${SETTINGS_UPDATED_MAX_SESSIONS} at once`, `${SETTINGS_INITIAL_MAX_SESSIONS} → 重启 → 同时 ${SETTINGS_UPDATED_MAX_SESSIONS} 个 session`)}</text>
        <text data-next-chapter-question={phase >= 5 ? 'shown' : 'hidden'} x="150" y="280" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0}>{t('Before A and B, what can S override when created?', '在 A、B 之前，S 创建时能覆盖什么？')}</text>
        <text x="150" y="294" text-anchor="middle" class="footnote">{t('defaults 16 · 200 ms · 1,000 ms · 32 = guide override', '默认值 16 · 200 ms · 1,000 ms · 32 = 文档覆盖例')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .tag { font-size: 13px; fill: var(--fg); }
  .footnote { font-size: 13px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 11px; }
    .tag { font-size: 11px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 32%; }
  }
</style>
