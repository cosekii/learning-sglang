// Voxt-81 invariant: the settings-page Step 3 stage shows six typed slots on the
// user's page, then a fresh page of defaults after the bad type. A reset must keep
// every key. This reads both key lists from the component and diffs their key sets,
// so a defaults entry that drops windowTransparency (or any other key) fails.
// Pure source check, no browser: the sandbox in this lane blocks Chrome's network
// service, so the live DOM probe could not run here.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';

const src = readFileSync('src/components/voxt/SettingsPage.svelte', 'utf8');
const out = '.bot/out/voxt81-keyset-audit';
mkdirSync(out, { recursive: true });
const EXPECTED = ['keepHistory', 'keepAudio', 'scale', 'windowTransparency', 'openingMillis', 'mainLanguage'];

const defaultsBlock = src.match(/const defaults = \[([\s\S]*?)\];/);
const defaultsKeys = defaultsBlock ? [...defaultsBlock[1].matchAll(/\['([A-Za-z]+)'/g)].map((m) => m[1]) : [];

const slotMatches = [...src.matchAll(/\{#each \[(.*?)\] as \[k, v, ty\], i\}/g)].map((m) => [...m[1].matchAll(/\['([A-Za-z]+)'/g)].map((x) => x[1]));
const slotLists = slotMatches.filter((keys) => keys.length === 6);

const results = [];
let failures = 0;
const diff = (a, b) => a.filter((x) => !b.includes(x));

if (!defaultsBlock) { results.push('defaults array not found'); failures++; }
if (slotLists.length < 2) { results.push(`expected two six-key slot lists (desktop and phone), found ${slotLists.length}`); failures++; }

for (const [i, keys] of slotLists.entries()) {
  if (JSON.stringify(keys) !== JSON.stringify(EXPECTED)) {
    results.push(`slot list ${i} is ${JSON.stringify(keys)}, expected ${JSON.stringify(EXPECTED)}`);
    failures++;
  }
}
if (defaultsBlock) {
  const missing = diff(EXPECTED, defaultsKeys);
  const extra = diff(defaultsKeys, EXPECTED);
  if (missing.length) { results.push(`defaults lost ${JSON.stringify(missing)}`); failures++; }
  if (extra.length) { results.push(`defaults added ${JSON.stringify(extra)}`); failures++; }
  if (!missing.length && !extra.length && JSON.stringify(defaultsKeys) !== JSON.stringify(EXPECTED)) {
    results.push(`defaults order ${JSON.stringify(defaultsKeys)} differs from ${JSON.stringify(EXPECTED)}`);
    failures++;
  }
}

const report = { expected: EXPECTED, defaultsKeys, slotLists, failures, results };
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (failures) process.exit(1);
