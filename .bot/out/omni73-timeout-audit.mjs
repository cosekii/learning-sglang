// Verify Omni 05 Step 7's no-ACK timeout mechanism and deep drawer.
// Stage: LANG=en|zh WIDTH=1440|390 ENTRY=direct|prev MODE=stage BASE=http://localhost:4844/learning-sglang node .bot/out/omni73-timeout-audit.mjs
// Deep:  LANG=en|zh WIDTH=1440|360|390|430 MODE=deep BASE=http://localhost:4844/learning-sglang node .bot/out/omni73-timeout-audit.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4844/learning-sglang').replace(/\/$/, '');
const mode = process.env.MODE === 'deep' ? 'deep' : 'stage';
const lang = process.env.LANG === 'zh' ? 'zh' : 'en';
const entry = process.env.ENTRY === 'prev' ? 'prev' : 'direct';
const width = Number(process.env.WIDTH) || 1440;
const height = width <= 900 ? 844 : 900;
const phone = width <= 900;
const out = process.env.OUT || `.bot/out/omni73-timeout-${mode}-${lang}-${width}-${entry}`;
mkdirSync(out, { recursive: true });
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const browser = await launch({ width, height });
const states = [];

try {
  const page = await browser.tab({ width, height, mobile: phone });
  await page.goto(`${base}/omni/ch/05-data-lifetime/?step=1`);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  if (mode === 'stage' && entry === 'prev') {
    await page.goto(`${base}/omni/ch/05-data-lifetime/?step=6`);
    await sleep(900);
    const previous = await page.evaluate(`({ counter: document.querySelector('.counter')?.textContent, caption: document.querySelector('.caption')?.textContent, footnote: [...document.querySelectorAll('svg .footnote')].map((el) => el.textContent).join(' ') })`);
    check(previous.counter?.trim() === '06 / 07', `previous identity: ${previous.counter}`);
    check(previous.footnote.includes('no ACK') || previous.footnote.includes('没有 ACK'), `Step 6 does not hand off to no-ACK: ${previous.footnote}`);
    await page.press('ArrowRight');
  } else {
    await page.goto(`${base}/omni/ch/05-data-lifetime/?step=7`);
  }
  await sleep(900);

  if (mode === 'deep') {
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(400);
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const button = document.querySelector('button.deep');
      const bounds = body?.getBoundingClientRect();
      const offenders = [...(body?.querySelectorAll('.katex-display, table, code') || [])].filter((el) => {
        const r = el.getBoundingClientRect();
        return bounds && (r.left < bounds.left - 1 || r.right > bounds.right + 1);
      }).map((el) => el.tagName + ':' + el.textContent.slice(0, 80));
      const svg = document.querySelector('.viz svg');
      const sizes = [...svg.querySelectorAll('text')].filter((el) => {
        for (let node = el, opacity = 1; node && node !== svg; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden') return false;
          opacity *= Number(style.opacity);
          if (opacity < 0.05) return false;
        }
        return true;
      }).map((el) => {
        const ctm = el.getScreenCTM();
        return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
      });
      return {
        expanded: button?.getAttribute('aria-expanded'),
        open: panel?.open,
        focusInside: panel?.contains(document.activeElement),
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        offenders,
        katexErrors: body?.querySelectorAll('.katex-error').length,
        text: body?.textContent.replace(/\\s+/g, ' ').trim(),
        minStageFont: Math.min(...sizes),
      };
    })()`);
    check(state.expanded === 'true' && state.open, `drawer not open: ${JSON.stringify(state)}`);
    check(state.focusInside, 'focus did not enter drawer');
    check(state.bodyOverflow <= 1 && state.pageOverflow <= 1, `drawer overflow: ${JSON.stringify(state)}`);
    check(state.offenders.length === 0, `drawer offenders: ${state.offenders.join(', ')}`);
    check(state.katexErrors === 0, `KaTeX errors: ${state.katexErrors}`);
    check(state.text.includes('ack_timeout_s = 30 s') && state.text.includes('TimeoutError'), 'Step 7 deep content missing');
    check(state.minStageFont >= 10, `stage font with drawer open: ${state.minStageFont}`);
    writeFileSync(join(out, `s7-deep-${lang}-${width}.png`), await page.screenshot());
    await page.press('Tab');
    check(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`), 'Tab escaped drawer');
    await page.press('Escape');
    await sleep(200);
    check(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`), 'Escape did not close and return focus');
    states.push(state);
    await page.close();
  } else {
    const finalPhase = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-final-phase'))`);
    check(finalPhase === 7, `expected final phase 7, got ${finalPhase}`);
    let previousSignature = null;
    for (let target = 0; target <= 7; target++) {
      await page.evaluate(`new Promise((resolve, reject) => {
        const root = document.querySelector('.viz');
        const deadline = Date.now() + 20000;
        const poll = () => {
          if (root?.getAttribute('data-animation-step') === '6' && root?.getAttribute('data-animation-phase') === '${target}') { resolve(true); return; }
          if (Date.now() > deadline) { reject(new Error('phase wait timed out: ${target}')); return; }
          setTimeout(poll, 30);
        };
        poll();
      })`);
      await sleep(300);
      const state = await page.evaluate(`(() => {
        const root = document.querySelector('.viz');
        const svg = root.querySelector('svg');
        const opacity = (el) => {
          let value = 1;
          for (let node = el; node && node !== svg; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden') return 0;
            value *= Number(style.opacity);
          }
          return value;
        };
        const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.05);
        const shapes = [...svg.querySelectorAll('rect,line,path')].filter((el) => !el.closest('defs,marker') && opacity(el) >= 0.05);
        const sizes = texts.map((el) => {
          const ctm = el.getScreenCTM();
          return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
        });
        const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
        const overlaps = [];
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i].rect, b = boxes[j].rect;
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([boxes[i].el.textContent, boxes[j].el.textContent]);
        }
        const svgRect = svg.getBoundingClientRect();
        const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el }) => el.textContent.trim());
        const panelOverflow = [...svg.querySelectorAll('[data-timeout]')].flatMap((group) => {
          const panel = group.querySelector('rect').getBoundingClientRect();
          return [...group.querySelectorAll('text')].filter((el) => opacity(el) >= 0.05).filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < panel.left - 1 || r.right > panel.right + 1 || r.top < panel.top - 1 || r.bottom > panel.bottom + 1;
          }).map((el) => group.getAttribute('data-timeout') + ':' + el.textContent.trim());
        });
        const cap = document.querySelector('.caption'), span = cap?.querySelector('span');
        const capLines = span ? Math.round(span.getBoundingClientRect().height / parseFloat(getComputedStyle(cap).lineHeight)) : 0;
        const controls = document.querySelector('.controls')?.getBoundingClientRect();
        return {
          step: Number(root.getAttribute('data-animation-step')) + 1,
          phase: Number(root.getAttribute('data-animation-phase')),
          counter: document.querySelector('.counter')?.textContent.trim(),
          aria: svg.getAttribute('aria-label') || '',
          caption: cap?.textContent.replace(/\\s+/g, ' ').trim() || '',
          capLines,
          text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
          groups: Object.fromEntries([...svg.querySelectorAll('[data-timeout]')].map((group) => [group.getAttribute('data-timeout'), [...group.querySelectorAll('text')].filter((el) => opacity(el) >= 0.05).map((el) => el.textContent.trim().replace(/\\s+/g, ' '))])),
          minFont: Math.min(...sizes),
          overlaps,
          overflow,
          panelOverflow,
          pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          svgHeight: svgRect.height,
          captionY: cap?.getBoundingClientRect().y,
          controlsBottom: controls?.bottom,
          documentHeight: document.documentElement.scrollHeight,
          mechanism: { texts: texts.map((el) => [el.textContent.trim(), Math.round(opacity(el) * 100) / 100]), shapes: shapes.map((el) => [el.outerHTML, Math.round(opacity(el) * 100) / 100]) },
        };
      })()`);
      check(state.step === 7 && state.phase === target && state.counter === '07 / 07', `identity at phase ${target}: ${state.counter}`);
      check(state.minFont >= 10, `font at phase ${target}: ${state.minFont}`);
      check(state.overlaps.length === 0, `overlaps at phase ${target}: ${JSON.stringify(state.overlaps)}`);
      check(state.overflow.length === 0, `SVG overflow at phase ${target}: ${state.overflow.join(', ')}`);
      check(state.panelOverflow.length === 0, `panel overflow at phase ${target}: ${state.panelOverflow.join(', ')}`);
      check(!state.pageOverflow, `page overflow at phase ${target}`);
      check(state.capLines <= (phone ? 5 : 3), `caption lines at phase ${target}: ${state.capLines}`);
      check(state.aria === state.caption, `ARIA does not match caption at phase ${target}`);

      const required = [
        [lang === 'zh' ? '没有 ACK' : 'no ACK', 'wait_for(pending.ack)', phone ? 'free = 1' : 'free permits = 1'],
        ['TimeoutError', 'receiver_terminal = false'],
        ['mark_receiver_failed(E)'],
        ['unlink_if_present', 'SHM block A · unlinked'],
        ['finally: sem.release', '1 + 1 = 2 free'],
        ['pending.pop(A) ✓'],
        [],
        ['pending map: no A', 'retained list: [A] · 1'],
      ][target];
      for (const needle of required) check(state.text.some((line) => line.includes(needle)), `phase ${target}: missing ${needle}`);
      if (target === 1) check(state.text.some((line) => line.includes('T = 30 s')), 'timeout value missing at phase 1');
      if (target === 6) check(state.groups['kv-ack']?.some((line) => line.includes('TimeoutError')), 'KV timeout missing at phase 6');
      if (target === 7) check(state.groups['kv-retained']?.some((line) => line.includes('timeout is not a terminal ACK') || line.includes('超时不算终态 ACK')), 'KV terminal boundary missing at phase 7');
      const forbidden = [
        ...(target < 2 ? ['mark_receiver_failed(E)'] : []),
        ...(target < 3 ? ['unlink_if_present'] : []),
        ...(target < 4 ? ['finally: sem.release', '1 + 1 = 2 free'] : []),
        ...(target < 5 ? ['pending.pop(A) ✓'] : []),
        ...(target < 7 ? ['pending map: no A', 'retained list: [A] · 1'] : []),
      ];
      for (const needle of forbidden) check(!state.text.some((line) => line.includes(needle)), `phase ${target}: premature ${needle}`);
      if (target < 1) check(!state.groups['shm-ack']?.some((line) => line.includes('TimeoutError')), `phase ${target}: premature SHM timeout`);
      if (target < 6) check(!state.groups['kv-ack']?.some((line) => line.includes('TimeoutError')), `phase ${target}: premature KV timeout`);
      if (target === 0) check(!state.text.some((line) => line.includes('retained list: [A] · 1')), 'retention starts before timeout');

      const signature = createHash('sha256').update(JSON.stringify(state.mechanism)).digest('hex');
      const changed = previousSignature === null ? null : signature !== previousSignature;
      check(changed !== false, `mechanism did not change at phase ${target}`);
      previousSignature = signature;
      states.push({ ...state, mechanism: undefined, signature, changed });
      writeFileSync(join(out, `s7-${lang}-${width}-${entry}-p${target}.png`), await page.screenshot());
    }
    const final = states.at(-1);
    for (const needle of ['TimeoutError', 'mark_receiver_failed(E)', 'unlink_if_present', 'finally: sem.release', 'pending.pop(A) ✓', 'pending map: no A', 'retained list: [A] · 1']) {
      check(final.text.some((line) => line.includes(needle)), `final chain missing ${needle}`);
    }
    if (phone) check(final.controlsBottom <= 844, `controls below first screen: ${JSON.stringify({ controlsBottom: final.controlsBottom, captionY: final.captionY, documentHeight: final.documentHeight })}`);
    await page.close();
  }
} finally {
  browser.close();
}

const report = { base, mode, lang, entry, width, failures, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ mode, lang, entry, width, states: states.length, failures, report: join(out, 'report.json') }, null, 2));
if (failures.length) throw new Error(`${failures.length} audit failure(s)`);
