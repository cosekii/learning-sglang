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
  const T = N.CONSTRAINT_DECODING;
  const parserEvents = [
    { phase: 1, record: 'A', char: '(' },
    { phase: 2, record: 'A', char: '(' },
    { phase: 3, record: 'A', char: ')' },
    { phase: 4, record: 'A', char: ')' },
    { phase: 5, record: 'B', char: '(' },
    { phase: 6, record: 'B', char: ')' },
  ] as const;
  function parserState(record: 'A' | 'B', phase: number) {
    let prefix = '', u = 0, last = 'start';
    const history = ['empty'];
    for (const event of parserEvents.filter((item) => item.record === record && item.phase <= phase)) {
      prefix += event.char;
      u += event.char === '(' ? 1 : -1;
      last = `+ ${event.char}`;
      history.push(prefix);
    }
    return { prefix: prefix || 'empty', u, last, history };
  }
  const parserLastText = (last: string) => last === 'start' ? t('start', '开始') : t(last, `收下 ${last.slice(2)}`);
  const parserPathText = (history: string[]) => history.map((item) => item === 'empty' ? t('empty', '空') : item).join(' → ');
  const parserCheckA = parserState('A', 4), parserCheckB = parserState('B', 6);
  if (parserCheckA.prefix !== '(())' || parserCheckA.u !== 0 || parserCheckB.prefix !== '()' || parserCheckB.u !== 0) {
    throw new Error('Parent-state teaching records drifted');
  }
  const steps = [{
    caption: 'Two of three model answers break the JSON parser. The program needs a fixed structure.',
    captionZh: '3 个模型回答有 2 个过不了 JSON parser。程序需要固定结构。',
    title: 'Two answers a program cannot read', titleZh: '程序读不了的两个回答',
    mobileTitle: '2 answers the parser rejects', mobileTitleZh: 'parser 拒绝的 2 个回答',
    foot: 'Constructed outputs · not a model failure-rate measurement.', footZh: '构造输出 · 不是模型失败率实测。',
    mobileFoot: 'Constructed outputs · not a measured rate.', mobileFootZh: '构造输出 · 不是实测比率。',
    phaseCount: 5, desktopH: 660, phoneH: 820,
  }, {
    caption: 'A mask sets invalid logits to −∞ before sampling. This constructed sampler picks true; naive checking touches 128,000 tokens per step.',
    captionZh: 'mask 在采样前把不合法 logit 设为 −∞。构造 sampler 选中 true；朴素检查每步碰 128,000 个 token。',
    title: 'Mask first, then sample', titleZh: '先遮住，再采样',
    mobileTitle: 'Mask first · then sample', mobileTitleZh: '先遮住 · 再采样',
    foot: 'Six toy entries · constructed sampling result · 128,000-token source example · no runtime measured.', footZh: '6 个教学词表项 · 构造采样结果 · 128,000 来自来源例 · 未测运行时间。',
    mobileFoot: 'Toy entries · constructed sample · no runtime measured.', mobileFootZh: '教学项 · 构造采样 · 未测运行时间。',
    phaseCount: 6, desktopH: 740, phoneH: 250,
  }, {
    caption: 'Three optimizations attack different costs: cache local decisions, retain parent state, overlap independent work.',
    captionZh: '三种优化各管一笔成本：缓存、父状态、重叠。',
    title: 'A map of three optimizations', titleZh: '三种优化地图',
    mobileTitle: '3 optimizations · one map', mobileTitleZh: '三种优化 · 一张地图',
    foot: 'Cache and parent state split checks; overlap changes scheduling.', footZh: '缓存与父状态分开处理检查；overlap 改变调度。',
    mobileFoot: 'Different costs · different mechanisms.', mobileFootZh: '成本不同 · 机制不同。',
    phaseCount: 5, desktopH: 580, phoneH: 850,
  }, {
    caption: 'The cache stores accepted and rejected token decisions. Only uncertain tokens need runtime matching.',
    captionZh: '缓存保存合法与不合法的 token 判断。只有不确定的 token 需要运行时匹配。',
    title: '1 of 3 · Reuse local token decisions', titleZh: '1 of 3 · 复用局部 token 判断',
    mobileTitle: '1 of 3 · cached decisions', mobileTitleZh: '1 of 3 · 缓存判断',
    foot: 'Eager cache example · dynamic compilation next · no speed claim.', footZh: '预先构建缓存的示例 · 下一步讲动态编译 · 不声称提速。',
    mobileFoot: 'Eager cache · dynamic compile next.', mobileFootZh: '预先缓存 · 下一步讲动态编译。',
    phaseCount: 5, desktopH: 620, phoneH: 930,
  }, {
    caption: 'Default lookup errors on a miss. A later lookup hits after one shared build.',
    captionZh: '默认查询缺失会报错。共享构建一次后，再次查询命中缓存。',
    title: '1 of 3 · Build a missing mask once', titleZh: '1 of 3 · 缺失的 mask 只建一次',
    mobileTitle: '1 of 3 · build once', mobileTitleZh: '1 of 3 · 只建一次',
    foot: 'Optional XGrammar path · default false · cache hit supplies a mask, not a token.', footZh: 'XGrammar 可选路径 · 默认 false · 命中只提供 mask，不选 token。',
    mobileFoot: 'Default false · cache hit supplies a mask, not a token.', mobileFootZh: '默认 false · 命中只提供 mask，不选 token。',
    phaseCount: 8, desktopH: 600, phoneH: 250,
  }, {
    caption: 'Each character updates one parser record. An unmatched opener lets the record accept ).',
    captionZh: '每次只收一个字符，同一条记录里的 u 跟着变。还有未配对左括号时，才接受右括号。',
    title: '2 of 3 · Parent state decides )', titleZh: '2 of 3 · 父状态决定 )',
    mobileTitle: '2 of 3 · parent state', mobileTitleZh: '2 of 3 · 父状态',
    foot: 'Current Earley matcher · old persistent stack is not presented as current.', footZh: '当前 Earley matcher · 旧 persistent stack 不当作当前机制。',
    mobileFoot: 'Current Earley matcher · history noted.', mobileFootZh: '当前 Earley matcher · 另记历史边界。',
    phaseCount: 7, desktopH: 600, phoneH: 265,
  }, {
    caption: 'The next mask uses retained parser state, not current logits. CPU work can overlap GPU forward.',
    captionZh: '下一份 mask 用保留的解析状态，不用当前 logit。CPU 工作可与 GPU forward 重叠。',
    title: '3 of 3 · Overlap independent work', titleZh: '3 of 3 · 重叠独立工作',
    mobileTitle: '3 of 3 · overlap work', mobileTitleZh: '3 of 3 · 重叠工作',
    foot: 'XGrammar integration pattern · constructed ms · not an SGLang timing claim.', footZh: 'XGrammar 集成模式 · 构造毫秒 · 不声称 SGLang 实测时序。',
    mobileFoot: 'Integration pattern · constructed ms.', mobileFootZh: '集成模式 · 构造毫秒。',
    phaseCount: 7, desktopH: 730, phoneH: 303,
  }, {
    caption: 'When mask generation exceeds GPU forward, the excess stays visible. Overlap cannot remove that dependency.',
    captionZh: 'mask 比 GPU forward 慢时，多出的时间仍会露出。overlap 不能删掉这段等待。',
    title: 'Overlap cannot hide the excess', titleZh: 'overlap 藏不住多出的时间',
    mobileTitle: 'The excess stays visible', mobileTitleZh: '多出的时间仍会露出',
    foot: 'Constructed M = 12 > G = 8 · no benchmark or production claim.', footZh: '构造 M = 12 > G = 8 · 不作性能或生产建议。',
    mobileFoot: 'Constructed M > G · no benchmark.', mobileFootZh: '构造 M > G · 不是实测。',
    phaseCount: 8, desktopH: 730, phoneH: 303,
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
  const parserA = $derived(parserState('A', phase));
  const parserB = $derived(parserState('B', phase));
  const W = $derived(phone ? (step >= 6 ? 340 : 300) : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const timeX = $derived(phone ? 65 : 170);
  const timeScale = $derived(phone ? 14 : 30);
  const boundaryScale = $derived(phone ? 10 : 22);
  const operationState = (clock: number, start: number, duration: number) =>
    clock < start ? 'waiting' : clock < start + duration ? 'running' : 'done';
  const operationStateText = (clock: number, start: number, duration: number) => {
    const state = operationState(clock, start, duration);
    return t(state, state === 'waiting' ? '等待' : state === 'running' ? '运行中' : '完成');
  };
  const operationWidth = (clock: number, start: number, duration: number, scale: number) =>
    Math.max(0, Math.min(duration, clock - start)) * scale;
  const overlapClock = $derived(step === 6 ? [0, 0, 1, 5, 8, 9, 10][phase] : step === 7 ? [0, 0, 1, 8, 10, 12, 13, 14][phase] : 0);
  const overlapReady = $derived(step === 6 ? Math.max(T.gpuMs, T.maskMs) : Math.max(T.gpuMs, T.longMaskMs));
  const overlapScale = $derived(step === 6 ? timeScale : boundaryScale);
  const overlapPlayX = $derived(timeX + overlapClock * overlapScale);
  const exposedClock = $derived(Math.max(T.gpuMs, Math.min(T.longMaskMs, overlapClock)));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? (step >= 6 ? 284 : 214) : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y={phone && step === 5 ? 24 : 30} class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 30} y={phone ? 54 : 58} class="label">{phone ? t('JSON = named fields · parser = reader', 'JSON = 命名字段 · parser = 读取程序') : t('JSON = text with named fields · parser = the program reading it', 'JSON = 带命名字段的文本 · parser = 读取它的程序')}</text>
        {#each [
          { text: '{"ok":true}', note: 'target structure', noteZh: '目标结构', at: 1, ok: true },
          { text: '{"ok":tru}', note: 'tru is not JSON', noteZh: 'tru 不是 JSON', at: 2, ok: false },
          { text: '{"ok":true} sure!', note: 'extra prose after JSON', noteZh: 'JSON 后多了普通文字', at: 3, ok: false },
        ] as item, i}
          {@const y = phone ? 120 + i * 170 : 110 + i * 140}
          <rect data-output-card={i} x={phone ? 20 : 60} {y} width={phone ? 260 : 600} height={phone ? 130 : 110} rx="11" fill={phase >= item.at ? item.ok ? 'var(--accent-soft)' : 'var(--bg)' : 'var(--panel)'} stroke={phase >= item.at ? item.ok ? 'var(--accent)' : 'var(--eos)' : 'var(--line)'} />
          <text x={phone ? 36 : 82} y={y + 40} class="code">{item.text}</text>
          <text x={phone ? 36 : 82} y={y + 70} class="tiny">{t(item.note, item.noteZh)}</text>
          <text data-output-status={i} x={phone ? 36 : 82} y={y + (phone ? 106 : 94)} class="small strong">{phase >= item.at ? item.ok ? t('PARSER · accept', 'parser · 接受') : t('PARSER · reject', 'parser · 拒绝') : t('waiting for parser', '等待 parser 检查')}</text>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 652 : 548} text-anchor="middle" class="result">{t(`${T.invalidExamples} of ${T.totalExamples} outputs fail the parser`, `3 个输出有 ${T.invalidExamples} 个被 parser 拒绝`)}</text>
          <text x={W / 2} y={phone ? 704 : 598} text-anchor="middle" class="small strong">{t('Next: how can decoding reject an invalid token first?', '下一步：怎样在解码时先拒绝不合法 token？')}</text>
        </g>
      {/if}
      {#if step === 1}
        {#if phone}
          <text x="18" y="48" class="label">{t('prefix {"ok": · 6 vocabulary choices', '前缀 {"ok": · 6 个 vocabulary 选项')}</text>
          <text x="18" y="64" class="tiny">{t('logit = score · sample = pick one', 'logit = 分数 · sample = 选一个')}</text>
        {:else}
          <text x="30" y="58" class="label">{t('6 toy entries from a 128,000-token vocabulary · prefix {"ok":', '128,000-token 词表中的 6 个教学项 · 前缀 {"ok":')}</text>
          <text x="30" y="82" class="tiny">{t('vocabulary = all token choices · logit = token score · sample = pick one', 'vocabulary = 全部 token 选项 · logit = token 分数 · sample = 选一个')}</text>
        {/if}
        <text x={phone ? 30 : 60} y={phone ? 80 : 100} class="tiny strong">token</text>
        <text x={phone ? 120 : 280} y={phone ? 80 : 100} class="tiny strong">logit</text>
        <text x={phone ? 180 : 430} y={phone ? 80 : 100} class="tiny strong">{phone ? t('after', '后') : t('masked', 'mask 后')}</text>
        <text x={phone ? 252 : 640} y={phone ? 80 : 100} text-anchor="end" class="tiny strong">{phone ? t('prob', '概率') : t('probability', '概率')}</text>
        {#each [
          { token: 'true', before: '0', after: '0', prob: '0.5', valid: true },
          { token: 'false', before: '0', after: '0', prob: '0.5', valid: true },
          { token: 'tru', before: '4', after: '−∞', prob: '0', valid: false },
          { token: 'Paris', before: '3', after: '−∞', prob: '0', valid: false },
          { token: '}', before: '2', after: '−∞', prob: '0', valid: false },
          { token: '"', before: '1', after: '−∞', prob: '0', valid: false },
        ] as item, i}
          {@const y = phone ? 88 + i * 18 : 122 + i * 62}
          <rect data-vocab-row={item.token} x={phone ? 20 : 40} {y} width={phone ? 260 : 640} height={phone ? 14 : 48} rx="5" fill={item.valid ? 'var(--accent-soft)' : phase >= 1 ? 'var(--bg)' : 'var(--panel)'} stroke={item.valid ? 'var(--accent)' : phase >= 1 ? 'var(--eos)' : 'var(--line)'} />
          <text x={phone ? 30 : 60} y={y + (phone ? 11 : 30)} class="mono">{item.token}</text>
          <text x={phone ? 120 : 280} y={y + (phone ? 11 : 30)} class="mono">{item.before}</text>
          <text data-masked-logit={item.token} x={phone ? 180 : 430} y={y + (phone ? 11 : 30)} class="mono">{phase >= 1 ? item.after : '?'}</text>
          <text data-token-probability={item.token} x={phone ? 252 : 640} y={y + (phone ? 11 : 30)} text-anchor="end" class="mono">{phase >= 2 ? item.prob : '?'}</text>
        {/each}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text data-sample-outcome x={W / 2} y={phone ? 206 : 510} text-anchor="middle" class={phone ? 'small strong' : 'result'}>{t('SAMPLER PICKS true · constructed', 'sampler 选中 true · 构造结果')}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          {#if phone}
            <text x={W / 2} y="222" text-anchor="middle" class="tiny">{t(`${T.vocabSize.toLocaleString('en-US')}/token × ${T.generatedTokens} tokens = ${T.naiveChecks.toLocaleString('en-US')} checks`, `${T.vocabSize.toLocaleString('en-US')}/token × ${T.generatedTokens} token = ${T.naiveChecks.toLocaleString('en-US')} 次检查`)}</text>
          {:else}
            <rect x="60" y="540" width="600" height="110" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x={W / 2} y="574" text-anchor="middle" class="small strong">{t('NAIVE FULL-VOCABULARY CHECKS', '朴素全词表检查')}</text>
            <text x={W / 2} y="620" text-anchor="middle" class="result">{T.vocabSize.toLocaleString('en-US')} × {T.generatedTokens} = {T.naiveChecks.toLocaleString('en-US')}</text>
            <text x={W / 2} y="650" text-anchor="middle" class="tiny">{t('checks per token × generated tokens', '每 token 检查数 × 生成 token 数')}</text>
          {/if}
        </g>
        {#if !phone}
          <g opacity={phase >= 5 ? 1 : 0} class="reveal">
            <text x={W / 2} y="700" text-anchor="middle" class="small strong">{t('Next: which checks can be avoided?', '下一步：哪些检查可以不做？')}</text>
          </g>
        {/if}
      {/if}
      {#if step === 2}
        <text x={phone ? 18 : 30} y={phone ? 52 : 58} class="label">{phone ? t('Complementary mechanisms', '互补机制') : t('Different mechanisms, not interchangeable backends', '互补机制，不是可互换的 backend')}</text>
        {#each [
          { name: 'CACHE', nameZh: '缓存', line1: 'decide local tokens early', line1Zh: '提前判断局部 token', line2: 'compile → reuse', line2Zh: '编译 → 复用' },
          { name: 'PARENT STATE', nameZh: '父状态', line1: 'keep the parsing history', line1Zh: '保留解析历史', line2: 'context → matcher', line2Zh: '上下文 → matcher' },
          { name: 'OVERLAP', nameZh: '重叠', line1: 'run independent work together', line1Zh: '独立工作一起跑', line2: 'CPU mask ∥ GPU forward', line2Zh: 'CPU mask ∥ GPU forward' },
        ] as item, i}
          {@const x = phone ? 20 : 30 + i * 230}
          {@const y = phone ? 100 + i * 210 : 120}
          <g opacity={phase >= i + 1 ? 1 : 0} class="reveal">
            <rect data-optimization-card={i} {x} {y} width={phone ? 260 : 210} height={phone ? 180 : 300} rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x={x + 16} y={y + 38} class="small strong">{i + 1} of 3 · {t(item.name, item.nameZh)}</text>
            <text x={x + 16} y={y + (phone ? 76 : 90)} class="tiny">{t(item.line1, item.line1Zh)}</text>
            <text x={x + 16} y={y + (phone ? 116 : 150)} class="tiny">{t(item.line2, item.line2Zh)}</text>
            <text x={x + 16} y={y + (phone ? 150 : 220)} class="small">{i === 0 ? t('less repeated checking', '少做重复检查') : i === 1 ? t('validity needs history', '合法性需要历史') : t('less exposed waiting', '少等独立工作')}</text>
          </g>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 756 : 482} text-anchor="middle" class="small strong">{t('Cache and parent state split token checks.', '缓存与父状态分开处理 token 检查。')}</text>
          <text x={W / 2} y={phone ? 786 : 514} text-anchor="middle" class="small strong">{t('Overlap changes when independent work runs.', 'overlap 改变独立工作的执行时间。')}</text>
          <text x={W / 2} y={phone ? 824 : 552} text-anchor="middle" class="tiny">{t('Next: 1 of 3 · reuse local token decisions', '下一步：1 of 3 · 复用局部 token 判断')}</text>
        </g>
      {/if}
      {#if step === 3}
        <text x={phone ? 18 : 30} y={phone ? 50 : 58} class="label">{t('NEW TOY RULE · ParserState = bool_value', '新教学规则 · ParserState = bool_value')}</text>
        {#if phone}
          <text x="18" y="74" class="tiny">{t('Cache whole-token decisions', '不需要父历史时')}</text>
          <text x="18" y="94" class="tiny">{t('when parent history is unnecessary.', '缓存完整 token 的判断。')}</text>
        {:else}
          <text x="30" y="84" class="tiny">{t('Cache whole-token decisions when parent history is unnecessary.', '不需要父历史时，缓存完整 token 的判断。')}</text>
        {/if}
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 30} y={phone ? 130 : 140} width={phone ? 260 : 200} height={phone ? 160 : 280} rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 34 : 46} y={phone ? 160 : 172} class="small strong">{t('ACCEPTED · cache', '合法 · 缓存')}</text>
          <text x={phone ? 34 : 46} y={phone ? 200 : 222} class="code">true</text>
          <text x={phone ? 34 : 46} y={phone ? 240 : 272} class="code">false</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 260} y={phone ? 320 : 140} width={phone ? 260 : 200} height={phone ? 200 : 280} rx="11" fill="var(--bg)" stroke="var(--eos)" />
          <text x={phone ? 34 : 276} y={phone ? 350 : 172} class="small strong">{t('REJECTED · cache', '不合法 · 缓存')}</text>
          <text x={phone ? 34 : 276} y={phone ? 388 : 222} class="code">tru</text>
          <text x={phone ? 34 : 276} y={phone ? 426 : 272} class="code">Paris</text>
          <text x={phone ? 34 : 276} y={phone ? 464 : 322} class="code">{'}'}</text>
          <text x={phone ? 34 : 276} y={phone ? 502 : 372} class="code">{')'}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 490} y={phone ? 550 : 140} width={phone ? 260 : 200} height={phone ? 130 : 280} rx="11" fill="var(--panel)" stroke="var(--muted)" stroke-dasharray="5 3" />
          <text x={phone ? 34 : 506} y={phone ? 580 : 172} class="small strong">{t('UNCERTAIN', '不确定')}</text>
          <text x={phone ? 34 : 506} y={phone ? 618 : 222} class="code">true{'}'}</text>
          <text x={phone ? 34 : 506} y={phone ? 656 : 322} class="tiny">{t('→ runtime matcher', '→ 运行时 matcher')}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 724 : 492} text-anchor="middle" class="result">{t(`${T.cachedDecisions} cached + ${T.cacheUncertain} uncertain = ${T.cacheVocabulary}`, `${T.cachedDecisions} 缓存 + ${T.cacheUncertain} 不确定 = ${T.cacheVocabulary}`)}</text>
          <text x={W / 2} y={phone ? 760 : 526} text-anchor="middle" class="tiny">{t(`${T.cacheAccepted} accepted + ${T.cacheRejected} rejected + ${T.cacheUncertain} uncertain`, `${T.cacheAccepted} 合法 + ${T.cacheRejected} 不合法 + ${T.cacheUncertain} 不确定`)}</text>
          <text x={W / 2} y={phone ? 830 : 578} text-anchor="middle" class="small strong">{phone ? t('Next: two matchers, one empty cache.', '下一步：两个 matcher，一个空缓存。') : t('Next: what happens when two matchers miss the same empty cache?', '下一步：两个 matcher 遇到同一个空缓存会怎样？')}</text>
        </g>
      {/if}
      {#if step === 4}
        {#if phone}
          <text x="18" y="50" class="label">enable_dynamic_compilation = {phase === 0 ? 'false' : 'true'}</text>
          <text x="18" y="64" class="tiny">{phase === 0 ? t('red = default lookup error', '红色 = 默认查询报错') : t('orange = building · blue = stored', '橙色 = 构建中 · 蓝色 = 已保存')}</text>
        {:else}
          <text x="30" y="58" class="label">{phase === 0 ? t('enable_dynamic_compilation = false · XGrammar default', 'enable_dynamic_compilation = false · 默认配置') : t('enable_dynamic_compilation = true · build on first use', 'enable_dynamic_compilation = true · 首次使用时构建')}</text>
          <text x="30" y="84" class="tiny">{phase === 0 ? t('Same ParserState = bool_value · red = default lookup error', '同一 ParserState = bool_value · 红色 = 默认查询报错') : t('Same ParserState = bool_value · orange = building · blue = stored', '同一 ParserState = bool_value · 橙色 = 构建中 · 蓝色 = 已保存')}</text>
        {/if}
        {#if phone}
          <rect data-dynamic-cache x="20" y="70" width="260" height="36" rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : phase >= 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : phase >= 1 ? 'var(--gen)' : 'var(--eos)'} />
          <text data-cache-state x="30" y="85" class="small strong">{phase === 0 ? t('DEFAULT · no entry', '默认 · 没有条目') : phase < 3 ? t('PENDING · build 1', 'PENDING · 第 1 次构建') : `STORED · ${T.cacheAccepted} accepted + ${T.cacheRejected} rejected`}</text>
          <text data-cache-detail x="30" y="100" class="tiny">{phase === 0 ? t('lookup error · 0 builds', '查询报错 · 0 次构建') : phase < 3 ? t('one pending record · shared', '一条 pending 记录 · 共享') : `${T.cacheUncertain} uncertain · ${T.cacheVocabulary} entries · 1 build`}</text>
        {:else}
          <rect data-dynamic-cache x="170" y="116" width="380" height="104" rx="11" fill={phase >= 3 ? 'var(--accent-soft)' : phase >= 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : phase >= 1 ? 'var(--gen)' : 'var(--eos)'} />
          <text x="190" y="146" class="small strong">{phase === 0 ? t('DEFAULT · cache miss', '默认 · 缓存未命中') : phase < 3 ? t('PENDING · one build', 'PENDING · 一次构建') : t('STORED · adaptive mask', 'STORED · 自适应 mask')}</text>
          <text data-cache-state x="190" y="176" class="tiny">{phase === 0 ? t('bool_value · no entry', 'bool_value · 没有条目') : phase < 3 ? t('bool_value · build 1 in progress', 'bool_value · 第 1 次构建中') : `${T.cacheAccepted} accepted + ${T.cacheRejected} rejected`}</text>
          <text data-cache-detail x="190" y="200" class="tiny">{phase === 0 ? t('lookup error · 0 builds', '查询报错 · 0 次构建') : phase < 3 ? t('one pending record others can share', '其他调用方可共享一条 pending 记录') : `${T.cacheUncertain} uncertain · ${T.cacheVocabulary} entries · 1 build`}</text>
        {/if}

        <rect x={phone ? 20 : 60} y={phone ? 114 : 250} width={phone ? 260 : 600} height={phone ? 36 : 104} rx={phone ? 8 : 11} fill={phase >= 4 ? 'var(--accent-soft)' : phase >= 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : phase >= 1 ? 'var(--gen)' : 'var(--eos)'} />
        <text x={phone ? 30 : 82} y={phone ? 129 : 280} class="small strong">matcher A · bool_value</text>
        <text data-matcher-a x={phone ? 30 : 82} y={phone ? 145 : 306} class="small strong">{phase === 0 ? t('MISS → ERROR · default false', 'MISS → ERROR · 默认 false') : phase < 4 ? phone ? t('MISS → BUILD · no entry', 'MISS → BUILD · 空') : t('MISS → BUILD · caller A constructs', 'MISS → BUILD · 调用方 A 构建') : phase < 6 ? phone ? t('REUSE stored mask · no rebuild', 'REUSE 已存 mask · 不再构建') : t('REUSE · stored mask received', 'REUSE · 收到已存 mask') : t('CALL 2 · LOOKUP → HIT', '第 2 次查询 → 命中')}</text>
        {#if !phone}<text x="82" y="330" class="tiny">{phase === 0 ? t('default false · lookup needs an existing entry', '默认 false · 查询要求已有条目') : phase < 4 ? t('MISS = no entry · BUILD = make it', 'MISS = 空 · BUILD = 构建') : phase < 6 ? t('same stored mask · no rebuild', '同一份已存 mask · 不再构建') : t('second lookup · existing entry · reuse its mask', '再次查询 · 找到已有条目 · 复用 mask')}</text>{/if}

        <rect x={phone ? 20 : 60} y={phone ? 158 : 380} width={phone ? 260 : 600} height={phone ? 36 : 104} rx={phone ? 8 : 11} fill={phase >= 5 ? 'var(--accent-soft)' : phase === 0 ? 'var(--bg)' : 'var(--panel)'} stroke={phase >= 5 ? 'var(--accent)' : phase === 0 ? 'var(--eos)' : 'var(--line)'} />
        <text x={phone ? 30 : 82} y={phone ? 173 : 410} class="small strong">matcher B · bool_value</text>
        <text data-matcher-b x={phone ? 30 : 82} y={phone ? 189 : 436} class="small strong">{phase === 0 ? t('MISS → ERROR · default false', 'MISS → ERROR · 默认 false') : phase < 2 ? t('needs the same mask', '需要同一份 mask') : phase < 5 ? phone ? t('PENDING → WAIT · build 1 only', 'PENDING → WAIT · 只建第 1 次') : t('PENDING → WAIT · no duplicate', 'PENDING → WAIT · 不重复构建') : phase < 6 ? t('WAKE → REUSE · same mask', 'WAKE → REUSE · 同一份 mask') : t('CALL 2 · LOOKUP → HIT', '第 2 次查询 → 命中')}</text>
        {#if !phone}<text x="82" y="460" class="tiny">{phase === 0 ? t('default false · lookup needs an existing entry', '默认 false · 查询要求已有条目') : phase < 2 ? t('waiting to look up', '等待查询') : phase < 5 ? t('WAIT = share build 1 · no build 2', 'WAIT = 等第 1 次 · 不建第 2 次') : phase < 6 ? t('same stored mask · no rebuild', '同一份已存 mask · 不再构建') : t('second lookup · existing entry · reuse its mask', '再次查询 · 找到已有条目 · 复用 mask')}</text>{/if}

        <g opacity={phase >= 7 ? 1 : 0} class="reveal">
          <text data-build-summary x={W / 2} y={phone ? 206 : 526} text-anchor="middle" class={phone ? 'tiny strong' : 'result'}>{phone ? t('0 builds on error · 1 build, 2 HITs', '默认报错 0 次 · 启用 1 次构建，2 次命中') : t('default: error, 0 builds · enabled: 1 build, 2 HITs', '默认：报错，0 次构建 · 启用：1 次构建，2 次命中')}</text>
          <text x={W / 2} y={phone ? 222 : 566} text-anchor="middle" class="small strong">{t('Next: uncertain entries need parent state.', '下一步：不确定项需要父状态。')}</text>
        </g>
      {/if}
      {#if step === 5}
        <text x={phone ? 18 : 30} y={phone ? 42 : 58} class="label">{t('Rule: every ( must pair with a later )', '规则：每个 ( 都要与后面的 ) 配对')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 82} class="tiny">{t('prefix = accepted characters', 'prefix = 已接受的字符')}</text>
        <text x={phone ? 18 : 30} y={phone ? 72 : 106} class="tiny">{t('u = unmatched openers waiting for )', 'u = 仍在等待 ) 配对的左括号数')}</text>
        <rect data-colour-swatch="accept" x={phone ? 10 : 30} y={phone ? 82 : 120} width="8" height="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 22 : 44} y={phone ? 90 : 128} class="tiny">{t('accept next )', '接受下一个 )')}</text>
        <rect data-colour-swatch="reject" x={phone ? 155 : 220} y={phone ? 82 : 120} width="8" height="8" fill="var(--bg)" stroke="var(--eos)" />
        <text x={phone ? 167 : 234} y={phone ? 90 : 128} class="tiny">{t('reject next )', '拒绝下一个 )')}</text>
        {#each [
          { id: 'A', name: t('RECORD A · nested', '记录 A · 嵌套'), short: t('A · nested', 'A · 嵌套'), state: parserA, x: phone ? 10 : 30 },
          { id: 'B', name: t('RECORD B · independent', '记录 B · 独立'), short: t('B · new record', 'B · 新记录'), state: parserB, x: phone ? 155 : 380 },
        ] as record}
          {@const y = phone ? 96 : 150}
          <g data-parser-record={record.id} data-prefix={record.state.prefix} data-u={record.state.u}
            data-next-decision={record.state.u > 0 ? 'accept' : 'reject'} data-last-char={record.state.last}
            data-history={record.state.history.join(' → ')}>
            <rect x={record.x} {y} width={phone ? 135 : 310} height={phone ? 116 : 290} rx="9"
              fill={record.state.u > 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={record.state.u > 0 ? 'var(--accent)' : 'var(--eos)'} />
            <text x={record.x + 14} y={y + (phone ? 16 : 30)} class="small strong">{phone ? record.short : record.name}</text>
            {#if !phone}<text x={record.x + 14} y={y + 60} class="tiny">{t('last', '最近字符')}: {parserLastText(record.state.last)}</text>{/if}
            <text x={record.x + 14} y={y + (phone ? 40 : 105)} class="code">{record.state.prefix === 'empty' ? t('empty', '空') : record.state.prefix}</text>
            {#if phone}<text x={record.x + 121} y={y + 40} text-anchor="end" class="tiny">{parserLastText(record.state.last)}</text>{/if}
            <text x={record.x + 14} y={y + (phone ? 60 : 150)} class="result">u = {record.state.u}</text>
            <text x={record.x + 14} y={y + (phone ? 78 : 195)} class="small strong">next ) → {record.state.u > 0 ? t('accept', '接受') : t('reject', '拒绝')}</text>
            {#if !phone}<text x={record.x + 18} y={y + 225} class="tiny strong">{t('accepted path', '接受路径')}</text>{/if}
            <text x={record.x + 14} y={y + (phone ? 92 : 253)} class="tiny">{parserPathText(phone ? record.state.history.slice(0, 3) : record.state.history)}</text>
            {#if phone && record.state.history.length > 3}
              <text x={record.x + 14} y={y + 106} class="tiny">→ {parserPathText(record.state.history.slice(3))}</text>
            {/if}
          </g>
        {/each}
        <text x={W / 2} y={phone ? 224 : 490} text-anchor="middle" class="small strong">{t('accept ( → u + 1 · accept ) → u − 1', '接受 ( → u + 1 · 接受 ) → u − 1')}</text>
        <g opacity={phase >= 6 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 240 : 540} text-anchor="middle" class="small strong">{phone ? t('Next: CPU mask ∥ GPU forward?', '下一步：CPU mask ∥ GPU forward？') : t('Next: can CPU mask work overlap GPU forward?', '下一步：CPU mask 能与 GPU forward 重叠吗？')}</text>
        </g>
      {/if}
      {#if step === 6}
        {#if phone}
          <text x="18" y="46" class="tiny">G = GPU forward · 8 ms · M = CPU mask · 5 ms</text>
          <text x="18" y="64" class="tiny">A = apply · 1 ms · S = sample + accept · 1 ms</text>
        {:else}
          <text x="30" y="56" class="tiny">G = GPU forward · 8 ms · M = CPU mask · 5 ms</text>
          <text x="30" y="80" class="tiny">A = apply · 1 ms · S = sample + accept · 1 ms</text>
        {/if}
        <text x={phone ? 320 : 660} y={phone ? 82 : 80} text-anchor="end" class="tiny">{timeScale} px/ms</text>
        {#if !phone}<text x="30" y="104" class="tiny">{t('accepted token → retained parser state → next mask', 'token 接受 → 保留的解析状态 → 下一份 mask')}</text>{/if}
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 30} y={phone ? 94 : 122} class="small strong">{phone ? t(`SERIAL · 8+5+1+1 = ${T.serialMs} ms`, `串行 · 8+5+1+1 = ${T.serialMs} ms`) : t('SERIAL', '串行')}</text>
          <rect data-serial="G" x={timeX} y={phone ? 104 : 140} width={T.gpuMs * timeScale} height={phone ? 20 : 48} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={timeX + 6} y={phone ? 118 : 170} class="tiny">G</text>
          <rect data-serial="M" x={timeX + T.gpuMs * timeScale} y={phone ? 104 : 140} width={T.maskMs * timeScale} height={phone ? 20 : 48} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={timeX + T.gpuMs * timeScale + 6} y={phone ? 118 : 170} class="tiny">M</text>
          <rect data-serial="A" x={timeX + (T.gpuMs + T.maskMs) * timeScale} y={phone ? 104 : 140} width={T.applyMs * timeScale} height={phone ? 20 : 48} rx="3" fill="var(--panel)" stroke="var(--muted)" />
          <text x={timeX + (T.gpuMs + T.maskMs) * timeScale + 4} y={phone ? 118 : 170} class="tiny">A</text>
          <rect data-serial="S" x={timeX + (T.gpuMs + T.maskMs + T.applyMs) * timeScale} y={phone ? 104 : 140} width={T.sampleMs * timeScale} height={phone ? 20 : 48} rx="3" fill="var(--bg)" stroke="var(--fg)" />
          <text x={timeX + (T.gpuMs + T.maskMs + T.applyMs) * timeScale + 4} y={phone ? 118 : 170} class="tiny">S</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 30} y={phone ? 140 : 262} class="small strong">{phone ? t(`OVERLAP · max(8,5)+1+1 = ${T.overlapMs} ms`, `重叠 · max(8,5)+1+1 = ${T.overlapMs} ms`) : t('OVERLAP', '重叠')}</text>
          <text x={phone ? 320 : 660} y={phone ? 140 : 262} text-anchor="end" class="tiny">t = {overlapClock} ms</text>
          <line x1={timeX} y1={phone ? 154 : 286} x2={timeX + T.overlapMs * timeScale} y2={phone ? 154 : 286} stroke="var(--line)" />
          <line data-playhead data-clock-ms={overlapClock} x1={overlapPlayX} y1={phone ? 144 : 276} x2={overlapPlayX} y2={phone ? 164 : 296} stroke="var(--eos)" stroke-width="3" />
          <text x={phone ? 18 : 30} y={phone ? 182 : 362} class="tiny">GPU</text>
          <rect data-overlap-track="G" x={timeX} y={phone ? 164 : 320} width={T.gpuMs * timeScale} height={phone ? 20 : 48} rx="5" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="3 3" />
          <rect data-overlap="G" data-state={operationState(overlapClock, 0, T.gpuMs)} x={timeX} y={phone ? 164 : 320} width={operationWidth(overlapClock, 0, T.gpuMs, timeScale)} height={phone ? 20 : 48} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={timeX + 6} y={phone ? 178 : 350} class="tiny">G</text>
          <text data-overlap-status="G" x={phone ? 320 : timeX} y={phone ? 182 : 386} text-anchor={phone ? 'end' : 'start'} class="tiny">G {operationStateText(overlapClock, 0, T.gpuMs)} · 0–{T.gpuMs} ms</text>
          <text x={phone ? 18 : 30} y={phone ? 212 : 442} class="tiny">CPU</text>
          <rect data-overlap-track="M" x={timeX} y={phone ? 194 : 400} width={T.maskMs * timeScale} height={phone ? 20 : 48} rx="5" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="3 3" />
          <rect data-overlap="M" data-state={operationState(overlapClock, 0, T.maskMs)} x={timeX} y={phone ? 194 : 400} width={operationWidth(overlapClock, 0, T.maskMs, timeScale)} height={phone ? 20 : 48} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={timeX + 6} y={phone ? 208 : 430} class="tiny">M</text>
          <text data-overlap-status="M" x={phone ? 320 : timeX} y={phone ? 212 : 466} text-anchor={phone ? 'end' : 'start'} class="tiny">M {operationStateText(overlapClock, 0, T.maskMs)} · 0–{T.maskMs} ms</text>
          <rect data-overlap-track="A" x={timeX + overlapReady * timeScale} y={phone ? 224 : 480} width={T.applyMs * timeScale} height={phone ? 20 : 48} rx="3" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="3 3" />
          <rect data-overlap="A" data-state={operationState(overlapClock, overlapReady, T.applyMs)} x={timeX + overlapReady * timeScale} y={phone ? 224 : 480} width={operationWidth(overlapClock, overlapReady, T.applyMs, timeScale)} height={phone ? 20 : 48} rx="3" fill="var(--panel)" stroke="var(--muted)" />
          <text x={timeX + overlapReady * timeScale + 4} y={phone ? 238 : 510} class="tiny">A</text>
          <rect data-overlap-track="S" x={timeX + (overlapReady + T.applyMs) * timeScale} y={phone ? 224 : 480} width={T.sampleMs * timeScale} height={phone ? 20 : 48} rx="3" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="3 3" />
          <rect data-overlap="S" data-state={operationState(overlapClock, overlapReady + T.applyMs, T.sampleMs)} x={timeX + (overlapReady + T.applyMs) * timeScale} y={phone ? 224 : 480} width={operationWidth(overlapClock, overlapReady + T.applyMs, T.sampleMs, timeScale)} height={phone ? 20 : 48} rx="3" fill="var(--bg)" stroke="var(--fg)" />
          <text x={timeX + (overlapReady + T.applyMs) * timeScale + 4} y={phone ? 238 : 510} class="tiny">S</text>
          <text data-overlap-status="A" x={W / 2} y={phone ? 258 : 552} text-anchor="middle" class="tiny">{overlapClock < overlapReady ? t(overlapClock < T.maskMs ? 'A waiting · mask + logits not ready' : 'A waiting · logits not ready', overlapClock < T.maskMs ? 'A 等待 · mask 和 logit 未就绪' : 'A 等待 · logit 未就绪') : overlapClock < overlapReady + T.applyMs ? t(`both ready ${overlapReady} ms → A running ${overlapReady}–${overlapReady + T.applyMs} ms`, `两者 ${overlapReady} ms 就绪 → A 运行 ${overlapReady}–${overlapReady + T.applyMs} ms`) : t(`both ready ${overlapReady} ms → A done ${overlapReady}–${overlapReady + T.applyMs} ms`, `两者 ${overlapReady} ms 就绪 → A 完成 ${overlapReady}–${overlapReady + T.applyMs} ms`)}</text>
          <text data-overlap-status="S" x={W / 2} y={phone ? 278 : 576} text-anchor="middle" class="tiny">{overlapClock < overlapReady + T.applyMs ? t('S waiting · apply not done', 'S 等待 · apply 未完成') : overlapClock < T.overlapMs ? t(`A done ${overlapReady + T.applyMs} ms → S running ${overlapReady + T.applyMs}–${T.overlapMs} ms`, `A 于 ${overlapReady + T.applyMs} ms 完成 → S 运行 ${overlapReady + T.applyMs}–${T.overlapMs} ms`) : t(`A done ${overlapReady + T.applyMs} ms → S done ${overlapReady + T.applyMs}–${T.overlapMs} ms`, `A 于 ${overlapReady + T.applyMs} ms 完成 → S 完成 ${overlapReady + T.applyMs}–${T.overlapMs} ms`)}</text>
        </g>
        <g data-results="step-7" opacity={phase >= cur.phaseCount - 1 ? 1 : 0} class="reveal">
          {#if !phone}
            <text x={W / 2} y="620" text-anchor="middle" class="result">{t('serial', '串行')} = 8 + 5 + 1 + 1 = {T.serialMs} ms</text>
            <text x={W / 2} y="656" text-anchor="middle" class="result">{t('overlap', '重叠')} = max(8, 5) + 1 + 1 = {T.overlapMs} ms</text>
            <text x={W / 2} y="700" text-anchor="middle" class="small strong">{t('Next: what if mask generation takes longer than GPU forward?', '下一步：mask 生成比 GPU forward 更慢会怎样？')}</text>
          {/if}
        </g>
      {/if}
      {#if step === 7}
        {#if phone}
          <text x="18" y="46" class="tiny">G = GPU forward · 8 ms · M = CPU mask · 12 ms</text>
          <text x="18" y="64" class="tiny">A = apply · 1 ms · S = sample + accept · 1 ms</text>
        {:else}
          <text x="30" y="56" class="tiny">G = GPU forward · 8 ms · M = CPU mask · 12 ms</text>
          <text x="30" y="80" class="tiny">A = apply · 1 ms · S = sample + accept · 1 ms</text>
        {/if}
        <text x={phone ? 320 : 660} y={phone ? 82 : 80} text-anchor="end" class="tiny">{boundaryScale} px/ms</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 30} y={phone ? 94 : 122} class="small strong">{phone ? t(`SERIAL · 8+12+1+1 = ${T.longSerialMs} ms`, `串行 · 8+12+1+1 = ${T.longSerialMs} ms`) : t('SERIAL', '串行')}</text>
          <rect data-long-serial="G" x={timeX} y={phone ? 104 : 140} width={T.gpuMs * boundaryScale} height={phone ? 20 : 48} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={timeX + 6} y={phone ? 118 : 170} class="tiny">G</text>
          <rect data-long-serial="M" x={timeX + T.gpuMs * boundaryScale} y={phone ? 104 : 140} width={T.longMaskMs * boundaryScale} height={phone ? 20 : 48} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={timeX + T.gpuMs * boundaryScale + 6} y={phone ? 118 : 170} class="tiny">M</text>
          <rect data-long-serial="A" x={timeX + (T.gpuMs + T.longMaskMs) * boundaryScale} y={phone ? 104 : 140} width={T.applyMs * boundaryScale} height={phone ? 20 : 48} rx="3" fill="var(--panel)" stroke="var(--muted)" />
          <text x={timeX + (T.gpuMs + T.longMaskMs) * boundaryScale + 3} y={phone ? 118 : 170} class="tiny">A</text>
          <rect data-long-serial="S" x={timeX + (T.gpuMs + T.longMaskMs + T.applyMs) * boundaryScale} y={phone ? 104 : 140} width={T.sampleMs * boundaryScale} height={phone ? 20 : 48} rx="3" fill="var(--bg)" stroke="var(--fg)" />
          <text x={timeX + (T.gpuMs + T.longMaskMs + T.applyMs) * boundaryScale + 3} y={phone ? 118 : 170} class="tiny">S</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 30} y={phone ? 140 : 262} class="small strong">{phone ? t(`OVERLAP · max(8,12)+1+1 = ${T.longOverlapMs} ms`, `重叠 · max(8,12)+1+1 = ${T.longOverlapMs} ms`) : t('OVERLAP', '重叠')}</text>
          <text x={phone ? 320 : 660} y={phone ? 140 : 262} text-anchor="end" class="tiny">t = {overlapClock} ms</text>
          <line x1={timeX} y1={phone ? 154 : 286} x2={timeX + T.longOverlapMs * boundaryScale} y2={phone ? 154 : 286} stroke="var(--line)" />
          <line data-playhead data-clock-ms={overlapClock} x1={overlapPlayX} y1={phone ? 144 : 276} x2={overlapPlayX} y2={phone ? 164 : 296} stroke="var(--eos)" stroke-width="3" />
          <text x={phone ? 18 : 30} y={phone ? 182 : 362} class="tiny">GPU</text>
          <rect data-long-overlap-track="G" x={timeX} y={phone ? 164 : 320} width={T.gpuMs * boundaryScale} height={phone ? 20 : 48} rx="5" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="3 3" />
          <rect data-long-overlap="G" data-state={operationState(overlapClock, 0, T.gpuMs)} x={timeX} y={phone ? 164 : 320} width={operationWidth(overlapClock, 0, T.gpuMs, boundaryScale)} height={phone ? 20 : 48} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={timeX + 6} y={phone ? 178 : 350} class="tiny">G</text>
          <text data-long-overlap-status="G" x={phone ? 320 : timeX} y={phone ? 182 : 386} text-anchor={phone ? 'end' : 'start'} class="tiny">G {operationStateText(overlapClock, 0, T.gpuMs)} · 0–{T.gpuMs} ms</text>
          <text x={phone ? 18 : 30} y={phone ? 212 : 442} class="tiny">CPU</text>
          <rect data-long-overlap-track="M" x={timeX} y={phone ? 194 : 400} width={T.longMaskMs * boundaryScale} height={phone ? 20 : 48} rx="5" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="3 3" />
          <rect data-long-overlap="M" data-state={operationState(overlapClock, 0, T.longMaskMs)} x={timeX} y={phone ? 194 : 400} width={operationWidth(overlapClock, 0, T.longMaskMs, boundaryScale)} height={phone ? 20 : 48} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={timeX + 6} y={phone ? 208 : 430} class="tiny">M</text>
          <rect data-exposed-mask x={timeX + T.gpuMs * boundaryScale} y={phone ? 194 : 400} width={operationWidth(overlapClock, T.gpuMs, T.exposedMaskMs, boundaryScale)} height={phone ? 20 : 48} rx="3" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="4 3" />
          {#if overlapClock >= T.gpuMs}
            <text x={timeX + T.gpuMs * boundaryScale + (phone ? 3 : 0)} y={phone ? 208 : 388} class="tiny">{phone ? `+${exposedClock - T.gpuMs} ms` : t(`exposed = ${exposedClock} − 8 = ${exposedClock - T.gpuMs} ms`, `露出 = ${exposedClock} − 8 = ${exposedClock - T.gpuMs} ms`)}</text>
          {/if}
          <text data-long-overlap-status="M" x={phone ? 320 : timeX} y={phone ? 212 : 466} text-anchor={phone ? 'end' : 'start'} class="tiny">M {operationStateText(overlapClock, 0, T.longMaskMs)} · 0–{T.longMaskMs} ms</text>
          <rect data-long-overlap-track="A" x={timeX + overlapReady * boundaryScale} y={phone ? 224 : 480} width={T.applyMs * boundaryScale} height={phone ? 20 : 48} rx="3" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="3 3" />
          <rect data-long-overlap="A" data-state={operationState(overlapClock, overlapReady, T.applyMs)} x={timeX + overlapReady * boundaryScale} y={phone ? 224 : 480} width={operationWidth(overlapClock, overlapReady, T.applyMs, boundaryScale)} height={phone ? 20 : 48} rx="3" fill="var(--panel)" stroke="var(--muted)" />
          <text x={timeX + overlapReady * boundaryScale + 3} y={phone ? 238 : 510} class="tiny">A</text>
          <rect data-long-overlap-track="S" x={timeX + (overlapReady + T.applyMs) * boundaryScale} y={phone ? 224 : 480} width={T.sampleMs * boundaryScale} height={phone ? 20 : 48} rx="3" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="3 3" />
          <rect data-long-overlap="S" data-state={operationState(overlapClock, overlapReady + T.applyMs, T.sampleMs)} x={timeX + (overlapReady + T.applyMs) * boundaryScale} y={phone ? 224 : 480} width={operationWidth(overlapClock, overlapReady + T.applyMs, T.sampleMs, boundaryScale)} height={phone ? 20 : 48} rx="3" fill="var(--bg)" stroke="var(--fg)" />
          <text x={timeX + (overlapReady + T.applyMs) * boundaryScale + 3} y={phone ? 238 : 510} class="tiny">S</text>
          <text data-long-overlap-status="A" x={W / 2} y={phone ? 256 : 552} text-anchor="middle" class="tiny">{overlapClock < overlapReady ? t('A waiting · mask not ready', 'A 等待 · mask 未就绪') : overlapClock < overlapReady + T.applyMs ? t(`mask ready ${overlapReady} ms → A running ${overlapReady}–${overlapReady + T.applyMs} ms`, `mask 于 ${overlapReady} ms 就绪 → A 运行 ${overlapReady}–${overlapReady + T.applyMs} ms`) : phone ? t(`A waited 8–12: mask not ready → ran ${overlapReady}–${overlapReady + T.applyMs}`, `A 等待 8–12：mask 未就绪 → 运行 ${overlapReady}–${overlapReady + T.applyMs}`) : t(`A waited 8–12 ms: mask not ready → A done ${overlapReady}–${overlapReady + T.applyMs} ms`, `A 等待 8–12 ms：mask 未就绪 → 完成 ${overlapReady}–${overlapReady + T.applyMs} ms`)}</text>
          <text data-long-overlap-status="S" x={W / 2} y={phone ? 276 : 576} text-anchor="middle" class="tiny">{overlapClock < overlapReady + T.applyMs ? t('S waiting · apply not done', 'S 等待 · apply 未完成') : overlapClock < T.longOverlapMs ? t(`A done ${overlapReady + T.applyMs} ms → S running ${overlapReady + T.applyMs}–${T.longOverlapMs} ms`, `A 于 ${overlapReady + T.applyMs} ms 完成 → S 运行 ${overlapReady + T.applyMs}–${T.longOverlapMs} ms`) : t(`A done ${overlapReady + T.applyMs} ms → S done ${overlapReady + T.applyMs}–${T.longOverlapMs} ms`, `A 于 ${overlapReady + T.applyMs} ms 完成 → S 完成 ${overlapReady + T.applyMs}–${T.longOverlapMs} ms`)}</text>
        </g>
        <g data-results="step-8" opacity={phase >= cur.phaseCount - 1 ? 1 : 0} class="reveal">
          {#if phone}
            <text x={W / 2} y="296" text-anchor="middle" class="tiny">{t(`exposed = ${exposedClock} − 8 = ${exposedClock - T.gpuMs} ms`, `露出 = ${exposedClock} − 8 = ${exposedClock - T.gpuMs} ms`)}</text>
          {:else}
            <text x={W / 2} y="620" text-anchor="middle" class="result">{t('serial', '串行')} = 8 + 12 + 1 + 1 = {T.longSerialMs} ms</text>
            <text x={W / 2} y="656" text-anchor="middle" class="result">{t('overlap', '重叠')} = max(8, 12) + 1 + 1 = {T.longOverlapMs} ms</text>
            <text x={W / 2} y="682" text-anchor="middle" class="result">{t('exposed', '露出')} = 12 − 8 = {T.exposedMaskMs} ms</text>
            <text x={W / 2} y="700" text-anchor="middle" class="small strong">{t('Apply still waits for the mask endpoint.', 'apply 仍要等待 mask 终点。')}</text>
          {/if}
        </g>
      {/if}
      {#if !(phone && step === 7)}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>{/if}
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
  .code { font-family: var(--mono); font-size: 18px; font-weight: 650; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 16px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) {
    .footnote { font-size: 13px; }
    figure[data-animation-step="0"] .tiny, figure[data-animation-step="4"] .tiny { font-size: 13px; }
    figure[data-animation-step="3"] :is(.tiny, .label), figure[data-animation-step="5"] :is(.tiny, .label, .small, .footnote) { font-size: 14px; }
    figure[data-animation-step="1"] :is(.mono, .tiny, .label, .small, .footnote),
    figure[data-animation-step="6"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="7"] :is(.tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .code { font-size: 16px; }
    .result { font-size: 13px; }
    figure:is([data-animation-step="6"], [data-animation-step="7"]) :is(.tiny, .small, .footnote) { font-size: 12.1px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
