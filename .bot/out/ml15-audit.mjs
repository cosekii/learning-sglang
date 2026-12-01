// ML 15 chapter audit: 6 steps × {en-desktop, zh-desktop, zh-390} × {direct ?step=N, prev-step ArrowRight}.
// Two mechanism states per combo (early phase and settled final). Checks counter, data-animation-step,
// phase progression, min visible font, text overlap, SVG overflow; direct and prev final states must match.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:4335/learning-sglang/ml-sys/ch/15-memory-snapshot-debugging/';
const outDir = process.env.OUT ? `${process.env.OUT.replace(/\/$/, '')}/` : new URL('./ml15-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const steps = (process.env.STEPS || '1,2,3,4,5,6').split(',').map(Number);
const viewports = [
  { name: 'en-desktop', lang: '', tab: {} },
  { name: 'zh-desktop', lang: '&lang=zh', tab: {} },
  { name: 'zh-390', lang: '&lang=zh', tab: { width: 390, height: 844, mobile: true } },
];
const earlyMs = 900; // phase 0, before the first 1000 ms tick

const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const counter = document.querySelector('.counter, [class*="counter"]')?.textContent?.trim() ?? '';
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  const svgRect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scale = svgRect.width / vb.width;
  let minFont = Infinity;
  const boxes = texts.map((el) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    return { r: el.getBoundingClientRect() };
  });
  let overlap = 0, out = 0;
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i].r;
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) out++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j].r;
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++;
    }
  }
  return {
    step: fig.dataset.animationStep,
    phase: Number(fig.dataset.animationPhase),
    finalPhase: Number(fig.dataset.animationFinalPhase),
    counter,
    textCount: texts.length,
    texts: texts.map((el) => el.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    overlap,
    out,
    scopes: [...svg.querySelectorAll('[data-tool]')].map((el) => ({ tool: el.dataset.tool, scope: el.dataset.scope })),
    reclaim: [...svg.querySelectorAll('[data-reclaim]')].map((el) => el.dataset.reclaim),
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const report = [];
for (const step of steps) {
  const finals = {};
  for (const vp of viewports) {
    for (const entry of ['direct', 'prev']) {
      const page = await browser.tab(vp.tab);
      const url = `${base}?step=${step}${vp.lang}`;
      const startUrl = entry === 'direct' ? url : url.replace(`step=${step}`, `step=${step - 1}`);
      await page.goto(startUrl);
      await page.evaluate(`localStorage.setItem('lang', '${vp.name.startsWith('zh') ? 'zh' : 'en'}'); localStorage.setItem('deep', '0')`);
      await page.goto(startUrl);
      if (entry === 'prev') {
        if (step === 1) { await page.close(); continue; }
        await sleep(2000);
        await page.press('ArrowRight');
      }
      await sleep(earlyMs);
      const early = await page.evaluate(probe);
      const trace = [early];
      for (let phase = 1; phase <= early.finalPhase; phase++) {
        await sleep(1000);
        trace.push(await page.evaluate(probe));
      }
      const final = trace.at(-1);
      const key = `s${step}/${vp.name}/${entry}`;
      report.push({ key, trace });
      if (final.step !== String(step - 1)) failures.push(`${key}: data-animation-step=${final.step}, want ${step - 1}`);
      if (!final.counter.startsWith(`0${step} / 06`)) failures.push(`${key}: counter "${final.counter}"`);
      if (final.phase !== final.finalPhase) failures.push(`${key}: final phase ${final.phase} != ${final.finalPhase}`);
      trace.forEach((state, phase) => {
        if (state.phase !== phase) failures.push(`${key}: trace ${phase} has phase ${state.phase}`);
      });
      if (final.textCount <= early.textCount && final.finalPhase > 1) failures.push(`${key}: texts ${early.textCount} -> ${final.textCount}, no reveal`);
      if (final.overlap > 0) failures.push(`${key}: ${final.overlap} text overlaps`);
      if (final.out > 0) failures.push(`${key}: ${final.out} texts past SVG edge`);
      if (final.minFont < 10) failures.push(`${key}: min font ${final.minFont} CSS px`);
      if (step === 1) {
        const required = vp.name.startsWith('zh')
          ? ['reserved 一直涨', '另一个 multi-turn 案例', '分配失败']
          : ['reserved keeps climbing', 'separate multi-turn case', 'allocation fails'];
        for (const text of required) if (!final.texts.includes(text)) failures.push(`${key}: missing ${text}`);
        if (/process killed|进程被杀/.test(final.texts)) failures.push(`${key}: unwitnessed process kill remains`);
        if (/no reclaim[^|]*OOM|不回收[^|]*OOM/.test(final.texts)) failures.push(`${key}: B200 curve still ends at OOM`);
      }
      if (step === 2) {
        const expected = { memory_summary: 'scheduler', _dump_snapshot: 'worker', list_gpu_processes: 'rank' };
        for (const [tool, scope] of Object.entries(expected)) {
          const actual = final.scopes.find((item) => item.tool === tool)?.scope;
          if (actual !== scope) failures.push(`${key}: ${tool} scope ${actual}, want ${scope}`);
        }
        if (!final.texts.includes('list_gpu_processes')) failures.push(`${key}: missing whole-rank process tool`);
        if (/memory_summary · (whole rank|rank totals|整卡)/.test(final.texts)) failures.push(`${key}: memory_summary still claims the whole rank`);
        for (const phase of [2, 3, 4]) {
          const tools = trace[phase].scopes.map((item) => item.tool);
          if (phase === 2 && (tools.includes('_dump_snapshot') || tools.includes('list_gpu_processes'))) failures.push(`${key}: later tool visible in phase 2`);
          if (phase === 3 && (!tools.includes('_dump_snapshot') || tools.includes('list_gpu_processes'))) failures.push(`${key}: wrong phase 3 tools ${tools}`);
          if (phase === 4 && !tools.includes('list_gpu_processes')) failures.push(`${key}: whole-rank tool missing in phase 4`);
        }
      }
      if (finals[vp.name] && finals[vp.name] !== final.texts) failures.push(`${key}: final state differs between entries`);
      finals[vp.name] = finals[vp.name] ?? final.texts;
      if (entry === 'direct' && (vp.name === 'en-desktop' || vp.name === 'zh-390')) {
        writeFileSync(`${outDir}${vp.name}-s${step}-final.png`, await page.screenshot());
      }
      await page.close();
    }
  }
}
writeFileSync(`${outDir}report.json`, JSON.stringify({ failures, report }, null, 2));
await browser.close();
console.log(`${report.length} states probed`);
console.log(failures.length ? `FAILURES:\n${failures.join('\n')}` : 'ALL PASS');
process.exit(failures.length ? 1 : 0);
