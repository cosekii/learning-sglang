// Speaker mute (Voxt Ch.36) audit:
//  - every step reaches all its phases, with the exact expected DOM state sequence
//  - visible stage text stays inside the SVG and never overlaps (any sampled phase)
//  - the phone stage keeps the mechanism, caption and controls in the first 844 px
//  - step 2's three cue bars share one ms->units scale
//  - step 1's mute marker is read from the visible DOM and sits on the SWITCH ON card
//    (desktop) / the column centre (phone); a left-card marker is a negative control
//  - step 3 never shows output=muted while the journal is absent; negative control
//  - step 4's default tag is read from the visible DOM and follows A then B
//  - step 5's pill note is gone and the restored pill is visible in the last two phases
//  - the deep drawer (1440 desktop, 360/390/430 phone) opens, takes focus, does not
//    overflow, and keeps visible SVG text >= 10 CSS px
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4833/learning-sglang').replace(/\/$/, '');
const STEPS = 6;
const PHASES = [3, 4, 8, 4, 5, 5];
const EXPECT = {
  1: { 'data-step0-waves': ['off', 'on', 'on'], 'data-step0-muted': ['off', 'off', 'on'] },
  2: { 'data-step1-mute': ['off', 'on', 'on', 'on'], 'data-step1-unmute': ['n/a', 'n/a', 'n/a', 'yes'] },
  3: { 'data-step2-output': ['unmuted', 'unmuted', 'muted', 'unmuted', 'unmuted', 'muted', 'muted', 'unmuted'],
       'data-step2-file': ['absent', 'written', 'written', 'deleted', 'written', 'written', 'kept', 'deleted'],
       'data-step2-actor': ['none', 'helper', 'helper', 'helper', 'helper', 'helper', 'none', 'next'] },
  4: { 'data-step3-claim': ['A', 'B', 'yielded', 'none'] },
  5: { 'data-step4-case': ['none', 'old', 'pill', 'cleared', 'timeout'], 'data-step4-pill': ['off', 'off', 'on', 'gone', 'gone'] },
  6: { 'data-step5-end': ['none', 'stop', 'cancel', 'fail', 'switch'] },
};

const sample = `(() => {
  const fig = document.querySelector('[data-animation-step]');
  if (!fig) return null;
  const svg = fig.querySelector('svg');
  const step = Number(fig.dataset.animationStep);
  const phase = Number(fig.dataset.animationPhase);
  const state = {};
  for (const a of svg.attributes) if (a.name.startsWith('data-step')) state[a.name] = a.value;
  const cues = [...svg.querySelectorAll('[data-cue-ms]')].map((e) => ({ ms: Number(e.dataset.cueMs), w: Number(e.getAttribute('width')) }));
  const vb = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((t) =>
    t.textContent.trim() && !t.closest('foreignObject') && !t.closest('defs') &&
    getComputedStyle(t).visibility !== 'hidden' && Number(getComputedStyle(t).opacity) > 0.05)
    .map((t) => { const r = t.getBoundingClientRect(); return { text: t.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height }; })
    .filter((r) => r.w > 0 && r.h > 0);
  const out = texts.filter((r) => r.x < vb.x - 1 || r.x + r.w > vb.x + vb.width + 1);
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const iw = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const ih = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (iw > 1 && ih > 1) overlaps.push(a.text + ' / ' + b.text);
  }
  const sizes = [...svg.querySelectorAll('text')].filter((t) =>
    t.textContent.trim() && !t.closest('defs') && getComputedStyle(t).visibility !== 'hidden' && Number(getComputedStyle(t).opacity) > 0.05)
    .map((t) => { const c = t.getScreenCTM(); const k = c ? Math.hypot(c.a, c.b) : 1; return parseFloat(getComputedStyle(t).fontSize) * k; });
  const rel = (el) => { const r = el.getBoundingClientRect(); return { cx: (r.x + r.width / 2 - vb.x) / vb.width, cy: (r.y + r.height / 2 - vb.y) / vb.height }; };
  const markerEl = svg.querySelector('[data-mute-marker]');
  const crossEl = svg.querySelector('[data-mute-cross]');
  const defEl = svg.querySelector('[data-default-tag]');
  const noteEl = svg.querySelector('[data-pill-note]');
  const backEl = svg.querySelector('[data-pill-back]');
  const endEl = svg.querySelector('[data-end-row="3"]');
  const dom = {
    marker: markerEl ? rel(markerEl) : null,
    cross: !!crossEl,
    default: defEl ? { label: defEl.getAttribute('data-default-tag'), ...rel(defEl) } : null,
    pillNote: !!noteEl,
    pillBack: backEl ? rel(backEl) : null,
    endSwitch: endEl ? endEl.textContent.trim() : null,
  };
  return { step, phase, state, cues, out, overlaps, loops: !!svg.querySelector('.loops'), minFont: Math.min(...sizes), dom };
})()`;

