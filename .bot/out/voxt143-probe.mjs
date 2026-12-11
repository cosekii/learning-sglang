import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://127.0.0.1:4345/learning-sglang';
const url = `${base}/voxt/ch/meeting-speaker-labels/?step=1`;
const browser = await launch({ port: 9472 });
const failures = [];

async function check(label, width, height, lang) {
  const page = await browser.tab({ width, height, mobile: width < 600 });
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
  await page.goto(url);
  await sleep(3600);
  const text = await page.evaluate(`document.querySelector('figure.viz')?.textContent || ''`);
  const hasNewExample = /new constructed example|新构造例/.test(text);
  const hasNewMeeting = /new constructed 3-minute meeting|构造会议/.test(text);
  const hasFalse = /final lines \\(Ch\\. 13\\)|final \\(Ch\\. 13\\)|终稿行（第 13 章）|终稿（第 13 章）|plain transcript from Ch\\. 13|from Ch\\. 13, no tags|第 13 章那份无标签终稿|（第 13 章那份）/.test(text);
  const ok = hasNewExample && hasNewMeeting && !hasFalse;
  if (!ok) failures.push({ label, hasNewExample, hasNewMeeting, hasFalse });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label} newExample=${hasNewExample} newMeeting=${hasNewMeeting} falseCh13=${hasFalse}`);
  await page.close();
}

await check('en-desktop', 1440, 900, 'en');
await check('zh-desktop', 1440, 900, 'zh');
await check('zh-390', 390, 844, 'zh');

await browser.close();
if (failures.length) { console.log('FAILURES', JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('all clear');
