// Puts each monster type near the light edge at night and screenshots. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
page.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await page.addInitScript(() => { localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 1, seenHow: true, runs: 3, heroes: { kael: { lv: 1, stars: 1, dupes: 0 }, lyra: { lv: 1, stars: 1, dupes: 0 } }, team: ['kael', 'lyra'], settings: { sound: false, music: false } })); });
await page.goto('http://localhost:8124/index.html'); await page.waitForTimeout(2500);
await page.click('#hf-h-play'); await page.click('#hf-p-go'); await page.waitForTimeout(800);
await page.evaluate(() => { const { S, Sim } = window.__hf; Sim.skipDay(S); Sim.update(S, 0.05); S.spawnQ = []; S.plen = 999;
  const L = [['spider', -4, -5], ['spider', -3.4, -5.6], ['spider', -4.6, -4.3], ['husk', -1.5, -6], ['shade', 0.8, -6.2], ['brute', 3, -5.5], ['fiend', 5.5, -4], ['colossus', -7, -1], ['brood', 7, -0.5]];
  for (const [t, x, z] of L) { const e = Sim.debugSpawn(S, t, x, z); e.hp *= 0.7; }
  S.sh.x = 0; S.sh.z = -3.5; window.__hf.app.pause(true); });
await page.waitForTimeout(1200);
await page.evaluate(() => { const { S } = window.__hf; window.__hf.app.pause(false); window.__hf.setSpeed(1); });
await page.waitForTimeout(700);
await page.evaluate(() => window.__hf.app.pause(true));
await page.waitForTimeout(300);
await page.screenshot({ path: '/home/claude/shots/bestiary.png' });
console.log('draw calls', await page.evaluate(() => window.__hf.R && window.__hfCalls));
console.log('errors', errors); await browser.close();
