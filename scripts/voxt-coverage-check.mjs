// Checks the six-theme coverage matrix on the Voxt logs-tests page against the
// plan's theme lists and against the stages it cites: per-theme counts, class
// totals, distinct PRs, deferred rows, English/Chinese parity, the plan's base
// counts, and the two landing facts Voxt-185 fixed (the not-measured band sits
// on Ch. 16 Step 6, and Ch. 11 Step 4's first-request row changes per phase).
//
// usage: node scripts/voxt-coverage-check.mjs
import { readFileSync } from 'node:fs';

const PLAN = 'docs/plan-voxt.md';
const PAGE = 'src/pages/voxt/ch/logs-tests-and-evaluation.mdx';
const ROSTER = 'src/voxt/chapters.ts';
const TRANSCRIPT = 'transcript/voxt/logs-tests-and-evaluation.md';
const CH11 = 'src/components/voxt/ModelStorageUpdates.svelte';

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
const CLASSES = ['shown', 'named only', 'omitted', 'deferred'];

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

// The plan also states the base table's own counts and the current matrix's.
function planBaseCounts() {
  const text = readFileSync(PLAN, 'utf8');
  const base = text.match(/本节六主题表是 (\d+) 个条目：(\d+) 个 shown、(\d+) 个 named only、(\d+) 个 omitted、(\d+) 个 deferred；/);
  const matrix = text.match(/第 16 章的矩阵是 (\d+) shown／(\d+) named only／(\d+) omitted、(\d+) 个不同 PR／(\d+) 个主题成员/);
  return { base: base && base.slice(1).map(Number), matrix: matrix && matrix.slice(1).map(Number) };
}

