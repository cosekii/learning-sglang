// Voxt Ch.19 Step 6: deleting a history entry while its card is open keeps
// the card and a user name, clears only the automatic title; after a restart a
// card with no history entry cannot be rebuilt. Reads the rendered stage at
// step 6 in English desktop, Chinese desktop, English 390 and Chinese 390,
// plus the deep and MDX source. NEGATIVE=1 checks the pre-unit files at
// NEG_PIN. The model checks below mirror the pinned untitleSessions and
// restoreSessions distinction; they are not the app.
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
  ['component', text.component, 'delete one history entry, not the card: it stays'],
  ['component', text.component, 'only its automatic title goes; your name stays'],
  ['component', text.component, 'at the next start it cannot be rebuilt'],
  ['component', text.component, '删一条历史，不是删卡：卡片留下'],
  ['component', text.component, '只去掉自动标题；你改的名字留下'],
  ['component', text.component, '下次启动就重建不出来'],
  ['component', text.component, 'delete one entry, not the card: it stays'],
  ['component', text.component, "title goes, name stays; restart can't rebuild"],
  ['component', text.component, '删一条历史，不是删卡：卡片留下'],
  ['component', text.component, '标题走、名字留；重启建不回来'],
  ['deep en', text.deepEn, 'Delete an entry while its card is open'],
  ['deep en', text.deepEn, 'After a restart, a card with no history entry cannot be rebuilt'],
  ['deep zh', text.deepZh, '卡片开着时删掉它那条记录'],
  ['deep zh', text.deepZh, '没有历史记录的卡片重建不出来'],
  ['mdx', text.mdx, 'Deleting an entry whose card is open'],
  ['mdx', text.mdx, 'at the next start a card with no history entry cannot be rebuilt'],
  ['mdx', text.mdx, '卡片开着时删掉它那条记录'],
  ['mdx', text.mdx, '没有历史记录的卡片重建不出来'],
];
for (const [name, body, needle] of required) {
  if (!body.includes(needle)) failures.push(`${name}: missing "${needle}"`);
}
for (const [name, body] of Object.entries(text)) {
  for (const stale of ['card and title go', '卡和标题都走', '193-197']) {
    if (body.includes(stale)) failures.push(`${name}: stale "${stale}"`);
  }
}

// Pinned behaviour: untitleSessions clears title/titled only; the open card
// and the user name stay. restoreSessions rebuilds a card only from history.
const deleteEntry = (s) => ({ ...s, autoTitle: '', cardOnScreen: s.cardOnScreen, userName: s.userName, historyEntry: false });
const restart = (s) => ({ ...s, cardOnScreen: s.historyEntry, autoTitle: s.historyEntry ? s.autoTitle : '', userName: s.userName });
const behaviour = [];
const start = { cardOnScreen: true, historyEntry: true, autoTitle: 'Ann reply', userName: '' };
const afterDelete = deleteEntry(start);
behaviour.push(['delete keeps the open card', afterDelete.cardOnScreen === true]);
behaviour.push(['delete clears only the automatic title', afterDelete.autoTitle === '']);
behaviour.push(['delete keeps a user name', deleteEntry({ ...start, userName: 'Mine' }).userName === 'Mine']);
const afterRestart = restart(afterDelete);
behaviour.push(['restart cannot rebuild a card with no history entry', afterRestart.cardOnScreen === false]);
behaviour.push(['restart keeps a user name', restart(deleteEntry({ ...start, userName: 'Mine' })).userName === 'Mine']);
const wrongDelete = (s) => ({ ...s, cardOnScreen: false, autoTitle: '', historyEntry: false });
behaviour.push(['the old card-and-title rule fails the open-card check', wrongDelete(start).cardOnScreen !== true]);
for (const [name, ok] of behaviour) {
  if (!ok) failures.push(`behaviour: ${name}`);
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
  { name: 'en desktop', lang: 'en', width: 1440, needles: ['delete one history entry, not the card: it stays', 'only its automatic title goes; your name stays', 'at the next start it cannot be rebuilt'] },
  { name: 'zh desktop', lang: 'zh', width: 1440, needles: ['删一条历史，不是删卡：卡片留下', '只去掉自动标题；你改的名字留下', '下次启动就重建不出来'] },
  { name: 'en 390', lang: 'en', width: 390, needles: ['delete one entry, not the card: it stays', "title goes, name stays; restart can't rebuild"] },
  { name: 'zh 390', lang: 'zh', width: 390, needles: ['删一条历史，不是删卡：卡片留下', '标题走、名字留；重启建不回来'] },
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
