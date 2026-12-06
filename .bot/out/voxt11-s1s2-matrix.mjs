// Voxt Ch.11 Steps 1-2: two-state R6 matrix across en desktop, zh desktop, zh 390,
// direct / chapter / previous entry. Waits for the requested language to hydrate before
// sampling, asserts counter and final phase, and checks model values and file states.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang';
const PAGE = `${BASE}/voxt/ch/models-and-app-updates/`;
const OUT = '.bot/out/voxt11-s1s2-matrix';
const STEPS = 6;
mkdirSync(OUT, { recursive: true });

const views = [
  { name: 'en-desktop', width: 1440, height: 900, mobile: false, lang: 'en' },
  { name: 'zh-desktop', width: 1440, height: 900, mobile: false, lang: 'zh' },
  { name: 'zh-390', width: 390, height: 844, mobile: true, lang: 'zh' },
];
const steps = [1, 2];
const entries = (step) => step === 1
  ? [{ name: 'direct', url: `${PAGE}?step=1` }, { name: 'chapter-entry', url: PAGE }]
  : [{ name: 'direct', url: `${PAGE}?step=2` }, { name: 'previous', from: `${PAGE}?step=1`, key: 'ArrowRight' }];

const CJK = /[\u3400-\u9fff]/;
const sig = `(() => {
  const viz = document.querySelector('.viz');
  const f = document.querySelector('.motion-focus');
  const texts = [...document.querySelectorAll('.canvas svg text')]
    .filter((t) => { for (let e = t; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false; } return t.textContent.trim(); })
    .map((t) => t.textContent.trim());
  return {
    step: viz?.dataset.animationStep ?? null,
    phase: viz?.dataset.animationPhase ?? null,
    finalPhase: viz?.dataset.animationFinalPhase ?? null,
    lang: document.documentElement.dataset.lang ?? null,
    counter: (document.querySelector('.counter')?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
    aria: document.querySelector('.viz svg')?.getAttribute('aria-label') ?? '',
    focus: f ? [f.getAttribute('x'), f.getAttribute('y'), f.getAttribute('width'), f.getAttribute('height')].join(',') : null,
    texts,
  };
})()`;

const waitFor = async (page, ok, tries = 300) => {
  for (let i = 0; i < tries; i++) {
    const s = await page.evaluate(sig);
    if (ok(s)) return s;
    await sleep(40);
  }
  return null;
};

const counterOk = (s, step) => {
  const m = s.counter.match(/(\d+)\s*\/\s*(\d+)/);
  return m && Number(m[1]) === step && Number(m[2]) === STEPS;
};
const langOk = (s, lang) => lang === 'zh'
  ? s.lang === 'zh' && CJK.test(s.texts.join(' ')) && CJK.test(s.aria)
  : s.lang === 'en' && !CJK.test(s.texts.join(' '));

const browser = await launch({ port: 9333 });
const failures = [];
const rows = [];

