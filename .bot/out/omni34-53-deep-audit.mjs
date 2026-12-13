import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4964/learning-sglang';
const OUT = new URL('./omni34-53-deep/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], entries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const targets = [
  { chapter: 4, slug: '04-readiness-contracts', step: 4, total: 10 },
  { chapter: 5, slug: '05-data-lifetime', step: 3, total: 7 },
];

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

const stageExpression = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  const shown = (el) => {
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const caption = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption.scrollHeight - caption.clientHeight,
    visibleText: texts.map((item) => item.text).join(' | '),
    minFont: Math.min(...texts.map((item) => item.size)),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

function requiredStage(chapter) {
  return chapter === 4
    ? ['feedback', '[1, 2] + [20, 20] = [21, 22]', '[1, 2] + [7, 8] = [8, 10]']
    : ['pending[A]', 'DataRef(A)', 'DataReady', 'watch_pending', 'job.ready', 'send_payload()'];
}

function requiredDeep(chapter, lang) {
  if (chapter === 5) return { present: ['sglang_omni/relay/base.py:91-153'], absent: ['sglang_omni/comm/relay/base.py'] };
  return {
    present: lang === 'zh'
      ? ['版本桥：', '5bcecc9f', 'is_batch_ready_to_run', '6d8ed2dc', 'update_running_batch', '未就绪行', '本教程仓库 commit', '无法从这份教程快照确定']
      : ['Version bridge:', '5bcecc9f', 'is_batch_ready_to_run', '6d8ed2dc', 'update_running_batch', 'unready row', 'tutorial-repository commit', 'cannot be pinned from the tutorial snapshot'],
    absent: ['329-339', 'Version bridge with Book 1', '与第 1 本的版本桥'],
  };
}

async function audit(target, lang, width, height, entry) {
  const scope = `omni${target.chapter}-s${target.step}-${lang}-${width}-${entry}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    const chapterUrl = `${BASE}/omni/ch/${target.slug}/`;
    const startStep = entry === 'previous' ? target.step - 1 : target.step;
    const url = `${chapterUrl}?step=${startStep}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${target.step - 1}'`);
    }
    const early = await page.evaluate(stageExpression);
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) {
      writeFileSync(`${OUT}${scope}-early.png`, await page.screenshot());
    }
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    const final = await page.evaluate(stageExpression);
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) {
      writeFileSync(`${OUT}${scope}-final.png`, await page.screenshot());
    }
    const counterText = `${String(target.step).padStart(2, '0')} / ${String(target.total).padStart(2, '0')}`;
    for (const [name, state] of [['early', early], ['final', final]]) {
      if (state.counter !== counterText) fail(scope, `${name} counter ${state.counter}, expected ${counterText}`);
      if (target.chapter === 5 && state.aria !== state.captionText) fail(scope, `${name} ARIA/caption mismatch`);
      if (target.chapter === 4 && !['feedback', '[21, 22]', '[8, 10]'].every((text) => state.aria.includes(text))) fail(scope, `${name} ARIA misses this step's mechanism`);
      if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `${name} page/caption overflow`);
      if (state.minFont < 10) fail(scope, `${name} stage font ${state.minFont}`);
    }
    if (early.phase === final.phase || early.visibleText === final.visibleText) fail(scope, 'no two distinct mechanism states');
    for (const text of requiredStage(target.chapter)) {
      if (!final.visibleText.includes(text)) fail(scope, `final stage missing ${text}`);
    }

    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const deep = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const visibleBody = body.cloneNode(true);
      visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      const outside = (el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      };
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
        bridge: (() => {
          const children = [...body.children];
          const firstH3 = children.findIndex((el) => el.tagName === 'H3');
          const before = children.slice(0, firstH3);
          const el = before.find((node) => node.textContent.includes('Version bridge:') || node.textContent.includes('版本桥：'));
          if (!el) return null;
          return {
            tag: el.tagName,
            lastBeforeH3: before.at(-1) === el,
            text: el.textContent.replace(/\\s+/g, ' ').trim(),
            links: [...el.querySelectorAll('a')].map((a) => a.getAttribute('href')),
            laterHeading: [...body.querySelectorAll('h3')].some((h) => h.textContent.includes('Version bridge') || h.textContent.includes('版本桥')),
          };
        })(),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        mathOverflow: [...body.querySelectorAll('.katex')].map(outside),
        tableOverflow: [...body.querySelectorAll('table')].map(outside),
        rawMath: visibleBody.textContent.includes('$$'),
        katexErrors: body.querySelectorAll('.katex-error').length,
      };
    })()`);
    if (deep.expanded !== 'true' || !deep.open || !deep.focusInside) fail(scope, 'drawer identity or focus failed');
    if (!deep.heading?.includes(lang === 'zh' ? `第 ${target.step} 步` : `Step ${target.step}`)) fail(scope, `wrong drawer heading ${deep.heading}`);
    if (deep.bodyOverflow > 1 || deep.documentOverflow > 1) fail(scope, `drawer overflow body=${deep.bodyOverflow} page=${deep.documentOverflow}`);
    if ([...deep.formulaOverflow, ...deep.mathOverflow, ...deep.tableOverflow].some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (deep.rawMath || deep.katexErrors) fail(scope, 'raw math or KaTeX error');
    const required = requiredDeep(target.chapter, lang);
    for (const text of required.present) if (!deep.text.includes(text)) fail(scope, `deep missing ${text}`);
    for (const text of required.absent) if (deep.text.includes(text)) fail(scope, `deep retains ${text}`);
    if (target.chapter === 4) {
      if (!deep.bridge || deep.bridge.tag !== 'P' || !deep.bridge.lastBeforeH3 || deep.bridge.laterHeading) {
        fail(scope, 'version bridge is not the opening paragraph before the first h3');
      } else {
        const requiredLinks = [
          '/learning-sglang/ch/17-stages-and-schedulers/?step=10',
          '/learning-sglang/omni/ch/04-readiness-contracts/?step=4',
          `https://github.com/cosekii/learning-sglang/blob/5bcecc9f9d82b9bc916f872620d833494881b41e/src/deep/17-stages-and-schedulers.${lang}.md#L339-L346`,
          'https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L142-L183',
        ];
        for (const link of requiredLinks) if (!deep.bridge.links.includes(link)) fail(scope, `version bridge missing link ${link}`);
      }
    }
    if ((lang === 'en' && width === 1440 && entry === 'direct') || (lang === 'zh' && width === 390 && entry === 'direct')) {
      writeFileSync(`${OUT}${scope}-deep.png`, await page.screenshot());
    }
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    entries.push({ scope, lang, width, entry, early, final, deep: { ...deep, text: undefined }, tabInside });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  for (const target of targets) {
    for (const lang of ['en', 'zh']) {
      for (const width of [1440, 360, 390, 430]) {
        await audit(target, lang, width, width === 1440 ? 900 : 844, 'direct');
      }
    }
    for (const [lang, width] of [['en', 1440], ['zh', 1440], ['zh', 390]]) {
      await audit(target, lang, width, width === 1440 ? 900 : 844, 'previous');
    }
  }
} finally {
  await browser.close();
}

const report = {
  entries: entries.length,
  stageStates: entries.length * 2,
  deepEntries: entries.length,
  minStageFont: Math.min(...entries.flatMap((entry) => [entry.early.minFont, entry.final.minFont])),
  maxBodyOverflow: Math.max(...entries.map((entry) => entry.deep.bodyOverflow)),
  maxDocumentOverflow: Math.max(...entries.map((entry) => entry.deep.documentOverflow)),
  failures,
  evidence: entries,
};
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ...report, evidence: undefined }, null, 2));
if (failures.length) process.exitCode = 1;
