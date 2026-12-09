// Lane k1: Omni-73 merge-order fixture, phase matrix and drawer checks.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4793/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/01-config-to-runtime/`;
const outDir = process.env.OUT ?? new URL('./omni73-precedence-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const rules = {
  'file-first': { sortAt: 1, resultAt: 3, input: '10 YAML → 20 CLI', yamlPosition: 1, cliPosition: 2 },
  'flag-first': { sortAt: 2, resultAt: 4, input: '20 CLI → 10 YAML', yamlPosition: 2, cliPosition: 1 },
};

function stateInBrowser() {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
    }
    return value;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) > 0.95);
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const srect = svg.getBoundingClientRect();
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) {
      overlaps.push(`${boxes[i].el.textContent.trim()} <> ${boxes[j].el.textContent.trim()}`);
    }
  }
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
  });
  const panels = Object.fromEntries([...svg.querySelectorAll('[data-merge-order-panel]')].map((panel) => {
    const id = panel.getAttribute('data-merge-order-panel');
    const patches = Object.fromEntries([...panel.querySelectorAll('[data-merge-order-patch]')].map((patch) => {
      const source = patch.getAttribute('data-merge-order-patch');
      const rect = patch.querySelector('rect');
      return [source, {
        layer: Number(patch.getAttribute('data-layer')),
        value: patch.getAttribute('data-value'),
        inputPosition: Number(patch.getAttribute('data-input-position')),
        applicationPosition: patch.hasAttribute('data-application-position') ? Number(patch.getAttribute('data-application-position')) : null,
        x: patch.getBoundingClientRect().x,
        stroke: getComputedStyle(rect).stroke,
      }];
    }));
    return [id, {
      input: panel.getAttribute('data-merge-order-input'),
      application: panel.getAttribute('data-merge-order-application'),
      result: panel.getAttribute('data-merge-order-result'),
      resultStroke: getComputedStyle(panel.querySelector('[data-merge-order-result-card] rect')).stroke,
      patches,
    }];
  }));
  const sameLayer = Object.fromEntries([...svg.querySelectorAll('[data-same-layer-case]')].map((panel) => [panel.getAttribute('data-same-layer-case'), {
    inputs: [...panel.querySelectorAll('[data-same-layer-input]')].map((input) => ({
      source: input.getAttribute('data-same-layer-input'), value: input.getAttribute('data-value'),
      layer: Number(input.getAttribute('data-layer')), specificity: Number(input.getAttribute('data-specificity')), depth: input.hasAttribute('data-depth') ? Number(input.getAttribute('data-depth')) : null,
    })),
    comparison: panel.querySelector('[data-same-layer-comparison]')?.textContent.trim() ?? null,
    outcome: panel.querySelector('[data-same-layer-outcome]')?.getAttribute('data-same-layer-outcome') ?? null,
    x: panel.getBoundingClientRect().x,
    visible: opacity(panel) > 0.95,
  }]));
  const mechanism = { panels, sameLayer };
  const caption = document.querySelector('.caption');
  const controls = document.querySelector('.controls');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    text: texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    mechanism,
    signature: JSON.stringify(mechanism),
    minFont: Math.min(...sizes),
    outOfSvg: boxes.filter(({ rect }) => rect.left < srect.left - 1 || rect.right > srect.right + 1 || rect.top < srect.top - 1 || rect.bottom > srect.bottom + 1).map(({ el }) => el.textContent.trim()),
    overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    vertical: {
      svgHeight: srect.height,
      captionY: caption?.getBoundingClientRect().top ?? null,
      controlsY: controls?.getBoundingClientRect().top ?? null,
      documentHeight: document.documentElement.scrollHeight,
      viewportHeight: innerHeight,
    },
  };
}

