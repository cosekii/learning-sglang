// Voxt Ch.17 Step 6's "looks untranslated" signs, checked against pinned
// translate.go:40-75: the whole source beside its translation is an echo only
// when the source is unparenthesized; a kept name such as 谷歌（Google） is fine
// (parenthesizedSource). The script-sign early return is skipped for Latin
// targets (translate.go:46-50), so neither the stage nor the deep may claim
// every source already in the target's script is never judged.
// Run with a dev server on 4321: node scripts/voxt17-step6-untranslated-audit.mjs
// NEGATIVE=1 reads the pre-fix revision (NEG_PIN, default 268c76ea) and requires
// the same checks to fail on it; the fix commit is 3fa9b7f3.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { launch, sleep } from './lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const NEGATIVE = process.env.NEGATIVE === '1';
const NEG_PIN = process.env.NEG_PIN || '268c76ea'; // the commit before the Step 6 fix
const files = {
  component: 'src/components/voxt/RewriteTranslate.svelte',
  deepEn: 'src/deep/voxt-rewrite-and-translate.en.md',
  deepZh: 'src/deep/voxt-rewrite-and-translate.zh.md',
  mdx: 'src/pages/voxt/ch/rewrite-and-translate.mdx',
};
const read = (path) => NEGATIVE
  ? execFileSync('git', ['show', `${NEG_PIN}:${path}`], { encoding: 'utf8' })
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
  ['component', text.component, 'tags are not a sign · normal translation accepted, an echo still retries'],
  ['component', text.component, '〈指令〉标签不是迹象 · 正常译文接受，重复原文再问'],
  ['component', text.component, 'tags not a sign · normal OK, echo retry'],
  ['component', text.component, '标签不是迹象 · 正常接受，重复再问'],
  ['deep en', text.deepEn, 'tags are not a sign: a normal translation inside is accepted, while an echo still retries'],
  ['deep zh', text.deepZh, '标签不是迹象：里面的正常译文接受，重复原文仍会再问'],
  ['mdx', text.mdx, 'a normal translation inside is accepted, while an echo still retries'],
  ['mdx', text.mdx, '里面的正常译文接受，重复原文仍会再问'],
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
  ['component', text.component, 'tags are ignored'],
  ['component', text.component, '标签不算数'],
  ['deep en', text.deepEn, 'tags around a real translation are ignored'],
  ['deep zh', text.deepZh, '真译文外的〈指令〉标签不算数'],
  ['mdx', text.mdx, 'tags ignored'],
  ['mdx', text.mdx, '忽略〈指令〉标签'],
  ['component', text.component, 'a real translation inside is accepted'],
  ['component', text.component, '标签里是真译文就接受'],
  ['component', text.component, 'real translation OK'],
  ['component', text.component, '真译文就接受'],
  ['deep en', text.deepEn, 'a real translation inside them is accepted'],
  ['deep zh', text.deepZh, '标签里是真译文就接受'],
  ['mdx', text.mdx, 'a real translation inside is accepted'],
  ['mdx', text.mdx, '标签里是真译文就接受'],
  ['component', text.component, 'tags are removed first; the other signs still apply'],
  ['component', text.component, '先去掉〈指令〉标签，其余几条照样算'],
  ['component', text.component, 'tags removed · other signs still apply'],
  ['component', text.component, '先去掉标签 · 其余照样算'],
  ['deep en', text.deepEn, 'tags are removed first; the other signs still apply'],
  ['deep zh', text.deepZh, '其余几条照样算'],
  ['mdx', text.mdx, 'the other signs still apply'],
  ['mdx', text.mdx, '其余几条照样算'],
  ['component', text.component, 'tags alone never ask again; remove them, then check the other signs'],
  ['component', text.component, '只有〈指令〉标签不会再问；先去掉标签，再看其他几条'],
  ['component', text.component, 'tags alone: no retry · then other signs'],
  ['component', text.component, '只有标签不再问 · 再算其他几条'],
  ['deep en', text.deepEn, 'tags alone never cause a retry; they are removed first, then the other signs apply'],
  ['deep zh', text.deepZh, '只有〈指令〉标签不会再问；先去掉标签，再看其他几条'],
  ['mdx', text.mdx, 'tags alone never causing a retry'],
  ['mdx', text.mdx, '只有标签不会再问'],
  ['component', text.component, 'tags are not a sign; remove them, then judge the inside'],
  ['component', text.component, '〈指令〉标签本身不是迹象；先去掉，再看里面的内容'],
  ['component', text.component, 'tags are not a sign · judge the inside'],
  ['component', text.component, '标签本身不是迹象 · 看里面的内容'],
  ['deep en', text.deepEn, 'tags are not a sign; they are removed first, then the inside is judged by the other signs'],
  ['deep zh', text.deepZh, '〈指令〉标签本身不是迹象；先去掉，再看里面的内容'],
  ['mdx', text.mdx, 'tags not counting as a sign'],
  ['mdx', text.mdx, '标签本身不是迹象'],
];
for (const [name, body, needle] of forbidden) {
  if (body.includes(needle)) failures.push(`${name}: old wording still present "${needle}"`);
}