// One theme row becomes { declared, classes, chapter, head }.
function readRow(head) {
  const counts = head.match(/[(（]\s*shown\s*(\d+)\s*·\s*named only\s*(\d+)\s*·\s*omitted\s*(\d+)\s*[)）]/);
  const row = { declared: counts ? counts.slice(1).map(Number) : null, classes: {}, chapter: null, head };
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
    const listed = ['shown', 'named only', 'omitted'].flatMap((c) => row.classes[c] || []);
    const got = ['shown', 'named only', 'omitted'].map((c) => (row.classes[c] || []).length);
    if (!row.declared) fail(`theme ${n} ${lang}: header lacks its (shown · named only · omitted) counts`);
    else if (row.declared.join() !== got.join()) fail(`theme ${n} ${lang}: header says ${row.declared.join('/')}, lists hold ${got.join('/')}`);
    const outside = listed.filter((p) => !expected.includes(p));
    const missing = expected.filter((p) => !listed.includes(p));
    if (outside.length) fail(`theme ${n} ${lang}: not in the plan or the added list: ${outside.map((p) => '#' + p).join(' ')}`);
    if (missing.length) fail(`theme ${n} ${lang}: missing from the matrix: ${missing.map((p) => '#' + p).join(' ')}`);
    const deferred = row.classes.deferred || [];
    if (deferred.length) fail(`theme ${n} ${lang}: deferred lists PRs: ${deferred.map((p) => '#' + p).join(' ')}`);
    if (!row.classes.deferred || !/^(none|无)$/.test(row.head.match(/deferred[:：]\s*([^.。]*)/)?.[1]?.trim() ?? '')) {
      fail(`theme ${n} ${lang}: the deferred section does not read none/无`);
    }
    const seen = new Map();
    for (const c of ['shown', 'named only', 'omitted']) {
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
  const shape = (dict) => ['shown', 'named only', 'omitted'].map((c) => (dict[theme]?.classes[c] || []).slice().sort().join());
  if (shape(page.en).join('|') !== shape(page.zh).join('|')) fail(`theme ${n}: English and Chinese lists differ`);
}

const lists = ['shown', 'named only', 'omitted'].map((c) => Object.values(page.en).flatMap((r) => r.classes[c] || []));
const sums = lists.map((list) => list.length);
const distinct = new Set(lists.flat()).size;
const memberships = lists.flat().length;
const want = [6, 92, 48];
const themeOf = new Map();
for (const [theme, row] of Object.entries(page.en)) {
  for (const p of ['shown', 'named only', 'omitted'].flatMap((c) => row.classes[c] || [])) {
    if (themeOf.has(p) && themeOf.get(p) !== theme && p !== '4747') fail(`#${p} is listed under themes ${themeOf.get(p)} and ${theme}`);
    themeOf.set(p, theme);
  }
}
if (sums.join() !== want.join()) fail(`the lists hold ${sums.join('/')} shown/named only/omitted, expected ${want.join('/')}`);
const s = sentences();
for (const [lang, got] of [['English', s.en], ['Chinese', s.zh]]) {
  if (!got) fail(`the ${lang} totals sentence is missing`);
  else {
    if (got.slice(0, 3).join() !== sums.join()) fail(`${lang} totals say ${got.slice(0, 3).join('/')}, lists hold ${sums.join('/')}`);
    if (got[3] !== 0) fail(`${lang} totals say ${got[3]} deferred, the rows have no deferred PRs`);
  }
}
for (const [lang, got] of [['English', s.enMembers], ['Chinese', s.zhMembers]]) {
  if (!got) fail(`the ${lang} membership sentence is missing`);
  else if (got.join() !== [memberships, distinct].join()) fail(`${lang} membership sentence says ${got.join('/')}, lists hold ${memberships}/${distinct}`);
}

// The classifications Voxt-185 turned on, plus #3285 drawn by Ch. 4 Step 7: the six shown PRs, and the two
// meeting-chain alternatives that stay omitted. Swapping any of these keeps the
// totals and both languages in step, so only a pinned set can catch it.
const SHOWN = { 2: ['3285'], 3: ['4589', '4650'], 4: ['4295', '4592'], 5: ['4497'] };
for (const [theme, list] of Object.entries(SHOWN)) {
  const got = (page.en[theme]?.classes.shown ?? []).slice().sort();
  if (got.join() !== list.slice().sort().join()) fail(`theme ${theme} shown must be exactly ${list.join(' ')}, the lists hold ${got.join(' ') || 'none'}`);
}
if (!(page.en[5]?.classes.shown ?? []).includes('4497')) fail('#4497 must stay shown (theme 5 first-request row)');
for (const pr of ['4640', '4644']) {
  if (!(page.en[4]?.classes.omitted ?? []).includes(pr)) fail(`#${pr} must stay omitted (theme 4 meeting chain; Ch. 15 shows the final transcript, not the chain)`);
  for (const c of ['shown', 'named only']) {
    if ((page.en[4]?.classes[c] ?? []).includes(pr)) fail(`#${pr} must not be ${c} (theme 4)`);
  }
}

// The plan's base table must be the current matrix minus the added memberships.
const baseOf = (theme, p) => ['shown', 'named only', 'omitted'].find((c) => (page.en[theme]?.classes[c] || []).includes(p));
const addedMembers = Object.entries(ADDED).flatMap(([theme, list]) => list.map((p) => baseOf(theme, p)));
const addedBy = (c) => addedMembers.filter((x) => x === c).length;
const base = [plan[1].length + plan[2].length + plan[3].length + plan[4].length + plan[5].length + plan[6].length, want[0] - addedBy('shown'), want[1] - addedBy('named only'), want[2] - addedBy('omitted'), 0];
const p = planBaseCounts();
if (addedMembers.some((c) => !c)) fail(`an added PR is not listed in any class: ${addedMembers.join()}`);
if (!p.base) fail('the plan base-counts sentence is missing');
else if (p.base.join() !== base.join()) fail(`the plan says base ${p.base.join('/')} (entries/shown/named/omitted/deferred), the lists give ${base.join('/')}`);
if (base[1] + base[2] + base[3] !== base[0]) fail(`base counts ${base.slice(1, 4).join('/')} do not sum to ${base[0]}`);
if (!p.matrix) fail('the plan matrix sentence is missing');
else if (p.matrix.join() !== [...want, distinct, memberships].join()) {
  fail(`the plan says the matrix is ${p.matrix.join('/')}, the lists give ${[...want, distinct, memberships].join('/')}`);
}

// The two landing facts Voxt-185 fixed, checked against the sources they cite.
const step = (md, n) => md.split(/^## /m).find((part) => part.startsWith(`Step ${n} of `)) ?? '';
const transcript = readFileSync(TRANSCRIPT, 'utf8');
for (const [lang, row] of [['en', page.en[6]], ['zh', page.zh[6]]]) {
  const text = row?.head ?? '';
  const facts = lang === 'en'
    ? [/Ch\. 16 Step 3/, /not-measured band is Step 6/]
    : [/第 16 章第 3 步/, /未测带在第 6 步/];
  if (!facts.every((re) => re.test(text))) fail(`theme 6 ${lang}: the landing row no longer places the band on Step 6: ${text.slice(0, 120)}`);
}
if (!/31 fixed recordings/.test(step(transcript, 3))) fail('Ch.16 Step 3 no longer draws the 31 fixed recordings');
if (/STILL OPEN/.test(step(transcript, 3))) fail('Ch.16 Step 3 now carries the not-measured band; it belongs to Step 6');
if (!/STILL OPEN/.test(step(transcript, 6))) fail('Ch.16 Step 6 no longer carries the not-measured band');
for (const [lang, row] of [['en', page.en[5]], ['zh', page.zh[5]]]) {
  const text = row?.head ?? '';
  const facts = lang === 'en'
    ? [/Ch\. 11 Step 4/, /first request/, /waits for ready/, /first text/, /idle again/]
    : [/第 11 章第 4 步/, /第一个请求/, /等就绪/, /第一段文字/, /又空闲/];
  if (!facts.every((re) => re.test(text))) fail(`theme 5 ${lang}: the landing row no longer describes the phase-changing first-request row: ${text.slice(0, 120)}`);
}
const c11 = readFileSync(CH11, 'utf8');
for (const line of ['first request · waits for ready', 'ready → first text back', 'request done · idle again',
  '第一个请求 · 等就绪', '就绪 → 返回第一段文字', '请求完成 · 又空闲', '1st request waits', '1st text back']) {
  if (!c11.includes(line)) fail(`Ch.11 Step 4 no longer draws the phase line "${line}"`);
}
if (!/Using a model starts its server; the first request waits for ready\./.test(c11)) {
  fail('Ch.11 Step 4 English caption no longer names the server start and the first request');
}

if (fails.length) {
  for (const f of fails) console.error('FAIL', f);
  process.exit(1);
}
console.log(`voxt coverage: ${sums[0]} shown / ${sums[1]} named only / ${sums[2]} omitted, ${distinct} distinct PRs in ${memberships} theme memberships, base ${base.join('/')} entries/shown/named/omitted/deferred, shown pinned to ${Object.values(SHOWN).flat().map((p) => '#' + p).join(' ')}, #4640/#4644 omitted, landing facts on Ch.11 Step 4 and Ch.16 Steps 3/6, ${chapters} chapters in the roster`);
