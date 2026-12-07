import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = 'http://localhost:4321/learning-sglang';
const slug = 'microphone-inputs';
const PHASES = [4, 4, 5, 5];
const entries = [];
const failures = [];

const assert = (entry, step, phase, ok, msg) => {
  if (!ok) failures.push({ entry, step, phase, msg });
};

const readState = (tab) => tab.evaluate(`(() => {
  const svg = document.querySelector('.viz svg');
  const fig = document.querySelector('.viz');
  const attr = (n) => svg?.getAttribute(n) ?? '';
  const fattr = (n) => fig?.getAttribute(n) ?? '';
  const text = (svg?.textContent ?? '').replace(/\\s+/g, ' ');
  return {
    chosen: attr('data-chosen'), firstAudio: attr('data-first-audio'),
    engine: attr('data-engine'), hold: attr('data-hold'),
    silent: attr('data-silent'), lost: attr('data-lost'),
    tries: [...document.querySelectorAll('[data-try]')].length,
    zeros: document.querySelector('[data-zeros]')?.getAttribute('data-zeros') ?? '',
    phase: fattr('data-animation-phase'), step: fattr('data-animation-step'),
    text,
  };
})()`);

const check = (entry, step, phase, st, lang = 'en') => {
  assert(entry, step, phase, st.step === String(step - 1), `step attr ${st.step}`);
  assert(entry, step, phase, st.phase === String(phase), `phase attr ${st.phase}`);
  if (step === 1) {
    assert(entry, step, phase, st.chosen === (phase >= 2 ? 'usb' : ''), `chosen ${st.chosen}`);
    assert(entry, step, phase, st.firstAudio === (phase >= 3 ? 'in' : 'wait'), `firstAudio ${st.firstAudio}`);
    if (phase >= 3) assert(entry, step, phase, st.text.includes('200–400 ms'), 'missing 200–400 ms');
    if (phase >= 3) assert(entry, step, phase, st.text.includes(lang === 'zh' ? '正在启动麦克风' : 'Starting the microphone'), 'missing notice');
  } else if (step === 2) {
    assert(entry, step, phase, st.engine === (phase >= 1 ? 'ready' : 'new'), `engine ${st.engine}`);
    if (phase >= 1) assert(entry, step, phase, st.text.includes('280 ms'), 'missing 280 ms');
    if (phase >= 3) assert(entry, step, phase, st.text.includes('370–450 ms'), 'missing 370–450');
    assert(entry, step, phase, st.text.includes(lang === 'zh' ? '配置一变就丢掉' : 'configuration change'), 'missing config change');
  } else if (step === 3) {
    assert(entry, step, phase, st.zeros === (phase >= 1 ? 'yes' : 'no'), `zeros ${st.zeros}`);
    assert(entry, step, phase, st.hold === (phase >= 2 && phase <= 3 ? 'on' : 'off'), `hold ${st.hold}`);
    assert(entry, step, phase, st.text.includes('44.1 kHz'), 'missing 44.1 kHz');
    assert(entry, step, phase, st.text.includes(lang === 'zh' ? '20 秒' : '20 s'), 'missing 20 s');
    if (phase >= 1) assert(entry, step, phase, st.text.includes(lang === 'zh' ? '0.5 秒零' : '0.5 s of zeros'), 'missing 0.5 s zeros');
  } else {
    assert(entry, step, phase, Number(st.silent) === phase, `silent ${st.silent}`);
    assert(entry, step, phase, st.tries === 3, `tries ${st.tries}`);
    assert(entry, step, phase, st.lost === (phase >= 4 ? 'yes' : 'no'), `lost ${st.lost}`);
    if (phase >= 2) assert(entry, step, phase, st.text.includes(lang === 'zh' ? '重建 2 → 默认' : 'rebuild #2 → default'), 'missing rebuild 2');
    if (phase >= 3) assert(entry, step, phase, st.text.includes('noCallback'), 'missing noCallback');
    if (phase >= 4) assert(entry, step, phase, st.text.includes(lang === 'zh' ? '列表里下一个' : 'next in list'), 'missing next in list');
  }
};

