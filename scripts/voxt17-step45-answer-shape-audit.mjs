// Truth table for Rewrite's answer shape (Voxt Ch.17 Steps 4-5).
// Mirrors pinned write.go:162-167 (typed-only text becomes the instruction),
// write.go:48-59 (source = selection, else typed; Answer = no source + no turn),
// and compose.go:271 (a Rewrite with no instruction is rejected, so it has no
// answer shape). The prose checks are scoped to each exact caption, ARIA and
// desktop/phone string so a view-specific regression cannot pass.
// Run: node scripts/voxt17-step45-answer-shape-audit.mjs
// NEGATIVE=1 uses the old "typed is always the source" rule; NEGATIVE=2 drops
// the Step 4 ARIA qualifier; NEGATIVE=3 drops the phone summary qualifier;
// NEGATIVE=4 drops the Step 5 no-current-instruction row.
import { readFileSync } from 'node:fs';

const NEGATIVE = process.env.NEGATIVE || '';

function codeShape({ selection, typed, speech, earlier }) {
  if (!speech && !typed) return 'rejected'; // compose.go:271: no instruction
  let raw = speech, t = typed;
  if (!raw && t) { raw = true; t = false; }
  const source = selection || t;
  return !source && !earlier ? 'titled' : 'plain';
}

// The source is the selection, or typed text with speech and no selection.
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
  const doc = (NEGATIVE === '1' ? oldShape : documentedShape)(r);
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

const component = readFileSync(new URL('../src/components/voxt/RewriteTranslate.svelte', import.meta.url), 'utf8');
const mdx = readFileSync(new URL('../src/pages/voxt/ch/rewrite-and-translate.mdx', import.meta.url), 'utf8');
const deepEn = readFileSync(new URL('../src/deep/voxt-rewrite-and-translate.en.md', import.meta.url), 'utf8');
const deepZh = readFileSync(new URL('../src/deep/voxt-rewrite-and-translate.zh.md', import.meta.url), 'utf8');
const slice = (text, from, to) => {
  const a = text.indexOf(from);
  if (a < 0) return '';
  const b = to ? text.indexOf(to, a + from.length) : -1;
  return text.slice(a, b < 0 ? undefined : b);
};
const branch = (block, part) => part === 'desktop' ? block.slice(0, block.indexOf('{:else}')) : block.slice(block.indexOf('{:else}'));
const step4Block = slice(component, '{#if step === 3}', '{#if step === 4}');
const step5Block = slice(component, '{#if step === 4}', '{#if step === 5}');
const step4Aria = slice(component, "en: 'The picture builds in order: three tagged blocks", '\n  }, {');
const step5Aria = slice(component, "en: 'The picture builds in order: a card whose answer grows", '\n  }, {');
const step5Caption = slice(component, "caption: 'Nothing typed or spoken sends nothing", "\n  }, {");
const step4Desktop = branch(step4Block, 'desktop');
const step4Phone = branch(step4Block, 'phone');
let step5Desktop = branch(step5Block, 'desktop');
let step5Phone = branch(step5Block, 'phone');
let step4AriaScoped = step4Aria;
if (NEGATIVE === '2') step4AriaScoped = step4AriaScoped.replace('when nothing is selected, ', '');
if (NEGATIVE === '3') step5Phone = step5Phone.replace('first turn → titled', '→ titled');
if (NEGATIVE === '4') step5Desktop = step5Desktop.replace('nothing typed or spoken → nothing sent', '');

for (const [name, text] of [['mdx', mdx], ['deep en', deepEn], ['deep zh', deepZh]]) {
  if (!text.includes('162-167')) failures.push(`${name}: missing write.go:162-167`);
  if (!text.includes('compose.go:271')) failures.push(`${name}: missing compose.go:271 rejection`);
}

