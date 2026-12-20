// Chapter-link assertions need Ch.18 and Ch.19 temporarily set to ready:true so omniNeighbors exposes both links.
// Restore both entries to ready:false after the scoped checks; stage and drawer assertions do not depend on that flag.
import { writeFileSync } from 'node:fs';
import { launch } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4969/learning-sglang';
const OUT = process.env.OUT || '.bot/out/omni156-seam-report.json';
const browser = await launch({ port: 0 });
const failures = [];
const rows = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

async function waitFor(page, expression, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
  throw new Error(`Timed out: ${expression}`);
}

async function drawerMetrics(page) {
  return page.evaluate(`(() => {
    const panel = document.querySelector('#deep-panel');
    const body = document.querySelector('.deep-body');
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      open: panel?.open,
      focusInside: panel?.contains(document.activeElement),
      bodyOverflow: body.scrollWidth - body.clientWidth,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  })()`);
}

async function state(page) {
  return page.evaluate(`(() => {
    const fig = document.querySelector('figure.viz');
    const shown = (el) => {
      for (let node = el; node && node !== fig?.querySelector('svg'); node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
      }
      return true;
    };
    const texts = [...fig.querySelectorAll('svg text')].filter(shown).map((el) => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    });
    const text = texts.map((item) => item.text).join(' | ');
    const overlaps = [];
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) overlaps.push({ a: a.text, b: b.text, x, y });
    }
    const caption = document.querySelector('.caption')?.textContent.replace(/\\s+/g, ' ').trim();
    const controls = document.querySelector('.controls')?.getBoundingClientRect();
    return {
      url: location.href,
      step: fig?.dataset.animationStep,
      phase: fig?.dataset.animationPhase,
      finalPhase: fig?.dataset.animationFinalPhase,
      caption,
      aria: fig?.querySelector('svg')?.getAttribute('aria-label'),
      text,
      overlaps,
      question: fig?.querySelector('[data-next-chapter-question]')?.getAttribute('data-next-chapter-question'),
      handoff: fig?.querySelector('[data-session-handoff]')?.getAttribute('data-session-handoff'),
      activePause: fig?.querySelector('[data-node-active-pause]')?.getAttribute('data-node-active-pause'),
      profilePause: fig?.querySelector('[data-node-profile-pause]')?.getAttribute('data-node-profile-pause'),
      sessionId: fig?.querySelector('[data-session-id]')?.getAttribute('data-session-id'),
      replyIds: fig?.querySelector('[data-reply-ids]')?.getAttribute('data-reply-ids'),
      replyRole: fig?.querySelector('[data-reply-role]')?.getAttribute('data-reply-role'),
      promptTarget: fig?.querySelector('[data-prompt-target]')?.getAttribute('data-prompt-target'),
      nextHref: document.querySelector('a.chapter.next')?.href || '',
      previousHref: document.querySelector('a.chapter:not(.next)')?.href || '',
      controlsBottom: controls?.bottom,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  })()`);
}

