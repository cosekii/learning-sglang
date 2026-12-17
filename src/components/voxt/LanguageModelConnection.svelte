<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_LLM_ADDRESS_OPTION_COUNT,
    VOXT_LLM_DESTINATION_COUNT,
    VOXT_LLM_REQUEST_ITEM_COUNT,
    VOXT_LLM_SETUP_SAMPLE_COUNT,
    VOXT_LLM_READY_SETUP_COUNT,
    VOXT_LLM_RELAX_FIELD_LIMIT,
    VOXT_LLM_HTTP_READABLE_PART_COUNT,
    VOXT_LLM_HTTPS_READABLE_PART_COUNT,
    VOXT_LLM_ERROR_CLIP_BYTES,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'One request sends text, a model name and a key to one service. The address decides which service.',
    captionZh: '一次请求发出文字、模型名和钥匙。地址决定它们去哪一家服务。',
  }, {
    caption: '127.0.0.1 keeps the request on this Mac; another host receives it elsewhere. A setup selects one address.',
    captionZh: '地址用 127.0.0.1 时，请求留在本机；换成别的主机，请求就发到别处。一套配置选定一个地址。',
  }, {
    caption: 'The address and model stay in saved settings; the full key stays in the Keychain. The item name carries its kind, so llm.demo and asr.demo stay separate.',
    captionZh: '地址和模型名留在设置里；完整钥匙留在钥匙串。项目名带着种类，所以 llm.demo 和 asr.demo 不会互相覆盖。',
  }, {
    caption: 'Before use, Voxt checks each saved setup for a missing address, model or key. Ready() keeps only setups with nothing missing.',
    captionZh: '用之前，Voxt 检查每套配置有没有缺地址、模型名或钥匙。Ready() 只留下什么都不缺的配置。',
  }, {
    caption: 'The model name enters the body as model. The text enters messages.',
    captionZh: '模型名进入正文的 model。文字进入 messages。',
  }, {
    caption: 'The key follows Bearer in the Authorization header. It stays out of the body.',
    captionZh: '钥匙跟在 Bearer 后面，放进 Authorization 请求头。正文里没有钥匙。',
  }, {
    caption: 'HTTP lets the network path read the key and text. Use HTTPS for an external service.',
    captionZh: '走 HTTP 时，路上能读到钥匙和文字。外部服务要用 HTTPS。',
  }, {
    caption: 'A server’s error can repeat the key. Voxt replaces it with [key] before saving the error.',
    captionZh: '服务器的错误里可能重复钥匙。Voxt 在保存错误前把它换成 [key]。',
  }, {
    caption: 'A server can reject one field with code 400. Voxt drops the rejected field and sends again, at most three rounds.',
    captionZh: '服务器可以用 400 拒绝一个字段。Voxt 去掉被拒的字段再发一次，最多三轮。',
  }, {
    caption: 'Replies stream to [DONE] or finish reason; a cut stream after text is not retried. With the connection ready, how do the three tasks build their requests?',
    captionZh: '回复流到 [DONE] 或结束原因为止；发过文字后断掉不重试。连接准备好后，三种任务怎样组成各自的请求？',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: the empty service box appears first, then the text card Good morning arrives, then the model-name card demo-model, then the masked API key card, and finally arrows draw all three into the one configured service with the count one plus one plus one equals three.',
    zh: '画面按顺序形成：先出现空的服务框，随后文字卡 Good morning 到达，再是模型名卡 demo-model，再是打码的 API key 卡，最后箭头把三者画进同一个配置的服务，并出现 1 加 1 加 1 等于 3。',
  }, {
    en: 'The picture builds in order: the top card with the same text, model and key appears, two address panels arrive with their hosts, each panel shows its destination result, then the same top card turns blue, names its chosen address api.example.com and points at the chosen panel B, and the count two addresses, one selected destination appears.',
    zh: '画面按顺序形成：先出现装着同样文字、模型名和钥匙的顶卡，两个地址面板带着主机名到达，每个面板显示各自的目的地结果，随后同一张顶卡变蓝、写下选定的地址 api.example.com 并指向被选的面板 B，最后出现 2 个候选地址、1 个选定目的地。',
  }, {
    en: 'The picture builds in order: two empty boxes appear, saved setup and Keychain item. The setup fills with its name, address and model, and a no-key line. The Keychain item gains the name llm.demo and the full masked key, then two derivations show llm.demo and asr.demo as separate items, with the access boundary below.',
    zh: '画面按顺序形成：先出现两个空框，保存的配置和钥匙串项目。配置框依次填入名字、地址和模型名，并出现没有钥匙的一行。钥匙串项目得到名字 llm.demo 和打码的完整钥匙，随后两条推导显示 llm.demo 与 asr.demo 是两个不同项目，下面是访问边界。',
  }, {
    en: 'The picture builds in order: three saved setups named openai, ollama and deepseek arrive, each shows its address, model and key lines, then its Missing result, one reads key while two read empty, then a Ready list shows ollama then deepseek with openai left out, and the count three saved, two ready appears.',
    zh: '画面按顺序形成：openai、ollama、deepseek 三套保存的配置出现，各自显示地址、模型名和钥匙三行，随后显示各自的 Missing 结果，一套是 key，两套是空，然后 Ready 列表按顺序显示 ollama、deepseek，并写明 openai 不在里面，最后出现 3 套保存、2 套 ready 的计数。',
  }, {
    en: 'The picture builds in order: the model-name card and text card stand on the left, an empty request body appears on the right. The same model-name card moves into the body and becomes its model field, then the same text card moves in and becomes the messages field, a dashed outline shows each card left its source, and a line appears stating the API key is not in this body.',
    zh: '画面按顺序形成：左边是模型名卡和文字卡，右边出现空的请求正文。同一张模型名卡移进正文，变成 model 字段；同一张文字卡再移进去，变成 messages 字段；虚线框留下它们原来的位置；最后出现一行说明 API key 不在这个正文里。',
  }, {
    en: 'The picture builds in order: the Keychain item llm.demo with its full masked key stands on the left, a request with its finished body stands on the right with an empty Authorization slot. The Authorization label appears, then the word Bearer, then the same key leaves the Keychain card and lands after Bearer in the header while the item title changes to STILL SAVED and a dashed slot marks where the key was, and a line states the key is in the header, not the body.',
    zh: '画面按顺序形成：左边是装着完整打码钥匙的钥匙串项目 llm.demo，右边是正文已完成、Authorization 空着的一次请求。先出现 Authorization 标签，再出现 Bearer 一词，随后同一把钥匙离开钥匙串卡片，落到请求头的 Bearer 后面，钥匙串项目的标题改成「仍然保存着」，虚线槽标出钥匙原来的位置，最后一行说明钥匙在请求头而不在正文。',
  }, {
    en: 'The picture builds in order: the same request card with its Authorization key and body text appears at the top, then two panels for http:// and https:// appear below it. In the http:// panel, ON THE PATH appears, then the network path reads the header with the key, then the body text. In the https:// panel, ON THE PATH appears with encrypted bytes that are not readable. Then both panels say the service gets it, a line counts two readable parts on the HTTP path and zero on HTTPS, and a line says to use https:// for an external service.',
    zh: '画面按顺序形成：顶部先出现同一个请求卡，带着 Authorization 钥匙和正文文字；下面出现 http:// 与 https:// 两个面板。http:// 面板里先出现「在路上」，再显示路上能读到带钥匙的请求头，然后读到正文文字。https:// 面板里「在路上」显示加密后的字节，读不懂。随后两个面板都显示服务照样收到，出现一行计数：http:// 路上能读到 2 部分、https:// 0 部分，最后一行写外部服务用 https://。',
  }, {
    en: 'The picture builds in order: a 400 reply appears on the left; 400 means the server will not take this request, and the reply quotes the key in its error message. An arrow appears with the note that the key is replaced before the 300-byte clip. Then the cleaned error returned to the session appears on the right with [key] in place of the key in its detail. A line says session history keeps this error with no key, and last a line says non-JSON error bodies and bad stream events are handled the same way.',
    zh: '画面按顺序形成：左边先出现 400 回复；400 表示服务器不接受这次请求，回复的错误消息里引用了钥匙。随后出现箭头和说明：在截到 300 字节前先换掉钥匙。接着右边出现交回 session 的清理后错误，detail 里的钥匙换成 [key]。一行写明 session 历史记下这个错误、没有钥匙；最后一行写非 JSON 错误回复和坏掉的流事件也一样处理。',
  }, {
    en: 'The picture builds in order: a request body with model, messages, stream_options and temperature appears beside an empty server box. The first send draws an arrow and the server answers 400 naming stream_options; the stream_options row is struck out as dropped; a second arrow sends again and the server answers 200; the limit of three relax rounds appears.',
    zh: '画面按顺序形成：一个带着 model、messages、stream_options 和 temperature 的请求正文出现在空服务框旁。第一次发送画出箭头，服务器回答 400 并点名 stream_options；stream_options 一行被划掉并标为去掉；第二个箭头再发一次，服务器回答 200；最后出现最多三轮放宽的限制。',
  }, {
    en: 'The picture builds in order: three text values from choices dot delta dot content appear one row at a time, the text box on the right grows to Hello there then Hello there dot; a DONE row appears with a complete status that also accepts a finish reason; then a separate early-close case, labelled IF IT ENDS EARLY, shows a connection closed with neither DONE nor a finish reason, a failed CodeNetwork status, and the boundary that sent text is not retried.',
    zh: '画面按顺序形成：三条来自 choices.delta.content 的文字值逐行出现，右边的文字框长成 Hello there，再长成带句号的 Hello there；[DONE] 行出现，状态变成 complete，结束原因也算完整；随后一个标着「如果提前结束」的单独情形显示既没有 [DONE] 也没有结束原因的连接关闭，状态是失败的 CodeNetwork，并说明已经发过文字就不重试。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? (step === 6 || step === 7 ? 340 : 300) : 720);
  const H = $derived((phone ? [570, 640, 660, 650, 620, 640, 345, 362, 640, 660] : [430, 440, 470, 400, 440, 450, 460, 420, 430, 430])[step]);
  // Every step builds its state instead of highlighting finished boxes:
  // Step 1: service box, then text, model name and key cards, then the arrows
  //   and the 1+1+1 count.
  // Step 2: the shared top card, both address panels, their results, then the
  //   same card names its chosen address and points at panel B; the 2/1 count.
  // Step 3: the setup and Keychain boxes fill; then llm.demo and asr.demo show
  //   that the same ID under two kinds is two separate Keychain items.
  // Step 4: three saved setups show what each has, then their status: one is
  //   missing a key, two are ready; Ready() keeps the ready ones in preset order.
  // Step 5: the same model card then the same text card move into the body and
  //   become its model and messages fields; the source slots stay dashed.
  // Step 6: the Keychain item and a request whose body is done and whose
  //   Authorization slot is empty; the label, then Bearer, then the same key
  //   moves into the header while its item keeps a dashed slot. The body never
  //   holds a key in any phase.
  // Step 7: the same request goes over http:// and https://; the network path
  //   reads both parts on http, sees encrypted bytes on https, and both reach
  //   the service.
  // Step 8: a server's 400 quotes the key; the key is replaced before the
  //   300-byte clip, and the error returned to session history holds [key].
  // Step 9: body and server, a send that gets 400 naming a field, that field
  //   dropped, a resend that gets 200, and the three-round relax limit.
  // Step 10: SSE data rows arrive one at a time; a [DONE] or finish reason
  //   completes the reply; a labelled early-close case fails and is not retried.
  const ANIMATED = [true, true, true, true, true, true, true, true, true, true];
  const PHASE_COUNTS = [5, 5, 6, 6, 4, 5, 6, 5, 5, 6];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  let instant = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ANIMATED[s] || reduced) { phase = PHASE_COUNTS[s] - 1; return; }
    phase = 0;
    const count = PHASE_COUNTS[s];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      instant = true;
      phase = 0;
      timers.push(setTimeout(() => (instant = false), 40));
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="llm-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="llm-arrow-accent" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
      </defs>
      {#if !reduced}
        {#if phone}<LoopProgress ms={lapMs} {lap} x={step === 6 || step === 7 ? W - 70 : 228} y={step === 6 || step === 7 ? 6 : 60} />{:else}<LoopProgress ms={lapMs} {lap} />{/if}
      {/if}
      {#if step === 0}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('ONE REQUEST · TEXT, MODEL NAME AND KEY', '一次请求 · 文字、模型名和钥匙')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('external example · words and a secret leave this Mac', '外部服务示例 · 文字和秘密离开这台 Mac')}</text>
        {#each [
          { label: '1 · TEXT', labelZh: '1 · 文字', value: '“Good morning.”', note: 'raw text from Ch. 4 Step 9', noteZh: '第 4 章第 9 步交出的原话', color: 'var(--accent)', soft: 'var(--accent-soft)' },
          { label: '2 · MODEL NAME', labelZh: '2 · 模型名', value: 'demo-model', note: 'which model to use', noteZh: '指定用哪个模型', color: 'var(--fg)', soft: 'var(--bg)' },
          { label: '3 · API KEY', labelZh: '3 · API key', value: 'sk-…1234', note: 'a password for the service', noteZh: '访问服务的密码', color: 'var(--gen)', soft: 'var(--gen-soft)' },
        ] as item, i}
          {@const x = phone ? 35 : 25 + i * 235}
          {@const y = phone ? 70 + i * 105 : 82}
          {@const cx = x + (phone ? 115 : 105)}
          {#if phase >= i + 1}
            <g in:fly={{ y: 50, duration: 500 }}>
              <rect x={x} y={y} width={phone ? 230 : 210} height={phone ? 88 : 135} rx="10" fill={item.soft} stroke={item.color} stroke-width="2" />
              <text x={cx} y={y + 24} text-anchor="middle" class="label" fill={item.color}>{t(item.label, item.labelZh)}</text>
              <text x={cx} y={y + (phone ? 52 : 66)} text-anchor="middle" class="value">{item.value}</text>
              <text x={cx} y={y + (phone ? 74 : 105)} text-anchor="middle" class="detail">{t(item.note, item.noteZh)}</text>
            </g>
          {/if}
          {#if !phone && phase >= 4}
            <line x1={cx} y1="223" x2={W / 2} y2="273" stroke="var(--muted)" stroke-width="2" marker-end="url(#llm-arrow)" transition:fade />
          {/if}
        {/each}
        <rect x={phone ? 25 : 180} y={phone ? 415 : 280} width={phone ? 250 : 360} height="75" rx="11" fill="var(--bg)" stroke="var(--fg)" stroke-width="2" />
        <text x={W / 2} y={phone ? 442 : 307} text-anchor="middle" class="label">{t('ONE CONFIGURED SERVICE', '同一个配置的服务')}</text>
        <text x={W / 2} y={phone ? 471 : 339} text-anchor="middle" class="mono">api.example.com</text>
        {#if phase >= 4}
          <g transition:fade>
            {#if phone}<text x={W / 2} y="397" text-anchor="middle" class="cut">↓ {t('ALL GO TO ONE PLACE', '都发往同一个地方')}</text>{/if}
            <text x={W / 2} y={phone ? 520 : 390} text-anchor="middle" class="cut">1 + 1 + 1 = {VOXT_LLM_REQUEST_ITEM_COUNT} · {t('PARTS OF ONE REQUEST', '一次请求的三部分')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed values · the teaching key is masked.', '构造的值 · 教学钥匙已打码。')}</text>
      {:else if step === 1}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('ONE REQUEST · TWO ADDRESS CHOICES', '一个请求 · 两个候选地址')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('host = the computer named in the address', '主机名 = 地址里点名的电脑')}</text>
        <rect x={phone ? 35 : 210} y="70" width={phone ? 230 : 300} height="58" rx="9" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 3 ? 2 : 1} />
        <text x={W / 2} y="94" text-anchor="middle" class="label" fill={phase >= 3 ? 'var(--accent)' : 'var(--fg)'}>{t('THE SAME TEXT + MODEL + KEY', '同样的文字 + 模型 + 钥匙')}</text>
        <text x={W / 2} y="117" text-anchor="middle" class="detail">{phase >= 3 ? t('chosen address → api.example.com', '选定地址 → api.example.com') : t('only the address changes below', '下面只换地址')}</text>
        {#if phase >= 3 && !phone}
          <path d="M 360 128 L 360 143 L 535 143 L 535 150" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#llm-arrow-accent)" />
        {/if}
        {#each [
          { name: 'ADDRESS A', nameZh: '地址 A', host: '127.0.0.1', result: 'THIS MAC', resultZh: '这台 Mac', note: 'text + model + key stay here', noteZh: '文字 + 模型 + 钥匙留在这里' },
          { name: 'ADDRESS B', nameZh: '地址 B', host: 'api.example.com', result: 'ANOTHER COMPUTER', resultZh: '另一台电脑', note: 'text + model + key leave this Mac', noteZh: '文字 + 模型 + 钥匙离开这台 Mac' },
        ] as option, i}
          {@const x = phone ? 25 : 35 + i * 350}
          {@const y = phone ? 155 + i * 200 : 155}
          {@const cx = x + (phone ? 125 : 150)}
          {@const selected = i === 1 && phase >= 3}
          {#if phase >= 1}
            <g in:fly={{ y: 40, duration: 500 }}>
              <rect x={x} y={y} width={phone ? 250 : 300} height={phone ? 160 : 180} rx="10" fill="var(--bg)" stroke={selected ? 'var(--accent)' : 'var(--fg)'} stroke-width={selected ? 2.5 : 1.5} />
              <text x={cx} y={y + 25} text-anchor="middle" class="label">{t(option.name, option.nameZh)}</text>
              <text x={cx} y={y + 56} text-anchor="middle" class="mono">{option.host}</text>
              {#if phase >= 2}
                <text x={cx} y={y + 100} text-anchor="middle" class="value" transition:fade>{t(option.result, option.resultZh)}</text>
                <text x={cx} y={y + 133} text-anchor="middle" class="detail" transition:fade>{t(option.note, option.noteZh)}</text>
              {/if}
              {#if phase >= 3 && selected}
                <text x={cx} y={y + (phone ? 152 : 165)} text-anchor="middle" class="label" fill="var(--accent)" transition:fade>{t('CHOSEN', '选中')}</text>
              {/if}
            </g>
          {/if}
        {/each}
        {#if !phone && phase >= 1}<text x="360" y="250" text-anchor="middle" class="detail" transition:fade>{t('OR', '或')}</text>{/if}
        {#if phase >= 4}
          <text x={W / 2} y={phone ? 560 : 380} text-anchor="middle" class="cut" transition:fade>{VOXT_LLM_ADDRESS_OPTION_COUNT} {t('ADDRESSES', '个候选地址')} · {VOXT_LLM_DESTINATION_COUNT} {t('SELECTED DESTINATION', '个选定的目的地')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Host portions shown · constructed services.', '只画主机名 · 构造的服务。')}</text>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Both assumed reachable.', '假设两个都能连通。')}</text>
      {:else if step === 2}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('ONE SETUP · TWO STORAGE PLACES', '一套配置 · 两个存放处')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('Keychain = the Mac’s password store', '钥匙串 = Mac 的密码存放处')}</text>
        <rect x={phone ? 25 : 45} y={phone ? 75 : 85} width={phone ? 250 : 290} height={phone ? 190 : 220} rx="10" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5" />
        <text x={phone ? 150 : 190} y={phone ? 101 : 112} text-anchor="middle" class="label">{t('SAVED SETUP', '保存的配置')}</text>
        {#if phase >= 1}
          <text x={phone ? 150 : 190} y={phone ? 135 : 148} text-anchor="middle" class="value" in:fly={{ y: -18, duration: 400 }}>demo</text>
          <text x={phone ? 150 : 190} y={phone ? 157 : 171} text-anchor="middle" class="detail" transition:fade>{t('this setup’s name', '这套配置的名字')}</text>
        {/if}
        {#if phase >= 2}
          <text x={phone ? 150 : 190} y={phone ? 188 : 207} text-anchor="middle" class="mono" in:fly={{ y: -18, duration: 400 }}>api.example.com</text>
        {/if}
        {#if phase >= 3}
          <text x={phone ? 150 : 190} y={phone ? 211 : 232} text-anchor="middle" class="mono" in:fly={{ y: -18, duration: 400 }}>demo-model</text>
          <text x={phone ? 150 : 190} y={phone ? 232 : 254} text-anchor="middle" class="detail" transition:fade>{t('address + model name', '地址 + 模型名')}</text>
        {/if}
        {#if phase >= 4}
          <text x={phone ? 150 : 190} y={phone ? 253 : 289} text-anchor="middle" class="label" transition:fade>{t('NO API KEY HERE', '这里没有 API key')}</text>
        {/if}

        <rect x={phone ? 25 : 385} y={phone ? 285 : 85} width={phone ? 250 : 290} height={phone ? 190 : 220} rx="10" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="1.5" />
        <text x={phone ? 150 : 530} y={phone ? 311 : 112} text-anchor="middle" class="label" fill="var(--gen)">{t('KEYCHAIN ITEM', '钥匙串项目')}</text>
        {#if phase >= 5}
          <text x={phone ? 150 : 530} y={phone ? 345 : 148} text-anchor="middle" class="value" in:fly={{ y: -18, duration: 400 }}>llm.demo</text>
          <text x={phone ? 150 : 530} y={phone ? 367 : 171} text-anchor="middle" class="detail" transition:fade>{t('item name · llm = language model', '项目名 · llm = 语言模型')}</text>
          <text x={phone ? 150 : 530} y={phone ? 408 : 216} text-anchor="middle" class="value" fill="var(--gen)" in:fly={{ y: 30, duration: 500 }}>sk-…1234</text>
          <text x={phone ? 150 : 530} y={phone ? 433 : 241} text-anchor="middle" class="detail" transition:fade>{t('full key · masked on this stage', '完整钥匙 · 图上打码')}</text>

          <text x={W / 2} y={phone ? 500 : 340} text-anchor="middle" class="cut" transition:fade>llm. + demo = llm.demo</text>
          <text x={W / 2} y={phone ? 523 : 364} text-anchor="middle" class="cut" transition:fade>asr. + demo = asr.demo</text>
          <text x={W / 2} y={phone ? 546 : 388} text-anchor="middle" class="detail" transition:fade>{t('same id · different kind · separate item', '同一个 ID · 不同种类 · 分开的项目')}</text>
          {#if phone}
            <text x={W / 2} y="574" text-anchor="middle" class="detail" transition:fade>{t('Any program running as you', '以你身份运行的程序都能读它')}</text>
            <text x={W / 2} y="594" text-anchor="middle" class="detail" transition:fade>{t('can read this key without another prompt.', '不会再弹窗询问。')}</text>
          {:else}
            <text x={W / 2} y="412" text-anchor="middle" class="detail" transition:fade>{t('Programs running as you can read this key without another prompt.', '以你身份运行的程序都能读它，不会再弹窗询问。')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed setup · no real key stored.', '构造的配置 · 没有保存真实钥匙。')}</text>
      {:else if step === 3}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('WHICH SETUPS CAN BE USED NOW', '哪些配置现在能用')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('a missing key blocks only services that need one', '只有要求钥匙的服务，缺钥匙才不能用')}</text>
        {#each [
          { id: 'openai', addr: 'api.openai.com', model: 'gpt-4.1-mini', key: 'missing', keyZh: '缺少', missing: 'key', missingZh: 'key', ok: false },
          { id: 'ollama', addr: '127.0.0.1', model: 'qwen3', key: 'optional · none', keyZh: '可选 · 没有', missing: '""', missingZh: '""', ok: true },
          { id: 'deepseek', addr: 'api.deepseek.com', model: 'deepseek-v4-pro', key: 'saved', keyZh: '已保存', missing: '""', missingZh: '""', ok: true },
        ] as setup, i}
          {@const x = phone ? 25 : 25 + i * 230}
          {@const y = phone ? 70 + i * 155 : 80}
          {@const cx = x + (phone ? 125 : 105)}
          {#if phase >= 1}
            <g in:fly={{ y: 30, duration: 450 }}>
              <rect x={x} y={y} width={phone ? 250 : 210} height={phone ? 150 : 200} rx="10" fill="var(--bg)" stroke="var(--line)" stroke-width="1.5" />
              <text x={cx} y={y + 26} text-anchor="middle" class="label">{setup.id}</text>
              {#if phase >= 2}
                <text x={cx} y={y + 60} text-anchor="middle" class="detail">{t('address: ok', '地址：有')}</text>
                <text x={cx} y={y + 87} text-anchor="middle" class="detail">{t('model: ok', '模型名：有')}</text>
                <text x={cx} y={y + 114} text-anchor="middle" class="detail" fill={setup.ok ? 'var(--fg)' : 'var(--eos)'}>{t(`key: ${setup.key}`, `钥匙：${setup.keyZh}`)}</text>
              {/if}
              {#if phase >= 3}
                <text x={cx} y={y + (phone ? 138 : 150)} text-anchor="middle" class="label" fill={setup.ok ? 'var(--fg)' : 'var(--eos)'} transition:fade>Missing() = {setup.missing}</text>
              {/if}
            </g>
          {/if}
        {/each}
        {#if phase >= 4}
          <text x={W / 2} y={phone ? 558 : 316} text-anchor="middle" class="cut" transition:fade>Ready() → ollama → deepseek</text>
          <text x={W / 2} y={phone ? 582 : 340} text-anchor="middle" class="detail" transition:fade>{t('preset order · openai left out', '预设顺序 · openai 不在里面')}</text>
        {/if}
        {#if phase >= 5}
          <text x={W / 2} y={phone ? 606 : 366} text-anchor="middle" class="detail" transition:fade>{VOXT_LLM_SETUP_SAMPLE_COUNT} {t('SAVED', '套保存')} · {VOXT_LLM_READY_SETUP_COUNT} {t('READY', '套 ready')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Real preset IDs · a missing key skips one.', '预设 openai、ollama、deepseek · 缺钥匙时暂时不能用。')}</text>
      {:else if step === 4}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('TEXT + MODEL → REQUEST BODY', '文字 + 模型名 → 请求正文')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('body = the request’s main content', '正文 = 请求的主要内容')}</text>

        <rect data-container="body" x={phone ? 15 : 330} y={phone ? 70 : 85} width={phone ? 270 : 350} height={phone ? 255 : 260} rx="10" fill="var(--bg)" stroke="var(--fg)" stroke-width="2" />
        <text x={phone ? 150 : 505} y={phone ? 94 : 330} text-anchor="middle" class="label">{t('REQUEST BODY', '请求正文')}</text>

        {#if phase >= 1}
          <rect x={phone ? 85 : 35} y={phone ? 340 : 105} width={phone ? 130 : 280} height={phone ? 100 : 86} rx="9" fill="none" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="5 4" />
        {/if}
        {#if phase >= 2}
          <rect x={phone ? 85 : 35} y={phone ? 450 : 225} width={phone ? 130 : 280} height={phone ? 100 : 86} rx="9" fill="none" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="5 4" />
        {/if}

        <g data-move="model" style="transform: translate({phase >= 1 ? (phone ? 0 : 340) : 0}px, {phase >= 1 ? (phone ? -236 : 25) : 0}px); transition: transform {instant ? 0 : 0.6}s ease;">
          <rect x={phone ? 85 : 35} y={phone ? 340 : 105} width={phone ? 130 : 280} height={phone ? 100 : 86} rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--fg)'} stroke-width="1.5" />
          {#if phase >= 1}
            <text x={phone ? 150 : 175} y={phone ? 366 : 131} text-anchor="middle" class="mono" fill="var(--accent)">model</text>
            <text x={phone ? 150 : 175} y={phone ? 407 : 172} text-anchor="middle" class="value">demo-model</text>
          {:else}
            <text x={phone ? 150 : 175} y={phone ? 366 : 131} text-anchor="middle" class="label">{t('MODEL NAME', '模型名')}</text>
            <text x={phone ? 150 : 175} y={phone ? 407 : 172} text-anchor="middle" class="value">demo-model</text>
          {/if}
        </g>

        <g data-move="text" style="transform: translate({phase >= 2 ? (phone ? 0 : 340) : 0}px, {phase >= 2 ? (phone ? -236 : -5) : 0}px); transition: transform {instant ? 0 : 0.6}s ease;">
          <rect x={phone ? 85 : 35} y={phone ? 450 : 225} width={phone ? 130 : 280} height={phone ? 100 : 86} rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
          {#if phase >= 2}
            <text x={phone ? 150 : 175} y={phone ? 476 : 251} text-anchor="middle" class="mono" fill="var(--accent)">messages [ … ]</text>
            <text x={phone ? 150 : 175} y={phone ? 517 : 287} text-anchor="middle" class="value">“Good morning.”</text>
          {:else}
            <text x={phone ? 150 : 175} y={phone ? 476 : 251} text-anchor="middle" class="label" fill="var(--accent)">{t('TEXT', '文字')}</text>
            <text x={phone ? 150 : 175} y={phone ? 517 : 287} text-anchor="middle" class="value">“Good morning.”</text>
          {/if}
        </g>

        {#if phase >= 3}
          <text x={W / 2} y={phone ? 565 : 385} text-anchor="middle" class="label" fill="var(--gen)" transition:fade>{t('API KEY · NOT IN THIS BODY', 'API key · 不在这个正文里')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Constructed, abbreviated body.', '构造的简略正文。')}</text>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Other request settings omitted.', '其他请求设置省略。')}</text>
      {:else if step === 5}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('KEYCHAIN KEY → AUTHORIZATION HEADER', '钥匙串钥匙 → Authorization 请求头')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('header = request information beside the body', '请求头 = 正文旁边的请求信息')}</text>

        <rect data-container="keychain" x={phone ? 25 : 35} y={phone ? 75 : 130} width={phone ? 250 : 220} height={phone ? 140 : 170} rx="10" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="1.5" />
        <text x={phone ? 150 : 145} y={phone ? 101 : 156} text-anchor="middle" class="label" fill="var(--gen)">{phase >= 3 ? t('KEYCHAIN ITEM · STILL SAVED', '钥匙串项目 · 仍然保存着') : t('KEYCHAIN ITEM', '钥匙串项目')}</text>
        <text x={phone ? 150 : 145} y={phone ? 132 : 195} text-anchor="middle" class="value">llm.demo</text>
        {#if phase >= 3}
          <rect x={phone ? 40 : 45} y={phone ? 140 : 210} width={phone ? 220 : 200} height={phone ? 40 : 34} rx="7" fill="none" stroke="var(--gen)" stroke-width="1.2" stroke-dasharray="5 4" />
        {/if}
        <rect data-container="request" x={phone ? 25 : 330} y={phone ? 255 : 85} width={phone ? 250 : 355} height={phone ? 275 : 280} rx="10" fill="var(--bg)" stroke="var(--fg)" stroke-width="2" />
        <text x={phone ? 55 : 507.5} y={phone ? 281 : 112} text-anchor={phone ? 'start' : 'middle'} class="label">{t('ONE REQUEST', '一次请求')}</text>
        <rect data-container="header" x={phone ? 40 : 350} y={phone ? 300 : 135} width={phone ? 220 : 315} height={phone ? 112 : 105} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="1.5" />
        {#if phase >= 1}
          <text x={phone ? 55 : 370} y={phone ? 322 : 150} class="mono" transition:fade>Authorization</text>
        {/if}
        {#if phase >= 2}
          <text x={phone ? 143 : 470} y={phone ? 345 : 172} class="value" fill="var(--gen)" text-anchor="end" transition:fade>Bearer</text>
        {/if}
        {#if phase >= 3}
          {#if phone}
            <text x="150" y="388" text-anchor="middle" class="detail" transition:fade>{t('Bearer = a key label', 'Bearer = 钥匙标签')}</text>
            <text x="150" y="404" text-anchor="middle" class="detail" transition:fade>{t('one space + full key', '一个空格 + 完整钥匙')}</text>
          {:else}
            <text x="507.5" y="234" text-anchor="middle" class="detail" transition:fade>{t('Bearer = a key label · one space · full key', 'Bearer = 钥匙标签 · 一个空格 + 完整钥匙')}</text>
          {/if}
        {/if}
        <rect data-container="body" x={phone ? 40 : 350} y={phone ? 425 : 260} width={phone ? 220 : 315} height="75" rx="8" fill="var(--bg)" stroke="var(--line)" stroke-width="1.5" />
        <text x={phone ? 150 : 507.5} y={phone ? 451 : 287} text-anchor="middle" class="label">{t('REQUEST BODY', '请求正文')}</text>
        <text x={phone ? 150 : 507.5} y={phone ? 478 : 315} text-anchor="middle" class="detail">{t('model + messages · no key', '模型名 + 消息 · 没有钥匙')}</text>

        <g data-move="key" style="transform: translate({phase >= 3 ? (phone ? 66 : 425) : 0}px, {phase >= 3 ? (phone ? 202 : -39) : 0}px); transition: transform {instant ? 0 : 0.7}s ease;">
          <text x={phone ? 150 : 145} y={phone ? 166 : 235} text-anchor="middle" class="value" fill="var(--gen)">sk-…1234</text>
        </g>

        {#if phase >= 4}
          <text x={W / 2} y={phone ? 565 : 400} text-anchor="middle" class="label" fill="var(--gen)" transition:fade>{t('KEY IN HEADER · NOT IN BODY', '钥匙在请求头 · 不在正文')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Constructed request · key masked here.', '构造的请求 · 钥匙在图上打码。')}</text>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('The real request uses the complete key.', '真实请求使用完整钥匙。')}</text>
      {:else if step === 6}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t(phone ? 'HTTP OR HTTPS · ON THE PATH' : 'HTTP OR HTTPS · WHAT THE PATH SEES', phone ? 'HTTP 还是 HTTPS · 路上' : 'HTTP 还是 HTTPS · 路上能看见什么')}</text>
        <text x={W / 2} y={phone ? 45 : 50} text-anchor="middle" class="subtitle">{t('the text and key leave this Mac for another computer', '文字和钥匙离开这台 Mac，去另一台电脑')}</text>

        <rect x={phone ? 15 : 190} y={phone ? 54 : 68} width={phone ? 310 : 340} height={phone ? 64 : 82} rx="10" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5" />
        <text x={W / 2} y={phone ? 73 : 90} text-anchor="middle" class="label">{t('THE SAME REQUEST', '同一个请求')}</text>
        <text x={W / 2} y={phone ? 93 : 116} text-anchor="middle" class="mono">Authorization: Bearer <tspan fill="var(--gen)">sk-…1234</tspan></text>
        <text x={W / 2} y={phone ? 112 : 142} text-anchor="middle" class="mono" fill="var(--accent)">body: “Good morning.”</text>

        {#if phase >= 1}
          <g transition:fade>
            <rect x={phone ? 6 : 25} y={phone ? 124 : 172} width={phone ? 164 : 325} height={phone ? 144 : 205} rx="10" fill="var(--bg)" stroke="var(--eos)" stroke-width="1.5" />
            <text x={phone ? 88 : 187.5} y={phone ? 142 : 196} text-anchor="middle" class="label" fill="var(--eos)">{t('http:// · NOT ENCRYPTED', 'http:// · 没有加密')}</text>
            <text x={phone ? 88 : 187.5} y={phone ? 159 : 218} text-anchor="middle" class="mono">{phone ? 'api.example.com' : 'http://api.example.com/v1'}</text>
            <rect x={phone ? 170 : 370} y={phone ? 124 : 172} width={phone ? 164 : 325} height={phone ? 144 : 205} rx="10" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5" />
            <text x={phone ? 252 : 532.5} y={phone ? 142 : 196} text-anchor="middle" class="label">{t('https:// · ENCRYPTED', 'https:// · 已加密')}</text>
            <text x={phone ? 252 : 532.5} y={phone ? 159 : 218} text-anchor="middle" class="mono">{phone ? 'api.example.com' : 'https://api.example.com/v1'}</text>
          </g>
        {/if}

        {#if phase >= 2}
          <g transition:fade>
            <text x={phone ? 88 : 187.5} y={phone ? 178 : 250} text-anchor="middle" class="label" fill="var(--eos)">{t('ON THE PATH', '在路上')}</text>
            <text x={phone ? 88 : 187.5} y={phone ? 194 : 276} text-anchor="middle" class="detail">{t('network path can read:', '路上能读到：')}</text>
            <text x={phone ? 88 : 187.5} y={phone ? 211 : 302} text-anchor="middle" class="mono">header: Bearer <tspan fill="var(--gen)">sk-…1234</tspan></text>
          </g>
        {/if}
        {#if phase >= 3}
          <text x={phone ? 88 : 187.5} y={phone ? 227 : 330} text-anchor="middle" class="mono" fill="var(--accent)" transition:fade>body: “Good morning.”</text>
        {/if}
        {#if phase >= 5}
          <text x={phone ? 88 : 187.5} y={phone ? 248 : 360} text-anchor="middle" class="detail" transition:fade>{t('service gets it', '服务照样收到')}</text>
        {/if}

        {#if phase >= 4}
          <g transition:fade>
            <text x={phone ? 252 : 532.5} y={phone ? 178 : 250} text-anchor="middle" class="label">{t('ON THE PATH', '在路上')}</text>
            <text x={phone ? 252 : 532.5} y={phone ? 194 : 276} text-anchor="middle" class="detail">{t('network path sees:', '路上看到：')}</text>
            <text x={phone ? 252 : 532.5} y={phone ? 211 : 302} text-anchor="middle" class="mono">8f 3a 9c 71 …</text>
            <text x={phone ? 252 : 532.5} y={phone ? 227 : 330} text-anchor="middle" class="detail">{t('encrypted · not readable', '加密 · 读不懂')}</text>
          </g>
        {/if}
        {#if phase >= 5}
          <text x={phone ? 252 : 532.5} y={phone ? 248 : 360} text-anchor="middle" class="detail" transition:fade>{t('service gets it', '服务照样收到')}</text>
          <text x={W / 2} y={phone ? 284 : 400} text-anchor="middle" class="label" transition:fade>{t(`readable on the path: http:// ${VOXT_LLM_HTTP_READABLE_PART_COUNT} · https:// ${VOXT_LLM_HTTPS_READABLE_PART_COUNT}`, `路上能读到：http:// ${VOXT_LLM_HTTP_READABLE_PART_COUNT} · https:// ${VOXT_LLM_HTTPS_READABLE_PART_COUNT}`)}</text>
          <text x={W / 2} y={phone ? 302 : 424} text-anchor="middle" class="cut" transition:fade>{t('EXTERNAL SERVICE: USE https://', '外部服务：用 https://')}</text>
        {/if}
        {#if phone}
          <text x={W / 2} y={H - 25} text-anchor="middle" class="footnote">{t('HTTP is allowed for API-key services.', 'API-key 服务允许 HTTP。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Use it only on a network you trust.', '只用在信任的网络里。')}</text>
        {:else}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('HTTP is allowed for API-key services; use it only on a network you trust.', 'API-key 服务允许 HTTP；只用在信任的网络里。')}</text>
        {/if}
      {:else if step === 7}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('AN ERROR MESSAGE · KEY BECOMES [key]', '错误信息 · 钥匙变成 [key]')}</text>
        <text x={W / 2} y={phone ? 45 : 50} text-anchor="middle" class="subtitle">{t('400 = the server will not take this request', '400 = 服务器不接受这次请求')}</text>

        <rect x={phone ? 15 : 20} y={phone ? 52 : 75} width={phone ? 310 : 330} height={phone ? 100 : 170} rx="10" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5" />
        <text x={phone ? 170 : 185} y={phone ? 68 : 100} text-anchor="middle" class="label">{t('SERVER · 400 RESPONSE', '服务器 · 400 回复')}</text>
        <text x={phone ? 28 : 40} y={phone ? 85 : 128} class="mono">HTTP 400</text>
        <text x={phone ? 28 : 40} y={phone ? 101 : 152} class="mono">{'{"error": {'}</text>
        <text x={phone ? 28 : 40} y={phone ? 116 : 176} class="mono">{'  "message": "bad header:'}</text>
        <text x={phone ? 28 : 40} y={phone ? 131 : 200} class="mono">{'  Authorization: Bearer'}</text>
        <text x={phone ? 46 : 58} y={phone ? 146 : 224} class="mono" fill="var(--gen)">{'sk-…1234" }}'}</text>

        {#if phase >= 1}
          {#if phone}
            <line x1="170" y1="158" x2="170" y2="170" stroke="var(--muted)" stroke-width="2" marker-end="url(#llm-arrow)" transition:fade />
          {:else}
            <line x1="352" y1="160" x2="382" y2="160" stroke="var(--muted)" stroke-width="2" marker-end="url(#llm-arrow)" transition:fade />
          {/if}
          <text x={W / 2} y={phone ? 184 : 270} text-anchor="middle" class="detail" transition:fade>{t(`key replaced before the ${VOXT_LLM_ERROR_CLIP_BYTES}-byte clip`, `截到 ${VOXT_LLM_ERROR_CLIP_BYTES} 字节前先换掉钥匙`)}</text>
        {/if}

        {#if phase >= 2}
          <g transition:fade>
            <rect x={phone ? 15 : 385} y={phone ? 190 : 75} width={phone ? 310 : 315} height={phone ? 92 : 170} rx="10" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5" />
            <text x={phone ? 170 : 542.5} y={phone ? 207 : 100} text-anchor="middle" class="label">{t('ERROR RETURNED TO SESSION', '交回 session 的错误')}</text>
            <text x={phone ? 28 : 405} y={phone ? 223 : 128} class="mono">code: llm.bad_request</text>
            <text x={phone ? 28 : 405} y={phone ? 239 : 152} class="mono">{'detail: "bad header:'}</text>
            <text x={phone ? 28 : 405} y={phone ? 255 : 176} class="mono">{'  Authorization: Bearer'}</text>
            <text x={phone ? 28 : 405} y={phone ? 271 : 200} class="mono" fill="var(--gen)">{'  [key]"'}</text>
          </g>
        {/if}

        {#if phase >= 3}
          <text x={W / 2} y={phone ? 301 : 305} text-anchor="middle" class="cut" transition:fade>{t('session history keeps this error · no key', 'session 历史记下这个错误 · 没有钥匙')}</text>
        {/if}
        {#if phase >= 4}
          <text x={W / 2} y={phone ? 320 : 335} text-anchor="middle" class="detail" transition:fade>{t('also non-JSON error bodies and bad stream events', '非 JSON 错误回复和坏掉的流事件也一样')}</text>
        {/if}

        <text x={W / 2} y={phone ? H - 24 : H - 28} text-anchor="middle" class="footnote">{t('Constructed 400 reply · key masked here.', '构造的 400 回复 · 钥匙在图上打码。')}</text>
        <text x={W / 2} y={phone ? H - 8 : H - 12} text-anchor="middle" class="footnote">{t('scrub() also checks returned error params.', 'scrub() 还会检查返回的错误参数。')}</text>
      {:else if step === 8}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('A REJECTED FIELD · DROP AND RESEND', '被拒的字段 · 去掉再发')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('400 = the server will not take this request', '400 = 服务器不接受这次请求')}</text>

        <rect x={phone ? 25 : 25} y={phone ? 95 : 95} width={phone ? 250 : 300} height={phone ? 210 : 210} rx="10" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.8" />
        <text x={phone ? 150 : 175} y={phone ? 121 : 121} text-anchor="middle" class="label">{t('REQUEST BODY', '请求正文')}</text>
        <text x={phone ? 45 : 45} y={phone ? 155 : 152} class="mono" fill="var(--fg)">model</text>
        <text x={phone ? 45 : 45} y={phone ? 183 : 182} class="mono" fill="var(--fg)">messages</text>
        <text x={phone ? 45 : 45} y={phone ? 211 : 212} class="mono" fill={phase >= 3 ? 'var(--muted)' : 'var(--fg)'} text-decoration={phase >= 3 ? 'line-through' : 'none'}>stream_options</text>
        <text x={phone ? 45 : 45} y={phone ? 239 : 242} class="mono" fill="var(--fg)">temperature</text>
        {#if phase >= 3}
          <text x={phone ? 230 : 245} y={phone ? 211 : 212} text-anchor="end" class="detail" fill="var(--eos)" transition:fade>{t('DROPPED', '去掉')}</text>
        {/if}

        <rect x={phone ? 25 : 400} y={phone ? 330 : 120} width={phone ? 250 : 140} height={phone ? 90 : 100} rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--fg)' : 'var(--line)'} stroke-width="1.5" />
        <text x={phone ? 150 : 470} y={phone ? 356 : 148} text-anchor="middle" class="label">{t('SERVER', '服务器')}</text>
        {#if phase >= 2 && phase < 4}
          <text x={phone ? 150 : 470} y={phone ? 392 : 188} text-anchor="middle" class="value" fill="var(--eos)" transition:fade>400</text>
        {/if}
        {#if phase >= 4}
          <text x={phone ? 150 : 470} y={phone ? 392 : 188} text-anchor="middle" class="value" transition:fade>200</text>
        {/if}

        {#if phase >= 2}
          <g transition:fade>
            {#if phone}
              <line x1="120" y1="305" x2="120" y2="328" stroke="var(--muted)" stroke-width="2" marker-end="url(#llm-arrow)" />
              {#if phase >= 4}<line x1="185" y1="305" x2="185" y2="328" stroke="var(--muted)" stroke-width="2" marker-end="url(#llm-arrow)" />{/if}
            {:else}
              <line x1="325" y1="190" x2="397" y2="165" stroke="var(--muted)" stroke-width="2" marker-end="url(#llm-arrow)" />
              {#if phase >= 4}<line x1="325" y1="255" x2="397" y2="210" stroke="var(--muted)" stroke-width="2" marker-end="url(#llm-arrow)" />{/if}
            {/if}
          </g>
        {/if}

        {#if phase >= 2}
          <text x={W / 2} y={phone ? 452 : 300} text-anchor="middle" class="detail" transition:fade>{t('The 400 names the field it rejects.', '400 会点名它拒绝的字段。')}</text>
        {/if}
        {#if phase >= 4}
          <text x={W / 2} y={phone ? 500 : 356} text-anchor="middle" class="cut" transition:fade>{t('Up to', '最多')} {VOXT_LLM_RELAX_FIELD_LIMIT} {t('relax rounds', '轮放宽')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed exchange · a retry happens before the reply.', '构造的往返 · 重发发生在收到回复之前。')}</text>
      {:else if step === 9}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('THE REPLY ARRIVES AS A STREAM', '回复以事件流到达')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('How do the three tasks build their requests?', '三种任务怎样组成各自的请求？')}</text>

        <text x={phone ? 20 : 30} y={phone ? 84 : 84} class="label">{t('EVENTS FROM THE SERVICE', '来自服务的事件')}</text>
        {#each [
          { body: '"Hello"', phase: 1, text: true },
          { body: '" there"', phase: 2, text: true },
          { body: '"."', phase: 3, text: true },
          { body: '[DONE]', phase: 4, text: false },
        ] as event, i}
          {@const ey = (phone ? 100 : 100) + i * (phone ? 40 : 38)}
          {#if phase >= event.phase}
            <g in:fly={{ x: -20, duration: 350 }}>
              <rect x={phone ? 20 : 30} y={ey} width={phone ? 260 : 320} height={phone ? 32 : 30} rx="6" fill={event.text ? 'var(--accent-soft)' : 'var(--bg)'} stroke={event.text ? 'var(--accent)' : 'var(--fg)'} stroke-width="1.3" />
              <text x={phone ? 32 : 42} y={ey + (phone ? 21 : 20)} class="mono" fill={event.text ? 'var(--accent)' : 'var(--fg)'}>{event.body}</text>
            </g>
          {/if}
        {/each}

        <rect x={phone ? 20 : 390} y={phone ? 300 : 100} width={phone ? 260 : 305} height={phone ? 90 : 120} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
        <text x={phone ? 150 : 542.5} y={phone ? 326 : 126} text-anchor="middle" class="label" fill="var(--accent)">{t('TEXT SO FAR', '目前的文字')}</text>
        {#if phase >= 1 && phase < 2}
          <text x={phone ? 150 : 542.5} y={phone ? 372 : 172} text-anchor="middle" class="value" fill="var(--accent)" transition:fade>Hello</text>
        {/if}
        {#if phase >= 2 && phase < 3}
          <text x={phone ? 150 : 542.5} y={phone ? 372 : 172} text-anchor="middle" class="value" fill="var(--accent)" transition:fade>Hello there</text>
        {/if}
        {#if phase >= 3}
          <text x={phone ? 150 : 542.5} y={phone ? 372 : 172} text-anchor="middle" class="value" fill="var(--accent)" transition:fade>Hello there.</text>
        {/if}

        {#if phase >= 4}
          <text x={phone ? W / 2 : 542.5} y={phone ? 424 : 246} text-anchor="middle" class="label" transition:fade>{t('COMPLETE · [DONE] or finish reason', 'COMPLETE · [DONE] 或结束原因')}</text>
        {/if}
        {#if phase >= 5}
          <text x={phone ? 150 : 190} y={phone ? 452 : 272} text-anchor="middle" class="label" fill="var(--muted)" transition:fade>{t('IF IT ENDS EARLY · separate case', '如果提前结束 · 单独一种情况')}</text>
          <g transition:fade>
            <rect x={phone ? 20 : 30} y={phone ? 468 : 288} width={phone ? 260 : 320} height={phone ? 32 : 30} rx="6" fill="var(--eos-soft)" stroke="var(--eos)" stroke-width="1.5" stroke-dasharray="5 4" />
            <text x={phone ? 32 : 42} y={phone ? 489 : 308} class="mono" fill="var(--eos)">{t('no [DONE], no finish reason', '没有 [DONE]，没有结束原因')}</text>
          </g>
          <text x={W / 2} y={phone ? 526 : 344} text-anchor="middle" class="label" fill="var(--eos)" transition:fade>{t('FAILED · CodeNetwork', 'FAILED · CodeNetwork')}</text>
          <text x={W / 2} y={phone ? 554 : 370} text-anchor="middle" class="detail" transition:fade>{t('text already sent → not retried', '已经发过文字 → 不重试')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Abbreviated SSE · key: choices[].delta.content.', '简写的 SSE · 每条文字行是 choices[0].delta.content。')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; }
  .detail { font-size: 11px; fill: var(--fg); }
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .value { font-size: 17px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .footnote { font-size: 10.5px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .mono, .footnote { font-size: 11px; }
    .value { font-size: 15px; }
  }
</style>
