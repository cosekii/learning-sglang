<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    NODE_PROFILE_PAUSE_MS,
    NODE_OPEN_PAUSE_MS,
    NODE_CONFIGURE_PAUSE_MS,
    NODE_REPLY_B_TEXT,
    NODE_OPEN_PAUSE_OVER_PROFILE,
  } from '../../omni/numbers';

  type Scene = 'overlay' | 'configure' | 'replace' | 'adopt';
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
    scene: 'overlay',
    caption: "Before replies A and B, what can session S override at open? Its TTS pause opens at 400 ms, not the profile's 200 ms, without restart.",
    captionZh: '在 A、B 之前，session S 创建时能覆盖什么？TTS 停顿用 400 ms，不重启。',
    title: 'One session changes its own pause',
    titleZh: '一个 session 只改自己的停顿',
    phoneTitle: 'S · 400 ms pause',
    phoneTitleZh: 'S · 停顿 400 ms',
  }, {
    scene: 'configure',
    caption: 'Pending stores 600 ms before configured and accepted; reply A keeps 400 ms. A separate C closes early without applying pending 600 or building a replacement.',
    captionZh: '先存 600 ms，再发 configured、accepted；A 仍用 400 ms。另一个 C 提前关闭，未启用 pending 600，也未创建 replacement。',
    title: 'The new pause waits',
    titleZh: '新停顿先等待',
    phoneTitle: '600 ms waits',
    phoneTitleZh: '600 ms 先等待',
  }, {
    scene: 'replace',
    caption: "Reply A has ended. Reply B's output enters TTS; its new node uses 600 ms.",
    captionZh: '回答 A 已结束。回答 B 的文字进入 TTS，新节点用 600 ms。',
    title: 'Reply B output activates 600 ms',
    titleZh: '回答 B 的文字启用 600 ms',
    phoneTitle: 'B output · 600 ms',
    phoneTitleZh: 'B 文字 · 600 ms',
  }, {
    scene: 'adopt',
    caption: 'adopt copies only session_language; the pause stays 600 ms. Under auto, an English sentence can select English.',
    captionZh: 'adopt 只复制 session_language，停顿保持 600 ms。auto 下，英文句子可以选择英文。',
    title: 'The new node remembers Chinese',
    titleZh: '新节点记得中文',
    phoneTitle: 'Chinese kept',
    phoneTitleZh: '中文保留',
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

  const PHASE_COUNTS = [5, 7, 6, 7];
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
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? (cur.scene === 'overlay' ? 298 : 310) : cur.scene === 'configure' ? 600 : 570);
  const replaceOperation = $derived(['waiting', 'apply', 'build', 'adopt', 'close', 'done'][phase]);
  const activePause = $derived(phase >= 3 ? NODE_OPEN_PAUSE_MS : 'not-created');
  const configureDelta = NODE_CONFIGURE_PAUSE_MS - NODE_OPEN_PAUSE_MS;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 6 : 20} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 16 : 32} class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      {#if cur.scene === 'overlay'}
        <text data-session-handoff="ch18-step4-back-to-open" data-session-id="S" data-reply-ids="A,B" data-reply-role="model-output" data-prompt-target="reply-b" x={phone ? 18 : 30} y={phone ? 38 : 57} class="small">{t(phone ? 'S + A/B = Ch.18 model replies · prompt → B' : 'SAME S + REPLIES A/B FROM CH.18 · A = current model output · B = next model output', phone ? 'S + A/B = Ch.18 模型回答 · prompt → B' : '同一个 S 和回答 A/B 来自 CH.18 · A = 当前模型输出 · B = 下一模型输出')}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 77} class="small">{t(phone ? 'replay before A · Ch.18 Step 4 restart later' : 'replay open before A · next prompt = model input for B · Ch. 18 Step 4 restart later', phone ? '回到 A 之前 · Ch.18 Step 4 重启在后' : '回到 A 之前的 open · next prompt = B 的模型输入 · Ch. 18 Step 4 重启在后')}</text>
        {#if phone}<text x="18" y="70" class="small">{t('node = part · pause = silence · ms=0.001 s', 'node = 组件 · 停顿 = 静音 · ms=0.001 秒')}</text>{:else}<text x="30" y="97" class="small">{t('node = one conversation component · pause = silence before a later sentence · ms = 0.001 s', 'node = 对话中的一个组件 · 停顿 = 后一句话发声前的静音 · ms = 0.001 秒')}</text>{/if}
      {:else if cur.scene === 'configure'}
        <text x={phone ? 18 : 30} y={phone ? 38 : 57} class="small">{t(phone ? 'pending = later · active = in use' : 'pending = saved for later · active = used by reply A now', phone ? 'pending = 以后用 · active = 正在用' : 'pending = 先存下 · active = 回答 A 正在使用')}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 77} class="small">{t('configure = ask to change this node’s settings', 'configure = 请求修改这个节点的设置')}</text>
        {#if phone}<text x="18" y="70" class="small">{t('reply A is speaking · user is not speaking', '回答 A 正在发声 · 用户没有说话')}</text>{:else}<text x="30" y="97" class="small">{t('reply A is active · the user is not speaking · ms = 0.001 s', '回答 A 正在发声 · 用户没有说话 · ms = 0.001 秒')}</text>{/if}
      {:else if cur.scene === 'replace'}
        <text x={phone ? 18 : 30} y={phone ? 38 : 57} class="small">{t(phone ? 'replace = new TTS handles B output' : 'replace = a new TTS node handles reply B output', phone ? 'replace = 新 TTS 处理 B 的文字' : 'replace = 新 TTS 节点处理回答 B 的输出文字')}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 77} class="small">{t('apply_pending = use the saved pause when safe', 'apply_pending = 安全时使用存下的停顿')}</text>
        {#if phone}<text x="18" y="70" class="small">{t('B output append calls it · not reply end', 'B 文字的 append 会调用 · 非回答结束')}</text>{:else}<text x="30" y="97" class="small">{t('this reply-B output append calls apply_pending · reply end alone does not', 'B 输出文字的 append 先调用 apply_pending · 回答结束本身不调用')}</text>{/if}
      {:else}
        <text x={phone ? 18 : 30} y={phone ? 38 : 57} class="small">{t(phone ? 'session_language = remembered language' : 'session_language = language remembered by this TTS', 'session_language = 这个 TTS 记住的用户语言')}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 77} class="small">{t('adopt = copy that field from old to new', 'adopt = 把这个字段从旧节点复制到新节点')}</text>
        {#if phone}<text x="18" y="70" class="small">{t('auto = remembered language · text can switch it', 'auto = 记住的语言 · 句子文字可改选')}</text>{:else}<text x="30" y="97" class="small">{t('language: auto = use the remembered language unless the sentence text selects another', 'language: auto = 使用记住的语言，除非句子文字按规则选择另一种')}</text>{/if}
      {/if}
      {#if cur.scene === 'overlay'}
      {#if !phone}
        {#if phase >= 3}
          <rect x="30" y="111" width="10" height="10" rx="2" fill="var(--accent)" />
          <text x="46" y="121" class="tag">{t('created session record', '新建的 session 记录')}</text>
        {/if}
        <rect x="190" y="111" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" />
        <text x="206" y="121" class="tag">{t('launch profile', '启动 profile')}</text>
      {/if}

      {#if !phone}
        <rect x="30" y="122" width="300" height="236" rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x="48" y="150" class="small strong">LAUNCH PROFILE · VIVIAN</text>
        <text x="48" y="178" class="code">tts</text>
        <text x="48" y="205" class="tag">{t('the speech node in this conversation', '这场对话里的发声节点')}</text>
        <text x="48" y="236" class="small">sentence_pause_ms</text>
        <text data-node-profile-pause={NODE_PROFILE_PAUSE_MS} x="48" y="275" class="result">{NODE_PROFILE_PAUSE_MS} ms</text>
        <text x="48" y="303" class="tag">{t('the server’s starting value', '服务器启动时的值')}</text>
        <text x="48" y="337" class="tag" opacity={phase >= 4 ? 1 : 0.45}>{t('unchanged after the session opens', 'session 打开后仍不改变')}</text>

        <rect x="390" y="122" width="300" height="236" rx="10" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--faint)'} stroke-width={phase >= 3 ? 3 : 1} stroke-dasharray={phase >= 3 ? 'none' : '5 4'} style="transition: fill 300ms, stroke-width 300ms" />
        <text x="408" y="150" class="small strong">{phase >= 3 ? 'SESSION S · CREATED NODE' : 'SESSION S · NOT OPEN YET'}</text>
        {#if phase >= 3}
          <text x="408" y="178" class="code">tts</text>
          <text x="408" y="205" class="tag">{t('created with the open parameters', '由 open 参数直接创建')}</text>
          <text x="408" y="236" class="small">sentence_pause_ms</text>
          <text data-node-active-pause={activePause} x="408" y="275" class="result">{activePause} ms</text>
          <text x="408" y="303" class="tag">{t('the open parameters supply 400', 'open 参数提供 400')}</text>
          <text x="408" y="337" class="tag">{t('same server · no restart', '同一服务器 · 没有重启')}</text>
        {:else}
          <text data-node-active-pause={activePause} x="408" y="205" class="result">not created</text>
          <text x="408" y="236" class="tag">{t('there is no 200 ms session state', '不存在 200 ms 的 session 状态')}</text>
          <text x="408" y="303" class="tag">{t('open will create this record', 'open 才会创建这条记录')}</text>
        {/if}

        <g data-node-open-patch={phase >= 1 ? 'shown' : 'hidden'} opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="30" y="390" width="660" height="88" rx="9" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
          <rect x="48" y="406" width="10" height="10" rx="2" fill="var(--gen)" />
          <text x="64" y="416" class="small strong">OPEN · /v1/session</text>
          <text x="48" y="445" class="code">params.nodes.tts.sentence_pause_ms = {NODE_OPEN_PAUSE_MS}</text>
          <text x="48" y="467" class="tag">{t('the client asks for twice the profile’s sentence pause', '客户端请求两倍的 profile 句间停顿')}</text>
        </g>
        <path data-node-overlay={phase >= 2 ? 'applied' : 'waiting'} d="M 555 390 V 365" fill="none" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width="3" opacity={phase >= 1 ? 1 : 0} style="transition: stroke 300ms" />
        <text data-node-recap={phase >= 4} x="360" y="510" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0}>profile {NODE_PROFILE_PAUSE_MS} · open sets {NODE_OPEN_PAUSE_MS} → session {NODE_OPEN_PAUSE_MS}, {t('no restart', '不重启')} · {NODE_OPEN_PAUSE_MS} ÷ {NODE_PROFILE_PAUSE_MS} = {NODE_OPEN_PAUSE_OVER_PROFILE}</text>
        <text x="360" y="544" text-anchor="middle" class="footnote">{t('Vivian launch.yaml gives 200 ms; 400 ms is a constructed open parameter.', 'Vivian launch.yaml 给出 200 ms；400 ms 是构造的 open 参数。')}</text>
        <text x="360" y="560" text-anchor="middle" class="footnote">{t('Source-derived state change; no server or model was run.', '按源码推演状态变化；没有运行服务器或模型。')}</text>
      {:else}
        <rect x="18" y="86" width="264" height="54" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <rect x="256" y="96" width="9" height="9" rx="2" fill="var(--bg)" stroke="var(--line)" />
        <text x="30" y="104" class="small strong">PROFILE · {t('launch default', '启动默认')}</text>
        <text data-node-profile-pause={NODE_PROFILE_PAUSE_MS} x="30" y="125" class="result">pause={NODE_PROFILE_PAUSE_MS} ms</text>

        <rect x="18" y="150" width="264" height="56" rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--faint)'} stroke-width={phase >= 3 ? 3 : 1} stroke-dasharray={phase >= 3 ? 'none' : '5 4'} />
        {#if phase >= 3}<rect x="256" y="160" width="9" height="9" rx="2" fill="var(--accent)" />{/if}
        <text x="30" y="168" class="small strong">{phase >= 3 ? 'SESSION S · CREATED' : 'SESSION S · NOT OPEN'}</text>
        <text data-node-active-pause={activePause} x="30" y="190" class="result">{phase >= 3 ? `pause=${activePause} ms` : 'not created'}</text>

        <text data-node-overlay={phase >= 2 ? 'applied' : 'waiting'} x="150" y="204" text-anchor="middle" class="tag" opacity={phase >= 1 ? 1 : 0}>↑ {t('open creates S', 'open 创建 S')}</text>
        <g data-node-open-patch={phase >= 1 ? 'shown' : 'hidden'} opacity={phase >= 1 ? 1 : 0.12}>
          <rect x="18" y="210" width="264" height="54" rx="8" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="30" y="227" class="code">params.nodes.tts</text>
          <text x="30" y="243" class="code">sentence_pause_ms={NODE_OPEN_PAUSE_MS}</text>
          <text x="30" y="259" class="tag">{t('only this session · no restart', '只改这个 session · 没有重启')}</text>
        </g>
        <text data-node-recap={phase >= 4} x="150" y="278" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0}>{NODE_PROFILE_PAUSE_MS}→{NODE_OPEN_PAUSE_MS} · {t('no restart', '不重启')} · {NODE_OPEN_PAUSE_MS} ÷ {NODE_PROFILE_PAUSE_MS} = {NODE_OPEN_PAUSE_OVER_PROFILE}</text>
        <text x="150" y="292" text-anchor="middle" class="footnote">{t('200=profile · 400=constructed · no run', '200=profile · 400=构造 · 未运行')}</text>
      {/if}
      {:else if cur.scene === 'configure'}
      {#if !phone}
        <rect data-session-id="S" data-reply-id="A" data-reply-role="model-output" x="30" y="122" width="300" height="166" rx="10" fill="var(--accent-soft)" stroke={phase === 4 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 4 ? 3 : 1} />
        <rect x="48" y="138" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="64" y="148" class="small strong">SESSION S · ACTIVE TTS · REPLY A</text>
        <text x="48" y="180" class="small">sentence_pause_ms</text>
        <text data-node-active-config={NODE_OPEN_PAUSE_MS} x="48" y="216" class="result">{NODE_OPEN_PAUSE_MS} ms</text>
        <text data-node-reply-state={phase >= 4 ? 'continues-400' : 'playing-400'} x="48" y="245" class="tag">{t(phase >= 4 ? 'reply A continues with this value' : 'reply A is playing with this value', phase >= 4 ? '回答 A 继续用这个值发声' : '回答 A 正在用这个值发声')}</text>
        <text x="48" y="273" class="tag">{t('user speaking: no', '用户说话：否')}</text>

        <rect data-session-id="S" x="390" y="122" width="300" height="166" rx="10" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--fg)' : phase >= 2 ? 'var(--gen)' : 'var(--faint)'} stroke-width={phase === 2 ? 3 : 1} stroke-dasharray={phase >= 2 ? 'none' : '5 4'} />
        <rect x="408" y="138" width="10" height="10" rx="2" fill={phase >= 2 ? 'var(--gen)' : 'var(--bg)'} stroke="var(--line)" />
        <text x="424" y="148" class="small strong">{phase >= 2 ? 'SESSION S · PENDING · SAVED' : 'SESSION S · PENDING · NONE'}</text>
        {#if phase >= 2}
          <text x="408" y="180" class="small">sentence_pause_ms</text>
          <text data-node-pending-config={NODE_CONFIGURE_PAUSE_MS} x="408" y="216" class="result">{NODE_CONFIGURE_PAUSE_MS} ms</text>
          <text x="408" y="245" class="tag">{t('configure() stores pending · not active', 'configure() 存下 pending · 尚未启用')}</text>
          <text x="408" y="273" class="tag">{t('reply A does not use this value', '回答 A 不使用这个值')}</text>
        {:else}
          <text data-node-pending-config="none" x="408" y="205" class="result">none</text>
          <text x="408" y="245" class="tag">{t('no later value is stored yet', '还没有存下后续值')}</text>
        {/if}

        <g data-node-configure-request={phase >= 1 ? 'shown' : 'hidden'} opacity={phase >= 1 ? 1 : 0.12}>
          <rect x="30" y="312" width="660" height="80" rx="9" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="48" y="337" class="small strong">CLIENT APPEND · /v1/session</text>
          <text x="48" y="363" class="code">nodes.tts.sentence_pause_ms = {NODE_CONFIGURE_PAUSE_MS}</text>
          <text x="48" y="385" class="tag">{t('payload.type=configure · the client sends this control to ComponentSession', 'payload.type=configure · 客户端把这个控制发给 ComponentSession')}</text>
        </g>
        <g data-node-configured={phase === 3 ? 'configured' : phase >= 4 ? 'accepted' : 'hidden'} opacity={phase >= 3 ? 1 : 0}>
          <rect x="30" y="404" width="660" height="84" rx="8" fill="var(--bg)" stroke={phase === 3 || phase === 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 3 || phase === 4 ? 3 : 1} />
          <text x="48" y="424" class="small strong">{t('ComponentSession → configured → session output reader', 'ComponentSession → configured → session 输出读取器')}</text>
          <text x="48" y="444" class="small strong" opacity={phase >= 4 ? 1 : 0}>{t('ComponentHooks.append → accepted → client · not active', 'ComponentHooks.append → accepted → 客户端 · 尚未启用')}</text>
          <g data-node-early-close={phase >= 5 ? 'closed-no-replacement' : 'hidden'} opacity={phase >= 5 ? 1 : 0}>
            <text x="48" y="464" class="small strong">{t('C: accepted 600, no rebuild → close before reply ends · remove C from session registry', 'C：接受 600，不重建 → 回答结束前关闭 · 从 session 注册表移除 C')}</text>
            <text x="48" y="484" class="small strong">{t("cancel + await C's input task → old 400 closes · pending 600 unused → no new TTS", '取消并等待 C 的输入 task → 旧 400 关闭 · pending 600 未用 → 无新 TTS')}</text>
          </g>
        </g>
        <text data-node-configure-recap={phase >= 6} x="360" y="532" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0}>append(configure) → pending {NODE_CONFIGURE_PAUSE_MS} → configured → accepted · A {NODE_OPEN_PAUSE_MS} · {NODE_CONFIGURE_PAUSE_MS} − {NODE_OPEN_PAUSE_MS} = {configureDelta} ms</text>
        <text x="360" y="556" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0}>{t('When can pending 600 replace active 400?', 'pending 600 何时能替换 active 400？')}</text>
        <text x="360" y="574" text-anchor="middle" class="footnote">{t('Same constructed reply A from Ch.18 · C is a separate close counterexample.', '同一个 Ch.18 构造回答 A · C 是独立的提前关闭反例。')}</text>
        <text x="360" y="590" text-anchor="middle" class="footnote">{t('Source-derived pending and close paths; no replacement, server or model run.', '按源码推演 pending 与关闭路径；未执行替换、服务器或模型。')}</text>
      {:else}
        <rect data-session-id="S" data-reply-id="A" data-reply-role="model-output" x="18" y="86" width="264" height="50" rx="8" fill="var(--accent-soft)" stroke={phase === 4 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 4 ? 3 : 1} />
        <rect x="256" y="96" width="9" height="9" rx="2" fill="var(--accent)" />
        <text x="30" y="104" class="small strong">S · ACTIVE TTS → REPLY A</text>
        <text data-node-active-config={NODE_OPEN_PAUSE_MS} data-node-reply-state={phase >= 4 ? 'continues-400' : 'playing-400'} x="30" y="125" class="result">{NODE_OPEN_PAUSE_MS} ms · {t('playing now', '正在发声')}</text>

        <g data-node-configure-request={phase >= 1 ? 'shown' : 'hidden'} opacity={phase >= 1 ? 1 : 0.12}>
          <rect x="18" y="142" width="264" height="58" rx="8" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="30" y="159" class="small strong">CLIENT APPEND · /v1/session</text>
          <text x="30" y="175" class="code">nodes.tts.sentence_pause_ms={NODE_CONFIGURE_PAUSE_MS}</text>
          <text x="30" y="192" class="tag">payload.type=configure</text>
        </g>

        <rect data-session-id="S" x="18" y="204" width="264" height="42" rx="8" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--fg)' : phase >= 2 ? 'var(--gen)' : 'var(--faint)'} stroke-width={phase === 2 ? 3 : 1} stroke-dasharray={phase >= 2 ? 'none' : '5 4'} />
        {#if phase >= 2}<rect x="256" y="212" width="9" height="9" rx="2" fill="var(--gen)" />{/if}
        <text x="30" y="219" class="small strong">{phase >= 6 ? t('S · PENDING 600 · WHEN REPLACE?', 'S · PENDING 600 · 何时替换？') : phase >= 2 ? 'S · PENDING = configure() SAVED' : 'S · PENDING · NONE'}</text>
        <text data-node-pending-config={phase >= 2 ? NODE_CONFIGURE_PAUSE_MS : 'none'} x="30" y="238" class="result">{phase >= 6 ? `${NODE_CONFIGURE_PAUSE_MS}−${NODE_OPEN_PAUSE_MS}=${configureDelta} ms` : phase >= 2 ? `${NODE_CONFIGURE_PAUSE_MS} ms · ${t('not active', '尚未启用')}` : t('nothing stored yet', '尚未存下新值')}</text>
        <text data-node-configured={phase === 3 ? 'configured' : phase >= 4 ? 'accepted' : 'hidden'} x="150" y="254" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('ComponentSession → configured → output reader', 'ComponentSession → configured → 输出读取器')}</text>
        <text x="150" y="267" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0}>{t('ComponentHooks.append → accepted → client', 'ComponentHooks.append → accepted → 客户端')}</text>
        <g data-node-early-close={phase >= 5 ? 'closed-no-replacement' : 'hidden'} data-node-configure-recap={phase >= 6}>
          {#if phase === 5}
            <text x="150" y="280" text-anchor="middle" class="small strong">{t('C: close before reply ends · remove C from registry', 'C：回答结束前关闭 · 从注册表移除 C')}</text>
            <text x="150" y="293" text-anchor="middle" class="small strong">{t("cancel + await C's input task → old 400 closed", '取消并等待 C 的输入 task → 旧 400 关闭')}</text>
            <text x="150" y="306" text-anchor="middle" class="small strong">{t('pending unused → no new TTS · accepted ≠ rebuild', 'pending 未用 → 无新 TTS · accepted ≠ 重建')}</text>
          {:else if phase >= 6}
            <text x="150" y="280" text-anchor="middle" class="small strong">{t('C: accepted 600 → early close · pending unused', 'C：接受 600 → 提前关闭 · pending 未用')}</text>
            <text x="150" y="293" text-anchor="middle" class="small strong">{t('remove C from registry → cancel + await input task', '从注册表移除 C → 取消并等待输入 task')}</text>
            <text x="150" y="306" text-anchor="middle" class="small strong">{t('old 400 closed · no new TTS · accepted ≠ rebuild', '旧 400 关闭 · 无新 TTS · accepted ≠ 重建')}</text>
          {/if}
        </g>
      {/if}
      {:else if cur.scene === 'replace'}
      {#if !phone}
        <rect data-session-id="S" data-reply-id="A" data-reply-role="model-output" x="30" y="122" width="300" height="166" rx="10" fill={phase >= 4 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase === 4 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 4 ? 3 : 1} />
        <rect x="48" y="138" width="10" height="10" rx="2" fill={phase >= 4 ? 'var(--muted)' : 'var(--accent)'} />
        <text x="64" y="148" class="small strong">{t(phase >= 4 ? 'S · PREVIOUS TTS · A DONE' : 'S · ACTIVE TTS · REPLY A DONE', phase >= 4 ? 'S · 旧 TTS · A 结束' : 'S · 当前 TTS · 回答 A 已结束')}</text>
        <text x="48" y="180" class="small">sentence_pause_ms</text>
        <text data-node-old-pause={NODE_OPEN_PAUSE_MS} x="48" y="216" class="result">{NODE_OPEN_PAUSE_MS} ms</text>
        <text data-node-old-state={phase >= 4 ? 'closed' : 'open'} x="48" y="245" class="tag">{t(phase >= 4 ? 'reply A done · old node stopped and closed' : 'reply A ended · old node stays open', phase >= 4 ? '回答 A 已结束 · 旧节点已停止并关闭' : '回答 A 已结束 · 旧节点保持打开')}</text>
        <text x="48" y="273" class="tag">{t(phase >= 4 ? 'this node no longer takes input' : 'no later input has arrived yet', phase >= 4 ? '这个节点不再接收输入' : '后面的输入还没有到达')}</text>

        <rect data-session-id="S" data-reply-id="B" data-reply-role="model-output" data-node-reply-state={phase >= 5 ? 'reply-b-600' : 'reply-a-done'} x="390" y="122" width="300" height="166" rx="10" fill={phase >= 5 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase >= 2 && phase <= 4 ? 'var(--fg)' : phase >= 5 ? 'var(--accent)' : 'var(--gen)'} stroke-width={phase >= 2 && phase <= 4 ? 3 : 1} />
        <rect x="408" y="138" width="10" height="10" rx="2" fill={phase >= 5 ? 'var(--accent)' : 'var(--gen)'} />
        <text x="424" y="148" class="small strong">{t(phase >= 5 ? 'S · ACTIVE TTS · REPLY B' : phase === 4 ? 'S · REPLACEMENT · SWAPPED IN' : phase === 3 ? 'S · NEW TTS · ADOPTED' : phase === 2 ? 'S · NEW TTS · CREATED' : phase === 1 ? 'S · PENDING · TAKEN' : 'S · PENDING · SAVED', phase >= 5 ? 'S · 当前 TTS · 回答 B' : phase === 4 ? 'S · 替换节点 · 已交换' : phase === 3 ? 'S · 新 TTS · 已 adopt' : phase === 2 ? 'S · 新 TTS · 已创建' : phase === 1 ? 'S · PENDING · 已取出' : 'S · PENDING · 已存下')}</text>
        <text x="408" y="180" class="small">sentence_pause_ms</text>
        <text data-node-next-config={NODE_CONFIGURE_PAUSE_MS} data-node-next-state={phase >= 5 ? 'active' : phase === 4 ? 'swapped' : phase === 3 ? 'adopted' : phase === 2 ? 'built' : phase === 1 ? 'taken' : 'pending'} x="408" y="216" class="result">{NODE_CONFIGURE_PAUSE_MS} ms</text>
        {#if phase >= 5}
          <text x="408" y="245" class="tag">{t('reply B uses this active node', '回答 B 使用这个 active 节点')}</text>
          <text x="408" y="273" class="tag">{t(`pending = none · active pause = ${NODE_CONFIGURE_PAUSE_MS}`, `pending = 已清空 · 当前停顿 = ${NODE_CONFIGURE_PAUSE_MS}`)}</text>
        {:else if phase >= 2}
          <text x="408" y="245" class="tag">{t(phase === 4 ? 'swapped in · not started yet' : phase === 3 ? 'adopted · not started · old stays open' : 'built + placed · not started · adopt not run', phase === 4 ? '已交换 · 尚未启动' : phase === 3 ? '已 adopt · 未启动 · 旧节点保持打开' : '已创建并接入 · 未启动 · 尚未 adopt')}</text>
          <text x="408" y="273" class="tag">{t(`pending = none · active pause = ${NODE_OPEN_PAUSE_MS}`, `pending = 已清空 · 当前停顿 = ${NODE_OPEN_PAUSE_MS}`)}</text>
        {:else if phase === 1}
          <text x="408" y="245" class="tag">{t('600 taken from pending · not built yet', '从 pending 取出 600 · 尚未创建新节点')}</text>
          <text x="408" y="273" class="tag">{t(`pending = none · active pause = ${NODE_OPEN_PAUSE_MS}`, `pending = 已清空 · 当前停顿 = ${NODE_OPEN_PAUSE_MS}`)}</text>
        {:else}
          <text x="408" y="245" class="tag">{t('stored from Step 2 · waiting for reply B output', '第 2 步存下 · 等待回答 B 输出')}</text>
          <text x="408" y="273" class="tag">{t(`pending = ${NODE_CONFIGURE_PAUSE_MS} · active pause = ${NODE_OPEN_PAUSE_MS}`, `pending = ${NODE_CONFIGURE_PAUSE_MS} · 当前停顿 = ${NODE_OPEN_PAUSE_MS}`)}</text>
        {/if}

        <g data-session-id="S" data-reply-id="B" data-reply-role="model-output" data-input-kind="model-reply-text" data-node-replace-request={phase >= 1 ? 'shown' : 'hidden'} opacity={phase >= 1 ? 1 : 0.12}>
          <rect x="30" y="324" width="660" height="88" rx="9" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="48" y="351" class="small strong">{t('S · REPLY B OUTPUT → TTS INPUT', 'S · 回答 B 输出 → TTS 输入')}</text>
          <text data-node-reply-b-text={NODE_REPLY_B_TEXT} x="48" y="379" class="code">"{NODE_REPLY_B_TEXT}"</text>
          <text x="48" y="401" class="tag">{t('same model reply B · its text append calls apply_pending', '同一个模型回答 B · 这段文字的 append 调用 apply_pending')}</text>
        </g>
        <g data-node-operation={replaceOperation} data-node-pending-config={phase >= 1 ? 'none' : NODE_CONFIGURE_PAUSE_MS}>
          <rect x="30" y="432" width="660" height="52" rx="8" fill="var(--bg)" stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 3 : 1} />
          {#if phase === 0}<text x="48" y="459" class="small strong">{t('waiting: reply end does not call apply_pending', '等待：回答结束不会调用 apply_pending')}</text>
          {:else if phase === 1}<text x="48" y="459" class="small strong">{t('can_replace = safe → take pending 600 · pending = none', 'can_replace = 安全 → 取出 pending 600 · pending 已清空')}</text>
          {:else if phase === 2}<text x="48" y="459" class="small strong">{t('build + place new TTS · old stays open · adopt not run', '创建并接入新 TTS · 旧节点保持打开 · 尚未 adopt')}</text>
          {:else if phase === 3}<text x="48" y="459" class="small strong">{t('replacement.adopt(self.component) = copy session state · old open · new not started', 'replacement.adopt(self.component) = 复制 session 状态 · 旧节点打开 · 新节点未启动')}</text>
          {:else if phase === 4}<text x="48" y="459" class="small strong">{t('swap previous/self.component → cancel + wait → previous.close()', '交换 previous/self.component → 取消并等待 → previous.close()')}</text>
          {:else}
            <text x="48" y="452" class="small strong">{t('build + place → replacement.adopt(self.component)=copy state → swap previous/self.component', '创建并接入 → replacement.adopt(self.component)=复制状态 → 交换 previous/self.component')}</text>
            <text x="48" y="474" class="small strong">{t('cancel + wait → close old → start new → settings=600 ms', '取消并等待 → 关闭旧节点 → 启动新节点 → settings=600 ms')}</text>
          {/if}
        </g>
        <text data-node-replace-recap={phase >= 5} x="360" y="502" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0}>{t(`reply A ${NODE_OPEN_PAUSE_MS} → pending ${NODE_CONFIGURE_PAUSE_MS} → active ${NODE_CONFIGURE_PAUSE_MS} · pending none`, `回答 A ${NODE_OPEN_PAUSE_MS} → pending ${NODE_CONFIGURE_PAUSE_MS} → 当前 ${NODE_CONFIGURE_PAUSE_MS} · pending 已清空`)}</text>
        <text x="360" y="526" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0}>{t('Which session state does replacement.adopt(self.component) copy?', 'replacement.adopt(self.component) 复制哪份 session 状态？')}</text>
        <text x="360" y="544" text-anchor="middle" class="footnote">{t('Constructed Chinese output for the same Ch.18 reply B · replacement follows session.py:176-202.', '同一个 Ch.18 回答 B 的构造中文输出 · 替换顺序来自 session.py:176-202。')}</text>
        <text x="360" y="560" text-anchor="middle" class="footnote">{t('Source-derived order; no replacement, server or model run.', '按源码推演顺序；未执行替换、服务器或模型。')}</text>
      {:else}
        <rect data-session-id="S" data-reply-id="A" data-reply-role="model-output" x="18" y="86" width="264" height="50" rx="8" fill={phase >= 4 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase === 4 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 4 ? 3 : 1} />
        <rect x="256" y="96" width="9" height="9" rx="2" fill={phase >= 4 ? 'var(--muted)' : 'var(--accent)'} />
        <text x="30" y="104" class="small strong">{t(phase >= 4 ? 'S · OLD TTS · A DONE' : 'S · ACTIVE TTS · A DONE', phase >= 4 ? 'S · 旧 TTS · A 结束' : 'S · 当前 TTS · 回答 A 结束')}</text>
        <text data-node-old-pause={NODE_OPEN_PAUSE_MS} data-node-old-state={phase >= 4 ? 'closed' : 'open'} x="30" y="125" class="result">{NODE_OPEN_PAUSE_MS} ms · {t(phase >= 4 ? 'closed' : 'reply A done · open', phase >= 4 ? '已关闭' : '回答 A 结束 · 未关闭')}</text>

        <g data-session-id="S" data-reply-id="B" data-reply-role="model-output" data-input-kind="model-reply-text" data-node-replace-request={phase >= 1 ? 'shown' : 'hidden'} opacity={phase >= 1 ? 1 : 0.12}>
          <rect x="18" y="142" width="264" height="58" rx="8" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="30" y="159" class="small strong">{t('S · B OUTPUT → TTS', 'S · B 输出 → TTS')}</text>
          <text data-node-reply-b-text={NODE_REPLY_B_TEXT} x="30" y="175" class="code">"{NODE_REPLY_B_TEXT}"</text>
          <text x="30" y="192" class="tag">{t('model reply · apply_pending first', '模型回答 · 先运行 apply_pending')}</text>
        </g>

        <rect data-session-id="S" data-reply-id="B" data-reply-role="model-output" data-node-reply-state={phase >= 5 ? 'reply-b-600' : 'reply-a-done'} x="18" y="204" width="264" height="50" rx="8" fill={phase >= 5 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase >= 2 && phase <= 4 ? 'var(--fg)' : phase >= 5 ? 'var(--accent)' : 'var(--gen)'} stroke-width={phase >= 2 && phase <= 4 ? 3 : 1} />
        <rect x="256" y="212" width="9" height="9" rx="2" fill={phase >= 5 ? 'var(--accent)' : 'var(--gen)'} />
        <text x="30" y="219" class="small strong">{t(phase >= 5 ? 'S · ACTIVE TTS · REPLY B' : phase === 4 ? 'S · REPLACEMENT · SWAPPED' : phase === 3 ? 'S · NEW TTS · ADOPTED' : phase === 2 ? 'S · NEW TTS · CREATED' : phase === 1 ? 'S · PENDING · TAKEN' : 'S · PENDING · SAVED', phase >= 5 ? 'S · 当前 TTS · 回答 B' : phase === 4 ? 'S · 替换节点 · 已交换' : phase === 3 ? 'S · 新 TTS · 已 adopt' : phase === 2 ? 'S · 新 TTS · 已创建' : phase === 1 ? 'S · PENDING · 已取出' : 'S · PENDING · 已存下')}</text>
        <text data-node-next-config={NODE_CONFIGURE_PAUSE_MS} data-node-next-state={phase >= 5 ? 'active' : phase === 4 ? 'swapped' : phase === 3 ? 'adopted' : phase === 2 ? 'built' : phase === 1 ? 'taken' : 'pending'} x="30" y="238" class="result">{NODE_CONFIGURE_PAUSE_MS} ms · {t(phase >= 5 ? 'active · pending none' : phase >= 1 ? 'pending cleared' : 'saved', phase >= 5 ? '已启用 · pending none' : phase >= 1 ? 'pending 已清空' : '已存下')}</text>
        <g data-node-operation={replaceOperation} data-node-pending-config={phase >= 1 ? 'none' : NODE_CONFIGURE_PAUSE_MS}>
          {#if phase === 0}<text x="150" y="268" text-anchor="middle" class="small strong">{t('waiting for reply B output', '等待回答 B 输出')}</text>
          {:else if phase === 1}<text x="150" y="268" text-anchor="middle" class="small strong">{t('safe → take 600 · pending none', '安全 → 取出 600 · pending 已清空')}</text>
          {:else if phase === 2}<text x="150" y="268" text-anchor="middle" class="small strong">{t('build + place · old stays open · adopt not run', '创建并接入 · 旧节点保持打开 · 尚未 adopt')}</text>
          {:else if phase === 3}<text x="150" y="268" text-anchor="middle" class="small strong">{t('replacement.adopt(old) · old open · new not started', 'replacement.adopt(old) · 旧节点打开 · 新节点未启动')}</text>
          {:else if phase === 4}<text x="150" y="268" text-anchor="middle" class="small strong">{t('swap → cancel + wait → previous.close()', '交换 → 取消并等待 → previous.close()')}</text>
          {:else}
            <text x="150" y="266" text-anchor="middle" class="small strong">{t('build+place → replacement.adopt(old)=copy → swap', '创建接入 → replacement.adopt(old)=复制 → 交换')}</text>
            <text x="150" y="280" text-anchor="middle" class="small strong">{t('cancel+wait → close old → start new → settings=600', '取消并等待 → 关闭旧节点 → 启动新节点 → settings=600')}</text>
          {/if}
        </g>
        <text data-node-replace-recap={phase >= 5} x="150" y={phase >= 5 ? 293 : 284} text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0}>{t('replacement.adopt(old) copies which state?', 'replacement.adopt(old) 复制哪份状态？')}</text>
        <text x="150" y={phase >= 5 ? 307 : 300} text-anchor="middle" class="footnote">{t('constructed · no server run', '构造例 · 未运行服务器')}</text>
      {/if}
      {:else}
      {#if !phone}
        <rect data-session-id="S" data-reply-id="A" data-reply-role="model-output" x="30" y="122" width="300" height="166" rx="10" fill={phase >= 3 ? 'var(--bg)' : 'var(--accent-soft)'} stroke="var(--line)" />
        <rect x="48" y="138" width="10" height="10" rx="2" fill={phase >= 3 ? 'var(--muted)' : 'var(--accent)'} />
        <text x="64" y="148" class="small strong">{t(phase >= 3 ? 'S · OLD TTS · REPLY A · CLOSED' : 'S · OLD TTS · REPLY A · CURRENT', phase >= 3 ? 'S · 旧 TTS · 回答 A · 已关闭' : 'S · 旧 TTS · 回答 A · 尚未关闭')}</text>
        <text x="48" y="180" class="small">session_language</text>
        <text x="48" y="216" class="result">"Chinese"</text>
        <text x="48" y="245" class="tag">sentence_pause_ms = {NODE_OPEN_PAUSE_MS} ms</text>
        <text x="48" y="273" class="tag">{t(phase >= 3 ? 'closed after adopt · reply A stays finished' : 'not closed yet · reply A is done', phase >= 3 ? 'adopt 后关闭 · 回答 A 保持结束' : '尚未关闭 · 回答 A 已结束')}</text>

        <rect data-session-id="S" x="390" y="122" width="300" height="166" rx="10" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase === 1 || phase === 3 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 1 || phase === 3 ? 3 : 1} />
        <rect x="408" y="138" width="10" height="10" rx="2" fill={phase >= 3 ? 'var(--accent)' : 'var(--gen)'} />
        <text x="424" y="148" class="small strong">{t(phase >= 3 ? 'S · NEW TTS · ACTIVE' : 'S · NEW TTS · NOT STARTED', phase >= 3 ? 'S · 新 TTS · 当前使用' : 'S · 新 TTS · 未启动')}</text>
        <text x="408" y="180" class="small">session_language</text>
        <text data-node-session-language={phase >= 2 ? 'Chinese' : 'None'} data-node-language-state={phase >= 6 ? 'recap' : phase === 5 ? 'auto-counterexample' : phase === 4 ? 'public-test' : phase === 3 ? 'started' : phase === 2 ? 'copied' : phase === 1 ? 'copying' : 'before'} x="408" y="216" class="result">{phase >= 2 ? '"Chinese"' : 'None'}</text>
        <text x="408" y="245" class="tag">sentence_pause_ms = {NODE_CONFIGURE_PAUSE_MS} ms</text>
        <text x="408" y="273" class="tag">{t(phase >= 2 ? 'language copied · pause was already 600' : 'config exists · no remembered language yet', phase >= 2 ? '语言已复制 · 停顿原本就是 600' : '配置已存在 · 还没有记住语言')}</text>

        <g data-node-adopt-operation={phase === 0 ? 'before' : phase === 1 ? 'copying' : phase === 2 ? 'copied' : phase === 3 ? 'started' : phase === 4 ? 'public-test' : phase === 5 ? 'auto-counterexample' : 'recap'} data-node-sentence-language={phase === 4 ? 'Chinese' : phase === 5 ? 'English' : phase >= 6 ? 'Chinese+English' : 'not-checked'}>
          <rect x="30" y="324" width="660" height="88" rx="9" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
          {#if phase === 0}
            <text x="48" y="351" class="small strong">{t('BEFORE ADOPT', 'ADOPT 前')}</text>
            <text x="48" y="379" class="code">new.session_language = None</text>
            <text x="48" y="401" class="tag">{t('config exists, but the remembered language is absent', '配置已存在，但还没有记住的语言')}</text>
          {:else if phase === 1}
            <text x="48" y="351" class="small strong">ADOPT(PREVIOUS)</text>
            <text x="48" y="379" class="code">new.session_language = previous.session_language</text>
            <text x="48" y="401" class="tag">{t('copy only this field · the 600 ms pause is not copied', '只复制这个字段 · 600 ms 停顿不是复制来的')}</text>
          {:else if phase === 2}
            <text x="48" y="351" class="small strong">{t('FIELD COPIED · BEFORE CLOSE + START', '字段已复制 · 关闭和启动前')}</text>
            <text x="48" y="379" class="code">new.session_language = "Chinese"</text>
            <text x="48" y="401" class="tag">{t('old is not closed · new is not started · pause remains 600', '旧节点未关闭 · 新节点未启动 · 停顿保持 600')}</text>
          {:else if phase === 3}
            <text x="48" y="351" class="small strong">{t('CLOSE + START AFTER ADOPT', 'ADOPT 后关闭并启动')}</text>
            <text x="48" y="379" class="code">previous.close() → start()</text>
            <text x="48" y="401" class="tag">{t('old closes, then new starts · the pause remains 600 ms', '旧节点关闭，然后新节点启动 · 停顿保持 600 ms')}</text>
          {:else if phase === 4}
            <text x="48" y="351" class="small strong">{t('PUBLIC TEST · INDEPENDENT OF S · NOT RUN', '公开测试 · 独立于 S · 未运行')}</text>
            <text x="48" y="379" class="code">first.session_language="Chinese"; replacement(voice="b").adopt(first)</text>
            <text x="48" y="401" class="code">replacement.sentence_language("1, 2, 3.") = "Chinese"</text>
          {:else if phase === 5}
            <text x="48" y="351" class="small strong">{t('ANOTHER PUBLIC TEST · auto + session_language="Chinese"', '另一个公开测试 · auto + session_language="Chinese"')}</text>
            <text x="48" y="379" class="code">synthesizer.sentence_language("Hello there.") = "English"</text>
            <text x="48" y="401" class="tag">{t('English script overrides remembered Chinese · independent of S · not run', '英文句子覆盖记住的中文 · 独立于 S · 未运行')}</text>
          {:else}
            <text x="48" y="351" class="small strong">{t('CHAPTER RECAP · S + first/replacement + synthesizer TESTS', '本章回顾 · S + first/replacement + synthesizer 测试')}</text>
            <text x="48" y="379" class="code">profile 200 → open 400 → pending 600 → active 600</text>
            <text x="48" y="401" class="tag">{t('"1, 2, 3."→Chinese · "Hello there."→English · independent of S', '"1, 2, 3."→Chinese · "Hello there."→English · 独立于 S')}</text>
          {/if}
        </g>
        <text x="360" y="502" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0}>{t('S: adopt copied session_language only · pause 600 came from Step 3', 'S：adopt 只复制 session_language · 600 ms 来自第 3 步')}</text>
        <text x="360" y="526" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0}>{t('S stays open. NEXT: new /v1/realtime example · which 3 close-result groups?', 'S 保持打开。下一步：新的 /v1/realtime 例 · 哪三组关闭结果？')}</text>
        <text x="360" y="544" text-anchor="middle" class="footnote">{t('Public test objects are independent of S; those tests set no 600 ms pause.', '公开测试对象独立于 S；这些测试不设置 600 ms 停顿。')}</text>
        <text x="360" y="560" text-anchor="middle" class="footnote">{t('synthesizers.py:311-351 · public Python tests not run', 'synthesizers.py:311-351 · 未运行公开 Python 测试')}</text>
      {:else}
        <rect data-session-id="S" data-reply-id="A" data-reply-role="model-output" x="18" y="86" width="264" height="64" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="30" y="104" class="small strong">{t(phase >= 3 ? 'S · OLD TTS · A · CLOSED' : 'S · OLD TTS · A · CURRENT', phase >= 3 ? 'S · 旧 TTS · A · 已关闭' : 'S · 旧 TTS · A · 未关闭')}</text>
        <text x="30" y="125" class="result">session_language="Chinese"</text>
        <text x="30" y="143" class="tag">pause={NODE_OPEN_PAUSE_MS} ms · {t('reply A done', '回答 A 结束')}</text>

        <g data-node-adopt-operation={phase === 0 ? 'before' : phase === 1 ? 'copying' : phase === 2 ? 'copied' : phase === 3 ? 'started' : phase === 4 ? 'public-test' : phase === 5 ? 'auto-counterexample' : 'recap'} data-node-sentence-language={phase === 4 ? 'Chinese' : phase === 5 ? 'English' : phase >= 6 ? 'Chinese+English' : 'not-checked'}>
          <rect x="18" y="154" width="264" height="48" rx="8" fill="var(--gen-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 1 ? 3 : 1} />
          {#if phase === 0}
            <text x="30" y="171" class="small strong">{t('BEFORE ADOPT', 'ADOPT 前')}</text>
            <text x="30" y="188" class="code">new language = None</text>
          {:else if phase === 1}
            <text x="30" y="171" class="small strong">ADOPT(PREVIOUS)</text>
            <text x="30" y="188" class="code">{t('copy session_language only', '只复制 session_language')}</text>
          {:else if phase === 2}
            <text x="30" y="171" class="small strong">{t('FIELD COPIED', '字段已复制')}</text>
            <text x="30" y="188" class="code">{t('old open · new not started', '旧未关闭 · 新未启动')}</text>
          {:else if phase === 3}
            <text x="30" y="171" class="small strong">{t('CLOSE + START', '关闭并启动')}</text>
            <text x="30" y="188" class="code">previous.close() → start()</text>
          {:else if phase === 4}
            <text x="30" y="166" class="small strong">{t('TEST ≠ S · first→replacement(voice="b")', '测试 ≠ S · first→replacement(voice="b")')}</text>
            <text x="30" y="181" class="small">first.session_language="Chinese" · adopt(first)</text>
            <text x="30" y="196" class="small">{t('"1, 2, 3."→Chinese · not run', '"1, 2, 3."→Chinese · 未运行')}</text>
          {:else if phase === 5}
            <text x="30" y="166" class="small strong">{t('TEST ≠ S · synthesizer · auto', '测试 ≠ S · synthesizer · auto')}</text>
            <text x="30" y="181" class="small">session_language="Chinese"</text>
            <text x="30" y="196" class="small">{t('"Hello there."→English · not run', '"Hello there."→English · 未运行')}</text>
          {:else}
            <text x="30" y="166" class="small strong">{t('RECAP · first/replacement + synthesizer', '回顾 · first/replacement + synthesizer')}</text>
            <text x="30" y="181" class="small">"1, 2, 3."→Chinese · "Hello there."→English</text>
            <text x="30" y="196" class="small">{t('2 independent tests ≠ S · S keeps Chinese · 600 ms', '两个独立测试 ≠ S · S 保留中文 · 600 ms')}</text>
          {/if}
        </g>

        <rect data-session-id="S" x="18" y="208" width="264" height="52" rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase === 1 || phase === 3 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 1 || phase === 3 ? 3 : 1} />
        <text x="30" y="222" class="small strong">{t(phase >= 3 ? 'S · NEW TTS · ACTIVE' : 'S · NEW TTS · NOT STARTED', phase >= 3 ? 'S · 新 TTS · 当前使用' : 'S · 新 TTS · 未启动')}</text>
        <text data-node-session-language={phase >= 2 ? 'Chinese' : 'None'} data-node-language-state={phase >= 6 ? 'recap' : phase === 5 ? 'auto-counterexample' : phase === 4 ? 'public-test' : phase === 3 ? 'started' : phase === 2 ? 'copied' : phase === 1 ? 'copying' : 'before'} x="30" y="238" class="result">session_language={phase >= 2 ? '"Chinese"' : 'None'}</text>
        <text x="30" y="252" class="tag">pause={NODE_CONFIGURE_PAUSE_MS} ms</text>
        <text x="150" y="274" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0}>profile 200 → open 400 → pending 600</text>
        <text x="150" y="290" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0}>active 600 · {t('NEXT: new realtime close · 3 groups?', '下一步：新 realtime 关闭 · 三组结果？')}</text>
        <text x="150" y="306" text-anchor="middle" class="footnote">{t('adopt copied language only · tests: no 600 ms · not run', 'adopt 只复制语言 · 测试无 600 ms · 未运行')}</text>
      {/if}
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