const required = [
  ['step5 caption', step5Caption, 'Nothing typed or spoken sends nothing, including selection only or an earlier turn only'],
  ['step5 caption', step5Caption, 'Otherwise plain; typed-only or spoke-only with no selection and no earlier turn is titled'],
  ['step5 caption zh', step5Caption, '没补打也没说话就不发，包括只有选区或只有上一轮'],
  ['step5 caption zh', step5Caption, '其余纯文本；只补打或只说话、没选区、第一轮才带标题'],
  ['step4 aria', step4AriaScoped, 'when nothing is selected, typed text with speech is the source'],
  ['step4 aria', step4AriaScoped, 'nothing is sent'],
  ['step4 aria zh', step4AriaScoped, '没选中时，补打和说话一起才是来源'],
  ['step4 aria zh', step4AriaScoped, '什么也不发'],
  ['step4 desktop', step4Desktop, 'typed and spoke → the typed text is the source'],
  ['step4 desktop', step4Desktop, 'typed and did not speak → it becomes the instruction'],
  ['step4 desktop', step4Desktop, 'no typed or spoken instruction → nothing sent'],
  ['step4 phone', step4Phone, '→ source; did not speak → instruction'],
  ['step4 phone', step4Phone, 'no typed or spoken instruction → nothing sent'],
  ['step5 aria', step5Aria, 'nothing typed or spoken sends nothing'],
  ['step5 aria', step5Aria, 'a selection only sends nothing'],
  ['step5 aria', step5Aria, 'an earlier turn only sends nothing'],
  ['step5 aria', step5Aria, 'a selection plus typed or spoken gets plain text'],
  ['step5 aria', step5Aria, 'typed plus spoken with no selection gets plain text'],
  ['step5 aria', step5Aria, 'an earlier turn plus typed or spoken gets plain text'],
  ['step5 aria', step5Aria, 'typed only or spoke only, with nothing selected and no earlier turn, gets a titled card'],
  ['step5 aria zh', step5Aria, '没补打也没说话，不发'],
  ['step5 aria zh', step5Aria, '只有选区，不发'],
  ['step5 aria zh', step5Aria, '只有上一轮，不发'],
  ['step5 aria zh', step5Aria, '只补打或只说话、没选区、没上一轮，是带标题的卡'],
  ['step5 desktop', step5Desktop, 'WHAT YOU GAVE → THE ANSWER'],
  ['step5 desktop', step5Desktop, 'nothing typed or spoken → nothing sent'],
  ['step5 desktop', step5Desktop, 'selection only → nothing sent'],
  ['step5 desktop', step5Desktop, 'an earlier turn only → nothing sent'],
  ['step5 desktop', step5Desktop, 'selection + typed or spoken → plain'],
  ['step5 desktop', step5Desktop, 'typed + spoken, no selection → plain'],
  ['step5 desktop', step5Desktop, 'an earlier turn + typed or spoken → plain'],
  ['step5 desktop', step5Desktop, 'typed or spoke only, nothing selected, first turn → titled'],
  ['step5 desktop zh', step5Desktop, '没补打也没说话 → 不发'],
  ['step5 desktop zh', step5Desktop, '只有选区 → 不发'],
  ['step5 desktop zh', step5Desktop, '只有上一轮 → 不发'],
  ['step5 desktop zh', step5Desktop, '有选区 + 补打或说话 → 纯文本'],
  ['step5 desktop zh', step5Desktop, '补打 + 说话、没选区 → 纯文本'],
  ['step5 desktop zh', step5Desktop, '有上一轮 + 补打或说话 → 纯文本'],
  ['step5 desktop zh', step5Desktop, '只补打或只说话、没选区、第一轮 → 带标题'],
  ['step5 phone', step5Phone, 'WHAT YOU GAVE → ANSWER'],
  ['step5 phone', step5Phone, 'nothing typed or spoken → nothing sent'],
  ['step5 phone', step5Phone, 'selection only → nothing sent'],
  ['step5 phone', step5Phone, 'an earlier turn only → nothing sent'],
  ['step5 phone', step5Phone, 'selection + typed or spoken → plain'],
  ['step5 phone', step5Phone, 'typed + spoken, no selection → plain'],
  ['step5 phone', step5Phone, 'an earlier turn + typed or spoken → plain'],
  ['step5 phone', step5Phone, 'typed or spoke only, nothing selected,'],
  ['step5 phone', step5Phone, 'first turn → titled'],
  ['step5 phone zh', step5Phone, '没补打也没说话 → 不发'],
  ['step5 phone zh', step5Phone, '只有选区 → 不发'],
  ['step5 phone zh', step5Phone, '只有上一轮 → 不发'],
  ['step5 phone zh', step5Phone, '有选区 + 补打或说话 → 纯文本'],
  ['step5 phone zh', step5Phone, '补打 + 说话、没选区 → 纯文本'],
  ['step5 phone zh', step5Phone, '有上一轮 + 补打或说话 → 纯文本'],
  ['step5 phone zh', step5Phone, '只补打或只说话、没选区、'],
  ['step5 phone zh', step5Phone, '第一轮 → 带标题'],
];
for (const [name, text, needle] of required) {
  if (!text.includes(needle)) failures.push(`${name}: missing "${needle}"`);
}
const forbidden = [
  ['step4 aria', step4AriaScoped, 'with speech it is the source'],
  ['step5 desktop', step5Desktop, 'titled = no source and no earlier turn'],
  ['step5 desktop', step5Desktop, 'typed and spoke, no selection → source → plain'],
  ['step5 phone', step5Phone, 'titled = no source, no earlier turn'],
  ['step5 phone', step5Phone, 'with a selection → its source → plain'],
  ['step5 phone', step5Phone, 'typed only, no selection/earlier → titled'],
];
for (const [name, text, needle] of forbidden) {
  if (text.includes(needle)) failures.push(`${name}: outdated unqualified "${needle}"`);
}

console.log(`truth table: ${rows.length} combinations (${rejected.length} rejected), ${failures.length} failure(s)${NEGATIVE ? ` (NEGATIVE=${NEGATIVE})` : ''}`);
for (const r of rows) console.log(`sel=${+r.selection} typed=${+r.typed} speech=${+r.speech} earlier=${+r.earlier} -> ${r.code}`);
if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log('all clear');
