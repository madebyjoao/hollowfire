// v0.12: marching squads with troops and an incoming raid band on the world map. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'S';
const vp = SIZE === 'S' ? { width: 844, height: 390 } : { width: 956, height: 440 };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message, (e.stack || '').slice(0, 300)); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); const now = Date.now();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 30, stage: 14, gold: 80000, gems: 3000, souls: 50,
    heroes: { bran: { lv: 22, stars: 3, shards: 0 }, wren: { lv: 22, stars: 3, shards: 0 } }, team: ['bran', 'wren'],
    village: { b: { keep: 5, lumber: 6, quarry: 6, farm: 6, store: 6, market: 4, forge: 3, altar: 2, tavern: 3, wall: 3, barracks: 3, tower: 1 }, res: { wood: 5000, stone: 5000, food: 6000 }, col: {}, jobs: [], builders: 1 },
    army: { home: { spear: 12, archer: 6, knight: 2 }, q: [] }, world: { seed: 4242, own: {}, col: {}, lairAt: {}, marches: [], reports: [], lords: {}, taken: 2, raid: { next: now + 9e9, cur: { lord: 'red', target: 'village', power: 880, arrive: now + 1800e3, at: now - 1800e3, seen: true }, strikes: {}, won: 0, lost: 0 } },
    flash: { next: now + 9e9 }, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 });
await p.waitForTimeout(1500); await p.evaluate(() => document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')));
// send a march with troops to the nearest plot
const nid = await p.evaluate(() => { const m = window.__hf.meta, M = window.__hf.M; const ns = M.worldNodes(m).filter(n => (n.t === 'plot' || n.t === 'lair') && M.wCan(m, n.id).ok); ns.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)); const n = ns[2] || ns[0]; M.wMarch(m, n.id, Date.now(), true); const x = m.world.marches[0]; if (x) { x.until = Date.now() + x.total * 500; } return n.id; });
console.log('march', await p.evaluate(() => JSON.stringify(window.__hf.meta.world.marches.map(x => [x.node, x.troops]))));
await p.evaluate(() => window.__hf.UI.show('home')); await p.waitForTimeout(500); await p.click('#hf-worldb'); await p.waitForTimeout(6000); console.log('mode', await p.evaluate(() => [window.__hf.mode, window.__hf.R.mode, window.__hf.M.wOpen(window.__hf.meta)]));
for (const [k, i] of [['march', 0], ['raid', 1]]) {
  await p.evaluate(([k]) => { const d = window.__hf.R.debugWorld(), c = window.__hf.R.cams.world, q = k === 'march' ? d.marchers[0].slice(1) : d.raiders[0]; c.zoom = 0.45; c.x = q[0]; c.z = q[1]; }, [k]); await p.waitForTimeout(900);
  await p.screenshot({ path: `${OUT}/armies_${k}_${SIZE}.png` }); }
const n = await p.evaluate(() => window.__hf.R.debugWorld ? window.__hf.R.debugWorld() : null); console.log('world', n);
console.log('errors', errors); await b.close();
