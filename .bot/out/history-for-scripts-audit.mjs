// Scripts reading the history (Voxt Ch. 33): mechanism state, layout, and the deep drawer.
// Views: English desktop, Chinese desktop, Chinese 390 phone. Entries: ?step=N and previous→ArrowRight.
// Step 4 must transform one record slot from JSONL to Markdown; the probe compares visible text.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://127.0.0.1:4388/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/history-for-scripts-audit';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/history-for-scripts/`;
const FINAL = { 1: 3, 2: 4, 3: 4, 4: 4, 5: 4 };
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const entries = ['direct', 'previous'];

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const vb = svg.viewBox.baseVal;
  const visible = (el) => {
    if (!el.textContent.trim() || el.closest('foreignObject')) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return el.getBoundingClientRect().width > 0;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible).filter((el) => !el.classList.contains('loops'));
  const boxes = texts.map((el) => {
    const b = el.getBBox();
    return { txt: el.textContent.trim().slice(0, 80), l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height };
  });
  const outside = boxes.filter((b) => b.l < -0.5 || b.r > vb.width + 0.5 || b.t < -0.5 || b.b > vb.height + 0.5);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const w = Math.min(boxes[i].r, boxes[j].r) - Math.max(boxes[i].l, boxes[j].l);
    const h = Math.min(boxes[i].b, boxes[j].b) - Math.max(boxes[i].t, boxes[j].t);
    if (w > 0.4 && h > 0.4) overlaps.push({ a: boxes[i].txt, b: boxes[j].txt, w: +w.toFixed(2), h: +h.toFixed(2) });
  }
  const attr = (sel, name) => svg.querySelector(sel)?.getAttribute(name) ?? null;
  const rec = svg.querySelector('[data-record]');
  const recordMode = rec?.getAttribute('data-record-mode') ?? null;
  const recordText = rec ? [...rec.querySelectorAll('text')].filter(visible).map((el) => el.textContent.trim()).join(' | ') : '';
  const jsonCard = svg.querySelector('[data-json]');
  let jsonKeys = null, jsonOk = false, shownKeys = null, shownOk = false, jsonEqual = false;
  if (jsonCard) {
    const hidden = jsonCard.getAttribute('data-json');
    const shown = [...svg.querySelectorAll('[data-json-line]')].map((el) => el.textContent).join('');
    try { jsonKeys = Object.keys(JSON.parse(hidden)); jsonOk = true; } catch {}
    try { shownKeys = Object.keys(JSON.parse(shown)); shownOk = true; } catch {}
    try { jsonEqual = JSON.stringify(JSON.parse(hidden)) === JSON.stringify(JSON.parse(shown)); } catch {}
  }
  let minFont = Infinity;
  for (const el of texts) {
    const ctm = el.getScreenCTM();
    if (!ctm) continue;
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d));
  }
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    lang: document.documentElement.dataset.lang,
    counter: (document.querySelector('.counter')?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
    lines: boxes.map((b) => b.txt), boxes, outside, overlaps,
    gate: attr('[data-gate]', 'data-gate'),
    socket: attr('[data-socket]', 'data-socket'),
    command: attr('[data-command]', 'data-command'),
    direct: attr('[data-direct]', 'data-direct'),
    other: attr('[data-other]', 'data-other'),
    bracket: attr('[data-bracket]', 'data-bracket'),
    status: attr('[data-status]', 'data-status'),
    log: attr('[data-log]', 'data-log'),
    notice: attr('[data-notice]', 'data-notice'),
    recordMode, recordText,
    jsonKeys, jsonOk, shownKeys, shownOk, jsonEqual,
    minFont: Number.isFinite(minFont) ? minFont : null,
  };
})()`;

function mechanismFail(step, phase, st) {
  const out = [];
  const has = (s) => st.lines.some((l) => l.includes(s));
  if (step === 1) {
    const wantGate = phase >= 1 ? 'on' : 'off';
    if (st.gate !== wantGate) out.push(`gate ${st.gate} != ${wantGate}`);
    if (phase >= 2 ? st.socket !== 'present' : st.socket !== null) out.push(`socket at ${phase}: ${st.socket}`);
    const wantCommand = phase >= 3 ? 'rows' : 'exit3';
    if (st.command !== wantCommand) out.push(`command ${st.command} != ${wantCommand}`);
    if (phase >= 3 && !has('reads 1 row') && !has('读到 1 条')) out.push('rows text missing');
    if (phase < 3 && !has('exit 3') && !has('退出 3')) out.push('exit 3 missing');
  }
  if (step === 2) {
    const wantDirect = phase >= 2 ? 'read' : 'idle';
    if (st.direct !== wantDirect) out.push(`direct ${st.direct} != ${wantDirect}`);
    const wantOther = phase >= 3 ? 'blocked' : 'idle';
    if (st.other !== wantOther) out.push(`other ${st.other} != ${wantOther}`);
    if (phase >= 2 && !has('not logged') && !has('不留记录')) out.push('not logged missing');
    if (phase >= 3 && !has('no network port') && !has('没有网络端口')) out.push('no network missing');
    const boundary = has('visible door') || has('看得见的门');
    if (phase >= 4 && !boundary) out.push('boundary summary missing');
    if (phase < 4 && boundary) out.push('boundary summary early');
    if (has('a log line') || has('记一行')) out.push('documented-door logging contradicts the off state');
    if (!has('non-sandboxed') && !has('非沙盒')) out.push('non-sandboxed qualifier missing');
  }
  if (step === 3) {
    if (phase === 0 && st.bracket) out.push('a bracket before any range');
    if (phase >= 1 && !st.lines.some((l) => l.includes('--since 2026-11-01'))) out.push('since bracket missing');
    if (phase >= 3 && !st.lines.some((l) => l.includes('--day 2026-11-08'))) out.push('day bracket missing');
    if (phase >= 2 && !has('2 rows') && !has('2 条')) out.push('2 rows missing');
    if (phase >= 3 && !has('1 row') && !has('1 条')) out.push('1 row missing');
    const wantStatus = phase >= 4 ? 'shown' : null;
    if (st.status !== wantStatus) out.push(`status ${st.status} != ${wantStatus}`);
    if (!has('status needs no range') && !has('status 不用范围')) out.push('status no-range scope missing');
    if (has('command needs --day') || has('命令必须给')) out.push('range requirement overgeneralized');
  }
  if (step === 4) {
    const wantMode = phase >= 2 ? 'md' : phase >= 1 ? 'json' : 'entry';
    if (st.recordMode !== wantMode) out.push(`record mode ${st.recordMode} != ${wantMode}`);
    if (phase === 0) {
      if (!st.recordText.includes('Nov 8') && !st.recordText.includes('11-08')) out.push('entry summary missing');
      if (st.recordText.includes('{"id')) out.push('json shown before phase 1');
      if (st.recordText.includes('## 2026')) out.push('markdown shown before phase 2');
    }
    if (phase === 1) {
      if (!st.recordText.includes('{"id')) out.push('json missing at phase 1');
      if (st.recordText.includes('## 2026')) out.push('markdown at phase 1');
      for (const k of ['id', 'created_at', 'kind', 'text', 'heard']) {
        if (!(st.jsonKeys || []).includes(k)) out.push(`json missing ${k}`);
        if (!(st.shownKeys || []).includes(k)) out.push(`displayed json missing ${k}`);
      }
      if (!st.jsonOk) out.push('json does not parse');
      if (!st.shownOk) out.push('displayed json does not parse');
      if (!st.jsonEqual) out.push('visible json differs from data-json');
    }
    if (phase >= 2) {
      if (!st.recordText.includes('## 2026')) out.push('markdown missing');
      if (st.recordText.includes('{"id')) out.push('json still shown after the switch');
      if (has('same fields') || has('同样的字段')) out.push('markdown claims the full field set');
      const projection = (has('same entry') && has('time, app')) || (has('同一条记录') && has('只留时间'));
      if (!projection) out.push('markdown projection note missing');
      if (!has('embedded newline') && !has('文字里的换行')) out.push('newline wording missing');
      if (has('wraps with two spaces') || has('换行时缩进')) out.push('markdown wrapping claim is inaccurate');
    }
    if (phase >= 3 && !has('always:') && !has('一直有')) out.push('field rules missing');
    if (phase >= 4 && !has('finished only') && !has('只列做完')) out.push('finished-only note missing');
  }
  if (step === 5) {
    if (!has('ACCEPTED') && !has('被接受')) out.push('accepted-request scope missing');
    const wantLog = phase >= 3 ? 'written' : null;
    if (phase >= 3 ? st.log !== 'written' : st.log !== null) out.push(`log at ${phase}: ${st.log}`);
    const wantNotice = phase >= 4 ? 'sent' : null;
    if (phase >= 4 ? st.notice !== 'sent' : st.notice !== null) out.push(`notice at ${phase}: ${st.notice}`);
    if (!has('500')) out.push('500 page size missing');
    if (!has('30')) out.push('30 s missing');
    const isZh = st.lines.some((l) => /[\u3400-\u9fff]/.test(l));
    if (isZh) {
      if (!has('每页从数据库读')) out.push('page-scoped zh wording missing');
      if (has('每次读')) out.push('old zh per-request wording still present');
    } else {
      if (!has('entries a page') && !has('rows a page')) out.push('page-scoped en wording missing');
      if (has('500 at a time')) out.push('old en per-request wording still present');
    }
    if (!has('ACCEPTED REQUEST') && !has('被接受的请求')) out.push('request-scoped title missing');
    if (has('ACCEPTED EXPORT') || has('被接受的导出')) out.push('export-only title still present');
    if (!has('SERVER') && !has('server') && !has('服务器')) out.push('server actor missing');
    if (has('THE APP') || has('2 应用')) out.push('actor mismatch: THE APP still on stage');
    if (!has('reply line') && !has('回复')) out.push('reply-write target missing');
    if (has('per write') || has('每次写')) out.push('deadline still says per write');
  }
  return out;
}

const recordChanged = (a, b) => !!(a && b && a.recordText !== b.recordText);

const browser = await launch({ width: 1440, height: 900 });
const runs = [];
const drawers = [];
try {
  for (const view of views) {
    for (const entry of entries) {
      for (let n = 1; n <= 5; n++) {
        if (n === 1 && entry === 'previous') continue;
        const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        if (entry === 'direct') await page.goto(`${chapter}?step=${n}`);
        else { await page.goto(`${chapter}?step=${n - 1}`); await sleep(500); await page.press('ArrowRight'); }
        await sleep(300);
        const states = [];
        let last = -1;
        const deadline = Date.now() + 14000;
        while (Date.now() < deadline) {
          let st = await page.evaluate(readState);
          if (st.missing) break;
          if (st.phase !== last) {
            last = st.phase;
            await sleep(300);
            st = await page.evaluate(readState);
            if (!states.some((s) => s.phase === st.phase)) {
              states.push(st);
              if (st.phase === 0 || st.phase === FINAL[n]) writeFileSync(`${out}/${view.name}-${entry}-s${n}-p${st.phase}.png`, await page.screenshot());
              if (st.phase === FINAL[n]) break;
            }
          }
          await sleep(60);
        }
        const geo = view.mobile ? await page.evaluate(`(() => {
          const svg = document.querySelector('.viz svg');
          const cap = document.querySelector('.caption');
          const ctr = document.querySelector('.controls');
          if (!svg || !cap || !ctr) return null;
          const sr = svg.getBoundingClientRect(), cr = cap.getBoundingClientRect(), tr = ctr.getBoundingClientRect();
          return {
            svgTop: sr.top + scrollY, svgBottom: sr.bottom + scrollY,
            captionTop: cr.top + scrollY, captionBottom: cr.bottom + scrollY,
            controlsBottom: tr.bottom + scrollY,
            docH: document.documentElement.scrollHeight, vh: innerHeight,
          };
        })()`) : null;
        await page.close();
        const fails = [];
        if (states.length !== FINAL[n] + 1) fails.push(`saw ${states.length} phases, want ${FINAL[n] + 1}`);
        const minFont = Math.min(...states.map((s) => s.minFont));
        if (!(minFont >= 10)) fails.push(`minimum SVG font ${minFont.toFixed(2)} CSS px < 10`);
        if (geo && n === 5) {
          const svgH = geo.svgBottom - geo.svgTop;
          if (svgH > geo.vh * 0.75) fails.push(`phone SVG height ${svgH.toFixed(1)} > 75% of ${geo.vh}`);
          if (geo.captionTop - geo.svgBottom > 60) fails.push(`caption ${(geo.captionTop - geo.svgBottom).toFixed(1)} px below SVG`);
          if (geo.controlsBottom - geo.svgTop > geo.vh * 1.35) fails.push(`controls ${(geo.controlsBottom - geo.svgTop).toFixed(1)} px below SVG top`);
        }
        for (const st of states) {
          if (st.step !== n - 1) fails.push(`p${st.phase}: step ${st.step} != ${n - 1}`);
          if (st.final !== FINAL[n]) fails.push(`p${st.phase}: final ${st.final}`);
          const cm = st.counter.match(/^(\d+)\s*\/\s*(\d+)$/);
          if (!cm || Number(cm[1]) !== n) fails.push(`p${st.phase}: counter ${st.counter}`);
          if (view.lang === 'zh' && !/[\u4e00-\u9fff]/.test(st.lines.join(''))) fails.push(`p${st.phase}: not Chinese`);
          fails.push(...mechanismFail(n, st.phase, st).map((f) => `p${st.phase}: ${f}`));
          if (st.outside.length) fails.push(`p${st.phase}: text outside ${JSON.stringify(st.outside)}`);
          if (st.overlaps.length) fails.push(`p${st.phase}: overlap ${JSON.stringify(st.overlaps)}`);
        }
        if (n === 4) {
          const p1 = states.find((s) => s.phase === 1);
          const p2 = states.find((s) => s.phase === 2);
          if (!recordChanged(p1, p2)) fails.push('visible record did not change from JSONL to Markdown');
        }
        runs.push({ view: view.name, entry, step: n, phases: states.map((s) => s.phase), minFont: +minFont.toFixed(2), geo, fails });
      }
    }
  }
} finally {
  await browser.close();
}

const drawerViews = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'en-430', lang: 'en', width: 430, height: 844, mobile: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
  { name: 'en-360', lang: 'en', width: 360, height: 800, mobile: true },
  { name: 'zh-360', lang: 'zh', width: 360, height: 800, mobile: true },
];
const browser2 = await launch({ width: 1440, height: 900 });
try {
  for (const view of drawerViews) {
    for (let n = 1; n <= 5; n++) {
      const page = await browser2.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      await page.goto(`${chapter}?step=${n}`);
      await sleep(500);
      const already = await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded')`);
      if (already !== 'true') await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(400);
      const dr = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body');
        const panel = document.querySelector('#deep-panel');
        const cap = document.querySelector('.caption');
        const span = cap?.querySelector('span');
        const lh = cap ? parseFloat(getComputedStyle(cap).lineHeight) : 0;
        const lines = span && lh ? Math.round(span.getBoundingClientRect().height / lh) : 0;
        return {
          expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
          panel: !!panel,
          bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          captionLines: lines,
          focusInside: !!panel && panel.contains(document.activeElement),
          minDeepFont: (() => {
            const nodes = [...(body?.querySelectorAll('*') ?? [])].filter((el) => el.childElementCount === 0 && el.textContent.trim());
            let m = Infinity;
            for (const el of nodes) { const fs = parseFloat(getComputedStyle(el).fontSize); if (fs) m = Math.min(m, fs); }
            return Number.isFinite(m) ? +m.toFixed(2) : null;
          })(),
        };
      })()`);
      await page.press('Escape');
      await sleep(250);
      const after = await page.evaluate(`(() => ({
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        focusReturned: document.activeElement === document.querySelector('button.deep'),
      }))()`);
      await page.close();
      const fails = [];
      if (dr.expanded !== 'true') fails.push('drawer not expanded');
      if (!dr.panel) fails.push('no deep panel');
      if (dr.bodyOverflow > 1) fails.push(`body overflow ${dr.bodyOverflow}`);
      if (dr.pageOverflow > 1) fails.push(`page overflow ${dr.pageOverflow}`);
      if (!view.mobile && dr.captionLines > 3) fails.push(`caption ${dr.captionLines} lines`);
      if (!dr.focusInside) fails.push('focus not in the panel');
      if (dr.minDeepFont != null && dr.minDeepFont < 10) fails.push(`minimum deep font ${dr.minDeepFont} CSS px < 10`);
      if (after.expanded === 'true') fails.push('Escape did not close');
      if (!after.focusReturned) fails.push('focus did not return to the button');
      drawers.push({ view: view.name, step: n, ...dr, ...after, fails });
    }
  }
} finally {
  await browser2.close();
}

const phoneViews = [
  { lang: 'zh', width: 360, height: 800 },
  { lang: 'zh', width: 390, height: 844 },
  { lang: 'zh', width: 430, height: 844 },
  { lang: 'en', width: 360, height: 800 },
  { lang: 'en', width: 390, height: 844 },
  { lang: 'en', width: 430, height: 844 },
];
const phoneGeometries = [];
const browser3 = await launch({ width: 390, height: 844 });
try {
  for (const v of phoneViews) {
    const page = await browser3.tab({ width: v.width, height: v.height, mobile: true });
    await page.goto(chapter);
    await page.evaluate(`localStorage.setItem('lang', '${v.lang}')`);
    await page.goto(`${chapter}?step=5`);
    await sleep(4600);
    const g = await page.evaluate(`(() => {
      const svg = document.querySelector('.viz svg');
      const cap = document.querySelector('.caption');
      const ctr = document.querySelector('.controls');
      if (!svg || !cap || !ctr) return null;
      const sr = svg.getBoundingClientRect(), cr = cap.getBoundingClientRect(), tr = ctr.getBoundingClientRect();
      let minFont = Infinity;
      for (const el of svg.querySelectorAll('text')) {
        const ctm = el.getScreenCTM();
        if (!ctm) continue;
        minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d));
      }
      return {
        svgTop: sr.top + scrollY, svgBottom: sr.bottom + scrollY,
        captionTop: cr.top + scrollY, captionBottom: cr.bottom + scrollY,
        controlsBottom: tr.bottom + scrollY,
        docH: document.documentElement.scrollHeight, vh: innerHeight, minFont: +minFont.toFixed(2),
      };
    })()`);
    await page.close();
    const fails = [];
    const svgH = g.svgBottom - g.svgTop;
    if (svgH > g.vh * 0.75) fails.push(`SVG height ${svgH.toFixed(1)} > 75% of ${g.vh}`);
    if (g.captionTop - g.svgBottom > 60) fails.push(`caption gap ${(g.captionTop - g.svgBottom).toFixed(1)}`);
    if (g.controlsBottom - g.svgTop > g.vh * 1.35) fails.push(`controls ${(g.controlsBottom - g.svgTop).toFixed(1)} below SVG top`);
    if (g.minFont < 10) fails.push(`min font ${g.minFont}`);
    phoneGeometries.push({ lang: v.lang, width: v.width, height: v.height, ...g, svgH: +svgH.toFixed(1), fails });
  }
} finally {
  await browser3.close();
}

const fullKeys = ['id', 'created_at', 'kind', 'text', 'heard', 'app', 'instruction'];
const baseState = (over) => ({ gate: 'off', socket: null, command: 'exit3', direct: 'idle', other: 'idle', bracket: null, status: null, log: null, notice: null, recordMode: null, recordText: '', jsonKeys: null, jsonOk: false, shownKeys: null, shownOk: false, jsonEqual: false, lines: [], ...over });
const valid = {
  '1/0': { gate: 'off', socket: null, command: 'exit3', lines: ['exit 3'] },
  '1/1': { gate: 'on', socket: null, command: 'exit3', lines: ['exit 3'] },
  '2/1': { direct: 'idle', other: 'idle', lines: ['any non-sandboxed program running as you'] },
  '2/2': { direct: 'read', other: 'idle', lines: ['any non-sandboxed program running as you', 'not logged'] },
  '3/0': { bracket: null, status: null, lines: ['export refuses with exit 2 · status needs no range'] },
  '3/3': { bracket: 'since', status: null, lines: ['--since 2026-11-01', '--day 2026-11-08', '2 rows', '1 row', 'status needs no range'] },
  '4/0': { recordMode: 'entry', recordText: 'ONE FINISHED ENTRY | Nov 8 14:37 · Notes · rewrite', lines: ['ONE FINISHED ENTRY'] },
  '4/1': { recordMode: 'json', recordText: 'JSONL (DEFAULT) | {"id":"x","created_at":"y"', jsonKeys: fullKeys, jsonOk: true, shownKeys: fullKeys, shownOk: true, jsonEqual: true, lines: ['one object per line'] },
  '4/2': { recordMode: 'md', recordText: 'MARKDOWN | ## 2026-11-08 | - 14:37', lines: ['same entry; Markdown keeps time, app, text', 'an embedded newline gets two spaces'] },
  '5/2': { log: null, notice: null, lines: ['EACH ACCEPTED REQUEST IS RECORDED', '2 THE SERVER', '500 entries a page', 'SERVER: 500 rows a page · 30 s per reply line'] },
  '5/3': { log: 'written', notice: null, lines: ['EACH ACCEPTED REQUEST IS RECORDED', '2 THE SERVER', '500 entries a page', 'SERVER: 500 rows a page · 30 s per reply line', '4 LOG LINE · ACCEPTED'] },
};
const V = (key) => baseState(valid[key]);
const baseControls = {};
for (const [key, state] of Object.entries(valid)) {
  const [step, phase] = key.split('/').map(Number);
  baseControls[key] = mechanismFail(step, phase, baseState(state));
}
const baseStatesClean = Object.values(baseControls).every((f) => f.length === 0);

const negativeControls = {};
negativeControls.gateEarly = mechanismFail(1, 0, { ...V('1/0'), gate: 'on' });
negativeControls.socketEarly = mechanismFail(1, 1, { ...V('1/1'), socket: 'present' });
negativeControls.directEarly = mechanismFail(2, 1, { ...V('2/1'), direct: 'read' });
negativeControls.phoneLogging = mechanismFail(2, 2, { ...V('2/2'), lines: [...V('2/2').lines, 'on or off, a log line'] });
negativeControls.sandboxOmitted = mechanismFail(2, 2, { ...V('2/2'), lines: ['not logged'] });
negativeControls.bracketEarly = mechanismFail(3, 0, { ...V('3/0'), bracket: 'since' });
negativeControls.statusEarly = mechanismFail(3, 3, { ...V('3/3'), status: 'shown' });
negativeControls.rangeOvergeneralized = mechanismFail(3, 0, { ...V('3/0'), lines: [...V('3/0').lines, 'The command needs --day or --since'] });
negativeControls.missingJsonKey = mechanismFail(4, 1, { ...V('4/1'), jsonKeys: ['kind', 'text', 'heard'], shownKeys: ['kind', 'text', 'heard'] });
negativeControls.jsonMismatch = mechanismFail(4, 1, { ...V('4/1'), jsonEqual: false });
negativeControls.markdownNever = mechanismFail(4, 2, { ...V('4/2'), recordMode: 'json', recordText: 'JSONL (DEFAULT) | {"id":"x"' });
negativeControls.markdownFullFields = mechanismFail(4, 2, { ...V('4/2'), lines: [...V('4/2').lines, 'same row, same fields'] });
negativeControls.wrapClaim = mechanismFail(4, 2, { ...V('4/2'), lines: ['same entry; Markdown keeps time, app, text', 'a long text wraps with two spaces'] });
negativeControls.logEarly = mechanismFail(5, 2, { ...V('5/2'), log: 'written' });
negativeControls.noticeEarly = mechanismFail(5, 3, { ...V('5/3'), notice: 'sent' });
negativeControls.unqualifiedTitle = mechanismFail(5, 2, { ...V('5/2'), lines: ['EACH EXPORT IS RECORDED', '500', '30'] });
const zh5 = { ...V('5/3'), lines: ['每次被接受的请求都记录', '2 服务器', '每页从数据库读 500 条', '服务器：每页读 500 条 · 每行回复最多 30 秒'] };
negativeControls.zhPerRequest = mechanismFail(5, 3, { ...zh5, lines: zh5.lines.filter((l) => !l.includes('每页从数据库读')).concat('每次读 500 条') });
negativeControls.enPerRequest = mechanismFail(5, 3, { ...V('5/3'), lines: [...V('5/3').lines, 'reads finished entries 500 at a time'] });
negativeControls.exportTitle = mechanismFail(5, 3, { ...V('5/3'), lines: V('5/3').lines.map((l) => l === 'EACH ACCEPTED REQUEST IS RECORDED' ? 'EACH ACCEPTED EXPORT IS RECORDED' : l) });
negativeControls.actorMismatch = mechanismFail(5, 3, { ...V('5/3'), lines: V('5/3').lines.map((l) => l === '2 THE SERVER' ? '2 THE APP' : l) });
negativeControls.deadlineWrite = mechanismFail(5, 3, { ...V('5/3'), lines: V('5/3').lines.map((l) => l.replace('30 s per reply line', '30 s per write')) });
negativeControls.sameRecord = recordChanged({ recordText: 'a' }, { recordText: 'a' }) ? [] : ['record did not change'];
const controlOk = Object.values(negativeControls).every((v) => v.length > 0);

const staticFails = [];
try {
  const hook = readFileSync('src/voxt/chapters.ts', 'utf8');
  if (!hook.includes('each accepted export or status through its socket is logged')) staticFails.push('chapter hook not scoped to accepted requests');
  if (/each export or status through its socket is logged/.test(hook)) staticFails.push('chapter hook still unqualified');
  const den = readFileSync('src/deep/voxt-history-for-scripts.en.md', 'utf8');
  if (den.includes('each export or status through it is logged')) staticFails.push('en deep still unqualified in Step 2');
  if (den.includes('## Step 5 · Each export leaves a record')) staticFails.push('en deep heading still unqualified');
  const dzh = readFileSync('src/deep/voxt-history-for-scripts.zh.md', 'utf8');
  if (dzh.includes('每次导出或 status 都记录')) staticFails.push('zh deep still unqualified in Step 2');
  if (dzh.includes('## Step 5 · 每次导出都记录')) staticFails.push('zh deep heading still unqualified');
  if (!/每页从数据库读/.test(dzh)) staticFails.push('zh deep missing page-scoped wording');
  if (/每次读 500|每次从数据库读/.test(dzh)) staticFails.push('zh deep still per-request wording');
  if (!/500 a page|500 rows a page|500 entries a page/.test(den)) staticFails.push('en deep missing page-scoped wording');
  if (/500 at a time/.test(den)) staticFails.push('en deep still per-request wording');
  if (!/Each accepted request/.test(den)) staticFails.push('en deep heading not request-scoped');
  if (/Each accepted export leaves/.test(den)) staticFails.push('en deep heading export-only');
  if (!/每次被接受的请求/.test(dzh)) staticFails.push('zh deep heading not request-scoped');
  if (/每次被接受的导出都记录/.test(dzh)) staticFails.push('zh deep heading export-only');
  const mdx = readFileSync('src/pages/voxt/ch/history-for-scripts.mdx', 'utf8');
  for (const [name, text] of [['en deep', den], ['zh deep', dzh], ['mdx', mdx]]) {
    if (!/history:reads/.test(text) || !/latest 20|最近 20/.test(text)) staticFails.push(`${name} missing read-log storage`);
    if (!/notification centre|通知中心|通知卡/.test(text)) staticFails.push(`${name} missing notification surface`);
    if (/macOS notification|macOS 通知/.test(text)) staticFails.push(`${name} misnames the notice as a macOS notification`);
    if (!/reply line|回复/.test(text)) staticFails.push(`${name} missing reply-line deadline`);
  }
} catch (e) {
  staticFails.push(`static read failed: ${e.message}`);
}

const failures = [
  ...runs.flatMap((r) => r.fails.map((f) => `${r.view}/${r.entry}/s${r.step}: ${f}`)),
  ...drawers.flatMap((d) => d.fails.map((f) => `${d.view}/s${d.step} drawer: ${f}`)),
  ...phoneGeometries.flatMap((g) => g.fails.map((f) => `phone ${g.lang}-${g.width}x${g.height}: ${f}`)),
  ...staticFails,
];
if (!baseStatesClean) failures.push(`a valid base state already fails: ${JSON.stringify(baseControls)}`);
if (!controlOk) failures.push('a negative control did not reject its broken state');
writeFileSync(`${out}/report.json`, JSON.stringify({ runs, drawers, phoneGeometries, baseControls, baseStatesClean, negativeControls, staticFails, failures }, null, 2));
console.log(JSON.stringify({ runs: runs.length, phases: runs.reduce((n, r) => n + r.phases.length, 0), drawers: drawers.length, baseStatesClean, negativeControls, staticFails, failures }, null, 2));
if (failures.length || !baseStatesClean || !controlOk) process.exit(1);