try {
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const height = width === 1440 ? 900 : 844;
    const scope = `${lang}-${width}`;
    const page = await browser.tab({ width, height, mobile: width < 600 });
    const row = { scope };
    rows.push(row);
    try {
      const ch18 = `${BASE}/omni/ch/18-session-settings/?step=4`;
      await page.goto(ch18);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(ch18);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '3' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const before = await state(page);
      row.before = before;
      check(before.caption === before.aria, `${scope}: Ch.18 ARIA/caption mismatch`);
      check(before.question === 'shown', `${scope}: Ch.18 closing question missing`);
      const expectedCreatedQuestion = lang === 'zh'
        ? (width < 600 ? '在 A、B 之前，S 创建时能覆盖什么？' : '在 A、B 之前，session S 创建时能覆盖什么？')
        : (width < 600 ? 'Before A and B, what can S override when created?' : 'Before replies A and B, what can session S override when it is created?');
      check(before.text.includes(expectedCreatedQuestion), `${scope}: Ch.18 creation question text missing`);
      check(!before.text.includes('at open') && !before.text.includes('在 open 时'), `${scope}: Ch.18 uses open before defining it`);
      check(before.sessionId === 'S' && before.replyRole === 'model-output' && before.promptTarget === 'reply-b', `${scope}: Ch.18 identity map missing`);
      check(before.text.toLowerCase().includes(lang === 'zh' ? '回答 a' : 'reply a') && before.text.toLowerCase().includes('prompt') && before.text.toLowerCase().includes(lang === 'zh' ? '模型输出' : 'model output'), `${scope}: Ch.18 visible reply/prompt roles missing`);
      check(before.nextHref.includes('/omni/ch/19-session-node-replacement/'), `${scope}: wrong Ch.18 next link ${before.nextHref}`);
      check(before.controlsBottom <= height + 1 && before.documentOverflow <= 1 && before.overlaps.length === 0, `${scope}: Ch.18 final layout failed ${JSON.stringify(before.overlaps)}`);
      await page.press('D');
      await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
      const deep18 = await page.evaluate(`document.querySelector('.deep-body').textContent.replace(/\\s+/g, ' ').trim().replace(/[‘’]/g, "'")`);
      row.deep18 = deep18;
      row.deep18Metrics = await drawerMetrics(page);
      check(row.deep18Metrics.expanded === 'true' && row.deep18Metrics.open && row.deep18Metrics.focusInside, `${scope}: Ch.18 drawer did not open with focus`);
      check(row.deep18Metrics.bodyOverflow <= 1 && row.deep18Metrics.documentOverflow <= 1, `${scope}: Ch.18 drawer overflow ${JSON.stringify(row.deep18Metrics)}`);
      check(deep18.includes('Ch. 19 Step 1') && deep18.includes('400 ms') && deep18.includes(lang === 'zh' ? '不需要重启' : 'no restart'), `${scope}: Ch.18 deep Next does not answer the handoff`);
      check(deep18.includes(lang === 'zh' ? '创建时' : 'when it was created') && !deep18.includes('at open'), `${scope}: Ch.18 deep reintroduces undefined open wording`);
      check(deep18.includes(lang === 'zh' ? '早于回答 A、回答 B 和本步重启' : 'before reply A, reply B, and this step\'s restart') && deep18.includes(lang === 'zh' ? '第 2–3 步' : 'Steps 2–3'), `${scope}: Ch.18 deep has the wrong update/restart referent`);
      check(deep18.includes(lang === 'zh' ? '同一个 A→B 顺序' : 'same A→B sequence') && deep18.includes(lang === 'zh' ? '下一 prompt' : 'next prompt'), `${scope}: Ch.18 deep does not carry the reply/prompt map`);
      await page.press('Escape');
      await page.evaluate(`document.querySelector('a.chapter.next').click()`);
      await waitFor(page, `location.pathname.includes('/omni/ch/19-session-node-replacement/') && document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationPhase === f?.dataset.animationFinalPhase; })()`);
      const after = await state(page);
      row.after = after;
      check(after.caption === after.aria, `${scope}: Ch.19 ARIA/caption mismatch`);
      check(after.handoff === 'ch18-step4-back-to-open', `${scope}: Ch.19 handoff identity missing`);
      const expectedStageTime = lang === 'zh'
        ? (width < 600 ? 'Ch.18 Step 4 重启在后' : 'Ch. 18 Step 4 重启在后')
        : (width < 600 ? 'Ch.18 Step 4 restart later' : 'Ch. 18 Step 4 restart later');
      check(after.text.includes(expectedStageTime), `${scope}: Ch.19 has the wrong restart time referent`);
      check(after.sessionId === 'S' && after.replyIds === 'A,B' && after.replyRole === 'model-output' && after.promptTarget === 'reply-b', `${scope}: Ch.19 identity map missing`);
      check(after.text.includes(lang === 'zh' ? '模型' : 'model') && after.text.includes('prompt'), `${scope}: Ch.19 visible reply/prompt roles missing`);
      check(!after.text.includes('Ch. 18 Step 4 showed later updates') && !after.text.includes('Ch. 18 Step 4 是后续更新'), `${scope}: Ch.19 still attributes session updates to Step 4`);
      check(after.activePause === '400' && after.profilePause === '200', `${scope}: Ch.19 open override missing`);
      check(after.text.includes(lang === 'zh' ? '不重启' : 'no restart'), `${scope}: Ch.19 no-restart boundary missing`);
      check(after.previousHref.includes('/omni/ch/18-session-settings/'), `${scope}: wrong Ch.19 previous link ${after.previousHref}`);
      check(after.controlsBottom <= height + 1 && after.documentOverflow <= 1 && after.overlaps.length === 0, `${scope}: Ch.19 final layout failed ${JSON.stringify(after.overlaps)}`);
      await page.press('D');
      await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
      const deep19 = await page.evaluate(`document.querySelector('.deep-body').textContent.replace(/\\s+/g, ' ').trim().replace(/[‘’]/g, "'")`);
      row.deep19 = deep19;
      row.deep19Metrics = await drawerMetrics(page);
      check(row.deep19Metrics.expanded === 'true' && row.deep19Metrics.open && row.deep19Metrics.focusInside, `${scope}: Ch.19 drawer did not open with focus`);
      check(row.deep19Metrics.bodyOverflow <= 1 && row.deep19Metrics.documentOverflow <= 1, `${scope}: Ch.19 drawer overflow ${JSON.stringify(row.deep19Metrics)}`);
      check(deep19.includes(lang === 'zh' ? 'Ch. 18 Step 4 的服务器重启发生在更晚' : "Ch. 18 Step 4's server restart happens later"), `${scope}: Ch.19 deep has the wrong restart time referent`);
      check(deep19.includes(lang === 'zh' ? '相同记录' : 'same records from Ch. 18') && deep19.includes(lang === 'zh' ? '同一个 A→B 顺序' : 'same A→B sequence'), `${scope}: Ch.19 deep does not carry the same session/reply map`);
      check(!deep19.includes('later updates shown in Ch. 18 Step 4') && !deep19.includes('Ch. 18 Step 4 的后续更新'), `${scope}: Ch.19 deep still attributes session updates to Step 4`);
      check(deep19.includes(lang === 'zh' ? '第 2 步' : 'Step 2'), `${scope}: Ch.19 deep skips the actual next step`);
    } catch (error) {
      failures.push(`${scope}: ${error.stack || error.message}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

const report = { rows, failures };
writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ entries: rows.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
