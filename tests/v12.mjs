// v0.12: awakening, daily dungeon, weekly shop/rivals. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'S';
const vp = { S: { width: 844, height: 390 }, L: { width: 956, height: 440 }, X: { width: 740, height: 360 } }[SIZE];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message, (e.stack||'').slice(0,300)); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 99, stage: 15, gold: 999999, gems: 500, medals: 200,
    heroes: { bran: { lv: 40, stars: 6, shards: 100 }, wren: { lv: 30, stars: 4, shards: 0 }, mira: { lv: 30, stars: 4, shards: 0 } }, team: ['bran', 'wren', 'mira'],
    village: { b: { keep: 5, tavern: 3, forge: 3, altar: 2, store: 3, market: 3, warhall: 3 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 });
await p.waitForSelector('#hf-mlogin.on', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(400);
const clear = () => p.evaluate(() => document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')));
// awakening
await clear(); await p.evaluate(() => { window.__hf.UI.show('heroes'); document.querySelector('#hf-hgrid .card[data-id="bran"]').click(); }); await p.waitForTimeout(500);
const p0 = await p.evaluate(() => window.__hf.M ? 0 : 0);
await p.screenshot({ path: `${OUT}/v12_awk0_${SIZE}.png` });
await p.tap('#hf-aw'); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/v12_awk_cf_${SIZE}.png` });
await p.tap('#hf-cfy'); await p.waitForTimeout(500);
const aw = await p.evaluate(() => [window.__hf.meta.heroes.bran.aw, window.__hf.meta.heroes.bran.shards, window.__hf.meta.gold]); console.log('awaken', aw); if (aw[0] !== 1 || aw[1] !== 20) errors++;
await p.screenshot({ path: `${OUT}/v12_awk1_${SIZE}.png` });
// weekly shop + rivals
await clear(); await p.evaluate(() => window.__hf.UI.show('map')); await p.waitForTimeout(400);
await p.tap('#hf-mtabs [data-mm="weekly"]'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/v12_weekly_${SIZE}.png` });
await p.tap('#hf-wkshop'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/v12_bshop_${SIZE}.png` });
await p.tap('#hf-msites [data-bs]'); await p.waitForTimeout(300); await p.tap('#hf-cfy'); await p.waitForTimeout(300);
const md = await p.evaluate(() => window.__hf.meta.medals); console.log('medals after buy', md); if (!(md < 200)) errors++;
await clear(); await p.evaluate(() => window.__hf.UI.show('map')); await p.waitForTimeout(300); await p.tap('#hf-mtabs [data-mm="weekly"]'); await p.waitForTimeout(300);
await p.tap('#hf-wkriv'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/v12_rivals_${SIZE}.png` });
// daily
await clear(); await p.evaluate(() => window.__hf.UI.show('map')); await p.waitForTimeout(300);
await p.tap('#hf-mtabs [data-mm="daily"]'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/v12_daily_${SIZE}.png` });
await p.tap('#hf-dygo'); await p.waitForTimeout(7000);
const st = await p.evaluate(() => [window.__hf.S.mode, window.__hf.S.twist, window.__hf.S.nights]); console.log('daily run', st); if (st[0] !== 'daily') errors++;
if (await p.$('#hf-mbless.on')) { await p.tap('#hf-mbless [data-b]'); await p.waitForTimeout(400); }
await p.evaluate(() => window.__hf.setSpeed(6)); await p.waitForTimeout(8000); await p.screenshot({ path: `${OUT}/v12_drun_${SIZE}.png` });
console.log('errors', errors); await b.close();
