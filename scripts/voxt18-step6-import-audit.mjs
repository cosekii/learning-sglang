// Voxt Ch.18 Step 6: why the shown third import row is skipped (地址, two
// Chinese characters, under MinWordless = 3) and what a file that cannot be
// read leaves (nothing imported, list unchanged). Reads the rendered stage at
// step 6 in English desktop, Chinese desktop and Chinese 390, plus the deep and
// MDX source. NEGATIVE=1 checks the pre-unit files at NEG_PIN.
// Run with a dev server: node scripts/voxt18-step6-import-audit.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { launch, sleep } from './lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const NEG_PIN = process.env.NEG_PIN || 'd615f0fc';
const NEGATIVE = process.env.NEGATIVE === '1';
const files = {
  component: 'src/components/voxt/SnippetsTriggers.svelte',
  deepEn: 'src/deep/voxt-snippets-and-triggers.en.md',
  deepZh: 'src/deep/voxt-snippets-and-triggers.zh.md',
  mdx: 'src/pages/voxt/ch/snippets-and-triggers.mdx',
};
const read = (path) => NEGATIVE
  ? execFileSync('git', ['show', `${NEG_PIN}:${path}`], { encoding: 'utf8' })
  : readFileSync(path, 'utf8');
const text = Object.fromEntries(Object.entries(files).map(([k, p]) => [k, read(p)]));
const failures = [];
const required = [
  ['component', text.component, 'a 2-character trigger 地址'],
  ['component', text.component, '2 个字的暗号 地址'],
  ['component', text.component, '地址 (2 chars)'],
  ['component', text.component, '地址（2 字）'],
  ['component', text.component, 'a file it cannot read imports nothing'],
  ['component', text.component, '读不了的文件什么也不导入'],
  ['deep en', text.deepEn, 'The third row is skipped only because `地址` is two Chinese characters'],
  ['deep en', text.deepEn, 'a file that cannot be read imports nothing and leaves the list unchanged'],
  ['deep zh', text.deepZh, '第三行被跳过只是因为 `地址` 只有两个汉字'],
  ['deep zh', text.deepZh, '读不了的文件什么也不导入，列表保持原样'],
  ['mdx', text.mdx, 'the shown third row is `地址`, two Chinese characters'],
  ['mdx', text.mdx, 'a file that cannot be read imports nothing and leaves the list unchanged'],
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
  { name: 'en desktop', lang: 'en', width: 1440, needles: ['a 2-character trigger 地址 → skipped', 'a file it cannot read imports nothing'] },
  { name: 'zh desktop', lang: 'zh', width: 1440, needles: ['2 个字的暗号 地址 → 跳过', '读不了的文件什么也不导入'] },
  { name: 'zh 390', lang: 'zh', width: 390, needles: ['地址（2 字）→ 跳过', '读不了的文件什么也不导入'] },
];
const browser = await launch({ port: 9339 });
try {
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: 844, mobile: view.width < 600 });
    const url = `${BASE}/voxt/ch/snippets-and-triggers/?step=6`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(url);
    const st = await waitPhase(page, 4);
    for (const needle of view.needles) {
      if (!st.texts.includes(needle)) failures.push(`${view.name}: visible text missing "${needle}"`);
    }
    console.log(`${view.name}: phase=${st.phase}`);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(`Ch.18 Step 6 import audit: ${failures.length} failure(s)`);
if (failures.length) { for (const f of failures) console.error(`FAIL ${f}`); process.exit(1); }
console.log('all clear');
