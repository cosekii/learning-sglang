// Z23: ML 05 Step 8 verification record, both entries and two mechanism states.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const origin = process.env.BASE ?? 'http://localhost:4323';
const base = `${origin}/learning-sglang/ml-sys/ch/05-distributed-serving/`;
const out = new URL('./z23-verification-record-audit/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-desktop', lang: 'zh', tab: {} },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
];
const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return true;
  });
  const svgRect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scale = svgRect.width / vb.width;
  let minFont = Infinity, overlap = 0, out = 0;
  const boxes = texts.map((el) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    return el.getBoundingClientRect();
  });
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) out++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++;
    }
  }
  const stage = document.querySelector('.stage').getBoundingClientRect();
  const caption = document.querySelector('.caption');
  const captionSpan = caption?.querySelector('span');
  const captionLineHeight = caption ? parseFloat(getComputedStyle(caption).lineHeight) : 0;
  const dialog = document.querySelector('dialog.deep-panel');
  const body = dialog?.querySelector('.deep-body');
  return {
    step: fig.dataset.animationStep,
    phase: fig.dataset.animationPhase,
    finalPhase: fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent?.replace(/\\s/g, '') ?? '',
    caption: caption?.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
    captionLines: captionLineHeight && captionSpan ? Math.round(captionSpan.getBoundingClientRect().height / captionLineHeight) : null,
    language: document.documentElement.dataset.lang,
    stage: [stage.x, stage.y, stage.width, stage.height],
    texts: texts.map((el) => el.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    overlap,
    out,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    dialogOpen: dialog?.open ?? false,
    ariaExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    focusInside: dialog ? dialog.contains(document.activeElement) : null,
    deepText: body?.textContent ?? '',
    deepOverflow: body ? body.scrollWidth - body.clientWidth : 0,
    deepLinks: body?.querySelectorAll('a[href*="zero-to-sglang"]')?.length ?? 0,
    mathNodes: body?.querySelectorAll('.katex')?.length ?? 0,
    loopTextCount: [...svg.querySelectorAll('text')].filter((el) => el.textContent === 'loops' || el.textContent === '循环').length,
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const finals = {};
const check = (condition, message) => { if (!condition) failures.push(message); };
try {
  for (const combo of combos) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `${combo.name}-${entry}`;
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}')`);
      await page.goto(`${base}?step=${entry === 'direct' ? 8 : 7}`);
      await sleep(1200);
      if (entry === 'previous') {
        await page.evaluate(`document.querySelector('button.deep').click()`);
        await sleep(250);
        const seam = await page.evaluate(probe);
        states.push({ name, moment: 'step7-deep', ...seam });
        check(seam.deepText.includes(combo.lang === 'zh' ? '这一条流到底证明了什么' : 'What did this one stream actually prove'), `${name}: Step 7 deep skips the Step 8 question`);
        check(!seam.deepText.includes(combo.lang === 'zh' ? '下一章在服务旁边加入训练进程' : 'next chapter adds a training process'), `${name}: Step 7 deep still skips to the next chapter`);
        await page.press('Escape');
        await sleep(150);
        await page.press('ArrowRight');
        await sleep(1200);
      }
      const early = await page.evaluate(probe);
      states.push({ name, moment: 'early', ...early });
      check(early.step === '7' && early.counter === '08/08', `${name}: wrong early identity ${early.step} ${early.counter}`);
      check(early.phase === '1', `${name}: early phase ${early.phase}, want 1`);
      check(early.language === combo.lang, `${name}: wrong language ${early.language}`);
      for (const text of combo.lang === 'zh' ? ['SETUP', '日志', '预热'] : ['SETUP', 'LOGS', 'WARMUP']) check(early.texts.includes(text), `${name}: missing early ${text}`);
      for (const text of ['RUNS · success', 'OUTPUT · expected', 'NOT VERIFIED HERE']) check(!early.texts.includes(text), `${name}: ${text} appeared too early`);

      await sleep(4000);
      const final = await page.evaluate(probe);
      states.push({ name, moment: 'final', ...final });
      check(final.step === '7' && final.counter === '08/08', `${name}: wrong final identity`);
      check(final.phase === final.finalPhase && final.phase === '4', `${name}: phase ${final.phase} != final 4`);
      for (const text of [
        'EACH RUN · TTFT · ITL · E2E', 'Dynamo 670661f6', 'HTTP :8080', '4 / node',
        ...(combo.lang === 'zh'
          ? ['版本', '配置', '硬件', '入口', '日志', '预热', '运行', '输出', '本实验未验证', '多节点就绪 · 质量 · 速度', '验证记录']
          : ['VERSION', 'CONFIG', 'HARDWARE', 'ENTRY', 'LOGS', 'WARMUP', 'RUNS', 'OUTPUT', 'NOT VERIFIED HERE', 'multi-node readiness · quality · speed', 'verification record']),
      ]) check(final.texts.includes(text) || final.caption.includes(text), `${name}: missing ${text}`);
      check(!final.texts.includes('250 ms') && !final.texts.includes('325 ms'), `${name}: constructed times entered the verification record`);
      check(final.loopTextCount === 0, `${name}: held reveal still shows the loops badge`);
      check(final.minFont >= 10, `${name}: minimum font ${final.minFont}`);
      check(final.overlap === 0 && final.out === 0 && final.pageOverflow <= 0, `${name}: overlap=${final.overlap} svgOut=${final.out} pageOverflow=${final.pageOverflow}`);
      if (finals[combo.name] && finals[combo.name] !== final.texts) failures.push(`${name}: final state differs between entries`);
      finals[combo.name] ??= final.texts;
      writeFileSync(`${out}${name}-final.png`, await page.screenshot());

      await page.evaluate(`document.querySelector('button.deep').click()`);
      await sleep(300);
      const deep = await page.evaluate(probe);
      states.push({ name, moment: 'deep', ...deep });
      check(deep.dialogOpen && deep.ariaExpanded === 'true' && deep.focusInside, `${name}: deep did not open with focus inside`);
      check(JSON.stringify(deep.stage) === JSON.stringify(final.stage), `${name}: deep resized the stage`);
      check(deep.deepOverflow <= 1 && deep.pageOverflow <= 0, `${name}: deep/page overflow ${deep.deepOverflow}/${deep.pageOverflow}`);
      check(deep.deepLinks === 2 && deep.mathNodes >= 1, `${name}: missing source links or rendered formula`);
      check(deep.deepText.includes('670661f6') && deep.deepText.includes(combo.lang === 'zh' ? '验证记录' : 'verification record'), `${name}: wrong deep section`);
      check(deep.deepText.includes(combo.lang === 'zh' ? '图外推导' : 'Derived · not drawn'), `${name}: constructed-time exclusion is not marked off-stage`);
      if (!combo.tab.mobile) check(deep.captionLines !== null && deep.captionLines <= 3 && deep.minFont >= 10, `${name}: open-deep caption/font failure`);
      if (entry === 'direct') writeFileSync(`${out}${name}-deep.png`, await page.screenshot());
      await page.press('Escape');
      await sleep(200);
      check(await page.evaluate(`document.activeElement === document.querySelector('button.deep')`), `${name}: focus did not return to Deep dive`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
const report = { failures, stateCount: states.length, states };
writeFileSync(`${out}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ failures, stateCount: states.length }, null, 2));
process.exit(failures.length ? 1 : 0);
