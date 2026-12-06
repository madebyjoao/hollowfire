// Headless landscape phone screenshots with simulated safe areas. Serve dist/ on :8124.  ONLY=L,M,S  OUT=dir
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = process.env.OUT || '/home/claude/shots';
const sizes = (process.env.ONLY ? process.env.ONLY.split(',') : ['L']).map(k => ({
  L: { k: 'L', w: 844, h: 390, safe: { t: 0, b: 21, l: 47, r: 47 } },
  M: { k: 'M', w: 932, h: 430, safe: { t: 0, b: 21, l: 59, r: 59 } },
  S: { k: 'S', w: 667, h: 375, safe: { t: 0, b: 0, l: 0, r: 0 } },
  P: { k: 'P', w: 390, h: 844, safe: { t: 47, b: 34, l: 0, r: 0 } },
}[k]));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let errors = 0;
const STEPS = (process.env.STEPS || 'home,prep,heroes,sum,tribe,run,sheet,night,end').split(',');
for (const sz of sizes) {
  const ctx = await browser.newContext({ viewport: { width: sz.w, height: sz.h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' && !/404|fonts|ERR_|Failed to load/.test(m.text())) { errors++; console.log('CONSOLE', m.text()); } });
  page.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
  await page.addInitScript(([s]) => {
    if (!sessionStorage.getItem('kept')) { localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 1, embers: 1800, shards: 1200, seenHow: true, runs: 3, settings: { sound: false, music: false, gfx: 'high' } })); sessionStorage.setItem('kept', 1); }
    const st = document.createElement('style'); st.textContent = `:root{--st:${s.t}px!important;--sb:${s.b}px!important;--sl:${s.l}px!important;--sr:${s.r}px!important}`;
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));
  }, [sz.safe]);
  await page.goto('http://localhost:8124/index.html'); await page.waitForTimeout(2500);
  const shot = (n) => page.screenshot({ path: `${OUT}/${sz.k}_${n}.png` });
  const has = (s) => STEPS.includes(s);
  if (has('home')) await shot('01home');
  if (has('heroes')) { await page.click('#hf-h-heroes'); await page.waitForTimeout(400); await shot('02heroes'); await page.click('#hf-heroes [data-home]'); }
  if (has('sum')) { await page.click('#hf-h-sum'); await page.waitForTimeout(300); await shot('03summon'); await page.click('#hf-su-10'); await page.waitForTimeout(1200); await shot('04summon10'); await page.click('#hf-sum [data-home]'); }
  if (has('tribe')) { await page.click('#hf-h-tribe'); await page.waitForTimeout(300); await shot('05tribe'); await page.click('#hf-tribe [data-home]'); }
  if (has('prep')) { await page.click('#hf-h-play'); await page.waitForTimeout(400); await shot('06prep'); await page.click('#hf-prep [data-home]'); }
  if (has('run')) {
    await page.click('#hf-h-play'); await page.waitForTimeout(200); await page.click('#hf-p-go'); await page.waitForTimeout(2500); await shot('07run_day');
    if (has('sheet')) {
      const pt = await page.evaluate(() => { const p = window.__hf.R.toScreen(7, 0, 0); return p; });
      await page.touchscreen.tap(pt.x, pt.y); await page.waitForTimeout(500); await shot('08sheet');
      await page.evaluate(() => { const S = window.__hf.S; S.wood += 300; S.souls += 200; });
      await page.waitForTimeout(300); await page.click('.hf-bc[data-t="tower"]'); await page.waitForTimeout(800); await shot('09built');
    }
    if (has('night')) {
      await page.evaluate(() => { window.__hf.app.act('skip'); });
      await page.waitForTimeout(500); await shot('10night_start');
      await page.evaluate(() => { const S = window.__hf.S; const bot = window.__hfBot; window.__hf.setSpeed(3); });
      await page.evaluate(async () => { const { S, Sim } = window.__hf; for (let i = 0; i < 30 * 22; i++) { Sim.update(S, 1 / 30); } });
      await page.waitForTimeout(1500); await shot('11night_fight');
      await page.evaluate(() => { const S = window.__hf.S; S.sh.x = 6; S.sh.z = -3; window.__hf.app.act('nova'); });
      await page.waitForTimeout(150); await shot('12nova');
    }
    if (has('end')) { await page.evaluate(() => window.__hf.app.giveUp()); await page.waitForTimeout(2200); await shot('13end'); }
  }
  console.log(sz.k, 'done');
  await ctx.close();
}
await browser.close();
console.log('errors', errors);
