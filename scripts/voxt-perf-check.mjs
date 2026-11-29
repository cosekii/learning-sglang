// Reverse, metric-associated check: every comparison printed in a Voxt deep dive
// must equal the VOXT_PERF_* constant that names its metric. Each SPEC below
// binds one deep file, one PR line, a metric regex and the constants its captures
// must equal, so a wrong value fails even when that value exists under another PR.
// The runner also fails when a constant has no spec (coverage), and it covers the
// formats the dives print: arrow pairs, speedups, signed ms deltas, intervals,
// slash percentage lists, faster counts and standalone counts.
// usage: node scripts/voxt-perf-check.mjs [--self-test]
import { readFileSync, readdirSync } from 'node:fs';

const nums = readFileSync('src/voxt/numbers.ts', 'utf8');
const values = new Map();
for (const m of nums.matchAll(/export const (VOXT_PERF_\w+) =\s*([\s\S]*?);/g)) {
  const expr = m[2].replace(/VOXT_PERF_\w+/g, (id) => {
    if (!values.has(id)) throw new Error(`undefined constant ${id}`);
    return String(values.get(id));
  });
  values.set(m[1], Function(`"use strict";return (${expr});`)());
}

const S = (re, names) => ({ re, names });
const O = (re, occ) => ({ re, occ });
const SPECS = [
  { pr: '#2214', files: ['voxt-compose-and-cleanup'], steps: [
    S(/live hypothesis (?:in|为)\s*([\d.]+)\s*s/, ['2214_FIRST_LIVE_HYPOTHESIS_S']),
    S(/batch ASR[^0-9]*([\d.]+)\s*s/, ['2214_BATCH_ASR_S']),
    S(/(?:cleanup at|英文整理)\s*([\d.]+)\s*s/, ['2214_CLEANUP_S']),
  ]},
  { pr: '#4728', files: ['voxt-compose-and-cleanup'], steps: [
    O(/([\d,]+)\s*→\s*([\d,]+)\s*B\/op/g, [['4728_PCM60_ALLOC_BEFORE_B','4728_PCM60_ALLOC_AFTER_B'],['4728_PCM120_ALLOC_BEFORE_B','4728_PCM120_ALLOC_AFTER_B']]),
  ]},
  { pr: '#4727', files: ['voxt-compose-and-cleanup'], steps: [
    O(/([\d.]+)\s*→\s*([\d.]+)\s*µs\/clip/g, [['4727_US_24K_BEFORE','4727_US_24K_AFTER'],['4727_US_16K_BEFORE','4727_US_16K_AFTER'],['4727_US_60S_BEFORE','4727_US_60S_AFTER']]),
    S(/peak traced bytes ([\d,]+)\s*→\s*([\d,]+)/, ['4727_PEAK_BYTES_BEFORE','4727_PEAK_BYTES_AFTER']),
  ]},
  { pr: '#2549', files: ['voxt-speech-recognition-routes'], steps: [
    O(/(?:p50\/p95)\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/g, [['2549_FINAL_P50_BEFORE_MS','2549_FINAL_P95_BEFORE_MS','2549_FINAL_P50_AFTER_MS','2549_FINAL_P95_AFTER_MS'],['2549_PREVIEW_P50_BEFORE_MS','2549_PREVIEW_P95_BEFORE_MS','2549_PREVIEW_P50_AFTER_MS','2549_PREVIEW_P95_AFTER_MS']]),
    S(/([\d.]+)\s*→\s*([\d.]+)\s*audio-s\/s/, ['2549_THROUGHPUT_BEFORE','2549_THROUGHPUT_AFTER']),
  ]},
  { pr: '#3285', files: ['voxt-speech-recognition-routes'], steps: [
    O(/([\d.]+)\s*→\s*([\d.]+)\s*tok\/s/g, [['3285_DECODE_1_7B_BEFORE','3285_DECODE_1_7B_AFTER'],['3285_DECODE_0_6B_BEFORE','3285_DECODE_0_6B_AFTER']]),
    S(/([\d.]+)\s*→\s*([\d.]+)\s*s\s*[（(]/, ['3285_LONG_CHUNK_BEFORE_S','3285_LONG_CHUNK_AFTER_S']),
    S(/([\d.]+)×/, ['3285_LONG_CHUNK_SPEEDUP']),
  ]},
  { pr: '#3580', files: ['voxt-speech-recognition-routes'], steps: [
    S(/([\d.]+)\s*→\s*([\d.]+)\s*s\s*[（(]/, ['3580_TOTAL_BEFORE_S','3580_TOTAL_AFTER_S']),
    S(/([\d.]+)×/, ['3580_TOTAL_SPEEDUP']),
    S(/([\d.]+)\/([\d.]+)\/([\d.]+)%/, ['3604_TOTAL_GAIN_PERCENT','3604_MEDIAN_GAIN_PERCENT','3604_P95_GAIN_PERCENT']),
  ]},
  { pr: '#4589', files: ['voxt-speech-recognition-routes','voxt-personal-dictionary'], steps: [
    O(/([\d.]+)\s*→\s*([\d.]+)\s*ms/g, [['4589_FINAL_NONE_BEFORE_MS','4589_FINAL_NONE_AFTER_MS'],['4589_FINAL_30_BEFORE_MS','4589_FINAL_30_AFTER_MS'],['4589_FINAL_463_BEFORE_MS','4589_FINAL_463_AFTER_MS']]),
  ]},
  { pr: '#4593', files: ['voxt-speech-recognition-routes'], steps: [
    O(/([\d.]+)\s*→\s*([\d.]+)\s*ms/g, [['4593_NONE_BEFORE_MS','4593_NONE_AFTER_MS'],['4593_463_BEFORE_MS','4593_463_AFTER_MS']]),
    O(/([\d.]+)×/g, [['4593_NONE_SPEEDUP'],['4593_463_SPEEDUP']]),
  ]},
  { pr: '#4295', files: ['voxt-compose-and-cleanup'], steps: [
    S({ en: /(\d+) cleanups before the stop and (\d+) after/, zh: /停止前清理 (\d+) 次、停止后 (\d+) 次/ }, ['4295_CLEANUPS_BEFORE_STOP','4295_CLEANUPS_AFTER_STOP']),
    S(/Clean-up ([\d.]+) s/, ['4295_RESULT_BAR_S']),
  ]},
  { pr: '#4612', files: ['voxt-compose-and-cleanup'], steps: [
    O(/(\d+)\s*→\s*(\d+)/g, [['4612_SCENARIO_A_BEFORE_MS','4612_SCENARIO_A_AFTER_MS'],['4612_SCENARIO_B_BEFORE_MS','4612_SCENARIO_B_AFTER_MS'],['4612_SCENARIO_C_BEFORE_MS','4612_SCENARIO_C_AFTER_MS']]),
  ]},
  { pr: '#4618', files: ['voxt-compose-and-cleanup'], steps: [
    S(/p50\/p90\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/, ['4618_P50_BEFORE_MS','4618_P90_BEFORE_MS','4618_P50_AFTER_MS','4618_P90_AFTER_MS']),
    S(/([−+\-]\s*\d+)\s*ms/, ['4618_PAIRED_MEDIAN_DELTA_MS']),
    S(/\[([−+\-]\s*\d+),\s*([−+\-]\s*\d+)\]/, ['4618_INTERVAL_LOW_MS','4618_INTERVAL_HIGH_MS']),
    S({ en: /(\d+)\/(\d+)\s*faster/, zh: /(\d+)\/(\d+)\s*更快/ }, ['4618_FASTER_CLIPS','4618_TOTAL_CLIPS']),
  ]},
  { pr: '#4643', files: ['voxt-compose-and-cleanup'], steps: [
    O(/([\d.]+)\s*→\s*([\d.]+)\s*s\b/g, [['4643_STOP_TEXT_BEFORE_S','4643_STOP_TEXT_AFTER_S'],['4643_P90_BEFORE_S','4643_P90_AFTER_S'],['4643_ASR_FINAL_BEFORE_S','4643_ASR_FINAL_AFTER_S'],['4643_PREVIEW_BEFORE_S','4643_PREVIEW_AFTER_S']]),
  ]},
  { pr: '#4722', files: ['voxt-compose-and-cleanup'], steps: [
    O(/([\d.]+)\s*→\s*([\d.]+)\s*s\b/g, [['4722_FIRST_CLEANED_BEFORE_S','4722_FIRST_CLEANED_AFTER_S'],['4722_CLEANUP_DONE_BEFORE_S','4722_CLEANUP_DONE_AFTER_S']]),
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
    O(/([\d.]+)\s*→\s*([\d.]+)\s*s\b/g, [['4407_SERVER_READY_BEFORE_S','4407_SERVER_READY_AFTER_S'],['4407_WARM_READY_BEFORE_S','4407_WARM_READY_AFTER_S'],['4407_COLD_TOTAL_BEFORE_S','4407_COLD_TOTAL_AFTER_S']]),
  ]},
  { pr: '#4497', files: ['voxt-models-and-app-updates'], steps: [
    O(/([\d.]+)\s*→\s*([\d.]+)\s*ms/g, [['4497_COLD_FIRST_TEXT_BEFORE_MS','4497_COLD_FIRST_TEXT_AFTER_MS'],['4497_WARM_FIRST_TEXT_BEFORE_MS','4497_WARM_FIRST_TEXT_AFTER_MS']]),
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

function runStep(step, line, lang, used) {
  const re = pickRe(step.re, lang);
  if (step.occ) {
    const g = new RegExp(re.source, `${re.flags.replace('g', '')}g`);
    const ms = [...line.matchAll(g)];
    if (ms.length !== step.occ.length) return [`expected ${step.occ.length} matches, got ${ms.length}`];
    const errs = [];
    ms.forEach((m, i) => errs.push(...compare(m.slice(1), step.occ[i], used)));
    return errs;
  }
  const m = line.match(new RegExp(re.source, re.flags.replace('g', '')));
  if (!m) return ['no match'];
  return compare(m.slice(1), step.names, used);
}
function compare(caps, names, used) {
  const errs = [];
  names.forEach((n, i) => {
    const full = `VOXT_PERF_${n}`;
    if (!values.has(full)) return errs.push(`unknown constant ${full}`);
    used.add(full);
    if (!eq(num(caps[i]), values.get(full))) errs.push(`${n} prints ${caps[i]} but constant is ${values.get(full)}`);
  });
  return errs;
}

const files = readdirSync('src/deep').filter((f) => /^voxt-.*\.(en|zh)\.md$/.test(f));
const used = new Set();
const failures = [];
let checks = 0;

function checkSpec(spec, file) {
  const lang = file.endsWith('.en.md') ? 'en' : 'zh';
  const lines = readFileSync(`src/deep/${file}`, 'utf8').split('\n');
  const cands = lines.filter((l) => l.includes(spec.pr));
  if (!cands.length) return [`no line with ${spec.pr}`];
  let best = null;
  for (const line of cands) {
    const errs = spec.steps.flatMap((s) => runStep(s, line, lang, used));
    if (!errs.length) { best = []; break; }
    if (!best || errs.length < best.length) best = errs;
  }
  best.forEach((e) => failures.push(`${file} ${spec.pr}: ${e}`));
  checks += spec.steps.length;
  return best;
}

if (process.argv.includes('--self-test')) {
  const f = 'voxt-speech-recognition-routes.en.md';
  const spec = SPECS.find((s) => s.pr === '#2549');
  const base = readFileSync(`src/deep/${f}`, 'utf8').split('\n').find((l) => l.includes('#2549') && l.includes('p50/p95'));
  const one = (line) => { const u = new Set(); return spec.steps.flatMap((s) => runStep(s, line, 'en', u)); };
  const unknown = one(base.replace('111/145', '111/999'));
  const crossPr = one(base.replace('111/145', '111/150'));  // 150 is VOXT_PERF_4618_TOTAL_CLIPS
  if (!unknown.length || !crossPr.length) {
    console.error('self-test FAILED: mutations were not detected');
    process.exit(1);
  }
  console.log('self-test ok: unknown 999 and cross-PR 150 both rejected');
  process.exit(0);
}

for (const spec of SPECS) {
  for (const base of spec.files) {
    for (const ext of ['en', 'zh']) checkSpec(spec, `${base}.${ext}.md`);
  }
}
const unused = [...values.keys()].filter((n) => !used.has(n));
for (const n of unused) failures.push(`${n}: no deep spec covers this constant`);

if (failures.length) {
  console.error(`voxt-perf: ${failures.length} failure(s):`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`voxt-perf: ${SPECS.length} specs, ${checks} metric checks, ${values.size} constants, 0 failures`);
