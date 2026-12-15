// Checks the six-theme coverage matrix on the Voxt logs-tests page against the
// plan's theme lists, and the page against itself: per-theme counts, class
// totals, distinct PRs, and English/Chinese parity. Each theme row names a
// landing chapter; the matrix is read from the page, never typed twice.
//
// usage: node scripts/voxt-coverage-check.mjs
import { readFileSync } from 'node:fs';

const PLAN = 'docs/plan-voxt.md';
const PAGE = 'src/pages/voxt/ch/logs-tests-and-evaluation.mdx';
const ROSTER = 'src/voxt/chapters.ts';

// PRs added after the 139-PR plan read; each is pinned to its theme here.
const ADDED = {
  2: ['4747'],
  3: ['4747'],
  4: ['4819', '4820', '4821'],
  5: ['4750', '4800'],
};
const THEMES = {
  1: ['Stop to text', '停止到出字'],
  2: ['Piece recognition', '分段识别'],
  3: ['Prefill and reuse', '预填和复用'],
  4: ['Streaming cleanup', '流式整理'],
  5: ['Startup', '启动'],
  6: ['Measurement caliber', '评测口径'],
};
const CLASSES = ['shown', 'named only', 'omitted'];

const fails = [];
const fail = (msg) => fails.push(msg);
const prs = (text) => [...text.matchAll(/#(\d+)/g)].map((m) => m[1]);
const stripComments = (text) => text.replace(/\([^)]*\)/g, ' ').replace(/（[^）]*）/g, ' ');

function planThemes() {
  const out = {};
  for (const line of readFileSync(PLAN, 'utf8').split('\n')) {
    const m = line.match(/^- 主题 (\d)/);
    if (m) out[Number(m[1])] = prs(line).filter((pr) => pr !== '94');
  }
  return out;
}

// One theme row becomes { declared: [shown, named, omitted], classes: { class: [PR] }, chapter }.
function readRow(head) {
  const counts = head.match(/[(（]\s*shown\s*(\d+)\s*·\s*named only\s*(\d+)\s*·\s*omitted\s*(\d+)\s*[)）]/);
  const row = { declared: counts ? counts.slice(1).map(Number) : null, classes: {}, chapter: null };
  const landing = head.match(/Ch\. (\d+) Steps? ([\d ,and]+)/) || head.match(/第 (\d+) 章第 ([\d、]+) 步/);
  if (landing) row.chapter = Number(landing[1]);
  const body = stripComments(head);
  const marks = [];
  for (const c of CLASSES) {
    const m = body.match(new RegExp(`(?:^|[^A-Za-z0-9])${c}[:：]`));
    if (m) marks.push({ c, at: m.index + m[0].indexOf(c) + c.length });
  }
  marks.sort((a, b) => a.at - b.at);
  for (let i = 0; i < marks.length; i++) {
    const end = i + 1 < marks.length ? marks[i + 1].at : body.length;
    row.classes[marks[i].c] = prs(body.slice(marks[i].at, end));
  }
  return row;
}

function pageThemes() {
  const lines = readFileSync(PAGE, 'utf8').split('\n');
  const out = { en: {}, zh: {} };
  for (const [theme, [enName, zhName]] of Object.entries(THEMES)) {
    for (const [lang, name] of [['en', enName], ['zh', zhName]]) {
      const head = lines.find((l) => l.startsWith(`  - **${name}**`));
      if (!head) fail(`theme ${theme} ${lang}: no row starting **${name}**`);
      else out[lang][theme] = readRow(head);
    }
  }
  return out;
}

function sentences() {
  const text = readFileSync(PAGE, 'utf8');
  const en = text.match(/The count is (\d+) shown, (\d+) named only, (\d+) omitted, (\d+) deferred/);
  const zh = text.match(/计数是 (\d+) shown、(\d+) named only、(\d+) omitted、(\d+) deferred/);
  const enMembers = text.match(/for (\d+) theme memberships over (\d+) distinct PRs/);
  const zhMembers = text.match(/合计 (\d+) 个主题成员、(\d+) 个不同 PR/);
  return {
    en: en && en.slice(1).map(Number),
    zh: zh && zh.slice(1).map(Number),
    enMembers: enMembers && enMembers.slice(1).map(Number),
    zhMembers: zhMembers && zhMembers.slice(1).map(Number),
  };
}

const plan = planThemes();
const page = pageThemes();
const chapters = (readFileSync(ROSTER, 'utf8').match(/\{ part: '/g) || []).length;

for (const theme of Object.keys(THEMES)) {
  const n = Number(theme);
  const expected = [...plan[n], ...(ADDED[n] || [])];
  for (const lang of ['en', 'zh']) {
    const row = page[lang][theme];
    if (!row) continue;
    const listed = CLASSES.flatMap((c) => row.classes[c] || []);
    const got = CLASSES.map((c) => (row.classes[c] || []).length);
    if (!row.declared) fail(`theme ${n} ${lang}: header lacks its (shown · named only · omitted) counts`);
    else if (row.declared.join() !== got.join()) fail(`theme ${n} ${lang}: header says ${row.declared.join('/')}, lists hold ${got.join('/')}`);
    const outside = listed.filter((p) => !expected.includes(p));
    const missing = expected.filter((p) => !listed.includes(p));
    if (outside.length) fail(`theme ${n} ${lang}: not in the plan or the added list: ${outside.map((p) => '#' + p).join(' ')}`);
    if (missing.length) fail(`theme ${n} ${lang}: missing from the matrix: ${missing.map((p) => '#' + p).join(' ')}`);
    const seen = new Map();
    for (const c of CLASSES) {
      const list = row.classes[c] || [];
      const dup = [...new Set(list.filter((p, i) => list.indexOf(p) !== i))];
      if (dup.length) fail(`theme ${n} ${lang}: ${c} lists a PR twice: ${dup.map((p) => '#' + p).join(' ')}`);
      for (const p of list) {
        if (seen.has(p) && seen.get(p) !== c) fail(`theme ${n} ${lang}: #${p} sits in both ${seen.get(p)} and ${c}`);
        seen.set(p, c);
      }
    }
    if (row.chapter !== null && (row.chapter < 1 || row.chapter > chapters)) {
      fail(`theme ${n} ${lang}: landing chapter ${row.chapter} is outside the ${chapters}-chapter roster`);
    }
  }
  const shape = (dict) => CLASSES.map((c) => (dict[theme]?.classes[c] || []).slice().sort().join());
  if (shape(page.en).join('|') !== shape(page.zh).join('|')) fail(`theme ${n}: English and Chinese lists differ`);
}

const lists = CLASSES.map((c) => Object.values(page.en).flatMap((r) => r.classes[c] || []));
const sums = lists.map((list) => list.length);
const distinct = new Set(lists.flat()).size;
const memberships = lists.flat().length;
const want = [5, 93, 48];
const themeOf = new Map();
for (const [theme, row] of Object.entries(page.en)) {
  for (const p of CLASSES.flatMap((c) => row.classes[c] || [])) {
    if (themeOf.has(p) && themeOf.get(p) !== theme && p !== '4747') fail(`#${p} is listed under themes ${themeOf.get(p)} and ${theme}`);
    themeOf.set(p, theme);
  }
}
if (sums.join() !== want.join()) fail(`the lists hold ${sums.join('/')} shown/named only/omitted, expected ${want.join('/')}`);
const s = sentences();
if (!s.en) fail('the English totals sentence is missing');
else if (s.en.slice(0, 3).join() !== sums.join()) fail(`English totals say ${s.en.slice(0, 3).join('/')}, lists hold ${sums.join('/')}`);
if (!s.zh) fail('the Chinese totals sentence is missing');
else if (s.zh.slice(0, 3).join() !== sums.join()) fail(`Chinese totals say ${s.zh.slice(0, 3).join('/')}, lists hold ${sums.join('/')}`);
for (const [lang, got] of [['English', s.enMembers], ['Chinese', s.zhMembers]]) {
  if (!got) fail(`the ${lang} membership sentence is missing`);
  else if (got.join() !== [memberships, distinct].join()) fail(`${lang} membership sentence says ${got.join('/')}, lists hold ${memberships}/${distinct}`);
}

if (fails.length) {
  for (const f of fails) console.error('FAIL', f);
  process.exit(1);
}
console.log(`voxt coverage: ${sums[0]} shown / ${sums[1]} named only / ${sums[2]} omitted, ${distinct} distinct PRs in ${memberships} theme memberships, landing chapters inside the ${chapters}-chapter roster`);