const layout = `(() => {
  const svg = document.querySelector('.viz svg').getBoundingClientRect();
  const cap = document.querySelector('.caption').getBoundingClientRect();
  const btns = [...document.querySelectorAll('button,a')].map((e) => e.getBoundingClientRect()).filter((r) => r.bottom > 0);
  return {
    svgTop: +svg.top.toFixed(2), svgBottom: +svg.bottom.toFixed(2), svgHeight: +svg.height.toFixed(2),
    captionTop: +cap.top.toFixed(2), captionBottom: +cap.bottom.toFixed(2),
    controlsBottom: +Math.max(...btns.map((r) => r.bottom)).toFixed(2),
    documentHeight: document.documentElement.scrollHeight,
    mechanismVisible: svg.top < 844 && svg.bottom > 0,
  };
})()`;

const drawer = `(() => {
  const panel = document.querySelector('#deep-panel');
  const body = panel?.querySelector('.deep-body');
  if (!panel || !panel.open || !body) return null;
  const svg = document.querySelector('.viz svg');
  const sizes = svg ? [...svg.querySelectorAll('text')].filter((t) =>
    t.textContent.trim() && !t.closest('defs') && getComputedStyle(t).visibility !== 'hidden' && Number(getComputedStyle(t).opacity) > 0.05)
    .map((t) => { const c = t.getScreenCTM(); const k = c ? Math.hypot(c.a, c.b) : 1; return parseFloat(getComputedStyle(t).fontSize) * k; }) : [];
  return {
    expanded: document.querySelector('.deep')?.getAttribute('aria-expanded'),
    focusInside: panel.contains(document.activeElement),
    bodyOverflow: body.scrollWidth - body.clientWidth,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    minFont: sizes.length ? Math.min(...sizes) : null,
  };
})()`;

function verify(step, seen) {
  const errs = [];
  const exp = EXPECT[step];
  if (!exp) return errs;
  for (let p = 0; p < PHASES[step - 1]; p++) {
    for (const key of Object.keys(exp)) {
      const got = seen.get(p)?.state[key];
      if (got === undefined) { errs.push(`step ${step} phase ${p}: missing ${key}`); continue; }
      if (got !== exp[key][p]) errs.push(`step ${step} phase ${p}: ${key}=${got} expected ${exp[key][p]}`);
    }
  }
  return errs;
}

const mutedAbsent = (o) => o.output === 'muted' && o.file === 'absent';

function muteSideErrors(isPhone, dom) {
  const errs = [];
  if (!dom || !dom.marker) { errs.push('no visible muted marker'); return errs; }
  if (isPhone) {
    if (dom.marker.cx < 0.3 || dom.marker.cx > 0.7) errs.push(`phone marker cx=${dom.marker.cx.toFixed(3)} not centred`);
  } else {
    if (dom.marker.cx < 0.55) errs.push(`marker cx=${dom.marker.cx.toFixed(3)} not on the SWITCH ON (right) card`);
    if (!dom.cross) errs.push('no cross beside the marker');
  }
  return errs;
}

const browser = await launch({ port: 9448 });
const failures = [];
const rows = [];
const layouts = [];
const drawers = [];
const negativeControls = { appGoneStillMuted: false, mutedBeforeWrite: false, muteMarkerLeft: false, collapsedNewSession: false };

