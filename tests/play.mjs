// Bot plays a real run in the browser at 3x; screenshots along the way. DIFF=normal SIZE=L SHOTS=1
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = process.env.OUT || '/home/claude/shots', DIFF = process.env.DIFF || 'normal';
const sz = { L: [844, 390, 47, 21], M: [932, 430, 59, 21], S: [667, 375, 0, 0] }[process.env.SIZE || 'L'];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: sz[0], height: sz[1] }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage(); let errors = 0;
page.on('console', m => { if (m.type() === 'error' && !/404|fonts|ERR_|Failed to load/.test(m.text())) { errors++; console.log('CONSOLE', m.text()); } });
page.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await page.addInitScript(([d, s]) => { window.__auto = true; localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 1, seenHow: true, runs: 3, diff: d, heroes: { bran: { lv: 1, stars: 1, dupes: 0 }, wren: { lv: 1, stars: 1, dupes: 0 }, moss: { lv: 1, stars: 1, dupes: 0 } }, team: ['bran', 'moss'], settings: { sound: false, music: false, gfx: 'high' } }));
  const st = document.createElement('style'); st.textContent = `:root{--sl:${s[2]}px!important;--sr:${s[2]}px!important;--sb:${s[3]}px!important}`; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st)); }, [DIFF, sz]);
await page.goto('http://localhost:8124/index.html'); await page.waitForTimeout(2500);
await page.click('#hf-h-play'); await page.click('#hf-p-go'); await page.waitForTimeout(500);
await page.evaluate(() => window.__hf.setSpeed(3));
const t0 = Date.now(); let shots = 0, lastNight = 0; const frames = [];
while (Date.now() - t0 < (+process.env.MAXS || 900) * 1000) {
  await page.waitForTimeout(1000);
  const st = await page.evaluate(() => { const S = window.__hf.S; if (!S) return { done: true, res: window.__lastResult }; const p = window.__perf; return { n: S.night, ph: S.phase, pt: S.pt | 0, fuel: S.fuel | 0, en: S.en.length, wood: S.wood, over: S.over, res: window.__lastResult }; });
  if (st.res) { console.log('RESULT', JSON.stringify(st.res)); break; }
  if (st.ph === 'night' && st.pt > 18 && st.n !== lastNight && process.env.SHOTS !== '0') { lastNight = st.n; await page.screenshot({ path: `${OUT}/play_n${st.n}.png` }); console.log('night', st.n, JSON.stringify(st)); }
}
await page.waitForTimeout(2500); await page.screenshot({ path: `${OUT}/play_end.png` });
console.log('errors', errors); await browser.close();
