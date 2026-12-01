// Verify the Z19b scope paragraphs in the real deep drawer.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const chapters = {
  '01-measure-inference': {
    step: 2,
    total: 8,
    required: {
      en: ['7.2', '180-110=70', '144-110=34', '216-110=106', '3.933', '50.333', '30.667'],
      zh: ['7.2', '180-110=70', '144-110=34', '216-110=106', '3.933', '50.333', '30.667'],
    },
  },
  '04-gpu-communication': {
    step: 7,
    total: 7,
    required: {
      en: ['Chapter 5 Step 1', 'request → HTTP → ready worker', 'does not claim Dynamo uses this teaching Ring'],
      zh: ['第 5 章第 1 步', '请求 → HTTP → 就绪 worker', '并不表示 Dynamo 使用这个教学 Ring'],
    },
  },
  '12-rl-speculative-decoding': {
    step: 7,
    total: 8,
    required: {
      en: ['The summary table lacks a common rollout token count', 'not an end-to-end RL speedup'],
      zh: ['汇总表也没有统一的 rollout token 数', '不是端到端 RL 加速比'],
    },
    forbidden: {
      en: ['long-tail', '47 tokens/s', '57 tokens/s', '65 tokens/s', '47, 57', '57 and 65', '65/57', '14.0%'],
      zh: ['长尾', '47 token/s', '57 token/s', '65 token/s', '不用投机 47', '冻结 57', '65/57', '14.0%'],
    },
  },
  '09-fp8-rollout-training': {
    step: 3,
    total: 8,
    required: {
      en: ['W8A8-FP8', '128 × 128', 'Post-training quantization', 'quantization-aware training (QAT)', "Rollout’s supported FP8 matrix-multiplication path"],
      zh: ['W8A8-FP8', '128 × 128', 'Post-training quantization', 'quantization-aware training（QAT', 'rollout 支持的 FP8 矩阵乘法路径'],
    },
  },
  '10-int4-qat-rollout': {
    step: 8,
    total: 9,
    required: {
      en: ['W4A16', 'Post-training quantization', '32 weights share one scale', 'Chapter 9'],
      zh: ['W4A16', 'Post-training quantization', '32 个权重共用一个 scale', '第 9 章'],
    },
  },
};
const slug = process.env.SLUG || '09-fp8-rollout-training';
const chapter = chapters[slug];
if (!chapter) throw new Error(`Unknown chapter ${slug}`);
const base = (process.env.BASE || 'http://localhost:4363/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || `.bot/out/z19b-${slug}-audit`;
mkdirSync(out, { recursive: true });
const states = [];
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 1400, mobile: width !== 1440 });
    const url = `${base}/ml-sys/ch/${slug}/?step=${chapter.step}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(url);
    await sleep(600);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
    await sleep(450);
    const name = `s${chapter.step}-${lang}-${width}-deep`;
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const dialog = document.querySelector('dialog.deep-panel');
      const caption = document.querySelector('.caption');
      const captionStyle = caption ? getComputedStyle(caption) : null;
      const sizes = [...document.querySelectorAll('.viz svg text')].filter((el) => {
        const style = getComputedStyle(el);
        return el.getClientRects().length && style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0 && el.textContent.trim();
      }).map((el) => {
        const svg = el.ownerSVGElement;
        const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        return { size: parseFloat(getComputedStyle(el).fontSize) * scale, text: el.textContent.trim() };
      }).sort((a, b) => a.size - b.size);
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ''),
        text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
        overflow: body ? body.scrollWidth - body.clientWidth : null,
        wide: body ? [...body.querySelectorAll('*')].filter((el) => {
          const style = getComputedStyle(el);
          return style.display !== 'none' && style.visibility !== 'hidden' && !el.closest('.katex-mathml');
        }).map((el) => ({
          tag: el.tagName, className: String(el.className), text: el.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 180),
          scroll: el.scrollWidth - el.clientWidth,
          scrollSize: el.scrollWidth,
          right: el.getBoundingClientRect().right - body.getBoundingClientRect().right,
        })).filter((item) => item.scroll > 1 || item.right > 1 || item.scrollSize > body.clientWidth + 1).sort((a, b) => b.right - a.right).slice(0, 30) : [],
        overflowOwners: [...body.children].map((el, index) => {
          const old = el.style.display;
          el.style.display = 'none';
          const scrollWidth = body.scrollWidth;
          el.style.display = old;
          return { index, tag: el.tagName, text: el.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 120), scrollWidth };
        }).filter((item) => item.scrollWidth < body.scrollWidth),
        pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        katexErrors: document.querySelectorAll('.deep-body .katex-error').length,
        rawMath: body?.textContent.includes('$$') || false,
        focusInside: Boolean(dialog?.contains(document.activeElement)),
        minFont: sizes.length ? Math.round(sizes[0].size * 1000) / 1000 : null,
        minFontText: sizes[0]?.text || '',
        captionLines: caption && captionStyle ? caption.getBoundingClientRect().height / parseFloat(captionStyle.lineHeight) : null,
      };
    })()`);
    check(state.expanded === 'true' && state.counter === `0${chapter.step}/0${chapter.total}`, `${name}: wrong identity ${state.counter}`);
    check(state.focusInside, `${name}: focus did not enter the drawer`);
    for (const required of chapter.required[lang]) check(state.text.includes(required), `${name}: missing ${required}`);
    for (const forbidden of chapter.forbidden?.[lang] ?? []) check(!state.text.includes(forbidden), `${name}: forbidden off-stage value ${forbidden}`);
    check(!state.text.includes('§2.1–2.2'), `${name}: over-specific course section remains`);
    check(state.overflow <= 1 && !state.pageOverflow && !state.katexErrors && !state.rawMath, `${name}: rendering failed ${JSON.stringify({ ...state, text: undefined })}`);
    check(state.minFont >= 10, `${name}: stage font ${state.minFont} on ${state.minFontText}`);
    if (width === 1440) check(state.captionLines <= 3.1, `${name}: caption has ${state.captionLines} lines`);
    const tabStops = [];
    for (let i = 0; i < 6; i++) {
      await page.press('Tab');
      tabStops.push(await page.evaluate(`document.querySelector('dialog.deep-panel')?.contains(document.activeElement)`));
    }
    await page.press('Escape');
    await sleep(150);
    const closed = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), focusReturned: document.activeElement === document.querySelector('button.deep') })`);
    check(tabStops.every(Boolean), `${name}: Tab escaped the drawer ${JSON.stringify(tabStops)}`);
    check(closed.expanded === 'false' && closed.focusReturned, `${name}: Escape or focus return failed ${JSON.stringify(closed)}`);
    writeFileSync(join(out, `${name}.png`), await page.screenshot());
    states.push({ name, ...state, text: undefined, tabStops, closed });
    await page.close();
  }
} finally {
  browser?.close();
}
const report = { slug, step: chapter.step, failures, stateCount: states.length, minFont: Math.min(...states.map((state) => state.minFont)), states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ slug, step: chapter.step, failures, stateCount: states.length, minFont: report.minFont, report: join(out, 'report.json') }, null, 2));
if (failures.length || states.length !== 8) process.exit(1);
