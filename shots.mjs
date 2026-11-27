// 家計コンパス — shots.mjs
//
// Takes the four screenshots of the site with headless Chromium
// (Playwright). Starts the local server itself, waits for each page
// to settle, then shoots. Run from the repository root:
//
//   node shots.mjs
//
// Writes screenshots/1-overview.png, 2-planner.png, 3-ledger.png
// and 4-phone.png. Each is a real render of the site's own code.

import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const PORT = 8091;
const BASE = `http://localhost:${PORT}`;

const SHOTS = [
  { file: '1-overview.png', hash: '#/overview', width: 1280, height: 800 },
  { file: '2-planner.png', hash: '#/planner', width: 1280, height: 800 },
  { file: '3-ledger.png', hash: '#/ledger', width: 1280, height: 800 },
  { file: '4-phone.png', hash: '#/overview', width: 390, height: 844 },
];

const server = spawn('node', ['serve.ts', `--port=${PORT}`], { stdio: 'ignore' });

async function waitForServer(tries = 40) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`${BASE}/`);
      if (res.ok) return;
    } catch (_e) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('local server did not start');
}

try {
  await waitForServer();
  const browser = await chromium.launch({
    executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1187/chrome-linux/chrome`,
  });
  for (const shot of SHOTS) {
    const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } });
    await page.goto(`${BASE}/${shot.hash}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `screenshots/${shot.file}` });
    console.log(`shot ${shot.file} (${shot.width}x${shot.height})`);
    await page.close();
  }
  await browser.close();
  console.log('all screenshots taken');
} finally {
  server.kill();
}
