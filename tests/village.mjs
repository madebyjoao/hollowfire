// Village (v0.4): home with buildings and labels, collect, building panel, upgrade + speed up, village list, migration of an old save. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = process.env.OUT || '/home/claude/shots', SZ = { L: [844, 390, [0, 21, 47, 47]], S: [667, 375, [0, 0, 0, 0]] }[process.env.SIZE || 'L'], tag = process.env.SIZE || 'L';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: SZ[0], height: SZ[1] }, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); }); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) { errors++; console.log('CON', m.text()); } });
// an old 0.3 save (no village): tribe upgrades + camp income must carry over
await p.addInitScript((s) => { if (sessionStorage.getItem('k')) return; sessionStorage.setItem('k', 1); localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 9, stage: 6, gold: 9000, gems: 900,
  heroes: { bran: { lv: 8, stars: 1, shards: 0 }, wren: { lv: 8, stars: 1, shards: 0 } }, team: ['bran', 'wren'], ups: { roots: 1, kindle: 2, mastery: 2 }, afk: { since: Date.now() - 3 * 3600e3 },
  stars: { 1: { normal: 3 }, 2: { normal: 3 }, 3: { normal: 2 }, 4: { normal: 2 }, 5: { normal: 1 } }, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } }));
  const st = document.createElement('style'); st.textContent = `:root{--st:${s[0]}px!important;--sb:${s[1]}px!important;--sl:${s[2]}px!important;--sr:${s[3]}px!important}`; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st)); }, SZ[2]);
await p.goto('http://localhost:8124/index.html'); await p.waitForTimeout(7000);
const js = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${OUT}/vil_${tag}_${n}.png` });
await js(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on'))); await p.waitForTimeout(800);
const mig = await js(() => { const m = window.__hf.meta; return { b: m.village.b, ups: m.ups, gold: m.gold }; }); console.log('migrated', JSON.stringify(mig));
if (mig.b.hearth !== 2 || mig.b.shrine !== 2 || mig.ups.roots !== 2) { errors++; console.log('MIGRATION WRONG'); }
await shot('01home');
await js(() => window.__hf.UI.show('tribe')); await p.click('#hf-vall'); await p.waitForTimeout(500); await shot('02collect'); await js(() => { document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.UI.show('home'); });
await js(() => window.__hf.UI.openVB('lumber')); await p.waitForTimeout(400); await shot('03lumber');
await p.click('#hf-vup'); await p.waitForTimeout(400); await shot('04upgrading');
const lv0 = await js(() => window.__hf.meta.village.b.lumber); await p.click('#hf-vsp'); await p.waitForTimeout(400); const lv1 = await js(() => window.__hf.meta.village.b.lumber);
console.log('lumber', lv0, '->', lv1); if (lv1 !== lv0 + 1) { errors++; console.log('SPEEDUP FAILED'); }
await js(() => { document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.UI.openVB('keep'); }); await p.click('#hf-vup'); await p.waitForTimeout(1500);
await js(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on'))); await p.waitForTimeout(600); await shot('05keepbuilding');
await js(() => window.__hf.UI.show('tribe')); await p.waitForTimeout(400); await shot('06list');
// tap a building in 3D
await js(() => window.__hf.UI.show('home')); await p.waitForTimeout(400);
const pt = await js(() => { const { R } = window.__hf; return R.toScreen(Math.cos(1.4 * Math.PI) * 7.2, 0, Math.sin(1.4 * Math.PI) * 7.2); });
console.log('tap at', JSON.stringify(pt), await js((q) => { const el = document.elementFromPoint(q.x, q.y - 24); const g = window.__hf.R.pick(q.x, q.y - 24); return (el ? el.id || el.className : 'none') + ' ' + JSON.stringify(g); }, pt)); await p.touchscreen.tap(pt.x, pt.y - 24); await p.waitForTimeout(500); const opened = await js(() => document.querySelector('#hf-mvb.on') ? 'yes' : 'no'); console.log('3D tap opened panel:', opened); await shot('07tap3d');
console.log('errors', errors); await b.close();
