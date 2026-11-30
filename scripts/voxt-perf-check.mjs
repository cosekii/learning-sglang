// Reverse, metric-associated check for the Voxt deep dives.
//
// Two layers:
//  1. A coverage floor scans every `src/deep/voxt-*.{en,zh}.md` line, plus the
//     chapter-level performance bullets in the four NOTES pages, that names a
//     PR and extracts each comparison token (arrow sides, speedups, signed % and
//     ms deltas, intervals, slash percentage lists, standalone slash counts like
//     65/70, a/b faster counts, written from X to Y). A token inside a SPEC match
//     span must equal that SPEC's metric, and the match only counts when the
//     nearest covered PR before it is the SPEC's own PR, so an unlisted PR cannot
//     borrow a metric by adding an unrelated cross-reference. A comparison
//     outside every captured or setup span fails even when its number occurs
//     elsewhere under the same PR. A line whose PRs have no SPEC fails when it
//     carries a comparison token or a unit-suffixed number (time, memory, plain
//     bytes, Chinese 毫秒, ×, %). On a covered line every unit-suffixed number
//     must lie inside a captured span or a setup span whose declared value
//     matches the line text, so an extra `p99 24 ms`, `999 GB` or `123 B` cannot
//     slip in.
//  2. Metric SPECs bind a PR line and a label-anchored regex to named constants.
//     Every candidate line that carries this PR's comparison is checked, so a
//     duplicated line, a swapped label or a value borrowed from another PR fails.
//     A chapter-level ledger that was moved out of a step deep dive sits in the
//     page's leaves-out <details>; NOTES maps that page, and only its bullet
//     lines are scanned.
//
// usage: node scripts/voxt-perf-check.mjs [--self-test]
import { readFileSync, readdirSync, mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const S = (re, names) => ({ re, names });
const SPECS = [
  { pr: '#2214', files: ['voxt-compose-and-cleanup'], setup: [{ re: /([\d.]+) GB/, values: [16] }], steps: [
    S(/live hypothesis (?:in|为)\s*([\d.]+)\s*s/, ['2214_FIRST_LIVE_HYPOTHESIS_S']),
    S(/batch ASR[^0-9]*([\d.]+)\s*s/, ['2214_BATCH_ASR_S']),
    S(/(?:cleanup at|英文整理)\s*([\d.]+)\s*s/, ['2214_CLEANUP_S']),
  ]},
  { pr: '#4728', files: ['voxt-compose-and-cleanup'], setup: [{ re: /([\d.]+) ms/, values: [250] }, { re: /([\d.]+) s and ([\d.]+) s/, values: [52, 156] }, { re: /([\d.]+) s PCM/g, values: [60, 120] }, { re: /([\d.]+) 秒 PCM/g, values: [60, 120] }, { re: /([\d.]+) 秒和 ([\d.]+) 秒/, values: [52, 156] }], steps: [
    S(/(?:60 s|60 秒) PCM\s*([\d,]+)\s*→\s*([\d,]+)\s*B\/op/, ['4728_PCM60_ALLOC_BEFORE_B','4728_PCM60_ALLOC_AFTER_B']),
    S(/(?:120 s|120 秒) PCM\s*([\d,]+)\s*→\s*([\d,]+)\s*B\/op/, ['4728_PCM120_ALLOC_BEFORE_B','4728_PCM120_ALLOC_AFTER_B']),
  ]},
  { pr: '#4727', files: ['voxt-compose-and-cleanup'], setup: [{ re: /([\d.]+) s concatenated/, values: [60] }, { re: /([\d.]+) 秒拼接/, values: [60] }], steps: [
    S(/24 kHz\s*([\d.]+)\s*→\s*([\d.]+)\s*µs\/clip/, ['4727_US_24K_BEFORE','4727_US_24K_AFTER']),
    S(/(?:conversion to )?16 kHz\s*([\d.]+)\s*→\s*([\d.]+)\s*µs\/clip/, ['4727_US_16K_BEFORE','4727_US_16K_AFTER']),
    S(/(?:60 s concatenated clips|60 秒拼接 clip)\s*([\d.]+)\s*→\s*([\d.]+)\s*µs\/clip/, ['4727_US_60S_BEFORE','4727_US_60S_AFTER']),
    S(/peak traced bytes ([\d,]+)\s*→\s*([\d,]+)/, ['4727_PEAK_BYTES_BEFORE','4727_PEAK_BYTES_AFTER']),
  ]},
  { pr: '#4747', files: ['voxt-speech-recognition-routes'], setup: [{ re: /(\d+) clips/, values: [150] }, { re: /([\d.]+)–([\d.]+) s\b/g, values: [3.9, 46.4] }, { re: /([\d.]+)–([\d.]+) 秒/g, values: [3.9, 46.4] }], steps: [
    S(/mean\/median\/p90\s*(\d+)\/(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\/(\d+)\s*ms/, ['4747_ASR_MEAN_BEFORE_MS','4747_ASR_MEDIAN_BEFORE_MS','4747_ASR_P90_BEFORE_MS','4747_ASR_MEAN_AFTER_MS','4747_ASR_MEDIAN_AFTER_MS','4747_ASR_P90_AFTER_MS']),
    S({ en: /clean-up (\d+) and (\d+) ms slower[^.]*?gains (\d+) and (\d+) ms rather than the (\d+) ms ASR alone/, zh: /clean-up 在两个端点分别慢 (\d+) 和 (\d+) ms[^。]*?只快 (\d+) 和 (\d+) ms[^。]*?(\d+) ms/ }, ['4747_CLEANUP_SLOWER_HAIKU_MS','4747_CLEANUP_SLOWER_DEEPSEEK_MS','4747_TOTAL_GAIN_HAIKU_MS','4747_TOTAL_GAIN_DEEPSEEK_MS','4747_ASR_GAIN_MS']),
    S({ en: /ASR Final text matched on (\d+) of (\d+) clips/, zh: /ASR Final 文字一致的有 (\d+) 条，共 (\d+) 条/ }, ['4747_FINAL_TEXT_MATCH','4747_FINAL_TEXT_TOTAL']),
  ]},
  { pr: '#4750', files: ['voxt-microphone-to-voice-frames'], setup: [{ re: /([\d.]+) GB/, values: [8] }, { re: /macOS ([\d.]+)/, values: [26.5] }], steps: [
    S({ en: /first PCM[^0-9]*([\d.]+)\s*→\s*([\d.]+)\s*ms/, zh: /首个 PCM[^0-9]*([\d.]+)\s*→\s*([\d.]+)\s*ms/ }, ['4750_FIRST_PCM_BEFORE_MS','4750_FIRST_PCM_AFTER_MS']),
  ]},
  { pr: '#2549', files: ['voxt-speech-recognition-routes'], setup: [{ re: /([\d.]+) GB/, values: [24] }], steps: [
    S({ en: /Final short p50\/p95\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/, zh: /短录音 Final p50\/p95\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/ }, ['2549_FINAL_P50_BEFORE_MS','2549_FINAL_P95_BEFORE_MS','2549_FINAL_P50_AFTER_MS','2549_FINAL_P95_AFTER_MS']),
    S(/first-preview p50\/p95\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/, ['2549_PREVIEW_P50_BEFORE_MS','2549_PREVIEW_P95_BEFORE_MS','2549_PREVIEW_P50_AFTER_MS','2549_PREVIEW_P95_AFTER_MS']),
    S(/(?:throughput|吞吐)\s*([\d.]+)\s*→\s*([\d.]+)\s*audio-s\/s/, ['2549_THROUGHPUT_BEFORE','2549_THROUGHPUT_AFTER']),
  ]},
  { pr: '#3285', files: ['voxt-speech-recognition-routes'], setup: [{ re: /([\d.]+) GiB/, values: [16] }, { re: /\(([\d,]+) s\)/, values: [5225] }, { re: /([\d,]+) s,/, values: [1040] }, { re: /([\d.]+) 分钟/, values: [18] }, { re: /([\d,]+) 秒/, values: [5225, 1040] }], steps: [
    S({ en: /Decode ([\d.]+) → ([\d.]+) tok\/s for 1\.7B 8bit/, zh: /1\.7B 8bit decode ([\d.]+) → ([\d.]+) tok\/s/ }, ['3285_DECODE_1_7B_BEFORE','3285_DECODE_1_7B_AFTER']),
    S({ en: /and ([\d.]+) → ([\d.]+) tok\/s for 0\.6B 4bit/, zh: /0\.6B 4bit ([\d.]+) → ([\d.]+) tok\/s/ }, ['3285_DECODE_0_6B_BEFORE','3285_DECODE_0_6B_AFTER']),
    S(/([\d.]+)\s*→\s*([\d.]+)\s*s\s*[（(]/, ['3285_LONG_CHUNK_BEFORE_S','3285_LONG_CHUNK_AFTER_S']),
    S(/([\d.]+)×/, ['3285_LONG_CHUNK_SPEEDUP']),
  ]},
  { pr: '#3580', files: ['voxt-speech-recognition-routes'], setup: [{ re: /([\d.]+) GB/, values: [64] }, { re: /间隔 ([\d.]+) 分钟/, values: [10] }], steps: [
    S(/([\d.]+)\s*→\s*([\d.]+)\s*s\s*[（(]/, ['3580_TOTAL_BEFORE_S','3580_TOTAL_AFTER_S']),
    S(/([\d.]+)×/, ['3580_TOTAL_SPEEDUP']),
  ]},
  { pr: '#3604', files: ['voxt-speech-recognition-routes'], steps: [
    S({ en: /#3604 another ([\d.]+)\/([\d.]+)\/([\d.]+)% faster than #3580/, zh: /#3604.*?比 #3580 再快 ([\d.]+)\/([\d.]+)\/([\d.]+)%/ }, ['3604_TOTAL_GAIN_PERCENT','3604_MEDIAN_GAIN_PERCENT','3604_P95_GAIN_PERCENT']),
  ]},
  { pr: '#4589', files: ['voxt-speech-recognition-routes'], setup: [{ re: /([\d.]+)–([\d.]+) s\b/g, values: [2, 38, 31.5, 59.5] }, { re: /([\d.]+)–([\d.]+) 秒/g, values: [2, 38, 31.5, 59.5] }], steps: [
    S({ en: /Final ([\d.]+) → ([\d.]+) ms without a dictionary/, zh: /无词典(?: Final)? ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_NONE_BEFORE_MS','4589_FINAL_NONE_AFTER_MS']),
    S({ en: /([\d.]+) → ([\d.]+) ms with 30 prompt terms/, zh: /30 个 prompt terms ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_30_BEFORE_MS','4589_FINAL_30_AFTER_MS']),
    S({ en: /([\d.]+) → ([\d.]+) ms with 463 terms/, zh: /463 terms ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_463_BEFORE_MS','4589_FINAL_463_AFTER_MS']),
  ]},
  { pr: '#4589', files: ['voxt-personal-dictionary'], setup: [{ re: /([\d.]+)–([\d.]+) s\b/g, values: [2, 38, 31.5, 59.5] }, { re: /([\d.]+)–([\d.]+) 秒/g, values: [2, 38, 31.5, 59.5] }], steps: [
    S({ en: /Without a dictionary ([\d.]+) → ([\d.]+) ms/, zh: /无词典 ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_NONE_BEFORE_MS','4589_FINAL_NONE_AFTER_MS']),
    S({ en: /with 30 terms ([\d.]+) → ([\d.]+) ms/, zh: /30 个词条 ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_30_BEFORE_MS','4589_FINAL_30_AFTER_MS']),
    S({ en: /with 463 terms ([\d.]+) → ([\d.]+) ms/, zh: /463 个词条 ([\d.]+) → ([\d.]+) ms/ }, ['4589_FINAL_463_BEFORE_MS','4589_FINAL_463_AFTER_MS']),
  ]},
  { pr: '#4593', files: ['voxt-speech-recognition-routes'], setup: [{ re: /([\d.]+)–([\d.]+) s\b/g, values: [64, 77, 28, 44] }, { re: /([\d.]+)–([\d.]+) 秒/g, values: [64, 77, 28, 44] }], steps: [
    S({ en: /([\d.]+) → ([\d.]+) ms \(([\d.]+)×\) without a dictionary/, zh: /无词典 ([\d.]+) → ([\d.]+) ms（([\d.]+)×）/ }, ['4593_NONE_BEFORE_MS','4593_NONE_AFTER_MS','4593_NONE_SPEEDUP']),
    S({ en: /([\d.]+) → ([\d.]+) ms \(([\d.]+)×\) with 463 terms/, zh: /463 terms ([\d.]+) → ([\d.]+) ms（([\d.]+)×）/ }, ['4593_463_BEFORE_MS','4593_463_AFTER_MS','4593_463_SPEEDUP']),
  ]},
  { pr: '#4295', files: ['voxt-compose-and-cleanup'], setup: [{ re: /in ([\d.]+) s,/, values: [3] }, { re: /([\d.]+) min ([\d.]+) s/, values: [4, 13] }, { re: /每答 ([\d.]+) 秒/, values: [3] }, { re: /([\d.]+) 分 ([\d.]+) 秒/, values: [4, 13] }], steps: [
    S({ en: /(\d+) cleanups before the stop and (\d+) after/, zh: /停止前清理 (\d+) 次、停止后 (\d+) 次/ }, ['4295_CLEANUPS_BEFORE_STOP','4295_CLEANUPS_AFTER_STOP']),
    S(/Clean-up ([\d.]+) s/, ['4295_RESULT_BAR_S']),
  ]},
  { pr: '#4612', files: ['voxt-compose-and-cleanup'], steps: [
    S(/(\d+)\s*→\s*(\d+)[，,、]\s*(\d+)\s*→\s*(\d+)[，,、]\s*(\d+)\s*→\s*(\d+)\s*ms/, ['4612_SCENARIO_A_BEFORE_MS','4612_SCENARIO_A_AFTER_MS','4612_SCENARIO_B_BEFORE_MS','4612_SCENARIO_B_AFTER_MS','4612_SCENARIO_C_BEFORE_MS','4612_SCENARIO_C_AFTER_MS']),
  ]},
  { pr: '#4618', files: ['voxt-compose-and-cleanup'], setup: [{ re: /([\d.]+)% (?:interval|区间)/, values: [95] }], steps: [
    S(/p50\/p90\s*(\d+)\/(\d+)\s*→\s*(\d+)\/(\d+)\s*ms/, ['4618_P50_BEFORE_MS','4618_P90_BEFORE_MS','4618_P50_AFTER_MS','4618_P90_AFTER_MS']),
    S(/([−+\-]\s*\d+)\s*ms/, ['4618_PAIRED_MEDIAN_DELTA_MS']),
    S(/\[([−+\-]\s*\d+),\s*([−+\-]\s*\d+)\]/, ['4618_INTERVAL_LOW_MS','4618_INTERVAL_HIGH_MS']),
    S({ en: /(\d+)\/(\d+)\s*faster/, zh: /(\d+)\/(\d+)\s*更快/ }, ['4618_FASTER_CLIPS','4618_TOTAL_CLIPS']),
  ]},
  { pr: '#4643', files: ['voxt-compose-and-cleanup'], setup: [{ re: /([\d.]+) GB/, values: [16] }, { re: /([\d.]+)–([\d.]+) s\b/g, values: [7, 39] }, { re: /([\d.]+)–([\d.]+) 秒/g, values: [7, 39] }], steps: [
    S({ en: /Stop → text median ([\d.]+) → ([\d.]+) s/, zh: /Stop→text 中位 ([\d.]+)→([\d.]+) s/ }, ['4643_STOP_TEXT_BEFORE_S','4643_STOP_TEXT_AFTER_S']),
    S(/P90 ([\d.]+)\s*→\s*([\d.]+)\s*s/, ['4643_P90_BEFORE_S','4643_P90_AFTER_S']),
    S({ en: /ASR Final median ([\d.]+) → ([\d.]+) s/, zh: /ASR Final 中位 ([\d.]+)→([\d.]+) s/ }, ['4643_ASR_FINAL_BEFORE_S','4643_ASR_FINAL_AFTER_S']),
    S(/first preview ([\d.]+)\s*→\s*([\d.]+)\s*s/, ['4643_PREVIEW_BEFORE_S','4643_PREVIEW_AFTER_S']),
  ]},
  { pr: '#4722', files: ['voxt-compose-and-cleanup'], setup: [{ re: /([\d.]+) s Chinese/, values: [95] }, { re: /([\d.]+) 秒中文/, values: [95] }, { re: /([\d.]+) GB/, values: [8] }], steps: [
    S({ en: /first cleaned text ([\d.]+) → ([\d.]+) s/, zh: /首段清理文字 ([\d.]+)→([\d.]+) s/ }, ['4722_FIRST_CLEANED_BEFORE_S','4722_FIRST_CLEANED_AFTER_S']),
    S({ en: /cleanup done ([\d.]+) → ([\d.]+) s/, zh: /清理完成 ([\d.]+)→([\d.]+) s/ }, ['4722_CLEANUP_DONE_BEFORE_S','4722_CLEANUP_DONE_AFTER_S']),
    S({ en: /requests (\d+) → (\d+)/, zh: /requests (\d+)→(\d+)/ }, ['4722_REQUESTS_BEFORE','4722_REQUESTS_AFTER']),
    S(/(\d\.\d{3})\s*[–-]\s*(\d\.\d{3})/, ['4722_SIMILARITY_LOW','4722_SIMILARITY_HIGH']),
    S(/([\d.]+)%\s*[–-]\s*([\d.]+)%/, ['4722_EVAL_DIFF_LOW_PERCENT','4722_EVAL_DIFF_HIGH_PERCENT']),
    S({ en: /saved only ([\d.]+) s in total/, zh: /只省 ([\d.]+) s/ }, ['4722_THIRD_PAIR_SAVED_S']),
  ]},
  { pr: '#2231', files: ['voxt-models-and-app-updates'], setup: [{ re: /([\d.]+) s idle/, values: [10] }, { re: /([\d.]+) 秒 idle/, values: [10] }], steps: [
    S({ en: /drop from (\d+) calls to (\d+)/, zh: /从 (\d+) 次降为 (\d+) 次/ }, ['2231_CALLS_BEFORE','2231_CALLS_AFTER']),
  ]},
  { pr: '#2304', files: ['voxt-models-and-app-updates'], steps: [
    S(/verbatim ([\d.]+) s(?:\s+and|、|,)\s*clean ([\d.]+) s/, ['2304_VERBATIM_S','2304_CLEAN_S']),
  ]},
  { pr: '#4407', files: ['voxt-models-and-app-updates'], setup: [{ re: /([\d.]+) GB/, values: [8] }, { re: /([\d.]+) s public clip/, values: [95.394] }, { re: /([\d.]+) 秒公开音频/, values: [95.394] }], steps: [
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
  const addSide = (s, at) => s.split('/').filter(Boolean).forEach((tok) => out.push({ tok, at }));
  for (const m of line.matchAll(/(?<![#\w])(\d[\d.,/]*)\s*(?:→|->)\s*(\d[\d.,/]*)/g)) { addSide(m[1], m.index); addSide(m[2], m.index); }
  for (const m of line.matchAll(/([\d.]+)×/g)) out.push({ tok: m[1], at: m.index });
  for (const m of line.matchAll(/([\d.]+)\/([\d.]+)\/([\d.]+)%/g)) out.push({ tok: m[1], at: m.index }, { tok: m[2], at: m.index }, { tok: m[3], at: m.index });
  for (const m of line.matchAll(/([−+\-]\s*[\d.]+)\s*%/g)) out.push({ tok: m[1].replace(/\s+/g, ''), at: m.index });
  for (const m of line.matchAll(/([−+\-]\s*[\d.]+)\s*ms/g)) out.push({ tok: m[1].replace(/\s+/g, ''), at: m.index });
  for (const m of line.matchAll(/\[([−+\-]\s*\d+(?:\.\d+)?),\s*([−+\-]\s*\d+(?:\.\d+)?)\]/g)) out.push({ tok: m[1].replace(/\s+/g, ''), at: m.index }, { tok: m[2].replace(/\s+/g, ''), at: m.index });
  for (const m of line.matchAll(/(\d+)\/(\d+)\s*(?:faster|更快)/g)) out.push({ tok: m[1], at: m.index }, { tok: m[2], at: m.index });
  for (const m of line.matchAll(/(?<![A-Za-z0-9])(\d[\d,.]*)\/(\d[\d,.]*)/g)) out.push({ tok: m[1], at: m.index }, { tok: m[2], at: m.index });
  for (const m of line.matchAll(/\bfrom\s+(\d[\d.,/]*)\s+to\s+(\d[\d.,/]*)/g)) addSide(m[1], m.index), addSide(m[2], m.index);
  for (const m of line.matchAll(/从\s*(\d[\d.,/]*)\s*次?\s*(?:降为|降到|到)\s*(\d[\d.,/]*)/g)) addSide(m[1], m.index), addSide(m[2], m.index);
  return out;
};
const cleanLine = (line) => line.replace(/https?:\/\/\S+/g, '').replace(/`[^`]*`/g, '').replace(/#\d+/g, '');
const UNIT = /([−+\-]?\d[\d,.]*)\s*(B\/op|tok\/s|audio-s\/s|毫秒|ms|µs|us\b|MiB|GiB|MB|GB|KB|minutes?\b|min\b|seconds?\b|sec\b|s\b|分钟|秒|×|%)/g;
const unitNumbers = (line) => {
  const out = [...line.matchAll(UNIT)].map((m) => ({ tok: m[1], at: m.index }));
  for (const m of line.matchAll(/([−+\-]?\d[\d,.]*)\s+B\b/g)) out.push({ tok: m[1], at: m.index });
  return out;
};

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

const NOTES = {
  'voxt-speech-recognition-routes': 'src/pages/voxt/ch/speech-recognition-routes.mdx',
  'voxt-microphone-to-voice-frames': 'src/pages/voxt/ch/microphone-to-voice-frames.mdx',
  'voxt-compose-and-cleanup': 'src/pages/voxt/ch/compose-and-cleanup.mdx',
  'voxt-models-and-app-updates': 'src/pages/voxt/ch/models-and-app-updates.mdx',
  'voxt-logs-tests-and-evaluation': 'src/pages/voxt/ch/logs-tests-and-evaluation.mdx',
};
function notesLines(base, ext) {
  const path = NOTES[base];
  if (!path) return null;
  let text;
  try { text = readFileSync(path, 'utf8'); } catch { return null; }
  const marker = ext === 'en' ? '<details class="i18n-en">' : '<details class="i18n-zh">';
  const lines = [];
  const lineNos = [];
  let inDetails = false;
  text.split('\n').forEach((line, no) => {
    if (line.includes(marker)) { inDetails = true; return; }
    if (inDetails && line.includes('</details>')) { inDetails = false; return; }
    if (inDetails && /^-\s/.test(line) && line.includes('PR #')) { lines.push(line); lineNos.push(no); }
  });
  if (!lines.length) return null;
  lines.lineNos = lineNos;
  return lines;
}

function run({ deepDir = 'src/deep', numsFile = 'src/voxt/numbers.ts' } = {}) {
  const values = loadValues(numsFile);
  const files = readdirSync(deepDir).filter((f) => /^voxt-.*\.(en|zh)\.md$/.test(f));
  const failures = [];
  const used = new Set();
  let floorChecks = 0;
  let metricChecks = 0;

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
  const state = new Map();
  const stateFor = (file, i) => {
    const k = `${file}:${i}`;
    if (!state.has(k)) state.set(k, { captured: new Set(), setupSpans: [], spans: [] });
    return state.get(k);
  };

  // Layer 2: metric specs. Every active candidate line is checked; captures and
  // declared setup inputs are remembered for the remainder check. A chapter's
  // performance record may live in its page-level leaves-out notes (NOTES);
  // those lines are scanned alongside the step deep dives.
  for (const spec of SPECS) {
    for (const base of spec.files) {
      for (const ext of ['en', 'zh']) {
        const file = `${base}.${ext}.md`;
        let text;
        try { text = readFileSync(join(deepDir, file), 'utf8'); } catch { failures.push(`${file}: missing`); continue; }
        const chunks = [{ name: file, lines: text.split('\n') }];
        const extra = notesLines(base, ext);
        if (extra) chunks.push({ name: `${base}.${ext}#notes`, lines: extra, lineNos: extra.lineNos });
        const coveredHere = covered.get(base) || new Set();
        let active = 0;
        for (const chunk of chunks) {
          chunk.lines.forEach((line, i) => {
            const lineNo = (chunk.lineNos ? chunk.lineNos[i] : i) + 1;
            if (!line.includes(spec.pr)) return;
            const activeHere = comparisonTokens(line).length > 0 || spec.steps.some((s) => new RegExp(pickRe(s.re, ext).source, 'g').test(line));
            if (!activeHere) return;
            active++;
            const st = stateFor(chunk.name, i);
            for (const su of spec.setup || []) {
              const g = new RegExp(su.re.source, su.re.flags.includes('g') ? su.re.flags : `${su.re.flags}g`);
              const want = su.values.map((x) => Math.round(num(String(x)) * 1e6));
              for (const m of line.matchAll(g)) {
                const caps = m.slice(1).filter((x) => x !== undefined).map((x) => Math.round(num(x) * 1e6));
                if (caps.length && caps.every((v) => want.includes(v))) st.setupSpans.push({ start: m.index, end: m.index + m[0].length });
              }
            }
            spec.steps.forEach((s) => {
              metricChecks++;
              const re = pickRe(s.re, ext);
              const m = line.match(new RegExp(re.source, re.flags.replace('g', '')));
              if (!m) { failures.push(`${chunk.name}:${lineNo} ${spec.pr}: missing metric ${s.names[0]}`); return; }
              const wantPr = Number(spec.pr.slice(1));
              const owner = [...line.matchAll(/#(\d{3,4})\b/g)]
                .map((x) => ({ pr: Number(x[1]), at: x.index }))
                .filter((x) => coveredHere.has(x.pr))
                .reverse()
                .find((x) => x.at <= m.index);
              if (!owner || owner.pr !== wantPr) { failures.push(`${chunk.name}:${lineNo} ${spec.pr}: metric owner is ${owner ? `#${owner.pr}` : 'none'}, not #${wantPr}`); return; }
              const spanValues = new Set();
              s.names.forEach((n, j) => {
                const full = `VOXT_PERF_${n}`;
                if (!values.has(full)) { failures.push(`${chunk.name}:${lineNo} ${spec.pr}: unknown constant ${full}`); return; }
                used.add(full);
                const v = Math.round(num(m[j + 1]) * 1e6);
                st.captured.add(v);
                spanValues.add(v);
                if (!eq(num(m[j + 1]), values.get(full))) failures.push(`${chunk.name}:${lineNo} ${spec.pr}: ${n} prints ${m[j + 1]} but constant is ${values.get(full)}`);
              });
              st.spans.push({ start: m.index, end: m.index + m[0].length, values: spanValues });
            });
          });
        }
        if (!active) failures.push(`${file} ${spec.pr}: no line carries this metric`);
      }
    }
  }

  // Layer 1: floor. Bind each comparison token to the nearest preceding PR on
  // its line; its value must be a constant under that PR. On a covered line any
  // unit-suffixed number must be a captured SPEC result or a declared setup
  // input; on an unlisted line any comparison token or unit number fails.
  const sources = [];
  for (const file of files) {
    const base = file.replace(/\.(en|zh)\.md$/, '');
    const ext = file.endsWith('.en.md') ? 'en' : 'zh';
    sources.push({ base, ext, name: file, lines: readFileSync(join(deepDir, file), 'utf8').split('\n') });
  }
  for (const base of Object.keys(NOTES)) {
    for (const ext of ['en', 'zh']) {
      const lines = notesLines(base, ext);
      if (lines) sources.push({ base, ext, name: `${base}.${ext}#notes`, lines, lineNos: lines.lineNos });
    }
  }
  for (const source of sources) {
    const { base, name, lines } = source;
    const coveredHere = covered.get(base) || new Set();
    lines.forEach((line, i) => {
      const lineNo = (source.lineNos ? source.lineNos[i] : i) + 1;
      if (!line.includes('PR #')) return;
      const prs = [...line.matchAll(/#(\d{3,4})\b/g)].map((m) => ({ pr: Number(m[1]), at: m.index }));
      const toks = comparisonTokens(line);
      const units = unitNumbers(line);
      floorChecks += toks.length;
      const isCovered = prs.some((p) => coveredHere.has(p.pr));
      if (!isCovered) {
        if (toks.length || units.length) {
          const shown = toks[0]?.tok || units[0]?.tok || '';
          failures.push(`${name}:${lineNo} unlisted PR line (${prs.map((p) => `#${p.pr}`).join(',') || 'no PR'}) result ${shown} has no SPEC`);
        }
        return;
      }
      const st = state.get(`${name}:${i}`);
      const spans = st ? st.spans : [];
      const setupSpans = st ? st.setupSpans : [];
      for (const { tok, at } of toks) {
        const v = Math.round(num(tok) * 1e6);
        const span = spans.find((sp) => at >= sp.start && at < sp.end);
        if (span) {
          if (!span.values.has(v)) failures.push(`${name}:${lineNo} comparison ${tok} is inside a metric span but not one of its constants`);
          continue;
        }
        if (setupSpans.some((sp) => at >= sp.start && at < sp.end)) continue;
        failures.push(`${name}:${lineNo} comparison ${tok} is outside any metric or setup span`);
      }
      const capturedSpans = spans;
      for (const { tok, at } of units) {
        const v = Math.round(num(tok) * 1e6);
        const inCaptured = capturedSpans.some((sp) => at >= sp.start && at < sp.end && sp.values.has(v));
        const inSetup = setupSpans.some((sp) => at >= sp.start && at < sp.end);
        if (!inCaptured && !inSetup) failures.push(`${name}:${lineNo} result ${tok} has no VOXT_PERF_* constant or SPEC`);
      }
    });
  }

  // Layer 3: the six-theme plan rows must all appear in the matching matrix row,
  // and the matrix's declared counts must match the rows. Removing a label from a
  // matrix row (as #4407 once was) fails here even when every metric check passes.
  const planText = readFileSync('docs/plan-voxt.md', 'utf8').split('\n');
  const planThemes = new Map();
  for (const line of planText) {
    const m = line.match(/^- 主题 (\d) /);
    if (m) planThemes.set(Number(m[1]), new Set([...line.matchAll(/`#(\d+)`/g)].map((x) => Number(x[1]))));
  }
  const matrixFile = NOTES['voxt-logs-tests-and-evaluation'];
  const matrixText = readFileSync(matrixFile, 'utf8').split('\n');
  const readRows = () => {
    const rows = [];
    for (const line of matrixText) {
      if (!/^  - \*\*/.test(line)) continue;
      const at = (marker) => line.indexOf(marker);
      const seg = (from, to) => {
        const a = at(from); if (a < 0) return '';
        const b = at(to); return line.slice(a + from.length, b < 0 ? line.length : b);
      };
      const prs = (text) => new Set([...text.matchAll(/#(\d+)/g)].map((x) => Number(x[1])));
      rows.push({
        all: prs(line.slice(0, at('deferred') < 0 ? line.length : at('deferred'))),
        shown: prs(seg('shown', 'named only')),
        named: prs(seg('named only', 'omitted')),
        omitted: prs(seg('omitted', 'deferred')),
      });
      if (rows.length === 6) break;
    }
    return rows;
  };
  const rows = readRows();
  if (planThemes.size !== 6) failures.push(`plan: expected six theme rows, found ${planThemes.size}`);
  if (rows.length !== 6) failures.push(`matrix: expected six theme rows, found ${rows.length}`);
  for (let i = 0; i < Math.min(6, rows.length); i++) {
    const planSet = planThemes.get(i + 1);
    if (!planSet) continue;
    for (const pr of planSet) if (!rows[i].all.has(pr)) failures.push(`matrix theme ${i + 1}: plan PR #${pr} is missing`);
  }
  const declared = matrixText.find((l) => l.startsWith('- **Coverage matrix'));
  const entryCount = declared?.match(/for (\d+) entries/);
  const counts = declared?.match(/count is (\d+) shown, (\d+) named only, (\d+) omitted, (\d+) deferred/);
  if (!entryCount || !counts) {
    failures.push('matrix: declared entry/class counts are missing');
  } else {
    const sum = (k) => rows.reduce((a, r) => a + r[k].size, 0);
    const actual = { shown: sum('shown'), named: sum('named'), omitted: sum('omitted'), total: rows.reduce((a, r) => a + r.all.size, 0) };
    const want = { shown: +counts[1], named: +counts[2], omitted: +counts[3], total: +entryCount[1] };
    for (const k of ['shown', 'named', 'omitted', 'total']) if (actual[k] !== want[k]) failures.push(`matrix: ${k} rows ${actual[k]} do not match the declared ${want[k]}`);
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
  const ledger = (base, pr, needle, ext = 'en') => (notesLines(base, ext) || []).find((l) => l.includes(pr) && l.includes(needle));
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
    ['unlisted PR with a memory result', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) peak result 123 MB\n');
      return { dir, expect: '123' };
    }],
    ['unlisted PR reusing values on a covered line', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short') + ' [PR #9999](https://example/9999) reused latency 194 → 279 ms\n');
      return { dir, expect: '194' };
    }],
    ['reversed #3580/#3604 direction', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#3580', 'Ming3').replace('had #3604 another 3.5/2.1/4.7% faster than #3580', 'had #3580 another 3.5/2.1/4.7% faster than #3604') + '\n');
      return { dir, expect: '3604_TOTAL_GAIN_PERCENT' };
    }],
    ['unregistered p99 on a covered line', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short') + ' unregistered p99 999 ms\n');
      return { dir, expect: '999' };
    }],
    ['extra p99 reusing a setup number', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short') + ' unregistered p99 24 ms\n');
      return { dir, expect: 'result 24' };
    }],
    ['extra p99 reusing a captured number', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short') + ' unregistered p99 111 ms\n');
      return { dir, expect: 'result 111' };
    }],
    ['unlisted PR with plain bytes', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) peak result 123 B\n');
      return { dir, expect: 'result 123' };
    }],
    ['unlisted PR with Chinese milliseconds', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) 延迟 999 毫秒\n');
      return { dir, expect: 'result 999' };
    }],
    ['unlisted PR with a written from/to result', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) activations improved from 3 to 10\n');
      return { dir, expect: 'result 3' };
    }],
    ['extra p99 reusing a generic ms setup pattern', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n' + ledger('voxt-compose-and-cleanup', '#4728', 'B/op') + ' unregistered p99 999 ms\n');
      return { dir, expect: 'result 999' };
    }],
    ['extra memory result reusing a generic GB setup pattern', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short') + ' unregistered memory result 999 GB\n');
      return { dir, expect: 'result 999' };
    }],
    ['written comparison borrowing same-PR values', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short') + ' unregistered activations improved from 111 to 145\n');
      return { dir, expect: 'comparison 111' };
    }],
    ['metric line led by an unlisted PR', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short').replace('[PR #2549](https://github.com/sgl-project/sglang-omni/pull/2549)', '[PR #9999](https://example/9999)') + ' [PR #2549](https://github.com/sgl-project/sglang-omni/pull/2549)\n');
      return { dir, expect: 'metric owner is none' };
    }],
    ['unlisted PR with a standalone slash count', () => {
      const dir = mk();
      mutate(dir, 'voxt-compose-and-cleanup.en.md', (s) => s + '\n- [PR #9999](https://example/9999) regression 65/70 activations passed\n');
      return { dir, expect: 'result 65' };
    }],
    ['covered line with a standalone slash count', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short') + ' unregistered regression 65/70 activations passed\n');
      return { dir, expect: 'comparison 65' };
    }],
    ['duplicate PR line with a wrong value', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short').replace('111/145', '111/999') + '\n');
      return { dir, expect: '999' };
    }],
    ['wrong value that exists under another PR', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short').replace('111/145', '111/150') + '\n');  // 150 is VOXT_PERF_4618_TOTAL_CLIPS
      return { dir, expect: '2549_FINAL_P95_AFTER_MS' };
    }],
    ['swapped metric labels', () => {
      const dir = mk();
      mutate(dir, 'voxt-speech-recognition-routes.en.md', (s) => s + '\n' + ledger('voxt-speech-recognition-routes', '#2549', 'Final short').replace('Final short', 'TMP').replace('first-preview', 'Final short').replace('TMP', 'first-preview') + '\n');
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
