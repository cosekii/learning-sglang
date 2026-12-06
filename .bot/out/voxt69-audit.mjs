// Voxt Ch.20 Step 2 (Voxt-69): the file is 5/5 from the first snapshot and only its state changes.
// 3 language/viewport combos + one previous-entry run, phases 0-4.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4321/learning-sglang';
const out = '.bot/out/voxt69-audit'; mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-390-prev', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'previous' },
];
const EXPECT = [
  { state: 'live database', file: false },
  { state: 'snapshot', file: true },
  { state: 'paths rewritten', file: true },
  { state: 'verified export', file: true },
  { state: 'verified export', file: true },
];
const waitFor = async (page, expr, timeout = 9000) => {
  const t0 = Date.now();
  for (;;) { if (await page.evaluate(expr)) return; if (Date.now() - t0 > timeout) throw new Error('timeout: ' + expr); await sleep(70); }
};
const browser = await launch({ port: 9810 });
const runs = [];
for (const c of combos) {
  const run = { combo: c.name, failures: [], phases: {} };
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.mobile });
  try {
    await page.goto(base + '/voxt/ch/library-to-another-mac/?step=1');
    await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
    await page.goto(`${base}/voxt/ch/library-to-another-mac/?step=2`);
    await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '1'`);
    if (c.entry === 'previous') {
      await page.goto(`${base}/voxt/ch/library-to-another-mac/?step=1`);
      await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '0'`);
      let at = false;
      for (let i = 0; i < 20 && !at; i++) {
        await page.press('ArrowRight'); await sleep(250);
        const cur = await page.evaluate(`document.querySelector('.viz')?.dataset.animationStep`);
        if (cur === '1') at = true; else if (cur === '2') { await page.press('ArrowLeft'); await sleep(250); }
      }
      if (!at) throw new Error('previous entry never reached Step 2');
    }
    for (let p = 0; p <= 4; p++) {
      await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) === ${p}`, 12000);
      const s = await page.evaluate(`(() => {
        const v = (sel) => document.querySelector(sel)?.textContent.trim() ?? null;
        const title = document.querySelector('[data-la="file-title"]');
        return {
          phase: Number(document.querySelector('.viz')?.dataset.animationPhase),
          finalPhase: Number(document.querySelector('.viz')?.dataset.animationFinalPhase),
          title: title?.textContent.trim() ?? null,
          titleVisible: !!title && title.getBoundingClientRect().width > 0,
          texts: [...document.querySelectorAll('.viz svg text')].filter((e) => e.getBoundingClientRect().width).map((e) => e.textContent.trim()),
        };
      })()`);
      run.phases[p] = s;
      writeFileSync(`${out}/${c.name}-phase${p}.png`, await page.screenshot());
      const exp = EXPECT[p];
      const langState = c.lang === 'zh'
        ? ['正在使用的数据库', '快照', '路径已改写', '已验证导出', '已验证导出'][p]
        : exp.state;
      if (s.phase !== p) run.failures.push(`phase ${p} read as ${s.phase}`);
      if (s.finalPhase !== 4) run.failures.push(`finalPhase ${s.finalPhase} not 4`);
      if (!s.titleVisible) run.failures.push(`phase ${p} title not visible`);
      if (!s.title?.includes(langState)) run.failures.push(`phase ${p} title lacks ${langState}: ${s.title}`);
      if (exp.file && !s.title?.includes('5/5') && !s.title?.includes('5 of 5')) run.failures.push(`phase ${p} file title lacks 5/5: ${s.title}`);
      if (exp.file && /[013] of 5|[013]\/5/.test(s.title ?? '')) run.failures.push(`phase ${p} shows a partial count: ${s.title}`);
      for (const part of ['settings', 'history', 'meetings', 'dictionary', 'snippets']) {
        const has = c.lang === 'zh'
          ? ({ settings: '设置', history: '历史', meetings: '会议', dictionary: '词典', snippets: '片段' })[part]
          : part;
        if (!s.texts.some((x) => x.includes(has))) run.failures.push(`phase ${p} missing ${part}`);
      }
      if (exp.file && !s.texts.some((x) => /copied whole|整份复制/.test(x))) run.failures.push(`phase ${p} missing copied-whole line`);
    }
  } catch (e) { run.failures.push('exception: ' + e.message); }
  await page.close();
  runs.push(run);
  console.log(`${c.name}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'} · ${[0,1,2,3,4].map((p) => run.phases[p]?.title).join(' → ')}`);
}
await browser.close();
writeFileSync(`${out}/report.json`, JSON.stringify({ generated: new Date().toISOString(), runs, failures: runs.flatMap((r) => r.failures.map((f) => `${r.combo}: ${f}`)) }, null, 2));
const total = runs.flatMap((r) => r.failures);
console.log(`\n${runs.length} runs, ${runs.length * 5} phase states, ${total.length} failure(s) · ALL ${total.length ? 'FAIL' : 'PASS'}`);
process.exit(total.length ? 1 : 0);
