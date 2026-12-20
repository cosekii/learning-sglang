import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const ROOT = process.env.ROOT || 'http://localhost:4789/learning-sglang/omni/ch';
const OUT = process.env.OUT || new URL('../.bot/out/omni208-seam/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const entries = [], failures = [];
const sleepMs = 80;
const waitFor = async (page, expression) => {
  const start = Date.now();
  while (Date.now() - start < 40000) {
    if (await page.evaluate(expression)) return;
    await sleep(sleepMs);
  }
  throw new Error(`Timed out: ${expression}`);
};

try {
  for (const lang of ['en', 'zh']) for (const width of [1440, 390]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600, reducedMotion: true });
    const scope = `${lang}-${width}`;
    try {
      await page.goto(`${ROOT}/23-magenta-rt3-output-alignment/`);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${ROOT}/23-magenta-rt3-output-alignment/?step=4`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationStep === '3' && f.dataset.animationPhase === '7'; })()`);
      const before = await page.evaluate(`(() => ({
        counter: document.querySelector('.counter')?.textContent.split(' ').filter(Boolean).join(' '),
        stage: document.querySelector('figure.viz svg')?.textContent,
        href: document.querySelector('a.chapter.next')?.href,
        controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }))()`);
      if (before.counter !== '04 / 04') failures.push(`${scope}: Ch.23 counter ${before.counter}`);
      for (const text of lang === 'zh' ? ['L 的 WAV', '构造', '关闭', '留下', '重置', '覆盖', '遮住', '调用方', '下一章'] : ["L's WAV", 'new constructed', 'clos', 'stays', 'reset', 'overwrit', 'mask', 'with the caller', 'next chapter']) {
        if (!before.stage.includes(text)) failures.push(`${scope}: Ch.23 handoff missing ${text}`);
      }
      if (width < 600 && !before.stage.includes(lang === 'zh' ? '第 2–5 步' : 'Steps 2–5')) failures.push(`${scope}: Ch.23 phone Steps 2–5 framing missing`);
      if (!before.href?.includes('/omni/ch/24-magenta-rt3-row-reuse/')) failures.push(`${scope}: wrong next href ${before.href}`);
      if (before.overflow > 1 || (width < 600 && before.controlsBottom > 845)) failures.push(`${scope}: Ch.23 layout ${JSON.stringify(before)}`);
      await page.press('D');
      await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
      const deepBefore = await page.evaluate(`document.querySelector('.deep-body').textContent`);
      for (const text of lang === 'zh' ? ['接下来', '第 24 章第 1 步', '第 2–5 步', '新的构造例 A'] : ['Next', 'Ch.24 Step 1', 'Steps 2–5', 'new constructed example A']) {
        if (!deepBefore.includes(text)) failures.push(`${scope}: Ch.23 deep missing ${text}`);
      }
      await page.press('Escape');
      await waitFor(page, `!document.querySelector('#deep-panel')?.open`);
      await page.evaluate(`document.querySelector('a.chapter.next').click()`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return location.pathname.includes('/omni/ch/24-magenta-rt3-row-reuse/') && f && f.dataset.animationStep === '0' && f.dataset.animationPhase === '4'; })()`);
      const after = await page.evaluate(`(() => ({
        counter: document.querySelector('.counter')?.textContent.split(' ').filter(Boolean).join(' '),
        stage: document.querySelector('figure.viz svg')?.textContent,
        controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }))()`);
      if (after.counter !== '01 / 07') failures.push(`${scope}: Ch.24 counter ${after.counter}`);
      const identity = lang === 'zh'
        ? ['Ch.23', '构造', '不是 L'].every((text) => after.stage.includes(text))
        : ['Ch.23', 'new constructed'].every((text) => after.stage.includes(text)) && (after.stage.includes('not L') || after.stage.includes('≠ L'));
      if (!identity) failures.push(`${scope}: Ch.24 new-A identity missing`);
      if (width < 600 && !after.stage.includes(lang === 'zh' ? '调用方' : 'with the caller')) failures.push(`${scope}: Ch.24 caller framing missing`);
      if (after.overflow > 1 || (width < 600 && after.controlsBottom > 845)) failures.push(`${scope}: Ch.24 layout ${JSON.stringify(after)}`);
      await page.press('D');
      await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
      const deepAfter = await page.evaluate(`document.querySelector('.deep-body').textContent`);
      for (const text of lang === 'zh' ? ['第 23 章第 4 步', '新的构造例 A'] : ['Ch.23 Step 4', 'new constructed example A']) {
        if (!deepAfter.includes(text)) failures.push(`${scope}: Ch.24 deep missing ${text}`);
      }
      entries.push({ scope, before: { ...before, stage: undefined }, after: { ...after, stage: undefined }, failures: [] });
    } catch (error) {
      failures.push(`${scope}: ${error.stack || error.message}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
const report = { entries, failures };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (failures.length) process.exitCode = 1;
