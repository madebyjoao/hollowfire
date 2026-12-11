// v0.15 Conquest: open the tab, start a match, select a villager, place a house, train, army button, save/resume. Serve dist on :8124. SIZE=S|X|L
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'S';
const vp = { S: { width: 844, height: 390 }, X: { width: 740, height: 360 }, L: { width: 956, height: 440 } }[SIZE];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message, (e.stack || '').slice(0, 300)); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
  const heroes = {}; for (const id of ['bran', 'wren', 'garrick', 'mira', 'aurelia', 'raven', 'moss']) heroes[id] = { lv: 30, stars: 4, shards: 5 };
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 99, stage: 16, gold: 999999, gems: 900, heroes, team: ['aurelia', 'raven', 'moss'],
    village: { b: { keep: 6 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    login: { day: 1, last: new Date().toISOString().slice(0, 10) }, flash: { next: Date.now() + 9e9 }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta && window.__hfBooted, null, { timeout: 40000 });
await p.waitForTimeout(800); await p.evaluate(() => document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')));
await p.evaluate(() => window.__hf.UI.show('map')); await p.waitForTimeout(400);
await p.tap('[data-mt="conquest"], #hf-mtabs button:nth-child(2)'); await p.waitForTimeout(500);
await p.screenshot({ path: `${OUT}/cq_panel_${SIZE}.png` });
await p.tap('#hf-cqgo'); await p.waitForFunction(() => window.__hf.mode === 'conquest', null, { timeout: 40000 }); await p.waitForTimeout(2500);
await p.screenshot({ path: `${OUT}/cq_start_${SIZE}.png` });
// select a villager by tapping where it is on screen
const tapAt = async (x, z) => { const s = await p.evaluate(([x, z]) => window.__hf.R.toScreen(x, 0.5, z), [x, z]); await p.touchscreen.tap(s.x, s.y); await p.waitForTimeout(250); };
const v = await p.evaluate(() => { const u = window.__hf.CQ.S.units.find(u => u.side === 'a' && u.k === 'villager'); return [u.x, u.z, u.id]; });
await p.evaluate(() => window.__hf.app.cqPause(true));
const v2 = await p.evaluate((id) => { const u = window.__hf.CQ.S.units.find(u => u.id === id); return [u.x, u.z]; }, v[2]);
await tapAt(v2[0], v2[1]);
console.log('guide:', await p.evaluate(() => document.querySelector('#hf-cqguide').innerText.replace(/\n/g, ' / ')));
console.log('panel after villager tap:', await p.evaluate(() => document.querySelector('#hf-cqp').innerText.slice(0, 60).replace(/\n/g, ' | ')));
await p.screenshot({ path: `${OUT}/cq_vill_${SIZE}.png` });
await p.tap('[data-cqb="house"]'); await p.waitForTimeout(400);
await p.screenshot({ path: `${OUT}/cq_ghost_${SIZE}.png` });
const ok = await p.evaluate(() => document.querySelector('#hf-cqp').innerText.includes('blocked'));
if (ok) { const tc = await p.evaluate(() => { const b = window.__hf.CQ.S.blds.find(b => b.side === 'a' && b.k === 'tc'); return [b.x, b.z]; }); await tapAt(tc[0] + 5, tc[1] + 1); }
await p.tap('#hf-cqok'); await p.waitForTimeout(300);
console.log('blds', await p.evaluate(() => window.__hf.CQ.S.blds.filter(b => b.side === 'a').map(b => b.k + (b.done ? '' : '*')).join(',')));
await p.evaluate(() => window.__hf.app.cqPause(false));
// select the town center and train a villager
await p.tap('#hf-cqhome'); await p.waitForTimeout(400); await p.tap('[data-cqtr="villager"]'); await p.waitForTimeout(400);
await p.screenshot({ path: `${OUT}/cq_tc_${SIZE}.png` });
await p.evaluate(() => { window.__hf.CQ.speed = 3; }); await p.waitForTimeout(12000);
console.log('t', await p.evaluate(() => Math.round(window.__hf.CQ.S.t)), 'units', await p.evaluate(() => window.__hf.CQ.S.units.filter(u => u.side === 'a').length), 'res', await p.evaluate(() => JSON.stringify(window.__hf.CQ.S.res.a, (k, v) => typeof v === 'number' ? Math.round(v) : v)));
console.log('guide2:', await p.evaluate(() => document.querySelector('#hf-cqguide').innerText.replace(/\n/g, ' / ')));
await p.evaluate(() => { const S = window.__hf.CQ.S; const v = S.units.find(u => u.side === 'a' && u.k === 'villager'); v.hp = v.max - 5; S.ev.push({ t: 'hit', tk: 'u', id: v.id, side: 'a', n: 5 }); }); await p.waitForTimeout(600); await p.screenshot({ path: `${OUT}/cq_alert_${SIZE}.png` });
await p.tap('#hf-cqarmy'); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/cq_army_${SIZE}.png` });
// pan + zoom
await p.evaluate(() => window.__hf.R.zoomBy(1.6)); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/cq_zoomout_${SIZE}.png` });
// save and leave, then resume
await p.tap('#hf-cqmenu'); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/cq_pause_${SIZE}.png` }); await p.tap('#hf-cqsave'); await p.waitForTimeout(800);
console.log('after leave mode', await p.evaluate(() => window.__hf.mode), 'saved', await p.evaluate(() => !!localStorage.getItem('hollowfire.cq.v1')));
await p.evaluate(() => window.__hf.app.resumeConquest()); await p.waitForFunction(() => window.__hf.mode === 'conquest', null, { timeout: 30000 }); await p.waitForTimeout(1500);
console.log('resumed t', await p.evaluate(() => Math.round(window.__hf.CQ.S.t)));
// force an end: destroy enemy TC
await p.evaluate(() => { const S = window.__hf.CQ.S; const tc = S.blds.find(b => b.side === 'b' && b.k === 'tc'); tc.hp = 1; S.blds = S.blds.filter(b => b !== tc); });
await p.waitForTimeout(2500); await p.screenshot({ path: `${OUT}/cq_end_${SIZE}.png` });
console.log('cq meta', await p.evaluate(() => JSON.stringify(window.__hf.meta.cq)), 'gems', await p.evaluate(() => window.__hf.meta.gems));
console.log('errors', errors); await b.close();
