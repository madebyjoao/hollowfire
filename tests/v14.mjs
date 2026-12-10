// v0.14: new heroes in the heroes window, collection book, a battle with new heroes. Serve dist on :8124. SIZE=S|X
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'S', TEAM = (process.env.TEAM || 'raven,aurelia,moss').split(',');
const vp = { S: { width: 844, height: 390 }, X: { width: 740, height: 360 } }[SIZE];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message, (e.stack || '').slice(0, 300)); });
await p.addInitScript((TEAM) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
  const heroes = {}; for (const id of ['bran', 'wren', 'garrick', 'mira', 'aldric', 'lysa', 'bram', 'quill', 'odette', 'cassian', 'ilse', 'gideon', 'aurelia', 'solenne', 'zephyra', 'nyx', 'gnash', 'mog', ...TEAM]) heroes[id] = { lv: 30, stars: 4, shards: 5 };
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 99, stage: 16, gold: 999999, gems: 900, heroes, team: TEAM,
    village: { b: { keep: 6, tavern: 3, forge: 3, altar: 2, store: 3, market: 3, warhall: 3, longhouse: 3 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    login: { day: 1, last: new Date().toISOString().slice(0, 10) }, flash: { next: Date.now() + 9e9 }, settings: { sound: false, music: false, gfx: 'low' } })); }, TEAM);
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta && window.__hfBooted, null, { timeout: 40000 });
await p.waitForTimeout(1000); await p.evaluate(() => document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')));
await p.evaluate(() => window.__hf.UI.show('heroes')); await p.waitForTimeout(500);
await p.evaluate(() => document.querySelector('#hf-hgrid .card[data-id="aurelia"]').click()); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/v14_heroes_${SIZE}.png` });
await p.tap('#hf-cxb'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/v14_codex_${SIZE}.png` });
console.log('team power', await p.evaluate(() => [window.__hf.M.teamPower(window.__hf.meta), JSON.stringify(window.__hf.M.teamFactions(window.__hf.meta))]));
await p.evaluate(() => { document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')); window.__hf.UI.show('home'); window.__hf.app.startStage(14, 'normal'); });
await p.waitForTimeout(8000); if (await p.$('#hf-mbless.on')) { await p.tap('#hf-mbless [data-b]'); await p.waitForTimeout(300); }
await p.evaluate(() => { const S = window.__hf.S; window.__hf.Sim.skipDay(S); }); await p.waitForTimeout(6000);
await p.screenshot({ path: `${OUT}/v14_run_${SIZE}.png` });
console.log('run', await p.evaluate(() => JSON.stringify(window.__hf.S.heroes.map(h => [h.id, Math.round(h.hp)]))));
console.log('errors', errors); await b.close();