if (NEGATIVE) {
  console.log(`negative control: ${NEG_PIN}'s files ${failures.length ? 'fail' : 'unexpectedly pass'} (${failures.length} failure(s))`);
  if (!failures.length) {
    console.error(`FAIL negative control: ${NEG_PIN}'s files already satisfy the audit`);
    process.exit(1);
  }
  console.log('negative control ok');
  process.exit(0);
}

// The tag cases the stage promises, modeled on translate.go:40-75: strip
// 〈指令〉 tags first, then apply the other signs. These fixtures use the
// equality and whole-source branches only; the script-share branch is not
// what the tag examples test.
const stripTags = (s) => s.replace(/<指令>/g, '').replace(/<\/指令>/g, '');
const letterTokens = (s) => stripTags(s).match(/\p{L}+/gu) ?? [];
const fold = (s) => [...stripTags(s).toLowerCase()].filter((c) => /\p{L}|\p{N}/u.test(c)).join('');
const containsWholeSource = (source, result) => {
  const src = letterTokens(source).map((t) => t.toLowerCase());
  const res = letterTokens(result).map((t) => t.toLowerCase());
  for (let i = 0; src.length && i + src.length <= res.length; i++) {
    if (src.every((t, j) => res[i + j] === t)) return true;
  }
  return false;
};
const parenthesized = (source, result) => result.includes(`(${source})`) || result.includes(`（${source}）`);
const looksUntranslated = (source, result) => {
  const src = fold(source), res = fold(result);
  if (!src || !res) return false;
  if (src === res) return true;
  return containsWholeSource(source, result) && !parenthesized(source, result);
};
const tagCases = [
  ['same answer', 'see you tomorrow', 'see you tomorrow', true],
  ['tag around a normal translation', 'see you tomorrow', '<指令>明天见</指令>', false],
  ['tag around the source echo', 'see you tomorrow', '<指令>see you tomorrow 明天见</指令>', true],
  ['bracketed kept name', 'Google', '谷歌（Google）', false],
  ['plain echo', 'see you tomorrow', 'see you tomorrow 明天见', true],
];
for (const [label, source, result, want] of tagCases) {
  const got = looksUntranslated(source, result);
  if (got !== want) failures.push(`tag case "${label}": model says ${got ? 'retry' : 'accept'}, want ${want ? 'retry' : 'accept'}`);
  console.log(`tag case ${label}: ${got ? 'retry' : 'accept'}`);
}

const STATE = `(() => {
  const fig = document.querySelector('figure.viz');
  const img = fig?.querySelector('svg[role="img"]');
  const texts = [...(img?.querySelectorAll('text') ?? [])];
  const answerEl = texts.find((t) => t.textContent.trim().startsWith('answer:'));
  const statusEl = texts.find((t) => /waiting for the answer|answer = the source|same as the source|Strict retry|translated|等答案|答案和原文一样|和原文一样|Strict 重试|译好了/.test(t.textContent));
  const all = texts.map((t) => t.textContent.trim()).join('\\n');
  return {
    step: fig?.getAttribute('data-animation-step') ?? '',
    phase: fig?.getAttribute('data-animation-phase') ?? '',
    counter: (document.querySelector('.counter')?.textContent ?? '').trim(),
    answer: answerEl?.textContent.replace(/^answer:\\s*/, '').trim() ?? '',
    status: statusEl?.textContent.trim() ?? '',
    answerRed: answerEl?.classList.contains('eos') ?? false,
    signs: all.includes('LOOKS UNTRANSLATED') || all.includes('看着没译'),
    retry: all.includes('ask again, more firmly') || all.includes('更坚决地再问一次'),
    closing: all.includes('how does one spoken trigger') || all.includes('怎样打出存好的一整段'),
    texts: all,
    aria: img?.getAttribute('aria-label') ?? '',
  };
})()`;

