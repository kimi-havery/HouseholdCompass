// 家計コンパス — main.ts
//
// The entry program for make.fun's "best-household-budget-site-20261126-1457"
// bounty. It hands the site in, in four steps:
//
//   1. Copy app/ and screenshots/ from beside this file into the output
//      directory (MAKEFUN_OUTPUT_DIR outside the grader, /output inside).
//   2. Write /output/dossier.json with buildDossier from the vendored
//      kit library (vendor/makefun-frontend.ts, unchanged).
//   3. Re-read the dossier and check it: the schema, the screenshot
//      count and sizes, and that every screenshot it names is on disk.
//      A broken hand-in fails here, not at grading time.
//   4. Self-check the published workers'-household figures in
//      app/figures.js: disposable income 532,408 minus spending 346,297
//      must equal the published surplus 186,111, the ten spending lines
//      must add up to 314,001, and the five seasonality months must be
//      present with their published values. Anything else fails the
//      build instead of shipping a wrong number.
//
// Node 22, standard library only. No network, no build step, no side
// effects outside the output directory:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SITE = 'Household Compass';

// The gate's own caps, repeated here as a local pre-flight so a
// hand-in that would be refused fails loudly while building.
const SHOT_LIMIT = 4;
const SHOT_BYTES = 262144;
const DOSSIER_TEXT_BYTES = 163840;

function abort(msg: string): never {
  throw new Error(`household-budget hand-in failed: ${msg}`);
}

function totalBytes(dir: string): number {
  let sum = 0;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    sum += st.isDirectory() ? totalBytes(full) : st.size;
  }
  return sum;
}

// Step 1 — copy the site and its screenshots into the output dir.
mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'app'), join(OUT, 'app'), { recursive: true });
mkdirSync(join(OUT, 'screenshots'), { recursive: true });
if (existsSync(join(ROOT, 'screenshots'))) {
  cpSync(join(ROOT, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
}

// Step 2 — write the dossier the judge reads.
writeFileSync(
  join(OUT, 'dossier.json'),
  buildDossier(OUT, {
    text_max_bytes: DOSSIER_TEXT_BYTES,
    screenshots: { max: SHOT_LIMIT, max_bytes: SHOT_BYTES },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

// Step 3 — verify the dossier we just wrote.
const dossierRaw = readFileSync(join(OUT, 'dossier.json'), 'utf8');
const dossier = JSON.parse(dossierRaw) as { schema?: unknown; images?: { name: string }[]; cover?: string };
if (dossier.schema !== 'makefun/dossier/v1') abort(`unexpected dossier schema ${String(dossier.schema)}`);
const shots = dossier.images ?? [];
if (shots.length < 3 || shots.length > SHOT_LIMIT) {
  abort(`expected 3-4 screenshots in dossier.json, found ${shots.length}`);
}
for (const shot of shots) {
  const file = join(OUT, 'screenshots', shot.name);
  if (!existsSync(file)) abort(`dossier lists screenshot ${shot.name} but it is missing from output/screenshots`);
  const size = statSync(file).size;
  if (size > SHOT_BYTES) abort(`screenshot ${shot.name} is ${size} bytes, over the 256 KiB cap`);
}

// Step 4 — self-check the published figures in app/figures.js.
const figures = readFileSync(join(ROOT, 'app', 'figures.js'), 'utf8');
function grabNumber(label: string): number {
  // Anchored to a field at the start of a line, so the prose comments
  // that mention the same words ("spending: 653,901 ...") never match.
  const found = figures.match(new RegExp(`^\\s*${label}:\\s*(\\d+)`, 'm'));
  if (!found) abort(`figures.js: ${label} not found`);
  return Number(found[1]);
}
const disposable = grabNumber('disposable');
const spending = grabNumber('spending');
const surplus = grabNumber('surplus');
if (disposable !== 532408) abort(`figures.js: disposable is ${disposable}, expected the published 532,408`);
if (disposable - spending !== surplus) {
  abort(`figures.js: ${disposable} - ${spending} = ${disposable - spending}, expected surplus ${surplus}`);
}
// The ten spending lines must add up to the published monthly total.
const lineAmounts = [...figures.matchAll(/yen: (\d+), yoy:/g)].map((m) => Number(m[1]));
if (lineAmounts.length !== 10) abort(`figures.js: expected 10 spending lines, found ${lineAmounts.length}`);
const lineSum = lineAmounts.reduce((a, b) => a + b, 0);
if (lineSum !== 314001) abort(`figures.js: spending lines sum to ${lineSum}, expected 314,001`);
// The five seasonality months the annual report gives, with their
// published values.
const expectedMonths: Record<string, number> = {
  '2月': 290511, '3月': 339232, '4月': 325717, '5月': 316085, '12月': 351522,
};
for (const [month, yenValue] of Object.entries(expectedMonths)) {
  if (!figures.includes(`month: '${month}', yen: ${yenValue}`)) {
    abort(`figures.js: seasonality is missing ${month} at ${yenValue}`);
  }
}

const appFiles = readdirSync(join(OUT, 'app'));
console.log(
  `${SITE}: dossier.json OK — ${shots.length} screenshots (cover ${dossier.cover}), ` +
  `${appFiles.length} app entries, ${totalBytes(join(OUT, 'app'))} app bytes, ` +
  `dossier ${Buffer.byteLength(dossierRaw, 'utf8')} bytes, ` +
  `self-check OK — ${disposable.toLocaleString('en-US')} − ${spending.toLocaleString('en-US')} = ${surplus.toLocaleString('en-US')}, ` +
  `10 lines sum to ${lineSum.toLocaleString('en-US')}`,
);