try {
  const views = [
    { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
    { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
    { name: 'en-phone-360', lang: 'en', width: 360, height: 844, mobile: true },
    { name: 'en-phone-390', lang: 'en', width: 390, height: 844, mobile: true },
    { name: 'en-phone-430', lang: 'en', width: 430, height: 844, mobile: true },
    { name: 'zh-phone', lang: 'zh', width: 390, height: 844, mobile: true },
  ];
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
    await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
    for (const entry of ['direct', 'prev']) for (let s = 1; s <= STEPS; s++) {
      if (entry === 'direct') {
        await page.goto(`${base}/voxt/ch/speaker-mute/?step=${s}`);
      } else {
        await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
        await sleep(1200);
        for (let k = 1; k < s; k++) { await page.press('ArrowRight'); await sleep(250); }
        for (let w = 0; w < 20; w++) {
          const cur = await page.evaluate(`(()=>{const f=document.querySelector('[data-animation-step]');return f?Number(f.dataset.animationStep):-1})()`);
          if (cur === s - 1) break;
          await sleep(150);
        }
      }
      const seen = new Map();
      let last = -1, since = Date.now();
      const t0 = Date.now();
      while (Date.now() - t0 < 26000) {
        const r = await page.evaluate(sample);
        await sleep(120);
        if (!r) continue;
        if (r.step !== s - 1) continue;
        if (r.phase !== last) { last = r.phase; since = Date.now(); continue; }
        if (Date.now() - since < 700) continue;
        if (!seen.has(r.phase)) {
          seen.set(r.phase, { state: r.state, cues: r.cues, out: r.out, overlaps: r.overlaps, loops: r.loops, minFont: r.minFont, dom: r.dom });
          if (!r.loops) failures.push(`${view.name}/${entry} step ${s} phase ${r.phase}: no loop badge`);
          for (const t of r.out) failures.push(`${view.name}/${entry} step ${s} phase ${r.phase}: text out of svg: ${t.text}`);
          for (const o of r.overlaps) failures.push(`${view.name}/${entry} step ${s} phase ${r.phase}: text overlap: ${o}`);
        }
        if (seen.size === PHASES[s - 1]) break;
      }
      if (seen.size !== PHASES[s - 1]) failures.push(`${view.name}/${entry} step ${s}: saw ${seen.size}/${PHASES[s - 1]} phases`);
      for (const e of verify(s, seen)) failures.push(`${view.name}/${entry} ${e}`);

      if (s === 1) {
        // The marker is read from the actual visible DOM, not a self-reported attribute.
        for (let p = 0; p < PHASES[0]; p++) {
          const d = seen.get(p)?.dom;
          if (p < 2) {
            if (d?.marker) failures.push(`${view.name}/${entry} step1 phase ${p}: muted marker visible before phase 2`);
            if (d?.cross) failures.push(`${view.name}/${entry} step1 phase ${p}: cross visible before phase 2`);
          } else for (const e of muteSideErrors(view.mobile, d)) failures.push(`${view.name}/${entry} step1 phase ${p}: ${e}`);
        }
        if (view.name === 'zh-desktop' && entry === 'direct') {
          negativeControls.muteMarkerLeft = muteSideErrors(false, { marker: { cx: 0.289, cy: 0.4 }, cross: true }).length > 0;
          if (!negativeControls.muteMarkerLeft) failures.push('negative control: a left-card marker was accepted');
        }
      }
      if (s === 3 && view.name === 'zh-desktop' && entry === 'direct') {
        // The checker must reject the broken phase the first draft shipped:
        // app gone but the output still muted (now phase 3).
        const neg = new Map();
        for (const [p, v] of seen) neg.set(p, { state: { ...v.state } });
        if (neg.get(3)?.state) neg.get(3).state['data-step2-output'] = 'muted';
        negativeControls.appGoneStillMuted = verify(3, neg).length > 0;
        if (!negativeControls.appGoneStillMuted) failures.push('negative control: step 3 accepted app-gone while still muted');
        // Collapse the new session's write and mute into one phase (phase 4 muted) and reject it.
        const neg2 = new Map();
        for (const [p, v] of seen) neg2.set(p, { state: { ...v.state } });
        if (neg2.get(4)?.state) neg2.get(4).state['data-step2-output'] = 'muted';
        negativeControls.collapsedNewSession = verify(3, neg2).length > 0;
        if (!negativeControls.collapsedNewSession) failures.push('negative control: step 3 accepted a collapsed new-session write+mute');
      }
      if (s === 6) {
        const d = seen.get(PHASES[5] - 1)?.dom;
        if (!d?.endSwitch || !/back|恢复/i.test(d.endSwitch))
          failures.push(`${view.name}/${entry} step6 final: switch-off chip reads "${d?.endSwitch}", not output back`);
      }
      if (s === 3) {
        for (let p = 0; p < PHASES[2]; p++) {
          const st = seen.get(p)?.state;
          if (st && mutedAbsent({ output: st['data-step2-output'], file: st['data-step2-file'] }))
            failures.push(`${view.name}/${entry} step3 phase ${p}: output muted before the journal was written`);
        }
        negativeControls.mutedBeforeWrite = mutedAbsent({ output: 'muted', file: 'absent' });
        if (!negativeControls.mutedBeforeWrite) failures.push('negative control: muted+absent was accepted');
      }
      if (s === 4) {
        for (let p = 0; p < PHASES[3]; p++) {
          const d = seen.get(p)?.dom;
          const want = p === 0 ? 'A' : 'B';
          if (!d?.default) { failures.push(`${view.name}/${entry} step4 phase ${p}: no visible default tag`); continue; }
          if (d.default.label !== want) failures.push(`${view.name}/${entry} step4 phase ${p}: default tag ${d.default.label} expected ${want}`);
          const onSide = view.mobile
            ? (want === 'A' ? d.default.cy < 0.5 : d.default.cy > 0.5)
            : (want === 'A' ? d.default.cx < 0.5 : d.default.cx > 0.5);
          if (!onSide) failures.push(`${view.name}/${entry} step4 phase ${p}: default tag for ${want} is on the wrong side (${d.default.cx.toFixed(3)}, ${d.default.cy.toFixed(3)})`);
        }
      }
      if (s === 5) {
        for (let p = 0; p < PHASES[4]; p++) {
          const d = seen.get(p)?.dom;
          if (p === 2) {
            if (!d?.pillNote) failures.push(`${view.name}/${entry} step5 phase ${p}: the pill note is not visible`);
            if (d?.pillBack) failures.push(`${view.name}/${entry} step5 phase ${p}: the pill is already restored during the note`);
          } else {
            if (d?.pillNote) failures.push(`${view.name}/${entry} step5 phase ${p}: the pill note is still visible`);
            if (p >= 3 && !d?.pillBack) failures.push(`${view.name}/${entry} step5 phase ${p}: the restored pill is not visible`);
          }
        }
      }

      const states = [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => JSON.stringify(v.state));
      if (new Set(states).size < 2) failures.push(`${view.name}/${entry} step ${s}: state does not change`);
      if (s === 2) {
        const cues = seen.get(3)?.cues ?? [];
        const three = [400, 150, 300].map((ms) => cues.find((c) => c.ms === ms));
        if (three.some((c) => !c)) failures.push(`${view.name}/${entry} step 2: cue bars missing (${JSON.stringify(cues)})`);
        else {
          const scales = three.map((c) => c.w / c.ms);
          const spread = Math.max(...scales) - Math.min(...scales);
          if (spread > 0.02) failures.push(`${view.name}/${entry} step 2: cue scales differ ${spread.toFixed(3)} (${scales.map((x) => x.toFixed(3)).join(', ')})`);
        }
      }
      rows.push({ view: view.name, entry, step: s, phases: [...seen.keys()].sort(), states });
    }
    await page.close();
  }

  // Phone vertical budget: mechanism, caption and controls all in the first 844 px.
  // Both languages, both entries (direct URL and previous-step ArrowRight), verified at the final phase.
  const awaitFinal = async (page, s) => {
    const t0 = Date.now(); let seen = null;
    while (Date.now() - t0 < 15000) {
      seen = await page.evaluate(`(() => { const f = document.querySelector('[data-animation-step]'); return f ? [Number(f.dataset.animationStep), Number(f.dataset.animationPhase), Number(f.dataset.animationFinalPhase)] : null; })()`);
      if (seen && seen[0] === s - 1 && seen[1] === seen[2]) break;
      await sleep(100);
    }
    return seen;
  };
  for (const lang of ['en', 'zh']) for (const width of [360, 390, 430]) {
    const page = await browser.tab({ width, height: 844, mobile: true });
    await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    for (const entry of ['direct', 'prev']) {
      if (entry === 'direct') await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
      else { await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`); await sleep(600); }
      for (let s = 1; s <= STEPS; s++) {
        if (entry === 'direct') await page.goto(`${base}/voxt/ch/speaker-mute/?step=${s}`);
        else if (s > 1) await page.press('ArrowRight');
        const seen = await awaitFinal(page, s);
        if (!seen || seen[0] !== s - 1 || seen[1] !== seen[2]) { failures.push(`${lang}-${width}/${entry} step ${s}: phase never reached final (${JSON.stringify(seen)})`); continue; }
        const m = await page.evaluate(layout);
        layouts.push({ lang, width, entry, step: s, phase: seen[1], finalPhase: seen[2], ...m });
        if (!m.mechanismVisible) failures.push(`${lang}-${width}/${entry} step ${s}: mechanism not on the first screen`);
        if (m.captionTop >= 844) failures.push(`${lang}-${width}/${entry} step ${s}: caption starts at ${m.captionTop}`);
        if (m.controlsBottom > 844) failures.push(`${lang}-${width}/${entry} step ${s}: controls end at ${m.controlsBottom}`);
      }
    }
    await page.close();
  }

  // Drawer matrix: 1440 desktop and 360/390/430 phone.
  for (const view of [
    { name: 'en-desktop', lang: 'en', width: 1440, height: 900 },
    { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900 },
    { name: 'zh-360', lang: 'zh', width: 360, height: 844 },
    { name: 'zh-390', lang: 'zh', width: 390, height: 844 },
    { name: 'zh-430', lang: 'zh', width: 430, height: 844 },
  ]) {
    const page = await browser.tab({ width: view.width, height: view.height });
    await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '1')`);
    for (let s = 1; s <= STEPS; s++) {
      await page.goto(`${base}/voxt/ch/speaker-mute/?step=${s}`);
      await sleep(1800);
      const d = await page.evaluate(drawer);
      if (!d) { failures.push(`${view.name} step ${s}: drawer did not open`); continue; }
      if (d.expanded !== 'true') failures.push(`${view.name} step ${s}: aria-expanded=${d.expanded}`);
      if (!d.focusInside) failures.push(`${view.name} step ${s}: focus not inside the drawer`);
      if (d.bodyOverflow > 0) failures.push(`${view.name} step ${s}: deep body overflows ${d.bodyOverflow}px`);
      if (d.pageOverflow > 0) failures.push(`${view.name} step ${s}: page overflows ${d.pageOverflow}px`);
      if (d.minFont !== null && d.minFont < 10) failures.push(`${view.name} step ${s}: drawer-open SVG text ${d.minFont.toFixed(2)} CSS px`);
      drawers.push({ view: view.name, step: s, ...d });
    }
    await page.close();
  }
} finally {
  browser.close();
}

import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('.bot/out/speaker-mute-audit', { recursive: true });
writeFileSync('.bot/out/speaker-mute-audit/report.json', JSON.stringify({ rows, layouts, drawers, negativeControls, failures, failCount: failures.length }, null, 2));
console.log(JSON.stringify({ units: rows.length, layouts: layouts.length, drawers: drawers.length, negativeControls, failures, failCount: failures.length }, null, 2));
if (failures.length) process.exit(1);
