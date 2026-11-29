// Voxt 03 Steps 5-6 (high-pass, VAD) phase-by-phase mechanism audit.
// Needs the dev server on 4321. Run: node .bot/out/voxt03-steps56-audit.mjs
// Matrix: 2 steps x {en-desktop, zh-desktop, zh-390} x {direct, previous}
// entry, every phase captured. Checks identity, fonts, overlaps, overflow,
// the filter amplitudes, the per-panel VAD runs, the brackets and the scan
// cursor. NEGATIVE=0 skips the broken-mechanism controls; they run by default.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt03-steps56-audit';
const chapter = `${base}/voxt/ch/microphone-to-voice-frames/`;
const SHOTS = process.env.SHOTS === '1';
const NEGATIVE = process.env.NEGATIVE !== '0';
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const FINAL = { 5: 5, 6: 8 };
const HUM = 34;                // drawn 50 Hz input height
const CLEAR = 25;              // drawn 200 Hz input and output height
const RATIO = 10 ** (-16.4 / 20); // public 50 Hz response, about 0.151
const failures = [];
const rows = [];
mkdirSync(out, { recursive: true });

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const visible = (el) => {
    if (!el.textContent.trim()) return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible);
  const sizes = texts.filter((el) => !/^(loops|循环)$/.test(el.textContent.trim())).map((el) => {
    const ctm = el.getScreenCTM();
    return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
  });
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
      overlaps.push([boxes[i].el.textContent.trim().slice(0, 30), boxes[j].el.textContent.trim().slice(0, 30)]);
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1)
    .map(({ el }) => el.textContent.trim().slice(0, 40));
  const nums = (el) => (el.getAttribute('d') || '').match(/-?[\\d.]+/g)?.map(Number) ?? [];
  const waveAmps = [...svg.querySelectorAll('path')].filter((el) => !el.closest('marker'))
    .map(nums).filter((n) => n.length > 100)
    .map((n) => { const ys = n.filter((_, i) => i % 2 === 1); return Math.round((Math.max(...ys) - Math.min(...ys)) / 2 * 1000) / 1000; });
  const rects = [...svg.querySelectorAll('rect')];
  const bars = rects.filter((el) => el.getAttribute('rx') === '4').map((el) => ({
    fill: el.getAttribute('fill'), dash: el.getAttribute('stroke-dasharray'), opacity: el.getAttribute('opacity'),
    x: Number(el.getAttribute('x')), y: Number(el.getAttribute('y')),
    w: Number(el.getAttribute('width')), h: Number(el.getAttribute('height')),
  }));
  const cursors = rects.filter((el) => el.getAttribute('opacity') === '0.08').map((el) => ({
    x: Number(el.getAttribute('x')), y: Number(el.getAttribute('y')),
    w: Number(el.getAttribute('width')), h: Number(el.getAttribute('height')),
  }));
  const brackets = [...svg.querySelectorAll('path')]
    .filter((el) => el.getAttribute('fill') === 'none' && el.getAttribute('stroke') === 'var(--accent)' && /^M[\\d.]+,[\\d.]+ L[\\d.]+,[\\d.]+ L[\\d.]+,[\\d.]+ L[\\d.]+,[\\d.]+$/.test(el.getAttribute('d') || ''))
    .map((el) => { const n = nums(el); return { x0: Math.min(n[0], n[4]), x1: Math.max(n[0], n[4]), y: n[1] }; });
  const verdicts = texts.map((el) => el.textContent.trim()).filter((t) => /NOT YET|SPEECH|还不够|说话段/.test(t));
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow, waveAmps, bars, cursors, brackets, verdicts,
  };
})()`;

const waitPhase = async (page, target, step) => {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const st = await page.evaluate(readState);
    if (st.step === step && st.phase === target) return st;
    await sleep(100);
  }
  throw new Error(`phase ${target} of step index ${step} not reached`);
};

const barCenter = (b) => [b.x + b.w / 2, b.y + b.h / 2];
const nearestBar = (bars, x, y) => {
  let best = 0, bestD = Infinity;
  bars.forEach((b, i) => { const [bx, by] = barCenter(b); const d = (bx - x) ** 2 + (by - y) ** 2; if (d < bestD) { bestD = d; best = i; } });
  return best;
};
const cursorAt = (st) => st.cursors.length !== 1 ? st.cursors.length === 0 ? null : 'many*' : (() => {
  const c = st.cursors[0];
  const i = nearestBar(st.bars, c.x + c.w / 2, c.y + c.h / 2);
  return `${Math.floor(i / 3)}:${i % 3}`;
})();
const bracketPanels = (st) => st.brackets.map((b) => Math.floor(nearestBar(st.bars, (b.x0 + b.x1) / 2, b.y) / 3));
const span = (b) => b.x1 - b.x0;
const isJudged = (b) => b.dash === '3 3' || b.fill === 'var(--accent-soft)';
const isKept = (b) => b.fill === 'var(--accent-soft)';
const runOf = (st, pi) => {
  let run = 0;
  st.bars.slice(pi * 3, pi * 3 + 3).forEach((b) => { if (!isJudged(b)) return; run = isKept(b) ? run + 1 : 0; });
  return run;
};

const step5Issues = (sts) => {
  const issues = [];
  const amps = sts.map((s) => s.waveAmps);
  if (amps[0].length !== 1) issues.push(`phase 0 waves ${amps[0].length}, want 1`);
  else if (Math.abs(amps[0][0] - HUM) > 0.4) issues.push(`phase 0 input amp ${amps[0][0]}, want ${HUM}`);
  if (amps[1].length !== 2 || Math.abs(amps[1][1] - HUM) > 0.4) issues.push(`phase 1 copy ${JSON.stringify(amps[1])}, want full ${HUM}`);
  if (!(amps[2]?.[1] < amps[1]?.[1] - 1)) issues.push(`phase 2 copy ${amps[2]?.[1]} did not drop from ${amps[1]?.[1]}`);
  if (!(amps[3]?.[1] < amps[2]?.[1] - 1)) issues.push(`phase 3 copy ${amps[3]?.[1]} did not drop from ${amps[2]?.[1]}`);
  if (Math.abs((amps[3]?.[1] ?? 0) - HUM * RATIO) > 0.3) issues.push(`phase 3 copy ${amps[3]?.[1]}, want ${(HUM * RATIO).toFixed(2)}`);
  for (const p of [0, 1, 2, 3]) if (Math.abs((amps[p]?.[0] ?? 0) - HUM) > 0.4) issues.push(`phase ${p} input amp ${amps[p]?.[0]} changed`);
  if (amps[5].length !== 4) issues.push(`final waves ${amps[5].length}, want 4`);
  else {
    if (Math.abs(amps[5][1] - HUM * RATIO) > 0.3) issues.push(`final hum copy ${amps[5][1]}, want ${(HUM * RATIO).toFixed(2)}`);
    if (Math.abs(amps[5][2] - CLEAR) > 0.4 || Math.abs(amps[5][3] - CLEAR) > 0.4) issues.push(`final 200 Hz amps ${amps[5][2]}/${amps[5][3]}, want ${CLEAR}/${CLEAR}`);
  }
  return issues;
};

const RUNS = [[0, 0], [0, 0], [1, 0], [0, 0], [0, 0], [0, 1], [0, 2], [0, 3], [0, 3]];
const CURSOR = [null, null, '0:0', '0:1', '0:2', '1:0', '1:1', '1:2', null];
const step6Issues = (sts) => {
  const issues = [];
  for (let p = 0; p <= 8; p++) {
    const got = [runOf(sts[p], 0), runOf(sts[p], 1)];
    if (got[0] !== RUNS[p][0] || got[1] !== RUNS[p][1]) issues.push(`phase ${p} runs ${got}, want ${RUNS[p]}`);
    const cur = cursorAt(sts[p]);
    if (cur !== CURSOR[p]) issues.push(`phase ${p} cursor ${JSON.stringify(cur)}, want ${JSON.stringify(CURSOR[p])}`);
  }
  if (sts[3].brackets.length || sts[4].brackets.length) issues.push(`one-click bracket survived the quiet slices: ${sts[3].brackets.length}/${sts[4].brackets.length}`);
  if (sts[2].brackets.length !== 1 || bracketPanels(sts[2])[0] !== 0) issues.push(`phase 2 bracket ${JSON.stringify(bracketPanels(sts[2]))}, want one on panel 0`);
  const right = [5, 6, 7, 8].map((p) => sts[p].brackets);
  right.forEach((b, i) => {
    if (b.length !== 1 || bracketPanels(sts[i + 5])[0] !== 1) issues.push(`phase ${i + 5} brackets ${JSON.stringify(bracketPanels(sts[i + 5]))}, want one on panel 1`);
  });
  if (right.every((b) => b.length === 1)) {
    const sp = right.slice(0, 3).map((b) => span(b[0]));
    if (!(sp[1] > sp[0] && sp[2] > sp[1])) issues.push(`right bracket spans ${JSON.stringify(sp)}, want growing`);
  }
  // The left run ends at zero, so its verdict must name the earlier longest run, not claim a current one.
  const leftVerdict = sts[8].verdicts.find((v) => /NOT YET|还不够/.test(v)) ?? '';
  const rightVerdict = sts[8].verdicts.find((v) => /SPEECH|说话段/.test(v)) ?? '';
  if (!/longest run|最长连续/.test(leftVerdict)) issues.push(`left verdict "${leftVerdict}" does not label the 20 ms as the longest run`);
  if (!/1 × 20/.test(leftVerdict)) issues.push(`left verdict "${leftVerdict}" lost the one-slice count`);
  if (/^1 × /.test(leftVerdict)) issues.push(`left verdict "${leftVerdict}" reads as the current run`);
  if (!/3 × 20 = 60/.test(rightVerdict)) issues.push(`right verdict "${rightVerdict}" lost 3 × 20 = 60 ms`);
  return issues;
};

const mutateWave = `(() => {
  const waves = [...document.querySelectorAll('.viz svg path')].filter((p) => !p.closest('marker') && ((p.getAttribute('d') || '').match(/-?[\\d.]+/g) || []).length > 100);
  if (waves.length < 2) return 'no pair';
  waves[1].setAttribute('d', waves[0].getAttribute('d'));
  return 'copied input height onto the copy';
})()`;
const mutateVerdict = `(() => {
  const t = [...document.querySelectorAll('.viz svg text')].find((el) => /NOT YET/.test(el.textContent));
  if (!t) return 'no verdict';
  t.textContent = '1 × 20 = 20 ms < 60 ms · NOT YET';
  return 'restored the unlabelled verdict';
})()`;
const mutateBar = `(() => {
  const bars = [...document.querySelectorAll('.viz svg rect')].filter((el) => el.getAttribute('rx') === '4');
  if (bars.length < 3) return 'no bars';
  bars[0].setAttribute('fill', 'var(--bg)');
  bars[0].setAttribute('stroke', 'var(--line)');
  bars[0].setAttribute('stroke-dasharray', '3 3');
  bars[0].setAttribute('opacity', '0.55');
  return 'made the loud slice look skipped';
})()`;

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const statesFor = {};
try {
  for (const step of [5, 6]) {
    for (const view of views) {
      for (const entry of ['direct', 'previous']) {
        const name = `${view.name}-${entry}-s${step}`;
        const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        if (entry === 'direct') {
          await page.goto(`${chapter}?step=${step}`);
        } else {
          await page.goto(`${chapter}?step=${step - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        const states = [];
        for (let p = 0; p <= FINAL[step]; p++) {
          const st = await waitPhase(page, p, step - 1);
          states.push(st);
          if (SHOTS) writeFileSync(join(out, `${name}-p${p}.png`), await page.screenshot());
        }
        await page.close();
        statesFor[name] = states;
        const first = states[0], last = states[states.length - 1];
        if (first.missing) { failures.push(`${name}: viz missing`); continue; }
        if (last.step !== step - 1) failures.push(`${name}: step attr ${last.step} != ${step - 1}`);
        if (!last.counter?.startsWith(`0${step} /`)) failures.push(`${name}: counter "${last.counter}"`);
        if (last.lang !== view.lang) failures.push(`${name}: lang ${last.lang}`);
        for (let p = 0; p < states.length; p++) {
          const st = states[p];
          const tag = `${name}-p${p}`;
          if (st.finalPhase !== FINAL[step]) failures.push(`${tag}: final-phase attr ${st.finalPhase} != ${FINAL[step]}`);
          if (view.name !== 'zh-390' && st.minFont !== null && st.minFont < 10) failures.push(`${tag}: minFont ${st.minFont}`);
          if (st.overlaps.length) failures.push(`${tag}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
          if (st.overflow.length) failures.push(`${tag}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
        }
        if (last.phase !== FINAL[step]) failures.push(`${name}: last phase ${last.phase} != ${FINAL[step]}`);
        const issues = step === 5 ? step5Issues(states) : step6Issues(states);
        for (const i of issues) failures.push(`${name}: ${i}`);
        rows.push({ name, step, phases: states.length, issues: issues.length, minFont: last.minFont });
      }
    }
  }

  if (NEGATIVE) {
    // A broken mechanism must fail the same check the live matrix uses. Each
    // control mutates the DOM and reads it back in one evaluate, so a phase
    // change cannot restore the mutation between the two calls.
    const control = async (step, target, mutation, checker, baseline) => {
      for (let attempt = 0; attempt < 3; attempt++) {
        const page = await browser.tab({ width: 1440, height: 900 });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', 'en')`);
        await page.goto(`${chapter}?step=${step}`);
        const states = [];
        let mutated = null;
        for (let p = 0; p <= FINAL[step]; p++) {
          const st = await waitPhase(page, p, step - 1);
          if (p === target) {
            mutated = await page.evaluate(`(() => { ${mutation}; return ${readState}; })()`);
            states.push(mutated);
          } else states.push(st);
        }
        await page.close();
        if (mutated?.phase === target) return { issues: checker(states), baseline: checker(baseline).length };
      }
      return null;
    };
    const base5 = statesFor['en-desktop-direct-s5'];
    const base6 = statesFor['en-desktop-direct-s6'];
    const c5 = await control(5, 3, mutateWave, step5Issues, base5);
    if (c5 === null) failures.push('negative control: could not pin step 5 phase 3');
    else if (c5.baseline !== 0) failures.push(`negative control: baseline step 5 fails (${c5.baseline})`);
    else if (c5.issues.length === 0) failures.push('negative control: a constant-height copy passed the filter check');
    else console.log(`negative control ok: constant copy rejected (${c5.issues.length} issue(s): ${c5.issues[0]})`);
    const c6 = await control(6, 2, mutateBar, step6Issues, base6);
    if (c6 === null) failures.push('negative control: could not pin step 6 phase 2');
    else if (c6.baseline !== 0) failures.push(`negative control: baseline step 6 fails (${c6.baseline})`);
    else if (c6.issues.length === 0) failures.push('negative control: a loud slice drawn as skipped passed the run check');
    else console.log(`negative control ok: loud slice drawn as skipped rejected (${c6.issues.length} issue(s): ${c6.issues[0]})`);
    const c7 = await control(6, 8, mutateVerdict, step6Issues, base6);
    if (c7 === null) failures.push('negative control: could not pin step 6 phase 8');
    else if (c7.baseline !== 0) failures.push(`negative control: baseline step 6 fails (${c7.baseline})`);
    else if (c7.issues.length === 0) failures.push('negative control: an unlabelled one-slice verdict passed the verdict check');
    else console.log(`negative control ok: unlabelled verdict rejected (${c7.issues.length} issue(s): ${c7.issues[0]})`);
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ rows, failures }, null, 2));
console.log(`groups: ${rows.length}, states: ${rows.reduce((n, r) => n + r.phases, 0)}, failures: ${failures.length}`);
for (const f of failures) console.log(`FAIL ${f}`);
process.exit(failures.length ? 1 : 0);