const waitFor = async (page, fn, what, limit = 9000) => {
  for (let t = 0; t < limit; t += 100) {
    const r = await page.evaluate(fn);
    if (r) return r;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${what}`);
};
const waitStep = (page) => waitFor(page, `document.querySelector('figure.viz')?.getAttribute('data-animation-step') === '5'`, 'step 6');
const waitPhase = (page, want) => waitFor(page, `document.querySelector('figure.viz')?.getAttribute('data-animation-phase') === '${want}'`, `phase ${want}`)
  .then(() => page.evaluate(STATE));

const combos = [
  { name: 'en desktop direct', width: 1440, lang: 'en', prev: false, needle: 'a name kept in brackets, like 谷歌（Google）, is fine', aria: ['unbracketed beside its translation', 'a name kept in brackets is fine'] },
  { name: 'en desktop prev', width: 1440, lang: 'en', prev: true, needle: 'a name kept in brackets, like 谷歌（Google）, is fine', aria: ['unbracketed beside its translation', 'a name kept in brackets is fine'] },
  { name: 'zh desktop direct', width: 1440, lang: 'zh', prev: false, needle: '原文整段在旁边 · 像 谷歌（Google）这样带括号留下的名字不算', aria: ['原文整段不带括号地摆在译文旁边', '带括号留下的名字不算'] },
  { name: 'zh desktop prev', width: 1440, lang: 'zh', prev: true, needle: '原文整段在旁边 · 像 谷歌（Google）这样带括号留下的名字不算', aria: ['原文整段不带括号地摆在译文旁边', '带括号留下的名字不算'] },
  { name: 'zh phone direct', width: 390, lang: 'zh', prev: false, needle: '括号里的名字不算', aria: ['原文整段不带括号地摆在译文旁边', '带括号留下的名字不算'] },
  { name: 'zh phone prev', width: 390, lang: 'zh', prev: true, needle: '括号里的名字不算', aria: ['原文整段不带括号地摆在译文旁边', '带括号留下的名字不算'] },
];

const matrix = { combos: [] };
const browser = await launch({ port: 9336 });
try {
  for (const combo of combos) {
    const page = await browser.tab({ width: combo.width, height: 844, mobile: combo.width < 600 });
    const start = `${BASE}/voxt/ch/rewrite-and-translate/?step=${combo.prev ? 5 : 6}`;
    await page.goto(start);
    await page.evaluate(`localStorage.setItem('lang', '${combo.lang}')`);
    await page.goto(start);
    if (combo.prev) {
      await waitFor(page, `(document.querySelector('.counter')?.textContent ?? '').trim().startsWith('05')`, 'step 5 counter');
      await sleep(300);
      await page.press('ArrowRight');
    }
    await waitStep(page);
    const p2 = await waitPhase(page, 2);
    const p4 = await waitPhase(page, 4);
    if (p2.counter !== '06 / 06') failures.push(`${combo.name}: counter ${p2.counter}, want 06 / 06`);
    if (!p2.answer || p2.answer === p4.answer) failures.push(`${combo.name}: answer did not change (${p2.answer} -> ${p4.answer})`);
    if (!p2.answerRed) failures.push(`${combo.name}: the rejected answer is not red`);
    if (p4.answerRed) failures.push(`${combo.name}: the retried answer is still red`);
    if (!p2.signs) failures.push(`${combo.name}: signs panel missing at phase 2`);
    if (!p4.retry) failures.push(`${combo.name}: retry panel missing at phase 4`);
    if (!p4.closing) failures.push(`${combo.name}: closing question missing at phase 4`);
    if (!p2.texts.includes(combo.needle)) failures.push(`${combo.name}: visible text missing "${combo.needle}"`);
    for (const needle of combo.aria) {
      if (!p2.aria.includes(needle)) failures.push(`${combo.name}: aria-label missing "${needle}"`);
    }
    const record = {
      name: combo.name,
      p2: { phase: p2.phase, answer: p2.answer, status: p2.status, answerRed: p2.answerRed, signs: p2.signs, retry: p2.retry, texts: p2.texts },
      p4: { phase: p4.phase, answer: p4.answer, status: p4.status, answerRed: p4.answerRed, retry: p4.retry, closing: p4.closing, texts: p4.texts },
    };
    matrix.combos.push(record);
    console.log(`${combo.name}: p2 ${p2.status} (red=${p2.answerRed}) -> p4 ${p4.status} · answer ${p2.answer} -> ${p4.answer}`);
    await page.close();
  }
} finally {
  await browser.close();
}

mkdirSync('.bot/out', { recursive: true });
writeFileSync('.bot/out/voxt17-step6-matrix.json', JSON.stringify(matrix, null, 2) + '\n');

console.log(`step 6 untranslated audit: ${combos.length} combos, ${failures.length} failure(s)`);
if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log('all clear');
