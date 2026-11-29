// Reverse check: every performance comparison printed in a Voxt deep dive must
// trace to a VOXT_PERF_* constant in src/voxt/numbers.ts. The comparison results
// are the two sides of an arrow (A → B or A->B), a speedup factor (N×) and a
// signed delta (±N%). Setup numbers (sample sizes, clip lengths, machine load,
// measurement heads) are inputs, not results, and are out of scope.
// usage: node scripts/voxt-perf-check.mjs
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
const known = new Set([...values.values()].map(String));
const canon = (s) => String(Number(String(s).replace(/[−–—]/g, '-').replace(/,/g, '')));

const files = readdirSync('src/deep').filter((f) => /^voxt-.*\.(en|zh)\.md$/.test(f));
const missing = [];
let checked = 0;
for (const file of files) {
  const lines = readFileSync(`src/deep/${file}`, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (!line.includes('PR #')) return;
    const push = (token) => {
      checked++;
      if (!known.has(canon(token))) missing.push(`${file}:${i + 1} ${token}`);
    };
    for (const m of line.matchAll(/(?<![#\w])(\d[\d.,/]*)\s*(?:→|->)\s*(\d[\d.,/]*)/g)) {
      for (const side of [m[1], m[2]]) for (const tok of side.split('/')) if (tok) push(tok);
    }
    for (const m of line.matchAll(/([\d.]+)\s*×/g)) push(m[1]);
    for (const m of line.matchAll(/[−+\-]\s*[\d.]+\s*%/g)) push(m[0].replace(/%/g, '').trim());
  });
}
if (missing.length) {
  console.error(`voxt-perf: ${missing.length} printed result(s) with no VOXT_PERF_* constant:`);
  for (const m of missing) console.error(`  ${m}`);
  process.exit(1);
}
console.log(`voxt-perf: ${checked} printed comparison results across ${files.length} deep files all map to VOXT_PERF_* constants (${values.size} constants)`);