const state = (page) => page.evaluate(`(${stateInBrowser})()`);
const waitFor = async (page, expression, timeout = 30000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
};
const waitIdentity = (page) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '4' && document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim() === '05 / 37'`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '4' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

function mechanismErrors(s, phase) {
  const errors = [];
  const check = (condition, message) => { if (!condition) errors.push(message); };
  for (const [id, rule] of Object.entries(rules)) {
    const panel = s.mechanism.panels[id];
    check(!!panel, `${id} panel missing`);
    if (!panel) continue;
    check(panel.input === rule.input, `${id} input ${panel.input}, expected ${rule.input}`);
    const sorted = phase >= rule.sortAt;
    const resolved = phase >= rule.resultAt;
    check(panel.application === (sorted ? '10 YAML → 20 CLI' : null), `${id} application ${panel.application} at phase ${phase}`);
    check(panel.result === (resolved ? '/models/flag' : null), `${id} result ${panel.result} at phase ${phase}`);
    if (phase === rule.sortAt) check(Object.values(panel.patches).every((patch) => patch.stroke === 'rgb(217, 119, 6)'), `${id} sort paint is not orange at phase ${phase}`);
    if (resolved) check(panel.resultStroke === 'rgb(47, 91, 234)', `${id} result paint is not blue at phase ${phase}`);
    for (const [source, expectedInput] of [['YAML', rule.yamlPosition], ['CLI', rule.cliPosition]]) {
      const patch = panel.patches[source];
      check(patch?.inputPosition === expectedInput, `${id} ${source} input position ${patch?.inputPosition}, expected ${expectedInput}`);
      check(patch?.applicationPosition === (sorted ? (source === 'YAML' ? 1 : 2) : null), `${id} ${source} application position ${patch?.applicationPosition} at phase ${phase}`);
      check(!!patch?.stroke && patch.stroke !== 'rgb(0, 0, 0)', `${id} ${source} unresolved paint ${patch?.stroke}`);
    }
    if (sorted) check(panel.patches.YAML.x < panel.patches.CLI.x, `${id} YAML is not before CLI at phase ${phase}`);
    if (id === 'flag-first' && !sorted) check(panel.patches.CLI.x < panel.patches.YAML.x, `${id} input order was not reversed at phase ${phase}`);
  }
  const orangeLegend = /orange = current|橙色 = 本相/.test(s.text.join('\n'));
  const blueLegend = /blue = resolved|蓝色 = 解析/.test(s.text.join('\n'));
  check(orangeLegend === ((phase >= 1 && phase <= 2) || (phase >= 5 && phase <= 6) || (phase >= 8 && phase <= 9) || (phase >= 11 && phase <= 12)), `orange legend ${orangeLegend} at phase ${phase}`);
  check(blueLegend === ((phase >= 3 && phase <= 4) || phase === 7 || phase === 13), `blue legend ${blueLegend} at phase ${phase}`);
  check(/red = refused conflict|红色 = 冲突被拒绝/.test(s.text.join('\n')) === (phase === 10), `red legend at phase ${phase}`);
  if (phase >= 5) {
    const valid = s.mechanism.sameLayer.specificity;
    if (phase < 8) {
      check(valid?.visible, 'specificity panel missing');
      check(valid?.inputs.length === 2 && valid.inputs[0].value === '0.3' && valid.inputs[1].value === '0.6', 'valid same-layer inputs changed');
      check(valid?.inputs.every((input) => input.layer === 20), 'valid inputs are not both at layer 20');
      check(valid?.inputs[0].specificity === 0 && valid.inputs[1].specificity === 20, 'broadcast/explicit ranks wrong');
    }
    if (phase >= 6 && phase < 8) {
      check(/20 > 0/.test(valid?.comparison ?? ''), 'specificity comparison missing');
      if (/[\u3400-\u9fff]/.test(s.aria)) check(!/first|last/.test(valid?.comparison ?? ''), 'Chinese comparison contains English first/last');
    } else if (phase < 6) {
      check(valid?.comparison === null, 'specificity comparison appeared early');
    }
    if (phase === 7) check(valid?.outcome === '0.6', `valid outcome ${valid?.outcome}`);
    else if (phase < 7) check(valid?.outcome === null, 'specificity outcome appeared early');
    if (phase === 7) {
      check(/both orders|两种顺序/.test(s.text.join('\n')), 'different-layer summary missing');
      check(/10 YAML|10 层 YAML/.test(s.text.join('\n')), 'different-layer application chain missing');
    }
    const conflict = s.mechanism.sameLayer.conflict;
    if (phase < 8) check(!conflict?.visible, 'conflict appeared before specificity finished');
    if (phase >= 8 && phase <= 10) {
      check(conflict?.visible, 'conflict panel missing');
      check(conflict?.inputs.map((input) => input.value).join(',') === '/models/a,/models/b', 'conflict values changed');
      check(conflict?.inputs.every((input) => input.layer === 20 && input.specificity === 20), 'conflict is not at one explicit rank');
      if (phase >= 9) check(/same layer 20|同层 20/.test(conflict?.comparison ?? ''), 'equal-rank comparison missing');
      else check(conflict?.comparison === null, 'conflict comparison appeared early');
      if (phase >= 10) {
        check(conflict?.outcome === 'DuplicatePatchError', `conflict outcome ${conflict?.outcome}`);
               check(/specificity/.test(s.text.join('\n')), 'specificity summary missing');
        check(/both orders: .*\/models\/file|both: .*\/models\/flag|两种顺序：.*\/models\/flag/.test(s.text.join('\n')), 'different-layer chain missing');
        check(/\/models\/file/.test(s.text.join('\n')), 'different-layer input missing');
      } else check(conflict?.outcome === null, 'conflict outcome appeared early');
    }
    const depth = s.mechanism.sameLayer['path-depth'];
    if (phase >= 11) {
      check(depth?.visible, 'path-depth panel missing');
      check(depth?.inputs.map((input) => input.depth).join(',') === '4,3', 'path depths changed');
      if (phase >= 12) check(/3 < 4/.test(depth?.comparison ?? ''), 'depth comparison missing');
      else check(depth?.comparison === null, 'depth comparison appeared early');
      if (phase >= 13) {
        check(depth?.outcome === 'stages.preprocessing.env → stages.preprocessing.env.OMP_NUM_THREADS', `depth outcome ${depth?.outcome}`);
        check(/conflict rejected|DuplicatePatchError|同 rank 被拒绝/.test(s.text.join('\n')), 'conflict summary missing');
      } else check(depth?.outcome === null, 'depth outcome appeared early');
    }
  }
  return errors;
}

const browser = await launch({});
const results = [], failures = [];
const negativeControls = { application: false, position: false, pendingLeft: false, pendingRight: false, winner: false, paint: false };
let negativeControlDetected = false;
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };

try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'en-390', lang: 'en', vp: { width: 390, height: 844, mobile: true } },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) for (const entryKind of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    const result = { id: `s05-${combo.name}-${entryKind}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=5`);
      if (!(await waitIdentity(page))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') {
        await page.goto(`${chapter}?step=4`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      if (!(await waitIdentity(page))) throw new Error('entry identity timeout');
      for (let phase = 0; phase <= 13; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(850);
        const s = await state(page);
        result.states.push(s);
        if (s.step !== 5 || s.final !== 13 || s.phase !== phase || s.counter !== '05 / 37') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if (!s.aria?.includes(combo.lang === 'zh' ? '公开解析器测试先按层级排序' : 'Public resolver tests sort different layers')) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        for (const message of mechanismErrors(s, phase)) fail(result, message);
        if (entryKind === 'direct' || phase === 4) writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
        if (combo.name === 'en-desktop' && entryKind === 'direct') {
          const mutate = async (selector, name, value, key, expectedMessage) => {
            const old = await page.evaluate(`document.querySelector('${selector}').getAttribute('${name}')`);
            await page.evaluate(`document.querySelector('${selector}').setAttribute('${name}', '${value}')`);
            negativeControls[key] = mechanismErrors(await state(page), phase).some((message) => message.includes(expectedMessage));
            await page.evaluate(old === null
              ? `document.querySelector('${selector}').removeAttribute('${name}')`
              : `document.querySelector('${selector}').setAttribute('${name}', '${old}')`);
          };
          if (phase === 0) await mutate('[data-merge-order-panel="file-first"]', 'data-merge-order-application', '10 YAML → 20 CLI', 'application', 'file-first application');
          if (phase === 1) {
            await mutate('[data-merge-order-panel="file-first"]', 'data-merge-order-result', '/models/flag', 'pendingLeft', 'file-first result');
            await mutate('[data-merge-order-panel="file-first"] [data-merge-order-patch="YAML"] rect', 'stroke', 'rgb(0, 0, 0)', 'paint', 'unresolved paint');
          }
          if (phase === 2) await mutate('[data-merge-order-panel="flag-first"] [data-merge-order-patch="YAML"]', 'data-application-position', '2', 'position', 'flag-first YAML application position');
          if (phase === 3) await mutate('[data-merge-order-panel="flag-first"]', 'data-merge-order-result', '/models/flag', 'pendingRight', 'flag-first result');
          if (phase === 4) await mutate('[data-merge-order-panel="file-first"]', 'data-merge-order-result', '/models/file', 'winner', 'file-first result');
        }
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      const slot7 = result.states.find((s) => s.phase === 7)?.mechanism.sameLayer.specificity?.x;
      const slot8 = result.states.find((s) => s.phase === 8)?.mechanism.sameLayer.conflict?.x;
      if (slot7 !== undefined && slot8 !== undefined && slot7 !== slot8) fail(result, `slot moved at 7→8: ${slot7} → ${slot8}`);
      await page.press('ArrowRight');
      await sleep(300);
      result.seam = await page.evaluate(`({ counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(), aria: document.querySelector('.canvas svg')?.getAttribute('aria-label') })`);
      if (result.seam.counter !== '06 / 37' || !result.seam.aria?.includes(combo.lang === 'zh' ? '7 个 stage 跑在 6 个进程里' : 'The 7 stages run in 6 processes')) fail(result, `bad Step 5→6 seam ${JSON.stringify(result.seam)}`);
      if (result.mechanismTransitions !== 13) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 13`);
      if (combo.name === 'en-desktop' && entryKind === 'direct') {
        negativeControlDetected = Object.values(negativeControls).every(Boolean);
        for (const [name, detected] of Object.entries(negativeControls)) if (!detected) fail(result, `negative control not detected: ${name}`);
      }
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.mechanismTransitions} transitions, ${result.failures.length} failures`);
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s05-deep-${lang}-${width}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=5`);
      if (!(await waitIdentity(page))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, 13))) throw new Error('deep final phase timeout');
      await sleep(850);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(400);
      const deep = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body'), button = document.querySelector('button.deep');
        const panel = document.querySelector('#deep-panel'), panelBox = panel.getBoundingClientRect();
        const bodyBox = body.getBoundingClientRect();
        const left = bodyBox.left + (parseFloat(getComputedStyle(body).paddingLeft) || 0);
        const right = bodyBox.right - (parseFloat(getComputedStyle(body).paddingRight) || 0);
        const offenders = [...body.querySelectorAll('*')].filter((el) => {
          if (el.closest('.katex-mathml')) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.left < left - 1 || r.right > right + 1);
        }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().slice(0, 100) })).slice(0, 8);
        return { expanded: button?.getAttribute('aria-expanded'), bodyOverflow: body.scrollWidth - body.clientWidth,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          nativeModal: panel.matches(':modal'),
          backgroundInert: panel.matches(':modal') && panel.contains(document.activeElement),
          drawer: { width: panelBox.width, height: panelBox.height, left: panelBox.left, top: panelBox.top, viewportWidth: innerWidth, viewportHeight: innerHeight },
          focusInside: !!document.querySelector('#deep-panel')?.contains(document.activeElement), offenders,
          formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
          tableOverflow: [...body.querySelectorAll('table')].map((el) => el.scrollWidth - el.clientWidth),
          rawMath: body.innerText.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
          text: body.innerText };
      })()`);
      const stage = await state(page);
      result.states.push({ expanded: deep.expanded, bodyOverflow: deep.bodyOverflow, pageOverflow: deep.pageOverflow, nativeModal: deep.nativeModal, backgroundInert: deep.backgroundInert, drawer: deep.drawer, focusInside: deep.focusInside, minFont: stage.minFont, formulaOverflow: deep.formulaOverflow, tableOverflow: deep.tableOverflow, captionClipped: stage.captionOverflow > 1, rawMath: deep.rawMath, katexErrors: deep.katexErrors });
      if (deep.expanded !== 'true' || deep.bodyOverflow > 1 || deep.pageOverflow > 0 || !deep.nativeModal || !deep.backgroundInert || deep.drawer.width <= 0 || deep.drawer.height <= 0 || deep.drawer.left < 0 || deep.drawer.top < 0 || deep.drawer.left + deep.drawer.width > deep.drawer.viewportWidth + 1 || deep.drawer.top + deep.drawer.height > deep.drawer.viewportHeight + 1 || !deep.focusInside || deep.offenders.length || deep.rawMath || deep.katexErrors || deep.formulaOverflow.some((value) => value > 1) || deep.tableOverflow.some((value) => value > 1)) fail(result, `deep ${JSON.stringify(deep)}`);
      if (stage.minFont < 10 || stage.captionOverflow > 1) fail(result, `drawer-open stage font/caption ${stage.minFont}/${stage.captionOverflow}`);
      for (const needle of lang === 'en' ? ['Step 5', 'ConfigPatchSet.ordered()', '/models/flag', 'test_config_set.py', 'test_config_patch.py', 'DuplicatePatchError', 'OMP_NUM_THREADS', '0.6'] : ['第 5 步', 'ConfigPatchSet.ordered()', '/models/flag', 'test_config_set.py', 'test_config_patch.py', 'DuplicatePatchError', 'OMP_NUM_THREADS', '0.6']) {
        if (!deep.text.includes(needle)) fail(result, `deep missing ${needle}`);
      }
      writeFileSync(`${outDir}/${result.id}.png`, await page.screenshot());
      for (let i = 0; i < 6; i++) await page.press('Tab');
      if (!(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`))) fail(result, 'Tab escaped drawer');
      await page.press('Escape');
      await sleep(250);
      if (!(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`))) fail(result, 'Escape did not close and return focus');
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.failures.length} failures`);
  }
} finally {
  const stageStates = results.filter((result) => !result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0);
  const deepStates = results.filter((result) => result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0);
  const mechanismTransitions = results.reduce((sum, result) => sum + result.mechanismTransitions, 0);
  const minFont = Math.min(...results.flatMap((result) => result.states).filter((s) => Number.isFinite(s.minFont)).map((s) => s.minFont));
  const head = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  const diff = execSync('git diff -- src/components/omni/ConfigToRuntime.svelte src/omni/numbers.ts src/deep/omni-01-config-to-runtime.en.md src/deep/omni-01-config-to-runtime.zh.md src/pages/omni/ch/01-config-to-runtime.mdx transcript/omni/01-config-to-runtime.md transcript/README.md', { encoding: 'utf8' });
  const worktree = {
    head,
    diffSha256: createHash('sha256').update(diff).digest('hex'),
    auditScriptSha256: createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex'),
  };
  writeFileSync(`${outDir}/report.json`, JSON.stringify({ results, failures, summary: {
    entries: results.length, stageStates, deepStates, mechanismTransitions, minFont, negativeControlDetected, negativeControls, worktree,
  } }, null, 2));
  browser.close();
}
console.log(`${results.length} entries, ${failures.length} failures`);
if (failures.length) process.exitCode = 1;
