// World: Collect all from your lands, and the site list (tabs, sort, attack from the list). Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'L';
const vp = SIZE === 'S' ? { width: 844, height: 390 } : { width: 956, height: 440 };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); const now = Date.now();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 30, stage: 14, gold: 80000, gems: 3000,
    heroes: { bran: { lv: 22, stars: 3, shards: 0 }, wren: { lv: 22, stars: 3, shards: 0 } }, team: ['bran', 'wren'],
    village: { b: { keep: 5, lumber: 6, quarry: 6, farm: 6, store: 6, market: 4, forge: 3, altar: 2, tavern: 3 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    world: { seed: 4242, own: {}, col: {}, lairAt: {}, marches: [], reports: [], lords: {}, taken: 0, raid: { next: now + 9e9, cur: null, strikes: {}, won: 0, lost: 0 } },
    flash: { next: now + 9e9 }, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 });
await p.waitForSelector('#hf-mlogin.on', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(500); await p.evaluate(() => document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')));
// own the 4 nearest plots, collected 5 h ago
await p.evaluate(() => { const m = window.__hf.meta, M = window.__hf.M; const ps = M.worldNodes(m).filter(n => n.t === 'plot').sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)).slice(0, 4);
  for (const n of ps) { m.world.own[n.id] = 'you'; m.world.col[n.id] = Date.now() - 5 * 3600e3; } m.world.taken = 4; document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')); window.__hf.UI.show('world'); });
await p.waitForTimeout(3500);
const btn = await p.$eval('#hf-wcolall', e => e.textContent); console.log('collect button:', btn); if (!/\(\d+\)/.test(btn)) errors++;
await p.screenshot({ path: `${OUT}/wsites_side_${SIZE}.png` });
const r0 = await p.evaluate(() => JSON.stringify(window.__hf.meta.village.res)); await p.tap('#hf-wcolall'); await p.waitForTimeout(600);
const r1 = await p.evaluate(() => JSON.stringify(window.__hf.meta.village.res)); console.log('res', r0, '->', r1); if (r0 === r1) errors++;
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on'))); await p.waitForTimeout(300);
await p.tap('#hf-wsites'); await p.waitForTimeout(500);
const rows = await p.$$eval('#hf-msites .hf-site', a => a.length); console.log('sites', rows); if (rows < 40) errors++;
await p.screenshot({ path: `${OUT}/wsites_list_${SIZE}.png` });
await p.tap('#hf-sttabs [data-t="open"]'); await p.waitForTimeout(300); await p.tap('#hf-msites [data-s="ch"]'); await p.waitForTimeout(300);
const open = await p.$$eval('#hf-msites .hf-site', a => a.length); console.log('can attack', open); await p.screenshot({ path: `${OUT}/wsites_open_${SIZE}.png` });
await p.tap('#hf-msites [data-sopen]'); await p.waitForTimeout(400);
if (!(await p.$('#hf-wgo'))) { errors++; console.log('attack panel did not open'); }
await p.tap('#hf-wgo'); await p.waitForTimeout(400); const mar = await p.evaluate(() => window.__hf.meta.world.marches.length); console.log('marches', mar); if (mar !== 1) errors++;
console.log('errors', errors); await b.close();
