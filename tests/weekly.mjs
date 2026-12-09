// Weekly boss: panel, tries, a run (sped up), end screen with tiers. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'S';
const vp = SIZE === 'S' ? { width: 844, height: 390 } : { width: 956, height: 440 };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 99, stage: 15, gold: 99999, gems: 500,
    heroes: { bran: { lv: 30, stars: 4, shards: 0 }, wren: { lv: 30, stars: 4, shards: 0 }, mira: { lv: 30, stars: 4, shards: 0 } }, team: ['bran', 'wren', 'mira'],
    village: { b: { keep: 5, tavern: 3, forge: 3, altar: 2, store: 3, market: 3, warhall: 3 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 });
await p.waitForSelector('#hf-mlogin.on', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(400);
await p.evaluate(() => { document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')); window.__hf.UI.show('map'); }); await p.waitForTimeout(400);
await p.tap('#hf-mtabs [data-mm="weekly"]'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/weekly_panel_${SIZE}.png` });
await p.tap('#hf-wkgo'); await p.waitForTimeout(7000);
const st = await p.evaluate(() => [window.__hf.S.mode, window.__hf.S.wk.boss, window.__hf.meta.weekly.tries]); console.log('run', st); if (st[0] !== 'weekly' || st[2] !== 1) errors++;
if (await p.$('#hf-mbless.on')) { await p.tap('#hf-mbless [data-b]'); await p.waitForTimeout(400); }
await p.evaluate(() => window.__hf.setSpeed(6)); await p.waitForFunction(() => window.__hf.S.phase === 'night', null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(9000);
await p.screenshot({ path: `${OUT}/weekly_run_${SIZE}.png` });
const lab = await p.$eval('#hf-bn', e => e.textContent).catch(() => ''); console.log('boss bar:', lab); if (!/dmg/.test(lab)) errors++;
await p.evaluate(() => { const S = window.__hf.S; S.pt = S.plen; }); await p.waitForTimeout(2500);
await p.screenshot({ path: `${OUT}/weekly_end_${SIZE}.png` });
const r = await p.evaluate(() => JSON.stringify(window.__lastResult)); console.log('result', r); if (!/"mode":"weekly"/.test(r)) errors++;
console.log('errors', errors); await b.close();
