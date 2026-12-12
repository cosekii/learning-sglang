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
  ['component', text.component, 'a card\'s text lives only in history'],
  ['component', text.component, 'HISTORY = THE LIST OF PAST DICTATIONS'],
  ['component', text.component, 'delete one entry: open card stays; name stays'],
  ['component', text.component, 'two turns: delete one, one stays; title stays'],
  ['component', text.component, 'no turns left: title goes; restart cannot rebuild'],
  ['component', text.component, '卡片的文字只在历史里'],
  ['component', text.component, '历史 = 过去听写的清单'],
  ['component', text.component, '删一条：开着的卡和名字留下'],
  ['component', text.component, '两轮删一轮：还剩一轮，标题还在'],
  ['component', text.component, '一轮不剩：标题才走；重启也建不回来'],
  ['component', text.component, 'delete: card, name stay; history = past dictations'],
  ['component', text.component, 'two turns: one left, title stays'],
  ['component', text.component, 'no turns: title goes, can\'t rebuild'],
  ['component', text.component, '删一条：卡和名字留下；历史 = 过去听写'],
  ['component', text.component, '两轮删一轮：还剩一轮，标题还在'],
  ['component', text.component, '一轮不剩：标题走，重启建不回来'],
  ['deep en', text.deepEn, 'only when that conversation has no history entries left'],
  ['deep en', text.deepEn, 'A turn left in the history still rebuilds the card'],
  ['deep zh', text.deepZh, '只有这段对话一条历史都不剩'],
  ['deep zh', text.deepZh, '历史里还剩轮次时重启仍能重建卡片'],
  ['mdx', text.mdx, 'only when that conversation has no history entries left'],
  ['mdx', text.mdx, 'a turn left in the history still rebuilds the card'],
  ['mdx', text.mdx, '只有这段对话一条历史都不剩'],
  ['mdx', text.mdx, '历史里还剩轮次时重启仍能重建卡片'],
];
for (const [name, body, needle] of required) {
  if (!body.includes(needle)) failures.push(`${name}: missing "${needle}"`);
}
for (const [name, body] of Object.entries(text)) {
  for (const stale of ['card and title go', '卡和标题都走', 'at the next start it cannot be rebuilt', '下次启动就重建不出来', '193-197']) {
    if (body.includes(stale)) failures.push(`${name}: stale "${stale}"`);
  }
}

// Pinned behaviour: `untitleSessions` clears title/titled only when the
// conversation has zero history entries left (`session_keep.go:223`); the open
// card and the user name stay. `restoreSessions` rebuilds from any remaining
// turn; with none, the card cannot come back. Two turns deleting one is
// `TestReopenCardWithoutDeletedTurn` (`session_reopen_test.go:376-389`).
const deleteEntry = (s, i = 0) => {
  const history = s.history.filter((_, n) => n !== i);
  return { ...s, history, autoTitle: history.length === 0 ? '' : s.autoTitle };
};
const restart = (s) => {
  const rebuilt = s.history.length > 0;
  return { ...s, cardOnScreen: rebuilt, autoTitle: rebuilt ? s.autoTitle : '' };
};
const behaviour = [];
const start = { cardOnScreen: true, history: ['one', 'two'], autoTitle: 'Ann reply', userName: 'Mine' };
const afterFirst = deleteEntry(start);
behaviour.push(['two turns minus one keeps the card', afterFirst.cardOnScreen === true]);
behaviour.push(['two turns minus one keeps the automatic title', afterFirst.autoTitle === 'Ann reply']);
behaviour.push(['two turns minus one keeps the user name', afterFirst.userName === 'Mine']);
const restartWithTurn = restart(afterFirst);
behaviour.push(['a turn left in history rebuilds the card', restartWithTurn.cardOnScreen === true]);
behaviour.push(['a rebuilt card keeps the automatic title', restartWithTurn.autoTitle === 'Ann reply']);
const afterLast = deleteEntry(afterFirst);
behaviour.push(['the last turn clears the automatic title', afterLast.autoTitle === '']);
const restartWithout = restart(afterLast);
behaviour.push(['no turn left cannot rebuild the card', restartWithout.cardOnScreen === false]);
const oldClearOnAnyDelete = (s) => ({ ...deleteEntry(s), autoTitle: '' });
behaviour.push(['clearing the title after any delete fails the two-turn case', oldClearOnAnyDelete(start).autoTitle !== 'Ann reply']);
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
  { name: 'en desktop', lang: 'en', width: 1440, needles: ['delete one entry: open card stays; name stays', 'two turns: delete one, one stays; title stays', 'no turns left: title goes; restart cannot rebuild'] },
  { name: 'zh desktop', lang: 'zh', width: 1440, needles: ['删一条：开着的卡和名字留下', '两轮删一轮：还剩一轮，标题还在', '一轮不剩：标题才走；重启也建不回来'] },
  { name: 'en 390', lang: 'en', width: 390, needles: ['delete: card, name stay; history = past dictations', 'two turns: one left, title stays', "no turns: title goes, can't rebuild"] },
  { name: 'zh 390', lang: 'zh', width: 390, needles: ['删一条：卡和名字留下；历史 = 过去听写', '两轮删一轮：还剩一轮，标题还在', '一轮不剩：标题走，重启建不回来'] },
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
