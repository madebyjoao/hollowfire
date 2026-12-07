// Part 3: Barracks army page, train troops, raid alert on home, world raid box, troops toggle on marches, walls in the village view,
// raid battle (3 nights, lose -> raid stays), raid resolving -> report. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'L';
const vp = SIZE === 'S' ? { width: 844, height: 390 } : { width: 956, height: 440 };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); const now = Date.now();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 30, stage: 14, gold: 80000, gems: 3000, souls: 50,
    heroes: { bran: { lv: 22, stars: 3, shards: 0 }, wren: { lv: 22, stars: 3, shards: 0 } }, team: ['bran', 'wren'],
    village: { b: { keep: 5, lumber: 6, quarry: 6, farm: 6, store: 6, market: 4, forge: 3, altar: 2, tavern: 3, wall: 3, barracks: 3, tower: 1 }, res: { wood: 5000, stone: 5000, food: 6000 }, col: {}, jobs: [], builders: 1 },
    army: { home: { spear: 12, archer: 6, knight: 0 }, q: [] }, world: { seed: 4242, own: {}, col: {}, lairAt: {}, marches: [], reports: [], lords: {}, taken: 2, raid: { next: now - 1000, cur: null, strikes: {}, won: 0, lost: 0 } },
    flash: { next: now + 9e9 }, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 });
await p.waitForSelector('#hf-mwrep.on', { timeout: 15000 }).catch(() => { errors++; console.log('no raid alert'); });
await p.screenshot({ path: `${OUT}/raid_alert_${SIZE}.png` });
const cur = await p.evaluate(() => JSON.stringify(window.__hf.meta.world.raid.cur)); console.log('raid', cur);
const chip = await p.$eval('#hf-worldb .hf-flc', e => e.textContent).catch(() => ''); console.log('world chip:', chip); if (!/RAID/.test(chip)) errors++;
await p.tap('#hf-rar'); await p.waitForTimeout(500);
if (await p.evaluate(() => window.__hf.UI.screen()) !== 'army') { errors++; console.log('barracks button did not open the army page'); }
await p.tap('[data-tr="spear"][data-n="5"]'); await p.waitForTimeout(300); await p.tap('[data-tr="archer"][data-n="5"]'); await p.waitForTimeout(400);
const q = await p.evaluate(() => JSON.stringify(window.__hf.meta.army.q)); console.log('queue', q); if (!/spear/.test(q)) errors++;
await p.screenshot({ path: `${OUT}/raid_army_${SIZE}.png` });
await p.tap('#hf-arsp'); await p.waitForTimeout(400); const home = await p.evaluate(() => JSON.stringify(window.__hf.meta.army.home)); console.log('home', home);
// world: raid box, troops toggle in a node panel
await p.evaluate(() => window.__hf.UI.show('world')); await p.waitForTimeout(3500);
await p.screenshot({ path: `${OUT}/raid_world_${SIZE}.png` });
const nid = await p.evaluate(() => { const m = window.__hf.meta; const n = window.__hf.M.worldNodes(m).find(n => n.t === 'plot' && window.__hf.M.wCan(m, n.id).ok); return n && n.id; });
await p.evaluate((id) => window.__hf.UI.openNode(id), nid); await p.waitForTimeout(400);
await p.screenshot({ path: `${OUT}/raid_node_${SIZE}.png` });
const tog = await p.$('#hf-wtt'); if (!tog) { errors++; console.log('no troops toggle'); }
await p.tap('#hf-wgo'); await p.waitForTimeout(400);
const mar = await p.evaluate(() => JSON.stringify(window.__hf.meta.world.marches.map(x => ({ p: x.power, t: x.troops })))); console.log('march', mar); if (!/spear/.test(mar)) errors++;
await p.evaluate(() => { const m = window.__hf.meta; for (const x of m.world.marches) x.until = Date.now() - 1; }); await p.waitForTimeout(2500);
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
console.log('after march home', await p.evaluate(() => JSON.stringify(window.__hf.meta.army.home)));
// village view with walls, barracks, watchtower
await p.evaluate(() => window.__hf.UI.show('village')); await p.waitForTimeout(3000); await p.screenshot({ path: `${OUT}/raid_village_${SIZE}.png` });
if (SIZE === 'L') {
  // raid battle: lose it -> raid still pending
  await p.evaluate(() => { window.__hf.UI.show('home'); window.__hf.app.startRaid(); }); await p.waitForTimeout(6000);
  const nights = await p.evaluate(() => [window.__hf.S.nights, window.__hf.S.siege.raid]); console.log('raid battle nights', nights); if (nights[0] !== 3) errors++;
  if (await p.$('#hf-mbless.on')) { await p.tap('#hf-mbless [data-b]'); await p.waitForTimeout(400); }
  await p.screenshot({ path: `${OUT}/raid_battle.png` });
  await p.evaluate(() => window.__hf.app.giveUp()); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/raid_battle_end.png` });
  if (!(await p.evaluate(() => !!window.__hf.meta.world.raid.cur))) { errors++; console.log('raid gone after a lost battle'); }
  await p.tap('#hf-eh'); await p.waitForTimeout(1500);
  // the raid arrives: auto-defense and a report
  await p.evaluate(() => { document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.meta.world.raid.cur.arrive = Date.now() - 1; }); await p.waitForTimeout(2500);
  if (!(await p.$('#hf-mwrep.on'))) { errors++; console.log('no raid report'); }
  await p.screenshot({ path: `${OUT}/raid_report.png` });
  console.log('report', await p.evaluate(() => JSON.stringify(window.__hf.meta.world.reports[0])));
}
console.log('errors', errors); await b.close();
