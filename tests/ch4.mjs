// Chapter 4: campaign map with 4 chapters, Gravemoor stages, boss 4-5 and 4-10 battles start. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'S';
const vp = SIZE === 'S' ? { width: 844, height: 390 } : { width: 956, height: 440 };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 99, stage: 40, gold: 99999, gems: 2000,
    heroes: { kael: { lv: 60, stars: 6, shards: 0 }, ember: { lv: 60, stars: 6, shards: 0 }, seraph: { lv: 60, stars: 6, shards: 0 } }, team: ['kael', 'ember', 'seraph'],
    village: { b: { keep: 6, tavern: 3, forge: 3, altar: 2, store: 3, market: 3, warhall: 3 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 });
await p.waitForSelector('#hf-mlogin.on', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(400);
await p.evaluate(() => { document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')); window.__hf.UI.show('map'); }); await p.waitForTimeout(500);
const tabs = await p.$$eval('#hf-chaps [data-c]', a => a.map(e => { const r = e.getBoundingClientRect(); return [e.textContent.slice(0, 12), Math.round(r.bottom)]; })); console.log('chapters', JSON.stringify(tabs), 'height', vp.height);
if (tabs.length !== 4 || tabs.some(t => t[1] > vp.height)) { errors++; console.log('chapter tabs do not fit'); }
await p.tap('#hf-chaps [data-c="4"]'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/ch4_map_${SIZE}.png` });
for (const st of [35, 40]) {
  await p.evaluate((st) => window.__hf.app.startStage(st, 'normal'), st); await p.waitForTimeout(7000);
  if (await p.$('#hf-mbless.on')) { await p.tap('#hf-mbless [data-b]'); await p.waitForTimeout(400); }
  await p.evaluate(() => { const S = window.__hf.S; S.night = S.nights - 1; window.__hf.app.act('skip'); }); await p.waitForTimeout(9000);
  const en = await p.evaluate(() => [...new Set(window.__hf.S.en.map(e => e.type))].join(',')); console.log('stage', st, 'monsters', en);
  await p.screenshot({ path: `${OUT}/ch4_boss_${st}.png` });
  await p.evaluate(() => window.__hf.app.giveUp()); await p.waitForTimeout(800); await p.evaluate(() => { document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')); window.__hf.app.toHome(); }); await p.waitForTimeout(1500);
}
console.log('errors', errors); await b.close();
