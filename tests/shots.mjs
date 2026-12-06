// Landscape phone screenshots with simulated safe areas (gfx Low for speed). Serve dist/ on :8124.  ONLY=L,M,S
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = process.env.OUT || '/home/claude/shots';
const sizes = (process.env.ONLY ? process.env.ONLY.split(',') : ['L']).map(k => ({ L: { k: 'L', w: 844, h: 390, s: [0, 21, 47, 47] }, M: { k: 'M', w: 932, h: 430, s: [0, 21, 59, 59] }, S: { k: 'S', w: 667, h: 375, s: [0, 0, 0, 0] } }[k]));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let errors = 0;
for (const sz of sizes) {
  const ctx = await b.newContext({ viewport: { width: sz.w, height: sz.h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error' && !/404|ERR_|Failed to load/.test(m.text())) { errors++; console.log('CONSOLE', m.text()); } });
  p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
  await p.addInitScript((s) => { if (!sessionStorage.getItem('k')) { sessionStorage.setItem('k', 1); localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 3, gold: 48000, gems: 6400, scrolls: 4, stones: 90, stage: 7,
    heroes: { bran: { lv: 12, stars: 2, shards: 14 }, wren: { lv: 10, stars: 2, shards: 3 }, kael: { lv: 8, stars: 1, shards: 20 }, mira: { lv: 6, stars: 1, shards: 0 }, fenrir: { lv: 5, stars: 1, shards: 30 } }, team: ['kael', 'bran'],
    gear: [{ uid: 1, slot: 'weapon', rar: 'E', lv: 6, eq: 'kael' }, { uid: 2, slot: 'armor', rar: 'R', lv: 4, eq: 'kael' }, { uid: 3, slot: 'charm', rar: 'L', lv: 2, eq: null }, { uid: 4, slot: 'helm', rar: 'C', lv: 1, eq: null }, { uid: 5, slot: 'helm', rar: 'C', lv: 1, eq: null }, { uid: 6, slot: 'helm', rar: 'C', lv: 3, eq: null }, { uid: 7, slot: 'weapon', rar: 'M', lv: 1, eq: 'bran' }], gid: 8,
    stars: { 1: { normal: 3 }, 2: { normal: 3 }, 3: { normal: 2 }, 4: { normal: 2 }, 5: { normal: 1 }, 6: { normal: 1 } }, pass: { xp: 430, prem: false, free: [1], paid: [] }, login: { day: 3, last: '' }, settings: { sound: false, music: false, gfx: 'low' } })); }
    const st = document.createElement('style'); st.textContent = `:root{--st:${s[0]}px!important;--sb:${s[1]}px!important;--sl:${s[2]}px!important;--sr:${s[3]}px!important}`; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st)); }, sz.s);
  await p.goto('http://localhost:8124/index.html'); await p.waitForTimeout(8000);
  const shot = (n) => p.screenshot({ path: `${OUT}/${sz.k}_${n}.png` }); const js = (s, a) => p.evaluate(s, a);
  await shot('00login'); await js(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
  await p.waitForTimeout(300); await shot('01home');
  for (const [n, scr] of [['02map', 'map'], ['04heroes', 'heroes'], ['05armory', 'armory'], ['06summon', 'summon'], ['07shop', 'shop'], ['08pass', 'pass'], ['09quests', 'quests'], ['10tribe', 'tribe']]) { await js((s) => window.__hf.UI.show(s), scr); await p.waitForTimeout(400); await shot(n); }
  await js(() => window.__hf.UI.show('map')); await p.waitForTimeout(200); await p.click('.node[data-n="7"]'); await p.waitForTimeout(400); await shot('03stage');
  await p.click('#hf-fight'); await p.waitForTimeout(5000); await shot('11hud');
  const pt = await js(() => window.__hf.R.toScreen(7.2, 0, 0)); await p.touchscreen.tap(pt.x, pt.y); await p.waitForTimeout(500); await shot('12sheet');
  await js(() => window.__hf.app.giveUp()); await p.waitForTimeout(2500); await shot('13end');
  console.log(sz.k, 'done'); await ctx.close();
}
await b.close(); console.log('errors', errors);
