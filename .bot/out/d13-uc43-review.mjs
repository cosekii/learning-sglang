// Ch.43 update-checks Steps 1-2 review: capture visible text + early/final PNGs in EN/ZH,
// desktop/phone; then a text cold read (qwen3) and a two-frame visual review (qwen2.5vl).
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4324/learning-sglang/voxt/ch/update-checks/';
const out = '.bot/out/d13-uc43-review';
mkdirSync(out, { recursive: true });

const configs = [
  { tag: 'en-desktop', lang: 'en', w: 1440, h: 900, mobile: false },
  { tag: 'zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false },
  { tag: 'en-phone', lang: 'en', w: 390, h: 844, mobile: true },
  { tag: 'zh-phone', lang: 'zh', w: 390, h: 844, mobile: true },
];
const steps = [1, 2];
const texts = {};
const colors = {};
const phaseTexts = {};

const ACC = 'rgb(47, 91, 234)', EOS = 'rgb(220, 38, 38)', MUT = 'rgb(122, 119, 111)';
let assertCount = 0;
const assert = (c, m) => { assertCount++; if (!c) throw new Error('ASSERT ' + m); };
const textsOf = (k) => colors[k].filter((e) => e.tag === 'text').map((e) => ({ t: e.text, f: e.fill }));
const find = (list, re) => list.find((x) => re.test(x.t));
// EVAL 100: final objects + EVAL 52/53 colour semantics; NEG flips one expected colour to prove non-zero exit.
function checkStep(s, k) {
  const list = textsOf(k);
  if (s === 1) {
    const reds = list.filter((x) => x.f === EOS);
    assert(reds.some((x) => /no update feed|没有更新源/.test(x.t)), `s1 feed red ${k}`);
    assert(reds.some((x) => /app installs: no|app 自装：不行/.test(x.t)), `s1 cannot-install red ${k}`);
    assert(reds.length === 2, `s1 red count=${reds.length} ${k}`);
    assert(list.filter((x) => x.f === ACC).length === 0, `s1 unexpected blue text ${k}`);
    const sub = find(list, /it can't install itself|装不了自己/);
    assert(sub && sub.f !== EOS && sub.f !== ACC, `s1 subtitle neutral ${k}`);
    // The download distinction must be visible on desktop and phone: self-install missing, download still yes.
    const stage1 = texts[k].stage;
    assert(stage1.some((x) => /you download: yes|你下载：可以/.test(x)), `s1 download line ${k}`);
    assert(stage1.some((x) => /newer( version)? found: you download its dmg|有新版本：你自己下载(它的 )? ?dmg/.test(x)), `s1 result download ${k}`);
    if (k.includes('desktop')) {
      const note = find(list, /feed = the update list|更新源＝/);
      assert(note && note.f === MUT, `s1 explanatory note muted ${k}`);
    } else {
      assert(texts[k].stage.some((x) => /no update feed|没有更新源/.test(x)), `s1 feed defined ${k}`);
    }
    const rects = colors[k].filter((e) => e.tag === 'rect');
    assert(!rects.some((r) => r.fill === 'rgb(227, 234, 255)'), `s1 outcome bar must be neutral (blue = route only) ${k}`);
  } else {
    const reds = list.filter((x) => x.f === EOS);
    assert(reds.some((x) => /draft → dropped|草稿 → 丢掉|✗[^\n]*(draft|草稿)/.test(x.t)), `s2 draft dropped red ${k}`);
    assert(reds.some((x) => /beta → dropped|beta → 丢掉|✗[^\n]*beta/.test(x.t)), `s2 beta dropped red ${k}`);
    const win = find(list, /wins:? ?2\.0\.4|留下：2\.0\.4|最高者胜：2\.0\.4/);
    assert(win && win.f === (process.env.NEG === '1' ? EOS : ACC), `s2 winner colour=${win && win.f} ${k}`);
    const older = find(list, /voxt-v1\.16\.3 · (older|更旧)/);
    assert(older && older.f !== EOS && older.f !== ACC, `s2 older neutral=${older && older.f} ${k}`);
    const sub = find(list, /drafts drop|草稿丢掉/);
    assert(sub && sub.f !== EOS && sub.f !== ACC, `s2 subtitle neutral ${k}`);
    if (k.includes('desktop')) {
      // Both copies of the beta survival rule carry the step's point, so both must be foreground
      // (AGENTS.md: grey is only for footnotes). Only the cap aside stays muted.
      const answerRule = find(list, /both beta forms count: -beta\.N|两种 beta 写法都算：-beta\.N/);
      const survivesRule = find(list, /both beta forms; off drops, on counts|两种 beta 写法；关着丢，开着算/);
      assert(answerRule && answerRule.f !== MUT && answerRule.f !== EOS && answerRule.f !== ACC, `s2 answer beta rule foreground ${k} f=${answerRule && answerRule.f}`);
      assert(survivesRule && survivesRule.f !== MUT && survivesRule.f !== EOS && survivesRule.f !== ACC, `s2 survives beta rule foreground ${k} f=${survivesRule && survivesRule.f}`);
      const aside = find(list, /capped at 8 MB|回答最多|answer capped|the answer is capped/);
      assert(aside && aside.f === MUT, `s2 cap aside muted ${k}`);
    }
    // The full accepted shape and the two-number rejection must be visible on desktop and phone.
    const stage2 = texts[k].stage;
    assert(stage2.some((x) => /three( numbers)?: voxt-v2\.0\.4 ✓|三个(数字)?：voxt-v2\.0\.4 ✓/.test(x)), `s2 three-number rule ${k}`);
    assert(stage2.some((x) => /two( parts)?: voxt-v2\.0 ✗|两部分：voxt-v2\.0 ✗/.test(x)), `s2 two-number rejected text ${k}`);
    assert(colors[k].some((e) => e.tag === 'tspan' && /two( parts)?: voxt-v2\.0 ✗|两部分：voxt-v2\.0 ✗/.test(e.text) && e.fill === EOS), `s2 two-number rejected red ${k}`);
    assert(stage2.some((x) => /voxt-vX\.Y\.Z-beta\.N|voxt-vX\.Y\.Z-beta\.N/.test(x)), `s2 beta N shape ${k}`);
    assert(stage2.some((x) => /voxt-vX\.Y\.Z-beta\.YYYYMMDD\.N/.test(x)), `s2 beta date shape ${k}`);
    assert(stage2.some((x) => /voxt-vjunk ✗/.test(x)), `s2 junk rejected ${k}`);
    assert(stage2.some((x) => /capped at 8 MB|最多 8 MB/.test(x)), `s2 cap visible ${k}`);
  }
}

// The role="img" accessible name must match the visible stage in both languages and both entries.
function checkAria(s, k, aria) {
  const zh = /[\u3400-\u9fff]/.test(k) || /[\u3400-\u9fff]/.test(aria);
  if (s === 1) {
    assert(zh ? /下载/.test(aria) && /(自装|安装)/.test(aria) : /download/.test(aria) && /install/.test(aria), `aria download/install ${k}`);
  } else {
    assert(/voxt-vX\.Y\.Z-beta\.N/.test(aria), `aria beta N shape ${k}`);
    assert(/voxt-vX\.Y\.Z-beta\.YYYYMMDD\.N/.test(aria), `aria beta date shape ${k}`);
    assert(/voxt-vjunk/.test(aria), `aria junk rejected ${k}`);
    assert(/8 MB/.test(aria), `aria cap ${k}`);
  }
}

// Every phase must show the same reveal order as desktop: a middle phase that loses it fails here.
function checkPhases(s, k, phases) {
  const has = (p, re) => phases[p].stage.some((x) => re.test(x));
  const winner = (p) => has(p, /wins:? ?2\.0\.4|最高者胜：2\.0\.4|留下：2\.0\.4/);
  const draftGone = (p) => has(p, /✗[^\n]*(draft|草稿)/);
  const betaGone = (p) => has(p, /✗[^\n]*beta/);
  if (s === 1) {
    const cards = (p) => has(p, /YOU ASK|你点的时候/) && has(p, /ONCE A DAY|每天一次/);
    const result = (p) => has(p, /newer( version)? found|有新版本/);
    assert(!cards(0), `phase0 no check cards ${k}`);
    assert(!cards(1), `phase1 no check cards ${k}`);
    assert(cards(2), `phase2 check cards appear ${k}`);
    assert(!result(2), `phase2 no result yet ${k}`);
    assert(result(3), `phase3 result appears ${k}`);
    for (const p of [0, 1, 2, 3]) assert(phases[p].marks >= 1, `s1 route arrow shown in phase ${p} ${k}`);
  } else {
    assert(!draftGone(0) && !betaGone(0) && !winner(0), `phase0 no outcome ${k}`);
    assert(has(0, /^· (draft|草稿|voxt-v2\.0\.5)/), `phase0 pending marks ${k}`);
    assert(draftGone(1) && !betaGone(1) && !winner(1), `phase1 draft only ${k}`);
    assert(draftGone(2) && betaGone(2) && !winner(2), `phase2 draft and beta ${k}`);
    for (let p = 3; p < phases.length; p++) assert(winner(p), `phase${p} winner stays ${k}`);
  }
}

const browser = await launch({ port: 9333 });
try {
for (const c of configs) {
  const page = await browser.tab({ width: c.w, height: c.h, mobile: c.mobile, scale: 1 });
  // Set the language explicitly for every config so no earlier run leaks in, and reload so the
  // page's first-paint lang script reads it.
  await page.goto(base + '?step=1');
  await page.evaluate(`localStorage.setItem('lang','${c.lang}')`);
  for (const s of steps) {
    const url = base + '?step=' + s;
    await page.goto(url);
    // EVAL: identity before capture — hydrated, counter == requested step, viz data-animation-step == s-1.
    let onStep = false;
    for (let i = 0; i < 120; i++) {
      const id = await page.evaluate(`(()=>{const c=document.querySelector('.counter');const v=document.querySelector('.viz');return {counter:c?c.innerText.replace(/\\s+/g,' ').trim():'',step:v?+v.dataset.animationStep:null};})()`);
      const counterNum = Number((id.counter.match(/\d+/) || [])[0]);
      if (counterNum === s && id.step === s - 1) { onStep = true; break; }
      await sleep(80);
    }
    if (!onStep) throw new Error(`hydration/step mismatch for ${c.tag} step ${s}`);
    const readPhase = async () => page.evaluate(`(()=>{const cap=document.querySelector('.caption');const v=document.querySelector('.viz');const img=document.querySelector('.viz svg[role="img"]');const svg=[...document.querySelectorAll('.viz svg text')].map(t=>t.textContent.trim()).filter(Boolean);const marks=document.querySelectorAll('.viz svg line[marker-end]').length;return {caption:cap?cap.innerText.trim():'',aria:img?img.getAttribute('aria-label'):'',stage:svg,marks,phase:v?+v.dataset.animationPhase:null,final:v?+v.dataset.animationFinalPhase:null};})()`);
    const first = await readPhase();
    const finalPhase = first.final;
    if (!(finalPhase >= 0)) throw new Error(`no final phase for ${c.tag} step ${s}`);
    // EVAL: capture every phase in order, not only early/final — a middle phase can lose its reveal.
    const phaseData = [];
    for (let p = 0; p <= finalPhase; p++) {
      let hit = false;
      for (let i = 0; i < 400; i++) {
        const st = await readPhase();
        if (st.phase === p) {
          hit = true;
          if (p === 0) writeFileSync(`${out}/${c.tag}-s${s}-early.png`, await page.screenshot());
          phaseData.push(st);
          break;
        }
        await sleep(40);
      }
      if (!hit) throw new Error(`missed phase ${p} for ${c.tag} step ${s}`);
    }
    // Settle on the final phase again for the final screenshot and computed colours.
    for (let i = 0; i < 400; i++) { const st = await readPhase(); if (st.phase === finalPhase) break; await sleep(40); }
    await sleep(140);
    writeFileSync(`${out}/${c.tag}-s${s}-final.png`, await page.screenshot());
    const last = phaseData[finalPhase];
    texts[`${c.tag}-s${s}`] = { caption: last.caption, aria: last.aria, stage: last.stage };
    phaseTexts[`${c.tag}-s${s}`] = phaseData.map((d) => ({ phase: d.phase, aria: d.aria, marks: d.marks, stage: d.stage }));
    colors[`${c.tag}-s${s}`] = await page.evaluate(`(()=>[...document.querySelectorAll('.viz svg text, .viz svg tspan, .viz svg rect')].map(e=>{const s=getComputedStyle(e);return {tag:e.tagName,text:(e.textContent||'').trim().slice(0,40),fill:s.fill,stroke:s.stroke};}))()`);
    const capText = texts[`${c.tag}-s${s}`].caption;
    const hasCJK = /[\u3400-\u9fff]/.test(capText);
    if (c.lang === 'en' && hasCJK) throw new Error(`non-English caption for ${c.tag} step ${s}: ${capText}`);
    if (c.lang === 'zh' && !hasCJK) throw new Error(`non-Chinese caption for ${c.tag} step ${s}: ${capText}`);
    // Negative controls break one captured stage fact each; the matching assertion must then exit non-zero.
    const key = `${c.tag}-s${s}`;
    if (process.env.NEG === 'phasecards') phaseTexts[key].forEach((d) => { d.stage = d.stage.filter((x) => !/YOU ASK|你点的时候|ONCE A DAY|每天一次/.test(x)); });
    if (process.env.NEG === 'phaseout') if (phaseTexts[key][0]) phaseTexts[key][0].stage.push('✗ voxt-v2.0.5 · draft');
    if (process.env.NEG === 'arrow') phaseTexts[key].forEach((d) => { d.marks = 0; });
    if (process.env.NEG === 'download') texts[key].stage = texts[key].stage.filter((x) => !/you download: yes|你下载：可以/.test(x));
    if (process.env.NEG === 'shape') texts[key].stage = texts[key].stage.filter((x) => !/three( numbers)?: voxt-v2\.0\.4 ✓|三个(数字)?：voxt-v2\.0\.4 ✓/.test(x));
    if (process.env.NEG === 'two') {
      texts[key].stage = texts[key].stage.map((x) => x
        .replace(/(two( parts)?: voxt-v2\.0 )✗/, '$1✓')
        .replace(/(两部分：voxt-v2\.0 )✗/, '$1✓'));
      colors[key] = colors[key].map((e) => (e.tag === 'tspan' && /two|两个/.test(e.text) ? { ...e, fill: 'rgb(120, 119, 111)' } : e));
    }
    if (process.env.NEG === 'betagrey') colors[key] = colors[key].map((e) => (/both beta forms|两种 beta 写法/.test(e.text) ? { ...e, fill: 'rgb(122, 119, 111)' } : e));
    if (process.env.NEG === 'aria') last.aria = '';
    checkStep(s, `${c.tag}-s${s}`);
    checkAria(s, `${c.tag}-s${s}`, last.aria);
    checkPhases(s, `${c.tag}-s${s}`, phaseTexts[`${c.tag}-s${s}`]);
    console.log(`captured ${c.tag} step ${s} [${c.lang}]`);
  }
  page.close();
}

// EVAL 90: Step 2 must also be reached from Step 1 with ArrowRight, not only by ?step=2.
const prevConfigs = configs.filter((c) => c.tag === 'en-desktop' || c.tag === 'zh-desktop' || c.tag === 'zh-phone');
for (const c of prevConfigs) {
  const page = await browser.tab({ width: c.w, height: c.h, mobile: c.mobile, scale: 1 });
  await page.goto(base + '?step=1');
  await page.evaluate(`localStorage.setItem('lang','${c.lang}')`);
  await page.goto(base + '?step=1');
  const counterStep = async () => page.evaluate(`(()=>{const c=document.querySelector('.counter');const v=document.querySelector('.viz');return {n:Number(((c?c.innerText:'').match(/\\d+/)||[])[0]),step:v?+v.dataset.animationStep:null,phase:v?+v.dataset.animationPhase:null,final:v?+v.dataset.animationFinalPhase:null};})()`);
  let onOne = false;
  for (let i = 0; i < 240; i++) { const id = await counterStep(); if (id.n === 1 && id.step === 0) { onOne = true; break; } await sleep(60); }
  if (!onOne) throw new Error(`previous-entry setup not on step 1 for ${c.tag}`);
  // SSR renders counter 01 and step 0 too; wait for the hydrated phase to move before pressing a key.
  let hydrated = false;
  for (let i = 0; i < 240; i++) { const id = await counterStep(); if (id.phase > 0) { hydrated = true; break; } await sleep(60); }
  if (!hydrated) throw new Error(`step 1 never hydrated for ${c.tag}`);
  let onTwo = false;
  for (let attempt = 0; attempt < 5 && !onTwo; attempt++) {
    await page.press('ArrowRight');
    for (let i = 0; i < 40; i++) { const id = await counterStep(); if (id.n === 2 && id.step === 1) { onTwo = true; break; } await sleep(60); }
  }
  if (!onTwo) throw new Error(`ArrowRight did not reach step 2 for ${c.tag}`);
  const key = `prev-${c.tag}-s2`;
  const read = async () => page.evaluate(`(()=>{const svg=[...document.querySelectorAll('.viz svg text')].map((t)=>t.textContent.trim()).filter(Boolean);const marks=document.querySelectorAll('.viz svg line[marker-end]').length;const v=document.querySelector('.viz');const img=document.querySelector('.viz svg[role="img"]');return {aria:img?img.getAttribute('aria-label'):'',stage:svg,marks,phase:v?+v.dataset.animationPhase:null,final:v?+v.dataset.animationFinalPhase:null};})()`);
  const head = await read();
  if (!(head.final >= 0)) throw new Error(`previous entry has no final phase for ${c.tag}`);
  const phaseData = [];
  for (let p = 0; p <= head.final; p++) {
    let hit = false;
    for (let i = 0; i < 400; i++) {
      const st = await read();
      if (st.phase === p) { hit = true; phaseData.push(st); if (p === 0) writeFileSync(`${out}/${key}-p0.png`, await page.screenshot()); break; }
      await sleep(40);
    }
    if (!hit) throw new Error(`previous entry missed phase ${p} for ${c.tag}`);
  }
  const last = phaseData[head.final];
  writeFileSync(`${out}/${key}-final.png`, await page.screenshot());
  phaseTexts[key] = phaseData.map((d) => ({ phase: d.phase, aria: d.aria, marks: d.marks, stage: d.stage }));
  texts[key] = { caption: '', aria: last.aria, stage: last.stage };
  if (process.env.NEG === 'prevwinner') phaseTexts[key].forEach((d) => { if (d.phase >= 3) d.stage = d.stage.filter((x) => !/wins:? ?2\.0\.4|最高者胜/.test(x)); });
  if (process.env.NEG === 'prevcap') last.stage = last.stage.filter((x) => !/capped at 8 MB|最多 8 MB/.test(x));
  assert(last.stage.some((x) => /capped at 8 MB|最多 8 MB/.test(x)), `previous entry cap visible ${key}`);
  checkAria(2, key, last.aria);
  checkPhases(2, key, phaseTexts[key]);
  console.log(`captured previous entry ${c.tag} step 2 [${c.lang}]`);
  page.close();
}
} finally {
  browser.close();
}
if (!process.env.NEG) {
  writeFileSync(`${out}/texts.json`, JSON.stringify(texts, null, 2));
  writeFileSync(`${out}/colors.json`, JSON.stringify(colors, null, 2));
  writeFileSync(`${out}/assertions.json`, JSON.stringify({ project: 'voxt update-checks steps 1-2', checks: assertCount, pass: true, neg: false }, null, 2));
  writeFileSync(`${out}/phaseTexts.json`, JSON.stringify(phaseTexts, null, 2));
}
console.log(`assertions passed: ${assertCount}`);

const skipRead = !!(process.env.NEG || process.env.SKIP_READ);
if (skipRead) console.log(`read review skipped (${process.env.NEG || 'SKIP_READ'})`);
const ollama = (body) => JSON.parse(execFileSync('curl', ['-s', 'http://localhost:11434/api/generate', '-H', 'Content-Type: application/json', '--data-binary', '@-'],
  { input: JSON.stringify(body), encoding: 'utf8', maxBuffer: 80 * 1024 * 1024, timeout: 400000 }).trim()).response || '';

function cold(lang) {
  const desk = lang === 'en' ? 'en-desktop' : 'zh-desktop';
  const phone = lang === 'en' ? 'en-phone' : 'zh-phone';
  const mk = (k) => { const t = texts[k]; return `STEP ${k}\nCAPTION: ${t.caption}\nSTAGE WORDS:\n- ${t.stage.join('\n- ')}`; };
  const body = `${mk(desk + '-s1')}

${mk(desk + '-s2')}

${lang === 'zh' ? '手机上的第 2 步（同一步，手机文字）：' : 'Phone Step 2 (same step, phone words):'}
${mk(phone + '-s2')}`;
  const prompt = lang === 'zh'
    ? `你是一个认真读教程的 11 岁孩子，第一次看这两步。你只看得到 caption 和台上的字，看不到深入讲解，也看不到后面的步。请用中文简短回答：
1. 第 1 步：用户还能下载新版本吗？这个版本能自己安装吗？两问分开答。
2. 第 2 步：它保留哪些 GitHub 版本名？说出名字的形状。
3. 第 2 步："voxt-vjunk" 会留下吗？为什么？
4. 第 2 步："voxt-v2.0" 会留下吗？为什么？
5. 第 2 步：草稿会怎样？
6. 第 2 步：Beta 更新关着时 beta 会怎样？打开（开着）时又怎样？
7. 第 2 步：最后哪个版本会留下？
最后：还有哪些词或说法你不懂？没有就写「无」。

${body}`
    : `You are a careful 11-year-old seeing these two steps of a tutorial for the first time. You see only the captions and the words on the stage; no deep dive, no later steps. Answer short:
1. STEP 1: Can the user still download the new version? Can this build install it by itself? Answer the two separately.
2. STEP 2: Which GitHub release names does it keep? Describe the tag shape.
3. STEP 2: Is "voxt-vjunk" kept? Why or why not?
4. STEP 2: Is "voxt-v2.0" kept? Why or why not?
5. STEP 2: What happens to drafts?
6. STEP 2: What happens to betas while Beta updates is off? And when it is on?
7. STEP 2: Which version stays in the end?
8. QUESTIONS: List any word or claim you still do not understand. If none, write NONE.

${body}`;
  return ollama({ model: 'qwen3:30b-a3b-instruct-2507-q4_K_M', prompt, stream: false, options: { temperature: 0, num_predict: 480 } }).trim();
}

if (!skipRead) {
const coldRead = { en: cold('en'), zh: cold('zh') };
writeFileSync(`${out}/coldread.json`, JSON.stringify(coldRead, null, 2));
console.log('== COLD EN\n' + coldRead.en + '\n== COLD ZH\n' + coldRead.zh);

const vprompt = `You are an image reviewer for a step-by-step visual tutorial. Frame 1 is an earlier animation state, Frame 2 a later state of the SAME step. The caption is hidden. Answer five short lines:
1. CHANGE: what object or value visibly changed between the frames?
2. MECHANISM: does the change show a mechanism, or only new panels appearing?
3. #4 FIGURE: from Frame 2 alone, can a reader tell the step's point without a caption? yes/no + why.
4. #5 COLOR: does any colour carry more than one meaning in Frame 2? yes/no + which.
5. LEGIBILITY: any overlap, clipping, or text under 10px?`;
const vlm = {};
if (!process.env.SKIP_VLM) for (const c of configs) {
  for (const s of steps) {
    const images = [`${out}/${c.tag}-s${s}-early.png`, `${out}/${c.tag}-s${s}-final.png`].map((p) => Buffer.from(readFileSync(p)).toString('base64'));
    const text = ollama({ model: 'qwen2.5vl:7b', prompt: vprompt, images, stream: false, options: { temperature: 0, num_predict: 280 } }).trim();
    vlm[`${c.tag}-s${s}`] = text;
    console.log(`== VLM ${c.tag} step ${s}\n${text}`);
  }
}
if (!process.env.SKIP_VLM) writeFileSync(`${out}/vlm.json`, JSON.stringify(vlm, null, 2));
}
console.log('DONE');
