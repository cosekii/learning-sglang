// Voxt Ch.19 Step 6: deleting a history entry takes its card's automatic
// title too (a name you gave stays). Reads the rendered stage at step 6 in
// English desktop, Chinese desktop, English 390 and Chinese 390, plus the
// deep and MDX source. NEGATIVE=1 checks the pre-unit files at NEG_PIN.
// Run with a dev server: node scripts/voxt19-step6-title-audit.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { launch, sleep } from './lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const NEG_PIN = process.env.NEG_PIN || '7dbb039f';
const NEGATIVE = process.env.NEGATIVE === '1';
const files = {
  component: 'src/components/voxt/AnswerCardsSessions.svelte',
  deepEn: 'src/deep/voxt-answer-cards-and-sessions.en.md',
  deepZh: 'src/deep/voxt-answer-cards-and-sessions.zh.md',
  mdx: 'src/pages/voxt/ch/answer-cards-and-sessions.mdx',
};
const read = (path) => NEGATIVE
  ? execFileSync('git', ['show', `${NEG_PIN}:${path}`], { encoding: 'utf8' })
  : readFileSync(path, 'utf8');
const text = Object.fromEntries(Object.entries(files).map(([k, p]) => [k, read(p)]));
const failures = [];
const required = [
  ['component', text.component, 'delete it — card and title go'],
  ['component', text.component, 'your name stays; it cannot come back'],
  ['component', text.component, '删掉它 —— 卡片和标题都走'],
  ['component', text.component, '→ card and title go, name stays'],
  ['component', text.component, '→ 卡和标题都走，名字留下'],
  ['deep en', text.deepEn, 'loses its automatic title too'],
  ['deep zh', text.deepZh, '自动标题也一起去掉'],
  ['mdx', text.mdx, 'loses its automatic title too'],
  ['mdx', text.mdx, '自动标题也一起去掉'],
];
for (const [name, body, needle] of required) {
  if (!body.includes(needle)) failures.push(`${name}: missing "${needle}"`);
}

if (NEGATIVE) {
  console.log(`negative control: ${NEG_PIN}'s files ${failures.length ? 'fail' : 'unexpectedly pass'} (${failures.length} failure(s))`);
  if (!failures.length) { console.error('FAIL negative control'); process.exit(1); }
  console.log('negative control ok');
  process.exit(0);
}

const STATE = `(() => {
  const fig = document.querySelector('figure.viz');
  const texts = [...(fig?.querySelectorAll('svg text') ?? [])].map((t) => t.textContent.trim()).join('\\n');
  return { phase: fig?.getAttribute('data-animation-phase') ?? '', texts };
})()`;
const waitPhase = async (page, want) => {
  for (let t = 0; t < 9000; t += 100) {
    const r = await page.evaluate(STATE);
    if (Number(r.phase) >= want) return r;
    await sleep(100);
  }
  throw new Error('timed out waiting for phase');
};

const views = [
  { name: 'en desktop', lang: 'en', width: 1440, needles: ['delete it — card and title go', 'your name stays; it cannot come back'] },
  { name: 'zh desktop', lang: 'zh', width: 1440, needles: ['删掉它 —— 卡片和标题都走', '改的名字留下；卡片回不来'] },
  { name: 'en 390', lang: 'en', width: 390, needles: ['history is the only copy; delete it', '→ card and title go, name stays'] },
  { name: 'zh 390', lang: 'zh', width: 390, needles: ['历史是唯一的一份；删掉它', '→ 卡和标题都走，名字留下'] },
];
const browser = await launch({ port: 9339 });
try {
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: 844, mobile: view.width < 600 });
    const url = `${BASE}/voxt/ch/answer-cards-and-sessions/?step=6`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(url);
    const st = await waitPhase(page, 5);
    for (const needle of view.needles) {
      if (!st.texts.includes(needle)) failures.push(`${view.name}: visible text missing "${needle}"`);
    }
    console.log(`${view.name}: phase=${st.phase}`);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(`Ch.19 Step 6 title audit: ${failures.length} failure(s)`);
if (failures.length) { for (const f of failures) console.error(`FAIL ${f}`); process.exit(1); }
console.log('all clear');
