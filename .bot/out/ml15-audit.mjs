// ML 15 chapter audit: 9 steps × {en-desktop, zh-desktop, zh-390} × {direct ?step=N, prev-step ArrowRight}.
// Two mechanism states per combo (early phase and settled final). Checks counter, data-animation-step,
// phase progression, min visible font, text overlap, SVG overflow; direct and prev final states must match.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:4335/learning-sglang/ml-sys/ch/15-memory-snapshot-debugging/';
const outDir = process.env.OUT ? `${process.env.OUT.replace(/\/$/, '')}/` : new URL('./ml15-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const steps = (process.env.STEPS || '1,2,3,4,5,6,7,8,9').split(',').map(Number);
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
  const overlapPairs = [];
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i].r;
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) out++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j].r;
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
        overlap++;
        overlapPairs.push([texts[i].textContent, texts[j].textContent]);
      }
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
    overlapPairs,
    out,
    scopes: [...svg.querySelectorAll('[data-tool]')].map((el) => ({ tool: el.dataset.tool, scope: el.dataset.scope })),
    reclaim: [...svg.querySelectorAll('[data-reclaim]')].map((el) => el.dataset.reclaim),
    snapshotMatches: [...svg.querySelectorAll('[data-snapshot-match]')].map((el) => el.dataset.snapshotMatch),
    optimizerHolders: [...svg.querySelectorAll('[data-optimizer-holder]')].map((el) => el.dataset.optimizerHolder),
    caption: document.querySelector('.caption')?.textContent?.trim() ?? '',
    retries: [...svg.querySelectorAll('[data-reclaim-attempt]')].map((el) => ({
      attempt: Number(el.dataset.reclaimAttempt),
      reserved: Number(el.dataset.reserved),
      freed: el.dataset.freed,
      decision: el.dataset.decision,
      barWidth: el.querySelector('[data-reclaim-reserved-bar]')?.getBoundingClientRect().width ?? 0,
    })),
    expandSegments: [...svg.querySelectorAll('[data-expand-segment]')].map((el) => ({
      kind: el.dataset.expandSegment,
      width: Number(el.dataset.width),
      box: el.getBoundingClientRect().toJSON(),
    })),
    expandUs: [...svg.querySelectorAll('[data-expand-u]')].map((el) => ({
      kind: el.dataset.expandU,
      state: el.dataset.state,
      box: el.getBoundingClientRect().toJSON(),
    })),
    expandTails: svg.querySelectorAll('[data-expand-tail]').length,
    expandTailBoxes: [...svg.querySelectorAll('[data-expand-tail]')].map((el) => ({
      right: el.getBoundingClientRect().right,
      box: el.getBoundingClientRect().toJSON(),
    })),
    expandPanelBoxes: [...svg.querySelectorAll('[data-expand-panel]')].map((el) => ({
      kind: el.dataset.expandPanel,
      right: el.getBoundingClientRect().right,
      box: el.getBoundingClientRect().toJSON(),
    })),
    expandStyle: (() => {
      const tail = svg.querySelector('[data-expand-tail]');
      const hole = svg.querySelector('[data-expand-hole]');
      const u = svg.querySelector('[data-expand-u="expandable"] rect');
      const swatch = svg.querySelector('[data-u-swatch]');
      return {
        tailFill: tail ? getComputedStyle(tail).fill : null,
        tailStroke: tail ? getComputedStyle(tail).stroke : null,
        tailDash: tail ? getComputedStyle(tail).strokeDasharray : null,
        holeFill: hole ? getComputedStyle(hole).fill : null,
        holeStroke: hole ? getComputedStyle(hole).stroke : null,
        holeDash: hole ? getComputedStyle(hole).strokeDasharray : null,
        uFill: u ? getComputedStyle(u).fill : null,
        uStroke: u ? getComputedStyle(u).stroke : null,
        uDash: u ? getComputedStyle(u).strokeDasharray : null,
        swatchFill: swatch ? getComputedStyle(swatch).fill : null,
        swatchStroke: swatch ? getComputedStyle(swatch).stroke : null,
        swatchDash: swatch ? getComputedStyle(swatch).strokeDasharray : null,
      };
    })(),
    aria: svg.getAttribute('aria-label'),
    dump: (() => {
      const el = svg.querySelector('[data-dump-flow]');
      return el ? { sync: el.dataset.sync, path: el.dataset.path, allRankSync: el.dataset.allRankSync } : null;
    })(),
    lateStartNodes: {
      note: svg.querySelectorAll('[data-late-start-note]').length,
      panel: svg.querySelectorAll('[data-timing-panel]').length,
      receipt: svg.querySelectorAll('[data-dump-receipt-panel]').length,
    },
    lateStart: (() => {
      const note = svg.querySelector('[data-late-start-note]');
      const panel = svg.querySelector('[data-timing-panel]');
      if (!note || !panel) return null;
      const n = note.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const receipt = svg.querySelector('[data-dump-receipt-panel]');
      const r = receipt?.getBoundingClientRect();
      return {
        outside: {
          left: Math.max(0, p.left - n.left),
          right: Math.max(0, n.right - p.right),
          top: Math.max(0, p.top - n.top),
          bottom: Math.max(0, n.bottom - p.bottom),
        },
        receiptOverlap: r ? Math.max(0, Math.min(n.right, r.right) - Math.max(n.left, r.left)) : 0,
        note: n.toJSON(),
        panel: p.toJSON(),
        receipt: r?.toJSON() ?? null,
      };
    })(),
    timeline: (() => {
      const el = svg.querySelector('[data-timeline-inspection]');
      return el ? { peak: Number(el.dataset.peak), selected: el.dataset.selected, work: el.dataset.work } : null;
    })(),
    svgHeight: svgRect.height,
    captionY: document.querySelector('.caption')?.getBoundingClientRect().top ?? null,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? null,
    documentHeight: document.documentElement.scrollHeight,
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const report = [];
const deepReport = [];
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
      if (entry === 'direct' && [5, 6].includes(step) && (vp.name === 'en-desktop' || vp.name === 'zh-390')) {
        writeFileSync(`${outDir}${vp.name}-s${step}-early.png`, await page.screenshot());
      }
      const trace = [early];
      for (let phase = 1; phase <= early.finalPhase; phase++) {
        for (let poll = 0; poll < 200; poll++) {
          const current = await page.evaluate(`document.querySelector('figure.viz')?.dataset.animationPhase`);
          if (current === String(phase)) break;
          await sleep(50);
        }
        trace.push(await page.evaluate(probe));
      }
      const final = trace.at(-1);
      const key = `s${step}/${vp.name}/${entry}`;
      report.push({ key, trace });
      if (final.step !== String(step - 1)) failures.push(`${key}: data-animation-step=${final.step}, want ${step - 1}`);
      if (!final.counter.startsWith(`0${step} / 09`)) failures.push(`${key}: counter "${final.counter}"`);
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
      if (step === 3) {
        const dumpPath = '20261207-0945/step2_rank0_pid4012.pickle';
        trace.forEach((state, phase) => {
          const want = {
            sync: phase >= 3 ? 'done' : 'pending',
            path: phase >= 3 ? dumpPath : '',
            allRankSync: phase >= 4 ? 'todo' : 'not-shown',
          };
          if (vp.name !== 'zh-390') {
            const nodes = { note: phase >= 1 ? 1 : 0, panel: phase >= 1 ? 1 : 0, receipt: phase >= 3 ? 1 : 0 };
            if (JSON.stringify(state.lateStartNodes) !== JSON.stringify(nodes)) failures.push(`${key}: phase ${phase} late-start probe hooks ${JSON.stringify(state.lateStartNodes)}, want ${JSON.stringify(nodes)}`);
          }
          if (JSON.stringify(state.dump) !== JSON.stringify(want)) failures.push(`${key}: phase ${phase} dump ${JSON.stringify(state.dump)}, want ${JSON.stringify(want)}`);
          if (state.overlap || state.out || state.minFont < 10) failures.push(`${key}: phase ${phase} geometry ${JSON.stringify({ overlap: state.overlap, overlapPairs: state.overlapPairs, out: state.out, minFont: state.minFont })}`);
          if (state.lateStart) {
            const { outside, receiptOverlap } = state.lateStart;
            if (Math.max(...Object.values(outside)) > 1 || receiptOverlap > 1) {
              failures.push(`${key}: phase ${phase} late-start panel containment ${JSON.stringify({ outside, receiptOverlap })}`);
            }
          }
        });
        for (const text of vp.name === 'zh-390'
          ? ['device.synchronize()', '_dump_snapshot', '一份 pickle', 'GPU worker 编号', '进程编号', '同目录不代表同一时刻', '全 rank 同步：未做', '同步等排队完成', '留最新 · 覆盖最旧', '新创建、销毁都记']
          : vp.name.startsWith('zh')
            ? ['device.synchronize()', '_dump_snapshot', '一份 pickle', 'GPU worker 编号', '进程编号', '同目录不代表同一时刻', '全 rank 同步：未做', '先做完排队 GPU 工作', '再存下这个时刻', '新记录覆盖最旧', '录像继续 · 旧记录会被覆盖']
            : ['device.synchronize()', '_dump_snapshot', 'one pickle', 'GPU worker id', 'process id', 'same folder does not prove same time', 'all-rank sync: not done', 'queued GPU work finishes', 'then save this moment', 'new replaces oldest', 'history keeps recording']) {
          if (!final.texts.includes(text)) failures.push(`${key}: missing ${text}`);
        }
        for (const text of vp.name === 'zh-390' ? [] : vp.name.startsWith('zh')
          ? ['allocator state', '= 已用块＋空闲洞']
          : ['allocator state', '= used blocks + free holes']) {
          if (!final.texts.includes(text)) failures.push(`${key}: missing allocator-state gloss ${text}`);
        }
        const timing = vp.name === 'zh-390' ? '开晚会漏'
          : vp.name.startsWith('zh') ? '开晚会漏掉早建 tensor 的创建栈。'
            : vp.name === 'en-desktop' ? 'Started late? Earlier creation stacks' : 'late misses tensors';
        if (!final.texts.includes(timing)) failures.push(`${key}: missing late-start condition ${timing}`);
        if (vp.name === 'en-desktop' && !final.texts.includes('stay missing.')) failures.push(`${key}: missing late-start consequence`);
        if (!final.aria.includes('memory_viz') || !final.aria.includes('GPU')) failures.push(`${key}: current-step ARIA missing dump mechanism`);
        if (vp.name === 'zh-390' && (final.captionY === null || final.captionY > 844 || final.controlsBottom === null || final.controlsBottom > 844)) {
          failures.push(`${key}: phone vertical budget ${JSON.stringify({ captionY: final.captionY, controlsBottom: final.controlsBottom })}`);
        }
      }
      if (step === 4) {
        const expected = [
          { peak: 0, selected: 'none', work: '?' },
          { peak: 0, selected: 'none', work: '?' },
          { peak: 25, selected: 'none', work: '?' },
          { peak: 25, selected: 'one spike', work: '?' },
          { peak: 25, selected: 'one spike', work: 'FSDP forward' },
        ];
        trace.forEach((state, phase) => {
          const want = expected[phase];
          if (JSON.stringify(state.timeline) !== JSON.stringify(want)) failures.push(`${key}: phase ${phase} timeline ${JSON.stringify(state.timeline)}, want ${JSON.stringify(want)}`);
          if (state.overlap || state.out || state.minFont < 10) failures.push(`${key}: phase ${phase} geometry ${JSON.stringify({ overlap: state.overlap, out: state.out, minFont: state.minFont })}`);
        });
        for (const text of vp.name.startsWith('zh')
          ? ['全图最高 ≈ 25 GB', '选中：一个尖峰', '这个尖峰 ≠ 25 GB 最高点', '来源：它记录的调用栈']
          : ['whole peak ≈ 25 GB', 'selected: one spike', 'this spike ≠ the 25 GB peak', 'source: its recorded stack']) {
          if (!final.texts.includes(text)) failures.push(`${key}: missing ${text}`);
        }
        if (!final.texts.includes('FSDP forward') || !final.aria.includes('25 GB')) failures.push(`${key}: missing final producer or current-step ARIA`);
        if (vp.name === 'zh-390' && (final.controlsBottom === null || final.controlsBottom > 844)) failures.push(`${key}: phone controls bottom ${final.controlsBottom}`);
      }
      if (step === 5) {
        trace.forEach((state, phase) => {
          const expected = phase >= 3 ? ['cross-snapshot-records'] : [];
          if (JSON.stringify(state.snapshotMatches) !== JSON.stringify(expected)) failures.push(`${key}: phase ${phase} snapshot-match hooks ${JSON.stringify(state.snapshotMatches)}`);
          if (state.overlap || state.out || state.minFont < 10) failures.push(`${key}: phase ${phase} geometry ${JSON.stringify({ overlap: state.overlap, overlapPairs: state.overlapPairs, out: state.out, minFont: state.minFont })}`);
        });
        const required = vp.name === 'zh-390'
          ? ['A / B = 512 MB 优化器状态', '训练保存的更新数值 · 对应记录', '不能证明同一块活着或每步重建', 'B 升高时，碎片也在增多 = 泄露', 'B >9.6 · >1.0', 'A 7.2']
          : vp.name.startsWith('zh')
            ? ['A / B = 优化器状态 · 训练保存的更新数值 · 第 8 章', '对应 512 MB 记录，不证明同一块活着或每步重建', 'B 升高时，下面未释放的碎片也在增多 = 泄露', 'B 比上一步又高了超过 1.0 GB', 'B 比上一步又高了 1.0 GB', 'B · 512 MB @ >9.6', 'A · 512 MB @ 7.2']
            : ['A / B = optimizer state · saved update numbers · Ch. 8', 'matched 512 MB records, not proof one block survived or rebuilt', 'B rises as unfreed fragments pile up below = the leak', 'B climbed >1.0 GB since last step', 'B climbed +1.0 GB since last step', 'B · 512 MB @ >9.6', 'A · 512 MB @ 7.2'];
        for (const text of required) if (!final.texts.includes(text)) failures.push(`${key}: missing ${text}`);
        for (const text of ['One block climbs', 'same-purpose blocks keep', 'optimizer state, rebuilt each step', 'The same 512 MB block sits higher', '同一块显存', '每步重建 · 第 8 章']) {
          if (final.texts.includes(text) || final.aria.includes(text)) failures.push(`${key}: stale live-identity wording ${text}`);
        }
        if (final.aria !== final.caption) failures.push(`${key}: current-step ARIA differs from caption`);
        if (vp.name === 'zh-390' && (final.captionY === null || final.captionY > 844 || final.controlsBottom === null || final.controlsBottom > 844)) {
          failures.push(`${key}: phone vertical budget ${JSON.stringify({ captionY: final.captionY, controlsBottom: final.controlsBottom })}`);
        }
      }
      if (step === 6) {
        trace.forEach((state, phase) => {
          const expected = phase >= 3 ? ['adam-single-record'] : [];
          if (JSON.stringify(state.optimizerHolders) !== JSON.stringify(expected)) failures.push(`${key}: phase ${phase} optimizer-holder hooks ${JSON.stringify(state.optimizerHolders)}`);
          if (state.overlap || state.out || state.minFont < 10) failures.push(`${key}: phase ${phase} geometry ${JSON.stringify({ overlap: state.overlap, overlapPairs: state.overlapPairs, out: state.out, minFont: state.minFont })}`);
        });
        const required = vp.name === 'zh-390'
          ? ['A 三份都在 7.2 · B：7.6→8.6→>9.6', 'adam.py：518.8 MiB ≈ 544.0 MB · 应该保留', '白洞：无大连续块', 'preprocess', 'image_processing_qwen2_', 'vl_fast.py', 'process_mm_data', 'base_processor.py', 'generate_request', 'tokenizer_manager.py']
          : vp.name.startsWith('zh')
            ? ['A 三份快照都在 7.2 · B：7.6 → 8.6 → >9.6', 'adam.py：518.8 MiB ≈ 544.0 MB · 应该保留', 'preprocess', 'image_processing_qwen2_vl_fast.py', 'process_mm_data', 'base_processor.py', 'generate_request', 'tokenizer_manager.py']
            : vp.name === 'en-desktop'
              ? ['A @7.2 across snapshots · B: 7.6 → 8.6 → >9.6', 'adam.py: 518.8 MiB ≈ 544.0 MB · safe to keep', 'preprocess', 'image_processing_qwen2_vl_fast.py', 'process_mm_data', 'base_processor.py', 'generate_request', 'tokenizer_manager.py']
              : ['A @7.2 ×3 · B: 7.6→8.6→>9.6', 'adam.py: 518.8 MiB ≈ 544.0 MB · safe to keep', 'holes: no big piece', 'preprocess', 'image_processing_qwen2_', 'vl_fast.py', 'process_mm_data', 'base_processor.py', 'generate_request', 'tokenizer_manager.py'];
        for (const text of required) if (!final.texts.includes(text)) failures.push(`${key}: missing ${text}`);
        for (const text of ['known owners', 'known owners, 518.8', 'sitting still', '已知主人', '原地不动', '512 MB blocks’ stack', '512 MB blocks → adam.py']) {
          if (final.texts.includes(text)) failures.push(`${key}: unsupported owner wording ${text}`);
        }
        if (final.aria !== final.caption) failures.push(`${key}: current-step ARIA differs from caption`);
        if (vp.name === 'zh-390' && (final.captionY === null || final.captionY > 844 || final.controlsBottom === null || final.controlsBottom > 844)) {
          failures.push(`${key}: phone vertical budget ${JSON.stringify({ captionY: final.captionY, controlsBottom: final.controlsBottom })}`);
        }
      }
      if (step === 7) {
        trace.forEach((state, phase) => {
          const segmentCount = phase === 0 ? 0 : 2;
          if (state.expandSegments.length !== segmentCount || state.expandUs.length !== segmentCount) {
            failures.push(`${key}: phase ${phase} expand objects ${state.expandSegments.length}/${state.expandUs.length}, want ${segmentCount}`);
          }
          if (phase > 0) {
            for (const segment of state.expandSegments) {
              const baseWidth = vp.name === 'zh-390' ? 88 : 180;
              const want = segment.kind === 'expandable' && phase >= 3 ? baseWidth + (vp.name === 'zh-390' ? 22 : 50) : baseWidth;
              if (segment.width !== want) failures.push(`${key}: phase ${phase} ${segment.kind} width ${segment.width}, want ${want}`);
            }
            for (const u of state.expandUs) {
              const want = u.kind === 'default' ? (phase >= 2 ? 'oom' : 'waiting') : (phase >= 3 ? 'allocated' : 'waiting');
              if (u.state !== want) failures.push(`${key}: phase ${phase} ${u.kind} U ${u.state}, want ${want}`);
            }
            const waiting = trace[1].expandStyle;
            if (state.expandStyle.swatchFill !== waiting.uFill || state.expandStyle.swatchStroke !== waiting.uStroke || state.expandStyle.swatchDash !== waiting.uDash) {
              failures.push(`${key}: phase ${phase} swatch/waiting-U style mismatch ${JSON.stringify({ swatch: state.expandStyle, waiting })}`);
            }
          }
          const wantTails = phase >= 3 ? 1 : 0;
          if (state.expandTails !== wantTails) failures.push(`${key}: phase ${phase} tails ${state.expandTails}, want ${wantTails}`);
          if (phase >= 3) {
            const panel = state.expandPanelBoxes.find((item) => item.kind === 'expandable');
            const tail = state.expandTailBoxes[0];
            if (!panel || !tail) failures.push(`${key}: phase ${phase} missing panel or tail clearance objects`);
            else if (tail.right > panel.right - 8) failures.push(`${key}: phase ${phase} tail clearance ${panel.right - tail.right}, want >= 8 CSS px`);
            if (state.expandStyle.tailFill !== state.expandStyle.holeFill || state.expandStyle.tailStroke !== state.expandStyle.holeStroke || state.expandStyle.tailDash !== state.expandStyle.holeDash || state.expandStyle.tailFill === state.expandStyle.uFill) {
              failures.push(`${key}: phase ${phase} tail/free-space style mismatch ${JSON.stringify(state.expandStyle)}`);
            }
          }
          if (state.overlap || state.out || state.minFont < 10) failures.push(`${key}: phase ${phase} geometry ${JSON.stringify({ overlap: state.overlap, overlapPairs: state.overlapPairs, out: state.out, minFont: state.minFont })}`);
        });
        const before = trace[1].expandUs.find((u) => u.kind === 'expandable')?.box;
        const after = trace[3].expandUs.find((u) => u.kind === 'expandable')?.box;
        if (!before || !after || (before.x === after.x && before.y === after.y)) failures.push(`${key}: expandable U did not move into the grown segment`);
        if (after && before && (after.x <= before.x || after.y >= before.y)) failures.push(`${key}: unexpected U movement ${JSON.stringify({ before, after })}`);
        const required = vp.name === 'zh-390'
          ? ['放不下 → 新段', '报告：OOM', '接长 = 新增空位', 'U 放得下 · 不申请新段', '空闲块 → 下一步清理', '布局为示意']
          : vp.name.startsWith('zh')
            ? ['白洞都放不下 U', '报告的 FSDP2 案例：OOM', '接长 = 新增空位', 'U 放得下 · 这条路径不申请新段', '空闲块仍要清理', '布局为示意']
            : ['No hole fits U', 'reported FSDP2 case: OOM', 'segment grows = added free space', 'U fits; no new segment in this path', 'Unused', 'Schematic'];
        for (const text of required) if (!final.texts.includes(text)) failures.push(`${key}: missing ${text}`);
        if (!final.texts.includes('expandable_segments:True')) failures.push(`${key}: allocator setting missing`);
        if (vp.name === 'zh-390' && (final.captionY === null || final.captionY > 844 || final.controlsBottom === null || final.controlsBottom > 844)) {
          failures.push(`${key}: phone vertical budget ${JSON.stringify({ captionY: final.captionY, controlsBottom: final.controlsBottom })}`);
        }
      }
      if (step === 8) {
        const expected = [
          [],
          [{ attempt: 1, reserved: 6, freed: '?', decision: 'measuring' }],
          [{ attempt: 1, reserved: 4.5, freed: '1.5', decision: 'retry' }],
          [{ attempt: 1, reserved: 4.5, freed: '1.5', decision: 'retry' }, { attempt: 2, reserved: 4.5, freed: '?', decision: 'measuring' }],
          [{ attempt: 1, reserved: 4.5, freed: '1.5', decision: 'retry' }, { attempt: 2, reserved: 4.2, freed: '0.3', decision: 'stop' }],
          [{ attempt: 1, reserved: 4.5, freed: '1.5', decision: 'retry' }, { attempt: 2, reserved: 4.2, freed: '0.3', decision: 'stop' }],
        ];
        trace.forEach((state, phase) => {
          const actual = state.retries.map(({ barWidth, ...record }) => record);
          if (JSON.stringify(actual) !== JSON.stringify(expected[phase])) failures.push(`${key}: phase ${phase} retry state ${JSON.stringify(actual)}, want ${JSON.stringify(expected[phase])}`);
          if (state.overlap || state.out || state.minFont < 10) failures.push(`${key}: phase ${phase} geometry ${JSON.stringify({ overlap: state.overlap, overlapPairs: state.overlapPairs, out: state.out, minFont: state.minFont })}`);
        });
        const ratio1 = trace[2].retries[0].barWidth / trace[1].retries[0].barWidth;
        const ratio2 = trace[4].retries[1].barWidth / trace[3].retries[1].barWidth;
        if (Math.abs(ratio1 - 4.5 / 6) > 0.002) failures.push(`${key}: attempt 1 bar ratio ${ratio1}, want 0.75`);
        if (Math.abs(ratio2 - 4.2 / 4.5) > 0.002) failures.push(`${key}: attempt 2 bar ratio ${ratio2}, want ${4.2 / 4.5}`);
        for (const text of vp.name.startsWith('zh')
          ? ['1.5 ≥ 1 GiB → 再试', '0.3 < 1 GiB → 停止', '这个例子试了 2 次', '该由谁清理，在什么时刻？', '不再用到', '空闲池块还给驱动', '1,024³', '另一项回收办法']
          : ['1.5 ≥ 1 GiB → RETRY', '0.3 < 1 GiB → STOP', '2 attempts in this example', 'Who should run cleanup, and when?', 'unreachable Python objects', 'unused pool blocks', '1,024³', 'Separate cleanup workaround']) {
          if (!final.texts.includes(text)) failures.push(`${key}: missing ${text}`);
        }
        if (!final.texts.includes(vp.name.startsWith('zh') ? '数值为构造' : 'Constructed')) failures.push(`${key}: constructed-example boundary missing`);
      }
      if (step === 9) {
        for (const pattern of [/SCHEDULER · (periodic|定期)/, /SCHEDULER · (rollout end|rollout 结束)/, /FSDP → sleep \/ wake_up/]) {
          if (!pattern.test(final.texts)) failures.push(`${key}: missing ${pattern}`);
        }
        for (const name of ['scheduler-periodic', 'rollout-end', 'sleep-wake']) {
          if (!final.reclaim.includes(name)) failures.push(`${key}: missing reclaim object ${name}`);
        }
        for (const phase of [2, 3, 4]) {
          const objects = trace[phase].reclaim;
          if (phase === 2 && (!objects.includes('scheduler-periodic') || objects.includes('rollout-end') || objects.includes('sleep-wake'))) failures.push(`${key}: wrong phase 2 reclaim ${objects}`);
          if (phase === 3 && (!objects.includes('rollout-end') || objects.includes('sleep-wake'))) failures.push(`${key}: wrong phase 3 reclaim ${objects}`);
          if (phase === 4 && !objects.includes('sleep-wake')) failures.push(`${key}: wrong-moment object missing in phase 4`);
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
  if ([5, 6].includes(step)) for (const vp of viewports.filter((item) => item.name === 'en-desktop' || item.name === 'zh-390')) {
      const page = await browser.tab({ ...vp.tab, reducedMotion: true });
      const url = `${base}?step=${step}${vp.lang}`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang', '${vp.name.startsWith('zh') ? 'zh' : 'en'}'); localStorage.setItem('deep', '0')`);
      await page.goto(url);
      await sleep(earlyMs);
      const final = await page.evaluate(probe);
      const key = `s${step}/${vp.name}/reduced-motion`;
      report.push({ key, trace: [final] });
      if (final.step !== String(step - 1) || final.phase !== final.finalPhase || !final.counter.startsWith(`0${step} / 09`)) failures.push(`${key}: wrong reduced-motion identity`);
      if (final.texts.replace(/^(loops|循环)\|/, '') !== finals[vp.name].replace(/^(loops|循环)\|/, '')) failures.push(`${key}: reduced-motion final mechanism differs from the ordinary final state`);
      if (final.aria !== final.caption) failures.push(`${key}: current-step ARIA differs from caption`);
      if (final.overlap || final.out || final.minFont < 10) failures.push(`${key}: geometry ${JSON.stringify({ overlap: final.overlap, overlapPairs: final.overlapPairs, out: final.out, minFont: final.minFont })}`);
      if (vp.name === 'zh-390' && (final.captionY === null || final.captionY > 844 || final.controlsBottom === null || final.controlsBottom > 844)) failures.push(`${key}: phone vertical budget ${JSON.stringify({ captionY: final.captionY, controlsBottom: final.controlsBottom })}`);
      writeFileSync(`${outDir}${vp.name}-s${step}-reduced.png`, await page.screenshot());
      await page.close();
  }
}
for (const step of steps) {
  for (const lang of ['en', 'zh']) {
    for (const width of [1440, 360, 390, 430]) {
      const page = await browser.tab({ width, height: 900, mobile: width !== 1440 });
      const url = `${base}?step=${step}${lang === 'zh' ? '&lang=zh' : ''}`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(url);
      await sleep(earlyMs);
      const early = await page.evaluate(probe);
      await sleep(early.finalPhase * 1000 + 500);
      await page.evaluate(`(() => { const b = document.querySelector('button.deep'); b.focus(); b.click(); })()`);
      await sleep(450);
      const key = `s${step}/${lang}-${width}/deep`;
      const deep = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body');
        const cap = document.querySelector('.caption');
        const span = cap?.querySelector('span');
        return {
          expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
          counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
          text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
          overflow: body ? body.scrollWidth - body.clientWidth : null,
          wide: body ? [...body.querySelectorAll('*')].map((el) => ({
            tag: el.tagName,
            text: el.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 140),
            scroll: el.scrollWidth - el.clientWidth,
            right: el.getBoundingClientRect().right - body.getBoundingClientRect().right,
          })).filter((item) => item.scroll > 1 || item.right > 1).slice(0, 20) : [],
          pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
          captionClipped: span && cap ? span.getBoundingClientRect().height > cap.clientHeight + 1 : true,
          katexErrors: document.querySelectorAll('.deep-body .katex-error').length,
          rawMath: body?.textContent.includes('$$') || false,
          focusInside: document.querySelector('#deep-panel')?.contains(document.activeElement) || false,
        };
      })()`);
      const stage = await page.evaluate(probe);
      if (deep.expanded !== 'true' || !deep.counter.startsWith(`0${step} / 09`)) failures.push(`${key}: wrong open state ${deep.expanded} ${deep.counter}`);
      if (!deep.text || deep.overflow > 1 || deep.pageOverflow || deep.captionClipped || deep.katexErrors || deep.rawMath) failures.push(`${key}: deep rendering failed ${JSON.stringify({ ...deep, text: undefined })}`);
      if (!deep.focusInside) failures.push(`${key}: focus did not enter the drawer`);
      if (stage.minFont < 10 || stage.overlap || stage.out) failures.push(`${key}: open-drawer stage geometry failed ${JSON.stringify({ minFont: stage.minFont, overlap: stage.overlap, overlapPairs: stage.overlapPairs, out: stage.out })}`);
      if (step === 3 && width === 1440) {
        const nodes = { note: 1, panel: 1, receipt: 1 };
        if (JSON.stringify(stage.lateStartNodes) !== JSON.stringify(nodes)) failures.push(`${key}: open-drawer late-start probe hooks ${JSON.stringify(stage.lateStartNodes)}, want ${JSON.stringify(nodes)}`);
      }
      if (step === 3 && stage.lateStart) {
        const { outside, receiptOverlap } = stage.lateStart;
        if (Math.max(...Object.values(outside)) > 1 || receiptOverlap > 1) {
          failures.push(`${key}: open-drawer late-start panel containment ${JSON.stringify({ outside, receiptOverlap })}`);
        }
      }
      if (step === 7) {
        if (stage.expandTails !== 1) failures.push(`${key}: open-drawer tail count ${stage.expandTails}, want exactly 1`);
        const panel = stage.expandPanelBoxes.find((item) => item.kind === 'expandable');
        const tail = stage.expandTailBoxes[0];
        if (!panel || !tail) failures.push(`${key}: missing open-drawer panel or tail clearance objects`);
        else if (tail.right > panel.right - 8) failures.push(`${key}: open-drawer tail clearance ${panel.right - tail.right}, want >= 8 CSS px`);
        if (stage.expandStyle.tailFill !== stage.expandStyle.holeFill || stage.expandStyle.tailStroke !== stage.expandStyle.holeStroke || stage.expandStyle.tailDash !== stage.expandStyle.holeDash || stage.expandStyle.tailFill === stage.expandStyle.uFill) {
          failures.push(`${key}: open-drawer tail/free-space style mismatch ${JSON.stringify(stage.expandStyle)}`);
        }
      }
      const required = step === 1
        ? (lang === 'zh' ? ['没有记录进程被杀', '另一个 multi-turn 业务案例'] : ['records no process kill', 'separate multi-turn business case'])
        : step === 2
          ? (lang === 'zh' ? ['调用它的进程', 'list_gpu_processes', 'NVML'] : ['calling process', 'list_gpu_processes', 'NVML'])
          : step === 3
            ? (lang === 'zh' ? ['先做完本进程当前设备上排队的 GPU 工作', '不代表各 rank 在同一时刻存盘', '图外推导', 'TODO', '200 份各含 1,000 条', '32 个函数名', '覆盖最旧的保留事件'] : ['finishes queued GPU work', 'shared directory does not prove', 'Derived · not drawn', 'TODO', '200 lists of 1,000', '32 function names', 'overwrites the oldest retained event'])
            : step === 4
              ? (lang === 'zh' ? ['约 25 GB', '选中的尖峰不是 25 GB 全图最高点', 'FSDP forward', '本深入讲解不展开'] : ['approximate 25 GB', 'selected spike is not the 25 GB global peak', 'FSDP forward', 'Not expanded in this deep dive'])
            : step === 5
              ? (lang === 'zh' ? ['不是同一块分配在整个存活期里的连续画面', '不能证明碎片迫使 B 向上移动', '第 3 步到第 4 步的变化大于'] : ['not a continuous view of one allocation', 'do not prove that those fragments forced B upward', 'step 3 to 4 changes by more than'])
            : step === 6
              ? (lang === 'zh' ? ['本例检查的碎片', '一个应该保留的合法持有者', '约 544.0 MB', '不是 518.8 MiB 的单位换算'] : ['inspected fragments', 'one legitimate holder that is safe to keep', 'about 544.0 MB in decimal units', 'not a unit conversion of 518.8 MiB'])
            : step === 7
              ? (lang === 'zh' ? ['没有公开', 'PR 3020', '不代表每次申请新段都会失败', '构造布局', '下一步回到空闲池块'] : ['no byte sizes', 'PR 3020', 'not a claim that every new-segment request fails', 'constructed layout', 'next step returns to unused pool blocks'])
              : step === 8
                ? (lang === 'zh' ? ['最多也只试 3 次', '数值是构造例', 'allocated_freed', '不再用到的 Python 对象', '1024^3', '离开这个会重试的辅助函数'] : ['cap is three attempts', 'constructed example', 'allocated_freed', 'unreachable Python objects', '1024^3', 'leaves this retrying helper'])
                : step === 9
                  ? (lang === 'zh' ? ['定期循环', 'rollout 结束', '调用进程和时机都错'] : ['periodic loop', 'rollout end', 'wrong caller and moment'])
                  : [];
      for (const text of required) if (!deep.text.includes(text)) failures.push(`${key}: missing deep text ${text}`);
      if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) {
        writeFileSync(`${outDir}${lang}-${width}-s${step}-deep.png`, await page.screenshot());
      }
      await page.press('Escape');
      await sleep(200);
      const closed = await page.evaluate(`(() => ({
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        focusReturned: document.activeElement === document.querySelector('button.deep'),
      }))()`);
      if (closed.expanded !== 'false' || !closed.focusReturned) failures.push(`${key}: Escape or focus return failed ${JSON.stringify(closed)}`);
      deepReport.push({ key, ...deep, text: undefined, stage: { minFont: stage.minFont, overlap: stage.overlap, out: stage.out, dump: stage.dump, lateStartNodes: stage.lateStartNodes, lateStart: stage.lateStart, expandPanelBoxes: stage.expandPanelBoxes, expandTailBoxes: stage.expandTailBoxes, expandStyle: stage.expandStyle, captionY: stage.captionY, controlsBottom: stage.controlsBottom }, closed });
      await page.close();
    }
  }
}
writeFileSync(`${outDir}report.json`, JSON.stringify({ failures, report, deepReport }, null, 2));
await browser.close();
console.log(`${report.length} stage entries, ${deepReport.length} deep states probed`);
console.log(failures.length ? `FAILURES:\n${failures.join('\n')}` : 'ALL PASS');
process.exit(failures.length ? 1 : 0);
