// Truth table for Rewrite's answer shape (Voxt Ch.17 Steps 4-5).
// Mirrors pinned write.go:162-167 (typed-only becomes the instruction) and
// write.go:48-59 (source falls back to typed, Answer = no source + no turn).
// Run: node scripts/voxt17-step45-answer-shape-audit.mjs
// NEGATIVE=1 swaps in the old "typed is always the source" rule; it must fail.
import { readFileSync } from 'node:fs';

const NEGATIVE = process.env.NEGATIVE === '1';

// What the code does after normalization.
function codeShape({ selection, typed, speech, earlier }) {
  let raw = speech, t = typed;
  if (!raw && t) { raw = true; t = false; }
  const source = selection || t;
  return !source && !earlier ? 'titled' : 'plain';
}

// What the stage/deep/MDX now tell the reader:
// source = the selection, or typed text when you also spoke.
function documentedShape({ selection, typed, speech, earlier }) {
  const source = selection || (typed && speech);
  return !source && !earlier ? 'titled' : 'plain';
}

// The earlier, wrong rule: typed text always counts as the source.
function oldShape({ selection, typed, speech, earlier }) {
  const source = selection || typed;
  return !source && !earlier ? 'titled' : 'plain';
}

const rows = [];
for (const selection of [false, true])
  for (const typed of [false, true])
    for (const speech of [false, true])
      for (const earlier of [false, true])
        rows.push({ selection, typed, speech, earlier, code: codeShape({ selection, typed, speech, earlier }) });

const failures = [];
for (const r of rows) {
  const doc = (NEGATIVE ? oldShape : documentedShape)(r);
  if (doc !== r.code) {
    failures.push(`selection=${+r.selection} typed=${+r.typed} speech=${+r.speech} earlier=${+r.earlier}: code=${r.code} documented=${doc}`);
  }
}

const pick = (sel, typed, speech, earlier) => rows.find((r) => r.selection === sel && r.typed === typed && r.speech === speech && r.earlier === earlier);
const counter = pick(false, true, false, false);
const typedPlusSpeech = pick(false, true, true, false);
if (counter.code !== 'titled') failures.push('counterexample: typed alone must be titled');
if (typedPlusSpeech.code !== 'plain') failures.push('typed plus speech: must be plain');
if (oldShape(counter) !== 'plain') failures.push('negative control: the old rule should mislabel typed alone');

// The rendered prose must carry both typed paths; a logic table alone cannot
// prove the stage says them.
const component = readFileSync(new URL('../src/components/voxt/RewriteTranslate.svelte', import.meta.url), 'utf8');
const mdx = readFileSync(new URL('../src/pages/voxt/ch/rewrite-and-translate.mdx', import.meta.url), 'utf8');
const deepEn = readFileSync(new URL('../src/deep/voxt-rewrite-and-translate.en.md', import.meta.url), 'utf8');
const deepZh = readFileSync(new URL('../src/deep/voxt-rewrite-and-translate.zh.md', import.meta.url), 'utf8');
for (const [name, text] of [['mdx', mdx], ['deep en', deepEn], ['deep zh', deepZh]]) {
  if (!text.includes('162-167')) failures.push(`${name}: missing write.go:162-167`);
}
const required = [
  ['component', component, 'Typed text with speech is the source'],
  ['component', component, 'typed text alone becomes the instruction'],
  ['component', component, 'typed and spoke → plain text'],
  ['component', component, 'typed, did not speak → titled JSON'],
  ['component', component, 'typed and spoke → plain'],
  ['component', component, 'typed, no speech → titled'],
  ['component', component, '补打又说了话 → 纯文本'],
  ['component', component, '补打但没说话 → 带标题 JSON'],
  ['component', component, '补打又说了话 → 纯文本'],
  ['component', component, '补打没说话 → 带标题'],
  ['mdx', mdx, 'typed text with no speech moves into the instruction'],
  ['mdx', mdx, '只补打时，补打的字移进指令'],
];
for (const [name, text, needle] of required) {
  const plain = needle.replace('%', '');
  if (!text.includes(plain)) failures.push(`${name}: missing "${plain}"`);
}

console.log(`truth table: ${rows.length} combinations, ${failures.length} failure(s)${NEGATIVE ? ' (NEGATIVE)' : ''}`);
for (const r of rows) console.log(`sel=${+r.selection} typed=${+r.typed} speech=${+r.speech} earlier=${+r.earlier} -> ${r.code}`);
if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log('all clear');
