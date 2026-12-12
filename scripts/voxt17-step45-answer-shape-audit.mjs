// Truth table for Rewrite's answer shape (Voxt Ch.17 Steps 4-5).
// Mirrors pinned write.go:162-167 (typed-only text becomes the instruction),
// write.go:48-59 (source = selection, else typed; Answer = no source + no turn),
// and compose.go:271 (a Rewrite with no instruction is rejected, so it has no
// answer shape). Run: node scripts/voxt17-step45-answer-shape-audit.mjs
// NEGATIVE=1 swaps in the old "typed is always the source" rule; it must fail.
import { readFileSync } from 'node:fs';

const NEGATIVE = process.env.NEGATIVE === '1';

// What the code does after normalization.
function codeShape({ selection, typed, speech, earlier }) {
  if (!speech && !typed) return 'rejected'; // compose.go:271: no instruction
  let raw = speech, t = typed;
  if (!raw && t) { raw = true; t = false; }
  const source = selection || t;
  return !source && !earlier ? 'titled' : 'plain';
}

// What the stage/deep/MDX tell the reader: the source is the selection, or
// typed text with speech and no selection.
function documentedShape({ selection, typed, speech, earlier }) {
  if (!speech && !typed) return 'rejected';
  const source = selection || (typed && speech);
  return !source && !earlier ? 'titled' : 'plain';
}

// The earlier, wrong rule: typed text always counts as the source.
function oldShape({ selection, typed, speech, earlier }) {
  if (!speech && !typed) return 'rejected';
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
const rejected = rows.filter((r) => r.code === 'rejected');
if (rejected.length !== 4) failures.push(`expected 4 no-instruction rows, got ${rejected.length}`);
for (const r of rows) {
  const doc = (NEGATIVE ? oldShape : documentedShape)(r);
  if (doc !== r.code) {
    failures.push(`selection=${+r.selection} typed=${+r.typed} speech=${+r.speech} earlier=${+r.earlier}: code=${r.code} documented=${doc}`);
  }
}

const pick = (sel, typed, speech, earlier) => rows.find((r) => r.selection === sel && r.typed === typed && r.speech === speech && r.earlier === earlier);
const cases = [
  ['typed alone, no selection/turn -> titled', pick(false, true, false, false), 'titled'],
  ['typed alone, no selection, earlier turn -> plain', pick(false, true, false, true), 'plain'],
  ['typed alone, selection, no speech -> plain', pick(true, true, false, false), 'plain'],
  ['typed plus speech, no selection -> plain', pick(false, true, true, false), 'plain'],
  ['typed plus speech, selection -> plain', pick(true, true, true, false), 'plain'],
  ['speech alone, no selection/turn -> titled', pick(false, false, true, false), 'titled'],
  ['no typed, no speech -> rejected', pick(false, false, false, false), 'rejected'],
];
for (const [label, row, want] of cases) {
  if (row.code !== want) failures.push(`${label}: code=${row.code}, want ${want}`);
}
if (oldShape(pick(false, true, false, false)) !== 'plain') failures.push('negative control: the old rule should mislabel typed alone');

// The prose must state both qualified paths; a logic table alone cannot prove
// the stage says them.
const component = readFileSync(new URL('../src/components/voxt/RewriteTranslate.svelte', import.meta.url), 'utf8');
const mdx = readFileSync(new URL('../src/pages/voxt/ch/rewrite-and-translate.mdx', import.meta.url), 'utf8');
const deepEn = readFileSync(new URL('../src/deep/voxt-rewrite-and-translate.en.md', import.meta.url), 'utf8');
const deepZh = readFileSync(new URL('../src/deep/voxt-rewrite-and-translate.zh.md', import.meta.url), 'utf8');
for (const [name, text] of [['mdx', mdx], ['deep en', deepEn], ['deep zh', deepZh]]) {
  if (!text.includes('162-167')) failures.push(`${name}: missing write.go:162-167`);
}
const required = [
  ['component caption', component, 'no selection or earlier turn'],
  ['component aria', component, 'Typed text with speech and no selection is the source'],
  ['component aria', component, 'typed text without speech, with no selection and no earlier turn'],
  ['component desktop', component, 'typed and spoke, no selection → source'],
  ['component desktop', component, 'typed, no speech, no selection, no earlier turn'],
  ['component phone', component, 'typed and spoke, no selection → plain'],
  ['component phone', component, 'no earlier turn → titled'],
  ['component zh caption', component, '没选区也没上一轮'],
  ['component zh aria', component, '补打的字和说话一起、且没选区时'],
  ['component zh aria', component, '只补打、没选区也没上一轮时'],
  ['component zh desktop', component, '补打又说话、没选区 → 是来源'],
  ['component zh desktop', component, '只补打、没选区、没上一轮'],
  ['component zh phone', component, '补打又说话、没选区 → 纯文本'],
  ['deep en', deepEn, 'with no selection and no earlier turn'],
  ['deep en', deepEn, 'typed text with speech and no selection'],
  ['deep zh', deepZh, '没选区也没上一轮'],
  ['deep zh', deepZh, '补打又说话、没选区'],
  ['mdx', mdx, 'Typed text with no speech and no selection'],
  ['mdx', mdx, 'typed text with speech and no selection'],
  ['mdx zh', mdx, '只补打、没选区时'],
  ['mdx zh', mdx, '补打又说话、没选区时'],
];
for (const [name, text, needle] of required) {
  if (!text.includes(needle)) failures.push(`${name}: missing "${needle}"`);
}
const forbidden = [
  ['component', component, 'typed, did not speak → titled JSON'],
  ['component', component, 'typed and spoke → plain text'],
  ['component', component, '补打但没说话 → 带标题 JSON'],
  ['component', component, '补打又说了话 → 纯文本'],
  ['component', component, 'Typed text alone, no speech, becomes'],
  ['component', component, 'Typed text with speech is the source'],
  ['mdx', mdx, 'typed text with no speech moves into the instruction'],
  ['deep en', deepEn, 'which covers typed text alone'],
];
for (const [name, text, needle] of forbidden) {
  if (text.includes(needle)) failures.push(`${name}: outdated unqualified "${needle}"`);
}

console.log(`truth table: ${rows.length} combinations (${rejected.length} rejected), ${failures.length} failure(s)${NEGATIVE ? ' (NEGATIVE)' : ''}`);
for (const r of rows) console.log(`sel=${+r.selection} typed=${+r.typed} speech=${+r.speech} earlier=${+r.earlier} -> ${r.code}`);
if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log('all clear');
