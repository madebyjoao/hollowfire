// Bot plays a real stage in the browser (gfx Low for speed in SwiftShader) at 3x; screenshots each night and the end screen.  STAGE=1 DIFF=normal TEAM=bran,wren LV=1
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = process.env.OUT || '/home/claude/shots', ST = +(process.env.STAGE || 1), DIFF = process.env.DIFF || 'normal', TEAM = (process.env.TEAM || 'bran,wren').split(','), LV = +(process.env.LV || 1);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); let errors = 0;
p.on('console', m => { if (m.type() === 'error' && !/404|ERR_|Failed to load/.test(m.text())) { errors++; console.log('CONSOLE', m.text()); } });
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await p.addInitScript(([team, lv, st, g]) => { window.__auto = true; if (sessionStorage.getItem('k')) return; sessionStorage.setItem('k', 1); localStorage.clear(); const heroes = {}; team.forEach(id => heroes[id] = { lv, stars: 1, shards: 0 });
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 3, heroes, team, stage: st, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: g } })); }, [TEAM, LV, ST, process.env.GFX || 'low']);
await p.goto('http://localhost:8124/index.html'); await p.waitForTimeout(8000);
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
await p.evaluate(([st, d]) => window.__hf.app.startStage(st, d), [ST, DIFF]); await p.waitForTimeout(4000);
await p.evaluate(() => window.__hf.setSpeed(3));
const t0 = Date.now(); let lastN = 0;
while (Date.now() - t0 < (+process.env.MAXS || 900) * 1000) {
  await p.waitForTimeout(1000);
  const st = await p.evaluate(() => { const S = window.__hf.S; return S ? { n: S.night, ph: S.phase, pt: S.pt | 0, fuel: S.fuel | 0, en: S.en.length, res: window.__lastResult, calls: window.__hf.R.info().calls } : { res: window.__lastResult }; });
  if (st.res) { console.log('RESULT', JSON.stringify(st.res)); break; }
  if (st.ph === 'night' && st.pt > 15 && st.n !== lastN) { lastN = st.n; await p.screenshot({ path: `${OUT}/play_n${st.n}.png` }); console.log('night', JSON.stringify(st)); }
}
await p.waitForTimeout(3000); await p.screenshot({ path: `${OUT}/play_end.png` });
const meta = await p.evaluate(() => { const m = window.__hf.meta; return { stage: m.stage, gold: m.gold, gear: m.gear.length, stars: m.stars }; }); console.log('meta', JSON.stringify(meta));
console.log('errors', errors); await b.close();
