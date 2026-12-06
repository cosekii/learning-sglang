import { writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4761/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT ?? '.bot/out/ml78-deployment-report.json';
const browser = await launch({ width: 1440, height: 900 });
const states = [];
const failures = [];

const expected = {
  en: {
    2: ['co-locate + disaggregated', 'disaggregated only', 'co-locate: SPMD may intrude'],
    3: ['deployment: disaggregated only'],
  },
  zh: {
    2: ['co-locate 或 disaggregated', '仅限 disaggregated', 'co-locate：SPMD 可能要改 rollout', 'SPMD = 每个 rank 都运行同一程序'],
    3: [],
  },
};

try {
  for (const lang of ['en', 'zh']) {
    for (const view of [
      { name: 'desktop', width: 1440, height: 900, mobile: false },
      { name: 'phone390', width: 390, height: 844, mobile: true },
    ]) {
      for (const step of [2, 3]) {
        const page = await browser.tab(view);
        const url = `${base}/ml-sys/ch/07-weight-updates/?step=${step}`;
        await page.goto(url);
        await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
        await page.goto(url);
        await sleep(6500);
        const result = await page.evaluate(`(() => {
          const root = document.querySelector('.viz');
          const texts = [...root.querySelectorAll('svg text')].map((el) => el.textContent.trim().replace(/\\s+/g, ' '));
          return {
            lang: document.documentElement.dataset.lang,
            counter: document.querySelector('.counter')?.textContent.trim(),
            phase: root.getAttribute('data-animation-phase'),
            finalPhase: root.getAttribute('data-animation-final-phase'),
            text: texts.join(' | '),
          };
        })()`);
        const required = [...expected[lang][step]];
        if (step === 2) required.push(lang === 'en'
          ? view.name === 'desktop' ? 'SPMD = every rank runs the same program' : 'SPMD = same program on every rank'
          : 'SPMD = 每个 rank 都运行同一程序');
        if (lang === 'zh' && step === 3) required.push(view.name === 'phone390' ? '部署：仅限 disaggregated' : 'deployment: disaggregated only');
        const missing = required.filter((text) => !result.text.includes(text));
        const state = { lang, view: view.name, step, counter: result.counter, phase: result.phase, finalPhase: result.finalPhase, missing };
        states.push(state);
        if (result.lang !== lang) failures.push({ ...state, kind: 'language', actual: result.lang });
        if (result.counter !== `${String(step).padStart(2, '0')} / 08`) failures.push({ ...state, kind: 'counter' });
        if (result.phase !== result.finalPhase) failures.push({ ...state, kind: 'phase' });
        for (const text of missing) {
          const actualLine = result.text.split(' | ').find((line) => line.startsWith(text.split(' ')[0])) ?? '';
          failures.push({
            ...state,
            kind: 'missing-text',
            expected: text,
            expectedCodes: [...text].map((char) => char.charCodeAt(0)),
            actualLine,
            actualCodes: [...actualLine].map((char) => char.charCodeAt(0)),
          });
        }
        await page.close();
      }
    }
  }
} finally {
  browser.close();
}

const report = { states: states.length, failures, entries: states };
writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
process.exit(failures.length ? 1 : 0);