// A baseline state for each step that passes, then one defect, to prove each check is live.
const neg = [];
const baseStates = [
  { step: '0', phase: '3', chosen: 'usb', firstAudio: 'in', engine: 'new', hold: 'off', silent: '0', lost: 'no', tries: 0, zeros: '', text: '200–400 ms Starting the microphone' },
  { step: '1', phase: '3', chosen: '', firstAudio: 'wait', engine: 'ready', hold: 'off', silent: '0', lost: 'no', tries: 0, zeros: '', text: '280 ms 370–450 ms configuration change' },
  { step: '2', phase: '2', chosen: '', firstAudio: 'wait', engine: 'new', hold: 'on', silent: '0', lost: 'no', tries: 0, zeros: 'yes', text: '44.1 kHz 20 s 0.5 s of zeros' },
  { step: '3', phase: '4', chosen: '', firstAudio: 'wait', engine: 'new', hold: 'off', silent: '4', lost: 'yes', tries: 3, zeros: '', text: 'rebuild #2 → default noCallback next in list' },
];
const defects = [
  [0, { chosen: '' }, 'chosen'],
  [0, { firstAudio: 'wait' }, 'firstAudio'],
  [1, { engine: 'new' }, 'engine'],
  [1, { text: '280 ms configuration change' }, '370–450'],
  [2, { hold: 'off' }, 'hold'],
  [2, { zeros: 'no' }, 'zeros'],
  [2, { text: '44.1 kHz 20 s' }, '0.5 s'],
  [3, { silent: '3' }, 'silent'],
  [3, { tries: 2 }, 'tries'],
  [3, { lost: 'no' }, 'lost'],
  [3, { text: 'rebuild #2 → default next in list' }, 'noCallback'],
];
for (const [step, patch, label] of defects) {
  const b = { ...baseStates[step], ...patch };
  const before = failures.length;
  check('negative', step + 1, Number(b.phase), b);
  const caught = failures.length > before;
  neg.push({ step, label, caught });
  failures.length = before;
}

const b = await launch({ port: 9344, width: 1440, height: 900 });
try {
  const views = [
    { name: 'en-desktop', lang: 'en', width: 1440, height: 900 },
    { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900 },
    { name: 'zh-phone', lang: 'zh', width: 390, height: 844 },
  ];
  for (let step = 1; step <= 4; step++) {
    for (const v of views) {
      const modes = step === 1 ? ['direct'] : ['direct', 'previous'];
      for (const mode of modes) {
        const tab = await b.tab({ width: v.width, height: v.height });
        await tab.goto(`${BASE}/voxt/ch/${slug}/?step=1`);
        await tab.evaluate(`localStorage.setItem('lang','${v.lang}')`);
        await tab.goto(`${BASE}/voxt/ch/${slug}/?step=1`);
        if (mode === 'direct') await tab.goto(`${BASE}/voxt/ch/${slug}/?step=${step}`);
        else { await tab.goto(`${BASE}/voxt/ch/${slug}/?step=${step - 1}`); await sleep(1400); await tab.press('ArrowRight'); }
        await sleep(500);
        for (let phase = 0; phase < PHASES[step - 1]; phase++) {
          const until = Date.now() + 9000;
          let st;
          for (;;) {
            st = await readState(tab);
            if (st.phase === String(phase) && st.step === String(step - 1)) break;
            if (Date.now() > until) break;
            await sleep(120);
          }
          const entry = `${v.name}-${mode}`;
          entries.push({ entry, step, phase, state: st });
          check(entry, step, phase, st, v.lang);
        }
        await tab.close();
      }
    }
  }
} finally {
  await b.close();
}

mkdirSync('.bot/out/microphone-inputs-audit', { recursive: true });
const report = { entries: entries.length, states: entries.length, failures, negativeControls: neg, negativeAllCaught: neg.every((n) => n.caught) };
writeFileSync('.bot/out/microphone-inputs-audit/report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(failures.length || !report.negativeAllCaught ? 1 : 0);
