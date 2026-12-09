// World v0.11: bigger Greenvale, ruins/shrines, map events, the Ashen Isle (chapter 4), island tabs, site list per island. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'L';
const vp = SIZE === 'S' ? { width: 844, height: 390 } : { width: 956, height: 440 };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); const now = Date.now();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 99, stage: 33, gold: 999999, gems: 3000,
    heroes: { kael: { lv: 50, stars: 5, shards: 0 }, ember: { lv: 50, stars: 5, shards: 0 }, seraph: { lv: 50, stars: 5, shards: 0 } }, team: ['kael', 'ember', 'seraph'],
    village: { b: { keep: 9, lumber: 8, quarry: 8, farm: 8, store: 8, market: 6, forge: 5, altar: 4, tavern: 5, warhall: 3, tower: 6, wall: 5, barracks: 5 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    world: { seed: 4242, own: {}, col: {}, lairAt: {}, marches: [], reports: [], lords: { red: true, green: true }, taken: 10, raid: { next: now + 9e9, cur: null, strikes: {}, won: 0, lost: 0 }, events: [], evNext: now - 1000, evN: 0 },
    flash: { next: now + 9e9 }, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 });
await p.waitForSelector('#hf-mlogin.on', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(500);
// force 2 events on Greenvale near the camp
await p.evaluate(() => { const m = window.__hf.meta, M = window.__hf.M; let k = 0; const seq = (a) => () => a[k++ % a.length]; m.world.evNext = 1; M.evTick(m, Date.now(), seq([0.5, 0.31, 0.1, 0.62, 0.2, 0.83, 0.45])); k = 0; m.world.evNext = 1; M.evTick(m, Date.now(), seq([0.6, 0.12, 0.9, 0.37, 0.71, 0.05]));
  document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')); window.__hf.UI.show('world'); });
await p.waitForTimeout(5000);
const evs = await p.evaluate(() => JSON.stringify(window.__hf.meta.world.events.map(e => [e.kind, e.lv, e.isl]))); console.log('events', evs);
const evb = await p.$$eval('#hf-wside .hf-evb', a => a.length); console.log('event buttons', evb); if (evb < 1) errors++;
await p.screenshot({ path: `${OUT}/isles_g1_${SIZE}.png` });
await p.evaluate(() => { window.__hf.R.cams.world.zoom = 1.5; }); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/isles_g1_far_${SIZE}.png` });
await p.evaluate(() => { window.__hf.R.cams.world.zoom = 0.62; });
// open an event and attack it
await p.tap('#hf-wside .hf-evb'); await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}/isles_event_${SIZE}.png` });
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')));
// sail to the Ashen Isle
await p.tap('#hf-wside [data-isle="2"]'); await p.waitForTimeout(7000);
const isl = await p.evaluate(() => [window.__hf.app.isle(), window.__hf.R.isle]); console.log('isle', isl); if (isl[0] !== 2) errors++;
await p.screenshot({ path: `${OUT}/isles_ash_${SIZE}.png` });
const lords = await p.$$eval('#hf-wside .wlord b', a => a.map(e => e.textContent)); console.log('lords here', lords.join(', ')); if (!lords.some(t => /Duke/.test(t))) errors++;
await p.tap('#hf-wsites'); await p.waitForTimeout(500); const n2 = await p.$$eval('#hf-msites .hf-site', a => a.length); console.log('ash sites', n2); if (n2 < 30) errors++;
await p.screenshot({ path: `${OUT}/isles_ashlist_${SIZE}.png` });
await p.tap('#hf-msites [data-si="1"]'); await p.waitForTimeout(300); await p.tap('#hf-sttabs [data-t="ruin"]'); await p.waitForTimeout(300);
const ru = await p.$$eval('#hf-msites .hf-site', a => a.length); console.log('greenvale ruins', ru); if (ru < 4) errors++;
await p.tap('#hf-msites [data-sfoc]'); await p.waitForTimeout(7000);
console.log('isle after focus', await p.evaluate(() => window.__hf.app.isle())); await p.screenshot({ path: `${OUT}/isles_ruinfocus_${SIZE}.png` });
console.log('errors', errors); await b.close();