for (const view of views) {
  for (const step of steps) {
    for (const entry of entries(step)) {
      console.log(`start ${view.name} s${step} ${entry.name}`);
      const startUrl = entry.url ?? entry.from;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await page.goto(startUrl);
      if (view.lang !== 'en') {
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        await page.goto(startUrl);
      }
      const step0 = step - 1;
      const fromStep = entry.key ? step - 1 : step;
      const ready = await waitFor(page, (s) => langOk(s, view.lang) && String(s.step) === String(fromStep - 1) && counterOk(s, fromStep) && String(s.finalPhase) === '3');
      if (!ready) { failures.push(`${view.name} s${step} ${entry.name}: language/step/counter never settled`); await page.close(); continue; }
      if (entry.key) { await sleep(700); await page.press(entry.key); }
      const p0 = await waitFor(page, (s) => langOk(s, view.lang) && String(s.step) === String(step0) && String(s.phase) === '0' && counterOk(s, step) && String(s.finalPhase) === '3');
      if (!p0) { failures.push(`${view.name} s${step} ${entry.name}: no phase 0`); await page.close(); continue; }
      writeFileSync(join(OUT, `${view.name}-s${step}-${entry.name}-p0.png`), await page.screenshot());
      const pF = await waitFor(page, (s) => langOk(s, view.lang) && String(s.step) === String(step0) && String(s.phase) === '3' && counterOk(s, step) && String(s.finalPhase) === '3');
      if (!pF) { failures.push(`${view.name} s${step} ${entry.name}: no final phase`); await page.close(); continue; }
      writeFileSync(join(OUT, `${view.name}-s${step}-${entry.name}-p3.png`), await page.screenshot());

      const text0 = p0.texts.join(' | ');
      const textF = pF.texts.join(' | ');
      const zh = view.lang === 'zh';
      if (text0 === textF) failures.push(`${view.name} s${step} ${entry.name}: stage identical between phase 0 and final`);
      if (zh && (!CJK.test(p0.aria) || !CJK.test(text0) || !CJK.test(pF.aria) || !CJK.test(textF))) failures.push(`${view.name} s${step} ${entry.name}: English content in a Chinese capture`);

      if (step === 1) {
        if (!/0 B/.test(text0) || !(zh ? /0 个文件/.test(text0) : /0 files/.test(text0))) failures.push(`${view.name} s1 ${entry.name}: phase 0 lacks the 0 B / 0 files model card`);
        if (/2\.47 GB (stays|留着)/.test(text0)) failures.push(`${view.name} s1 ${entry.name}: phase 0 still says 2.47 GB stays`);
        if (!/2\.47 GB/.test(textF)) failures.push(`${view.name} s1 ${entry.name}: final lacks 2.47 GB`);
        const stayA = zh ? '更新应用不下载模型' : 'an app update downloads no model';
        const stayB = zh ? '2.47 GB 留着' : '2.47 GB stays';
        if (!textF.includes(stayA) || !textF.includes(stayB)) failures.push(`${view.name} s1 ${entry.name}: final lacks the surviving-size line`);
        if (/0 B/.test(textF)) failures.push(`${view.name} s1 ${entry.name}: final still shows 0 B`);
        if (!(zh ? p0.aria.includes('2.47') && p0.aria.includes('模型文件') : p0.aria.includes('2.47') && /model files/i.test(p0.aria))) failures.push(`${view.name} s1 ${entry.name}: ARIA does not describe step 1`);
      } else {
        if (!text0.includes('model.safetensors') || !text0.includes('vocab.json')) failures.push(`${view.name} s2 ${entry.name}: phase 0 lacks the two file names`);
        if (text0.includes('✓') || /all pass|全过|both checks pass|两种校验都过/.test(text0)) failures.push(`${view.name} s2 ${entry.name}: phase 0 already shows the completed checks`);
        if (!textF.includes('✓')) failures.push(`${view.name} s2 ${entry.name}: final lacks a check mark`);
        if (!/7 more files|7 个文件/.test(textF)) failures.push(`${view.name} s2 ${entry.name}: final loses the seven-other-files count`);
        if (!/both check this commit|both checks pass|两者都核对这个提交的字节|两种校验都过/.test(textF)) failures.push(`${view.name} s2 ${entry.name}: final lacks the two-check line`);
        if (!(zh ? p0.aria.includes('固定快照') : /pinned snapshot/i.test(p0.aria))) failures.push(`${view.name} s2 ${entry.name}: ARIA does not describe step 2`);
      }

      rows.push({ view: view.name, step, entry: entry.name, lang: p0.lang, counter: p0.counter, finalPhase: p0.finalPhase, phase0: { focus: p0.focus, text: text0 }, final: { focus: pF.focus, text: textF } });
      console.log(`  done ${view.name} s${step} ${entry.name}`);
      await page.close();
    }
  }
}
browser.close();

writeFileSync(join(OUT, 'report.json'), JSON.stringify({ failures, rows }, null, 2));
console.log(`${rows.length} combinations, ${failures.length} failures`);
for (const f of failures) console.log('FAIL', f);
if (failures.length) process.exitCode = 1;
