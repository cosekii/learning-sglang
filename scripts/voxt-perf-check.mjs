// Reverse, metric-associated check for the Voxt deep dives.
//
// Two layers:
//  1. A coverage floor scans every `src/deep/voxt-*.{en,zh}.md` line that names a
//     PR and extracts each comparison token (arrow sides, speedups, signed % and
//     ms deltas, intervals, slash percentage lists, a/b faster counts). On a
//     covered line every token must be a value of that line's own PRs, not a
//     global set; a line whose PRs have no SPEC fails when it carries a
//     comparison token or a unit-suffixed number (a standalone result such as
//     `took 123.456 s`), so a new handwritten comparison cannot slip in.
//  2. Metric SPECs bind a PR line and a label-anchored regex to named constants.
//     Every candidate line that carries this PR's comparison is checked, so a
//     duplicated line, a swapped label or a value borrowed from another PR fails.
//
// usage: node scripts/voxt-perf-check.mjs [--self-test]
import { readFileSync, readdirSync, mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const S = (re, names) => ({ re, names });
const SPECS = [
  { pr: '#2214', files: ['voxt-compose-and-cleanup'], steps: [
    S(/live hypothesis (?:in|为)\s*([\d.]+)\s*s/, ['2214_FIRST_LIVE_HYPOTHESIS_S']),
    S(/batch ASR[^0-9]*([\d.]+)\s*s/, ['2214_BATCH_ASR_S']),
    S(/(?:cleanup at|英文整理)\s*([\d.]+)\s*s/, ['2214_CLEANUP_S']),
  ]},
  { pr: '#4728', files: ['voxt-compose-and-cleanup'], steps: [
    S(/(?:60 s|60 秒) PCM\s*([\d,]+)\s*→\s*([\d,]+)\s*B\/op/, ['4728_PCM60_ALLOC_BEFORE_B','4728_PCM60_ALLOC_AFTER_B']),
    S(/(?:120 s|120 秒) PCM\s*([\d,]+)\s*→\s*([\d,]+)\s*B\/op/, ['4728_PCM120_ALLOC_BEFORE_B','4728_PCM120_ALLOC_AFTER_B']),
  ]},
  { pr: '#4727', files: ['voxt-compose-and-cleanup'], steps: [
    S(/24 kHz\s*([\d.]+)\s*→\s*([\d.]+)\s*µs\/clip/, ['4727_US_24K_BEFORE','4727_US_24K_AFTER']),
    S(/(?:conversion to )?16 kHz\s*([\d.]+)\s*→\s*([\d.]+)\s*µs\/clip/, ['4727_US_16K_BEFORE','4727_US_16K_AFTER']),
    S(/(?:60 s concatenated clips|60 秒拼接 clip)\s*([\d.]+)\s*→\s*([\d.]+)\s*µs\/clip/, ['4727_US_60S_BEFORE','4727_US_60S_AFTER']),
    S(/peak traced bytes ([\d,]+)\s*→\s*([\d,]+)/, ['4727_PEAK_BYTES_BEFORE','4727_PEAK_BYTES_AFTER']),
  ]},
  { pr: '#2549', files: ['voxt-speech-recognition-routes'], steps: [
    S({ en: /Final short p50\/p95\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/, zh: /短录音 Final p50\/p95\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/ }, ['2549_FINAL_P50_BEFORE_MS','2549_FINAL_P95_BEFORE_MS','2549_FINAL_P50_AFTER_MS','2549_FINAL_P95_AFTER_MS']),
    S(/first-preview p50\/p95\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/, ['2549_PREVIEW_P50_BEFORE_MS','2549_PREVIEW_P95_BEFORE_MS','2549_PREVIEW_P50_AFTER_MS','2549_PREVIEW_P95_AFTER_MS']),
    S(/(?:throughput|吞吐)\s*([\d.]+)\s*→\s*([\d.]+)\s*audio-s\/s/, ['2549_THROUGHPUT_BEFORE','2549_THROUGHPUT_AFTER']),
  ]},
  { pr: '#3285', files: ['voxt-speech-recognition-routes'], steps: [
    S({ en: /Decode ([\d.]+) → ([\d.]+) tok\/s for 1\.7B 8bit/, zh: /1\.7B 8bit decode ([\d.]+) → ([\d.]+) tok\/s/ }, ['3285_DECODE_1_7B_BEFORE','3285_DECODE_1_7B_AFTER']),
    S({ en: /and ([\d.]+) → ([\d.]+) tok\/s for 0\.6B 4bit/, zh: /0\.6B 4bit ([\d.]+) → ([\d.]+) tok\/s/ }, ['3285_DECODE_0_6B_BEFORE','3285_DECODE_0_6B_AFTER']),
    S(/([\d.]+)\s*→\s*([\d.]+)\s*s\s*[（(]/, ['3285_LONG_CHUNK_BEFORE_S','3285_LONG_CHUNK_AFTER_S']),
    S(/([\d.]+)×/, ['3285_LONG_CHUNK_SPEEDUP']),
  ]},
  { pr: '#3580', files: ['voxt-speech-recognition-routes'], steps: [
    S(/([\d.]+)\s*→\s*([\d.]+)\s*s\s*[（(]/, ['3580_TOTAL_BEFORE_S','3580_TOTAL_AFTER_S']),
    S(/([\d.]+)×/, ['3580_TOTAL_SPEEDUP']),
    S(/([\d.]+)\/([\d.]+)\/([\d.]+)%/, ['3604_TOTAL_GAIN_PERCENT','3604_MEDIAN_GAIN_PERCENT','3604_P95_GAIN_PERCENT']),
  ]},
  { pr: '#4589', files: ['voxt-speech-recognition-routes'], steps: [
    S({ en: /Final ([\d.]+) → ([\d.]+) ms without a dictionary/, zh: /无词典(?: Final)? ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_NONE_BEFORE_MS','4589_FINAL_NONE_AFTER_MS']),
    S({ en: /([\d.]+) → ([\d.]+) ms with 30 prompt terms/, zh: /30 个 prompt terms ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_30_BEFORE_MS','4589_FINAL_30_AFTER_MS']),
    S({ en: /([\d.]+) → ([\d.]+) ms with 463 terms/, zh: /463 terms ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_463_BEFORE_MS','4589_FINAL_463_AFTER_MS']),
  ]},
  { pr: '#4589', files: ['voxt-personal-dictionary'], steps: [
    S({ en: /Without a dictionary ([\d.]+) → ([\d.]+) ms/, zh: /无词典 ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_NONE_BEFORE_MS','4589_FINAL_NONE_AFTER_MS']),
    S({ en: /with 30 terms ([\d.]+) → ([\d.]+) ms/, zh: /30 个词条 ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_30_BEFORE_MS','4589_FINAL_30_AFTER_MS']),
    S({ en: /with 463 terms ([\d.]+) → ([\d.]+) ms/, zh: /463 个词条 ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_463_BEFORE_MS','4589_FINAL_463_AFTER_MS']),
  ]},
  { pr: '#4593', files: ['voxt-speech-recognition-routes'], steps: [
    S({ en: /([\d.]+) → ([\d.]+) ms \(([\d.]+)×\) without a dictionary/, zh: /无词典 ([\d.]+) → ([\d.]+) ms（([\d.]+)×）/ }, ['4593_NONE_BEFORE_MS','4593_NONE_AFTER_MS','4593_NONE_SPEEDUP']),
    S({ en: /([\d.]+) → ([\d.]+) ms \(([\d.]+)×\) with 463 terms/, zh: /463 terms ([\d.]+) → ([\d.]+) ms（([\d.]+)×）/ }, ['4593_463_BEFORE_MS','4593_463_AFTER_MS','4593_463_SPEEDUP']),
  ]},
  { pr: '#4295', files: ['voxt-compose-and-cleanup'], steps: [
    S({ en: /(\d+) cleanups before the stop and (\d+) after/, zh: /停止前清理 (\d+) 次、停止后 (\d+) 次/ }, ['4295_CLEANUPS_BEFORE_STOP','4295_CLEANUPS_AFTER_STOP']),
    S(/Clean-up ([\d.]+) s/, ['4295_RESULT_BAR_S']),
  ]},
  { pr: '#4612', files: ['voxt-compose-and-cleanup'], steps: [
    S(/(\d+)\s*→\s*(\d+)[，,、]\s*(\d+)\s*→\s*(\d+)[，,、]\s*(\d+)\s*→\s*(\d+)\s*ms/, ['4612_SCENARIO_A_BEFORE_MS','4612_SCENARIO_A_AFTER_MS','4612_SCENARIO_B_BEFORE_MS','4612_SCENARIO_B_AFTER_MS','4612_SCENARIO_C_BEFORE_MS','4612_SCENARIO_C_AFTER_MS']),
  ]},
  { pr: '#4618', files: ['voxt-compose-and-cleanup'], steps: [
    S(/p50\/p90\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/, ['4618_P50_BEFORE_MS','4618_P90_BEFORE_MS','4618_P50_AFTER_MS','4618_P90_AFTER_MS']),
    S(/([−+\-]\s*\d+)\s*ms/, ['4618_PAIRED_MEDIAN_DELTA_MS']),
    S(/\[([−+\-]\s*\d+),\s*([−+\-]\s*\d+)\]/, ['4618_INTERVAL_LOW_MS','4618_INTERVAL_HIGH_MS']),
    S({ en: /(\d+)\/(\d+)\s*faster/, zh: /(\d+)\/(\d+)\s*更快/ }, ['4618_FASTER_CLIPS','4618_TOTAL_CLIPS']),
  ]},
  { pr: '#4643', files: ['voxt-compose-and-cleanup'], steps: [
    S({ en: /Stop → text median ([\d.]+) → ([\d.]+) s/, zh: /Stop→text 中位 ([\d.]+)→([\d.]+) s/ }, ['4643_STOP_TEXT_BEFORE_S','4643_STOP_TEXT_AFTER_S']),
    S(/P90 ([\d.]+)\s*→\s*([\d.]+)\s*s/, ['4643_P90_BEFORE_S','4643_P90_AFTER_S']),
    S({ en: /ASR Final median ([\d.]+) → ([\d.]+) s/, zh: /ASR Final 中位 ([\d.]+)→([\d.]+) s/ }, ['4643_ASR_FINAL_BEFORE_S','4643_ASR_FINAL_AFTER_S']),
    S(/first preview ([\d.]+)\s*→\s*([\d.]+)\s*s/, ['4643_PREVIEW_BEFORE_S','4643_PREVIEW_AFTER_S']),
  ]},
  { pr: '#4722', files: ['voxt-compose-and-cleanup'], steps: [
    S({ en: /first cleaned text ([\d.]+) → ([\d.]+) s/, zh: /首段清理文字 ([\d.]+)→([\d.]+) s/ }, ['4722_FIRST_CLEANED_BEFORE_S','4722_FIRST_CLEANED_AFTER_S']),
    S({ en: /cleanup done ([\d.]+) → ([\d.]+) s/, zh: /清理完成 ([\d.]+)→([\d.]+) s/ }, ['4722_CLEANUP_DONE_BEFORE_S','4722_CLEANUP_DONE_AFTER_S']),
    S({ en: /requests (\d+) → (\d+)/, zh: /requests (\d+)→(\d+)/ }, ['4722_REQUESTS_BEFORE','4722_REQUESTS_AFTER']),
    S(/(\d\.\d{3})\s*[–-]\s*(\d\.\d{3})/, ['4722_SIMILARITY_LOW','4722_SIMILARITY_HIGH']),
    S(/([\d.]+)%\s*[–-]\s*([\d.]+)%/, ['4722_EVAL_DIFF_LOW_PERCENT','4722_EVAL_DIFF_HIGH_PERCENT']),
    S({ en: /saved only ([\d.]+) s in total/, zh: /只省 ([\d.]+) s/ }, ['4722_THIRD_PAIR_SAVED_S']),
  ]},
  { pr: '#2231', files: ['voxt-models-and-app-updates'], steps: [
    S({ en: /drop from (\d+) calls to (\d+)/, zh: /从 (\d+) 次降为 (\d+) 次/ }, ['2231_CALLS_BEFORE','2231_CALLS_AFTER']),
  ]},
  { pr: '#2304', files: ['voxt-models-and-app-updates'], steps: [
    S(/verbatim ([\d.]+) s(?:\s+and|、|,)\s*clean ([\d.]+) s/, ['2304_VERBATIM_S','2304_CLEAN_S']),
  ]},
  { pr: '#4407', files: ['voxt-models-and-app-updates'], steps: [
    S(/server ready ([\d.]+)\s*→\s*([\d.]+)\s*s/i, ['4407_SERVER_READY_BEFORE_S','4407_SERVER_READY_AFTER_S']),
    S({ en: /warm-ready request ([\d.]+) → ([\d.]+) s/, zh: /暖就绪请求 ([\d.]+) → ([\d.]+) s/ }, ['4407_WARM_READY_BEFORE_S','4407_WARM_READY_AFTER_S']),
    S({ en: /cold total ([\d.]+) → ([\d.]+) s/, zh: /冷启动合计 ([\d.]+) → ([\d.]+) s/ }, ['4407_COLD_TOTAL_BEFORE_S','4407_COLD_TOTAL_AFTER_S']),
  ]},
  { pr: '#4497', files: ['voxt-models-and-app-updates'], steps: [
    S({ en: /cold ([\d.]+)\s*→\s*([\d.]+)\s*ms/, zh: /冷 ([\d.]+)\s*→\s*([\d.]+)\s*ms/ }, ['4497_COLD_FIRST_TEXT_BEFORE_MS','4497_COLD_FIRST_TEXT_AFTER_MS']),
    S({ en: /warm ([\d.]+)\s*→\s*([\d.]+)\s*ms/, zh: /暖 ([\d.]+)\s*→\s*([\d.]+)\s*ms/ }, ['4497_WARM_FIRST_TEXT_BEFORE_MS','4497_WARM_FIRST_TEXT_AFTER_MS']),
  ]},
  { pr: '#2833', files: ['voxt-microphone-to-voice-frames'], steps: [
    S({ en: /the (\d+)(?:st|nd|rd|th) activation failed/, zh: /修复前第 (\d+) 次激活失败/ }, ['2833_FIRST_FAILED_ACTIVATION']),
    S({ en: /after it (\d+) of \d+ pass/, zh: /修复后 (\d+) 次全部通过/ }, ['2833_PASSING_ACTIVATIONS']),
  ]},
  { pr: '#2833', files: ['voxt-models-and-app-updates'], steps: [
    S({ en: /the (\d+)(?:st|nd|rd|th) activation failed/, zh: /修复前第 (\d+) 次 activation 失败/ }, ['2833_FIRST_FAILED_ACTIVATION']),
    S({ en: /(\d+) activations all pass/, zh: /修复后 (\d+) 次全部通过/ }, ['2833_PASSING_ACTIVATIONS']),
  ]},
  { pr: '#3807', files: ['voxt-logs-tests-and-evaluation'], steps: [
    S(/(\d+\.\d+)\s*→\s*(\d+\.\d+)\s*s/, ['3807_WALL_MEDIAN_BEFORE_S','3807_WALL_MEDIAN_AFTER_S']),
    S(/([−+\-]\s*[\d.]+)%/, ['3807_WALL_DELTA_PERCENT']),
  ]},
  { pr: '#4697', files: ['voxt-logs-tests-and-evaluation'], steps: [
    S({ en: /at ([\d.]+) with Stop/, zh: /得分 ([\d.]+)、Stop/ }, ['4697_HAIKU_SCORE']),
    S(/p50 (\d+) ms/, ['4697_HAIKU_P50_MS']),
    S(/Haiku (\d+) ms\/([\d.]+)/, ['4697_SECOND_HAIKU_MS','4697_SECOND_HAIKU_SCORE']),
    S(/Sonnet (\d+) ms\/([\d.]+)/, ['4697_SONNET_MS','4697_SONNET_SCORE']),
  ]},
];

const pickRe = (re, lang) => (re instanceof RegExp ? re : re[lang]);
const num = (s) => Number(String(s).replace(/[−–—]/g, '-').replace(/,/g, ''));
const eq = (a, b) => Math.round(a * 1e6) === Math.round(b * 1e6);
const comparisonTokens = (line) => {
  const out = [];
  const addSide = (s) => s.split('/').filter(Boolean).forEach((t) => out.push(t));
  for (const m of line.matchAll(/(?<![#\w])(\d[\d.,/]*)\s*(?:→|->)\s*(\d[\d.,/]*)/g)) { addSide(m[1]); addSide(m[2]); }
  for (const m of line.matchAll(/([\d.]+)×/g)) out.push(m[1]);
  for (const m of line.matchAll(/([\d.]+)\/([\d.]+)\/([\d.]+)%/g)) out.push(m[1], m[2], m[3]);
  for (const m of line.matchAll(/([−+\-]\s*[\d.]+)\s*%/g)) out.push(m[1].replace(/\s+/g, ''));
  for (const m of line.matchAll(/([−+\-]\s*[\d.]+)\s*ms/g)) out.push(m[1].replace(/\s+/g, ''));
  for (const m of line.matchAll(/\[([−+\-]\s*\d+(?:\.\d+)?),\s*([−+\-]\s*\d+(?:\.\d+)?)\]/g)) out.push(m[1].replace(/\s+/g, ''), m[2].replace(/\s+/g, ''));
  for (const m of line.matchAll(/(\d+)\/(\d+)\s*(?:faster|更快)/g)) out.push(m[1], m[2]);
  return out;
};
const cleanLine = (line) => line.replace(/https?:\/\/\S+/g, '').replace(/`[^`]*`/g, '').replace(/#\d+/g, '');

function loadValues(numsFile) {
  const nums = readFileSync(numsFile, 'utf8');
  const values = new Map();
  for (const m of nums.matchAll(/export const (VOXT_PERF_\w+) =\s*([\s\S]*?);/g)) {
    const expr = m[2].replace(/VOXT_PERF_\w+/g, (id) => {
      if (!values.has(id)) throw new Error(`undefined constant ${id}`);
      return String(values.get(id));
    });
    values.set(m[1], Function(`"use strict";return (${expr});`)());
  }
  return values;
}

function run({ deepDir = 'src/deep', numsFile = 'src/voxt/numbers.ts' } = {}) {
  const values = loadValues(numsFile);
  const known = new Set([...values.values()].map((v) => Math.round(v * 1e6)));
  const files = readdirSync(deepDir).filter((f) => /^voxt-.*\.(en|zh)\.md$/.test(f));
  const failures = [];
  const used = new Set();
  let floorChecks = 0;
  let metricChecks = 0;

  // Per-PR values and the PRs each file's specs cover.
  const byPr = new Map();
  for (const [name, v] of values) {
    const m = name.match(/^VOXT_PERF_(\d+)_/);
    if (!m) continue;
    const pr = Number(m[1]);
    if (!byPr.has(pr)) byPr.set(pr, new Set());
    byPr.get(pr).add(Math.round(v * 1e6));
  }
  const covered = new Map();
  for (const spec of SPECS) {
    const pr = Number(spec.pr.slice(1));
    for (const base of spec.files) {
      if (!covered.has(base)) covered.set(base, new Set());
      covered.get(base).add(pr);
    }
  }

  // Layer 1: exhaustive floor. A line whose PRs have no SPEC must not carry any
  // result (comparison token or bare number). On a covered line every comparison
  // token must belong to the values of that line's own PRs, not a global set.
  for (const file of files) {
    const base = file.replace(/\.(en|zh)\.md$/, '');
    const coveredHere = covered.get(base) || new Set();
    const lines = readFileSync(join(deepDir, file), 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (!line.includes('PR #')) return;
      const prs = [...line.matchAll(/#(\d{3,4})\b/g)].map((m) => Number(m[1]));
      const toks = comparisonTokens(line);
      floorChecks += toks.length;
      const unitResult = /\d[\d.,]*\s*(?:ms|µs|s|tok\/s|audio-s\/s|B\/op|×|%)/.test(cleanLine(line));
      if (!prs.some((p) => coveredHere.has(p))) {
        const shown = toks[0] || (cleanLine(line).match(/\d[\d.,]*\s*(?:ms|µs|s|tok\/s|audio-s\/s|B\/op|×|%)/) || cleanLine(line).match(/\d+(?:\.\d+)?/) || [''])[0];
        if (toks.length || unitResult) failures.push(`${file}:${i + 1} unlisted PR line (${prs.map((p) => `#${p}`).join(',') || 'no PR'}) result ${shown} has no SPEC`);
        return;
      }
      const allowed = new Set();
      for (const p of prs) for (const v of byPr.get(p) || []) allowed.add(v);
      for (const tok of toks) {
        if (!allowed.has(Math.round(num(tok) * 1e6))) failures.push(`${file}:${i + 1} comparison ${tok} is not a value of line PRs ${prs.map((p) => `#${p}`).join(',')}`);
      }
    });
  }

  // Layer 2: every active candidate line for each metric spec.
  for (const spec of SPECS) {
    for (const base of spec.files) {
      for (const ext of ['en', 'zh']) {
        const file = `${base}.${ext}.md`;
        const lang = ext;
        let text;
        try { text = readFileSync(join(deepDir, file), 'utf8'); } catch { failures.push(`${file}: missing`); continue; }
        const lines = text.split('\n');
        let active = 0;
        lines.forEach((line, i) => {
          if (!line.includes(spec.pr)) return;
          const stepMatches = spec.steps.map((s) => line.match(new RegExp(pickRe(s.re, lang).source, 'g')));
          const isActive = comparisonTokens(line).length > 0 || stepMatches.some((m) => m && m.length);
          if (!isActive) return;
          active++;
          spec.steps.forEach((s, k) => {
            metricChecks++;
            const re = pickRe(s.re, lang);
            const m = line.match(new RegExp(re.source, re.flags.replace('g', '')));
            if (!m) { failures.push(`${file}:${i + 1} ${spec.pr}: missing metric ${s.names[0]}`); return; }
            s.names.forEach((n, j) => {
              const full = `VOXT_PERF_${n}`;
              if (!values.has(full)) { failures.push(`${file}:${i + 1} ${spec.pr}: unknown constant ${full}`); return; }
              used.add(full);
              if (!eq(num(m[j + 1]), values.get(full))) failures.push(`${file}:${i + 1} ${spec.pr}: ${n} prints ${m[j + 1]} but constant is ${values.get(full)}`);
            });
          });
        });
        if (!active) failures.push(`${file} ${spec.pr}: no line carries this metric`);
      }
    }
  }

  for (const n of [...values.keys()]) if (!used.has(n)) failures.push(`${n}: no deep spec covers this constant`);
  return { failures, floorChecks, metricChecks, constants: values.size, files: files.length };
}

function fullRun(opts) {
  const r = run(opts);
  return r;
}

if (process.argv.includes('--self-test')) {
  const mk = () => {
    const dir = mkdtempSync(join(tmpdir(), 'voxtperf-'));
    for (const f of readdirSync('src/deep')) if (/^voxt-.*\.(en|zh)\.md$/.test(f)) copyFileSync(join('src/deep', f), join(dir, f));
    return dir;
  };
  const mutate = (dir, file, fn) => {
    const p = join(dir, file);
    writeFileSync(p, fn(readFileSync(p, 'utf8')));
  };
  const cases = [
    ['unlisted PR line', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) latency 123 → 456 ms\n');
      return { dir, expect: '123' };
    }],
    ['unlisted PR reusing another PR\'s values', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) latency 194 → 279 ms\n');
      return { dir, expect: '194' };
    }],
    ['unlisted PR with a/b faster', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) 123/456 faster\n');
      return { dir, expect: '123' };
    }],
    ['unlisted PR with a standalone result', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) first result took 123.456 s\n');
      return { dir, expect: '123.456' };
    }],
    ['unlisted PR with a positive signed delta', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) paired median +395 ms\n');
      return { dir, expect: '+395' };
    }],
    ['duplicate PR line with a wrong value', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => {
        const line = s.split('\n').find((l) => l.includes('#2549') && l.includes('Final short'));
        return s + '\n' + line.replace('111/145', '111/999') + '\n';
      });
      return { dir, expect: '999' };
    }],
    ['wrong value that exists under another PR', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => {
        const line = s.split('\n').find((l) => l.includes('#2549') && l.includes('Final short'));
        return s + '\n' + line.replace('111/145', '111/150') + '\n';  // 150 is VOXT_PERF_4618_TOTAL_CLIPS
      });
      return { dir, expect: '2549_FINAL_P95_AFTER_MS' };
    }],
    ['swapped metric labels', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => {
        const lines = s.split('\n');
        const i = lines.findIndex((l) => l.includes('#2549') && l.includes('Final short'));
        lines[i] = lines[i].replace('Final short', 'TMP').replace('first-preview', 'Final short').replace('TMP', 'first-preview');
        return lines.join('\n');
      });
      return { dir, expect: '2549_FINAL_P50_BEFORE_MS' };
    }],
    ['uncovered constant', () => {
      const dir = mk();
      const nums = readFileSync('src/voxt/numbers.ts', 'utf8') + '\nexport const VOXT_PERF_9999_UNUSED = 7;\n';
      writeFileSync(join(dir, 'numbers.ts'), nums);
      return { dir, numsFile: join(dir, 'numbers.ts'), expect: 'VOXT_PERF_9999_UNUSED' };
    }],
  ];
  let bad = 0;
  for (const [name, setup] of cases) {
    const c = setup();
    const { failures } = fullRun({ deepDir: c.dir, numsFile: c.numsFile || 'src/voxt/numbers.ts' });
    if (!failures.some((f) => f.includes(c.expect))) {
      console.error(`self-test FAILED (${name}): expected a failure containing "${c.expect}", got ${JSON.stringify(failures.slice(0, 3))}`);
      bad++;
    } else {
      console.log(`self-test ok: ${name} rejected (${c.expect})`);
    }
    if (c.dir) rmSync(c.dir, { recursive: true, force: true });
  }
  process.exit(bad ? 1 : 0);
}

const r = fullRun();
if (r.failures.length) {
  console.error(`voxt-perf: ${r.failures.length} failure(s):`);
  for (const f of r.failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`voxt-perf: ${r.files} deep files, floor ${r.floorChecks} comparison tokens + ${SPECS.length} specs ${r.metricChecks} metric checks, ${r.constants} constants, 0 failures`);
