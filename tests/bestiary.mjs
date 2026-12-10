// Puts monster types around the fire at night in a stage of each chapter and screenshots. Serve dist on :8124.  STAGES=1,11,21
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let errors = 0;
for (const st of (process.env.STAGES || '1,11,21').split(',').map(Number)) {
  const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
  await page.addInitScript((g) => { localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 3, stage: 30, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, heroes: { kael: { lv: 10, stars: 1, shards: 0 }, wren: { lv: 10, stars: 1, shards: 0 } }, team: ['kael', 'wren'], settings: { sound: false, music: false, gfx: g } })); }, process.env.GFX || 'low');
  await page.goto('http://localhost:8124/index.html'); await page.waitForTimeout(6000);
  await page.evaluate((n) => { document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.app.startStage(n, 'normal'); }, st);
  await page.waitForFunction(() => document.querySelector('#hf-hud.on'), null, { timeout: 90000 }); await page.waitForTimeout(1500);
  await page.evaluate((TY) => { const { S, Sim } = window.__hf; if (S.choice) Sim.choose(S, S.choice[0]); Sim.skipDay(S); Sim.update(S, 0.05); S.spawnQ = []; S.plen = 999;
    const L = TY ? TY.split(',').map((t, i) => [t, Math.cos(i * 0.9 - 2.6) * 4.6, Math.sin(i * 0.9 - 2.6) * 4.6]) : [['husk', -2.2, -4.6], ['husk', -3.2, -4], ['husk', -1.2, -5.2], ['fiend', 2.4, -4.8], ['fiend', 4, -3.6], ['caster', -4.6, -2.5], ['rogue', 0.6, -5.6], ['spider', 5.2, -1.8], ['shade', -5.5, -0.5]];
    for (const [t, x, z] of L) { const e = Sim.debugSpawn(S, t, x, z); e.hp *= 3; }
    S.sh.x = 0; S.sh.z = -1.5; }, process.env.TYPES || null);
  await page.waitForTimeout(2200);
  await page.evaluate(() => window.__hf.app.pause(true)); await page.evaluate(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `/home/claude/shots/bestiary_${st}.png` }); console.log('stage', st, 'shot');
  await page.context().close();
}
console.log('errors', errors); await browser.close();
