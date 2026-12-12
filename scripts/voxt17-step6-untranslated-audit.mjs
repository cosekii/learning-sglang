// Voxt Ch.17 Step 6's "looks untranslated" signs, checked against pinned
// translate.go:40-75: the whole source beside its translation is an echo only
// when the source is unparenthesized; a kept name such as 谷歌（Google） is fine
// (parenthesizedSource). The script-sign early return is skipped for Latin
// targets (translate.go:46-50), so neither the stage nor the deep may claim
// every source already in the target's script is never judged.
// Run with a dev server on 4321: node scripts/voxt17-step6-untranslated-audit.mjs
// NEGATIVE=1 reads HEAD's files and requires the same checks to fail on them.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { launch, sleep } from './lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const NEGATIVE = process.env.NEGATIVE === '1';
const files = {
  component: 'src/components/voxt/RewriteTranslate.svelte',
  deepEn: 'src/deep/voxt-rewrite-and-translate.en.md',
  deepZh: 'src/deep/voxt-rewrite-and-translate.zh.md',
  mdx: 'src/pages/voxt/ch/rewrite-and-translate.mdx',
};
const read = (path) => NEGATIVE
  ? execFileSync('git', ['show', `HEAD:${path}`], { encoding: 'utf8' })
  : readFileSync(path, 'utf8');

const text = Object.fromEntries(Object.entries(files).map(([k, p]) => [k, read(p)]));
const failures = [];

const required = [
  ['component', text.component, 'a name kept in brackets, like 谷歌（Google）, is fine'],
  ['component', text.component, 'bracketed name is fine'],
  ['component', text.component, '原文整段在旁边 · 像 谷歌（Google）这样带括号留下的名字不算'],
  ['component', text.component, '括号里的名字不算'],
  ['component', text.component, 'the whole source sits unbracketed beside its translation'],
  ['component', text.component, '原文整段不带括号地摆在译文旁边'],
  ['deep en', text.deepEn, 'a name kept in brackets, such as 谷歌（Google）, is fine'],
  ['deep en', text.deepEn, 'is not flagged by the script sign'],
  ['deep zh', text.deepZh, '像 谷歌（Google）这样带括号留下的名字不算'],
  ['deep zh', text.deepZh, '不会被「文字不对」这一条判没译'],
  ['mdx', text.mdx, '(a name kept in brackets is fine)'],
  ['mdx', text.mdx, '像 谷歌（Google）这样带括号留下的名字不算'],
];
for (const [name, body, needle] of required) {
  if (!body.includes(needle)) failures.push(`${name}: missing "${needle}"`);
}

const forbidden = [
  ['component', text.component, "the whole source sits beside its translation"],
  ['component', text.component, '原文整段摆在译文旁边'],
  ['deep en', text.deepEn, "A source already in the target's script is never judged untranslated"],
  ['deep zh', text.deepZh, '原文本身就在目标文字里的，永远不判没译'],
  ['mdx', text.mdx, 'the whole source beside its translation, or mostly outside'],
  ['mdx', text.mdx, '原文整段摆在译文旁边、或大部分不是目标文字'],
];
for (const [name, body, needle] of forbidden) {
  if (body.includes(needle)) failures.push(`${name}: old wording still present "${needle}"`);
}

if (NEGATIVE) {
  console.log(`negative control: HEAD's files ${failures.length ? 'fail' : 'unexpectedly pass'} (${failures.length} failure(s))`);
  if (!failures.length) {
    console.error('FAIL negative control: the un-fixed files already satisfy the audit');
    process.exit(1);
  }
  console.log('negative control ok');
  process.exit(0);
}

if (!failures.length) {
  const browser = await launch({ port: 9336 });
  const url = `${BASE}/voxt/ch/rewrite-and-translate/?step=6`;
  const views = [
    { name: 'en desktop', width: 1440, lang: 'en', needles: [
      'a name kept in brackets, like 谷歌（Google）, is fine',
    ], aria: ['unbracketed beside its translation', 'a name kept in brackets is fine'] },
    { name: 'zh desktop', width: 1440, lang: 'zh', needles: [
      '原文整段在旁边 · 像 谷歌（Google）这样带括号留下的名字不算',
    ], aria: ['原文整段不带括号地摆在译文旁边', '带括号留下的名字不算'] },
    { name: 'en phone', width: 390, lang: 'en', needles: ['a bracketed name is fine', 'whole source beside it,'] },
    { name: 'zh phone', width: 390, lang: 'zh', needles: ['括号里的名字不算', '原文整段在旁，'] },
  ];
  try {
    for (const view of views) {
      const page = await browser.tab({ width: view.width, height: 844, mobile: view.width < 600 });
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      await page.goto(url);
      await sleep(2600); // phase 2 of 5, before the lap restarts at 6700 ms
      const got = await page.evaluate(`(() => {
        const img = document.querySelector('figure.viz svg[role="img"]');
        return {
          aria: img?.getAttribute('aria-label') ?? '',
          texts: [...(img?.querySelectorAll('text') ?? [])].map((t) => t.textContent.trim()).join('\\n'),
          step: img?.closest('figure')?.getAttribute('data-animation-step') ?? '',
          counter: (document.querySelector('.counter')?.textContent ?? '').trim(),
        };
      })()`);
      if (got.step !== '5') failures.push(`${view.name}: data-animation-step=${got.step}, want 5`);
      for (const needle of view.needles) {
        if (!got.texts.includes(needle)) failures.push(`${view.name}: visible text missing "${needle}"`);
      }
      for (const needle of view.aria ?? []) {
        if (!got.aria.includes(needle)) failures.push(`${view.name}: aria-label missing "${needle}"`);
      }
      console.log(`${view.name}: step=${got.step} counter=${got.counter} aria=${got.aria.slice(0, 48)}…`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

console.log(`step 6 untranslated audit: ${failures.length} failure(s)`);
if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log('all clear');
