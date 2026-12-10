// v0.8: flash / pop-up deals and rotating offers in the shop, new heroes on the heroes page and in battle (Ulric's wolf form). Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'L';
const vp = SIZE === 'S' ? { width: 844, height: 390 } : { width: 956, height: 440 };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
const H = (id, lv) => ({ lv, stars: 3, shards: 0 });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); const now = Date.now();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 9, stage: 12, gold: 50000, gems: 5000, souls: 50,
    heroes: { ulric: { lv: 20, stars: 3, shards: 0 }, varn: { lv: 20, stars: 3, shards: 0 }, tusk: { lv: 20, stars: 3, shards: 0 }, grub: { lv: 10, stars: 1, shards: 0 }, hayate: { lv: 10, stars: 1, shards: 0 }, talon: { lv: 10, stars: 1, shards: 0 } },
    team: ['ulric', 'varn', 'tusk'], village: { b: { keep: 4, warhall: 1, store: 3, market: 3, forge: 3, tavern: 2, altar: 2 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    flash: { next: now - 1000 }, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 }); await p.waitForTimeout(3000);
// a flash deal is waiting: the home screen pops it once
await p.waitForSelector('#hf-mdeal.on', { timeout: 8000 }).catch(() => { errors++; console.log('no flash pop-up on home'); });
await p.screenshot({ path: `${OUT}/v08_flash_${SIZE}.png` });
const chip = await p.$eval('.ib[data-go="shop"] .hf-flc', e => e.textContent).catch(() => ''); console.log('shop chip:', chip); if (!/FLASH/.test(chip)) errors++;
const g0 = await p.evaluate(() => window.__hf.meta.gems); await p.tap('#hf-dealb'); await p.waitForTimeout(300); if (!(await p.$('#hf-mconfirm.on'))) { errors++; console.log('flash buy: no confirm'); } await p.tap('#hf-cfy'); await p.waitForTimeout(600);
const g1 = await p.evaluate(() => window.__hf.meta.gems); console.log('gems', g0, '->', g1); if (g1 >= g0) errors++;
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
// a pop-up deal after losing
await p.evaluate(() => { window.__hf.M.popTrigger(window.__hf.meta, 'lose'); window.__hf.UI.show('home'); }); await p.waitForTimeout(1500);
if (!(await p.$('#hf-mdeal.on'))) { errors++; console.log('no comeback pop-up'); }
await p.screenshot({ path: `${OUT}/v08_pop_${SIZE}.png` }); await p.tap('#hf-deall'); await p.waitForTimeout(300);
// shop offers tab: pop card + starter + 3 slots; buying a slot replaces it
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
await p.tap('.ib[data-go="shop"]'); await p.waitForTimeout(400); await p.tap('#hf-stabs [data-t="offers"]'); await p.waitForTimeout(400);
const cards = await p.$$eval('#hf-shopv .offer', a => a.map(e => e.querySelector('h4').textContent)); console.log('offers:', cards.join(' | ')); if (cards.length < 5) errors++;
await p.screenshot({ path: `${OUT}/v08_offers_${SIZE}.png` });
const k0 = await p.evaluate(() => window.__hf.meta.offers.slots[0].id); await p.tap(`[data-offer="${await p.evaluate(() => window.__hf.meta.offers.slots[0].key)}"]`); await p.waitForTimeout(300); await p.tap('#hf-cfy'); await p.waitForTimeout(500);
const k1 = await p.evaluate(() => window.__hf.meta.offers.slots[0].id); console.log('slot 0', k0, '->', k1); if (k0 === k1) errors++;
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
// heroes page: new heroes listed
await p.evaluate(() => window.__hf.UI.show('heroes')); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/v08_heroes_${SIZE}.png` });
if (SIZE === 'L') {
  await p.evaluate(() => window.__hf.app.startStage(8, 'normal')); await p.waitForTimeout(6000);
  if (await p.$('#hf-mbless.on')) { await p.tap('#hf-mbless [data-b]'); await p.waitForTimeout(400); }
  await p.evaluate(() => window.__hf.app.act('skip')); await p.waitForTimeout(5000);
  await p.evaluate(() => { const S = window.__hf.S; const u = S.heroes.find(h => h.id === 'ulric'); u.fury = 8; S.heroes[0].hp = S.heroes[0].max; }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/v08_battle.png` });
  const used = await p.evaluate(() => window.__hf.S.heroes.map(h => h.id + ':' + Math.round(h.cd * 10) / 10).join(' ')); console.log('heroes', used);
  await p.waitForTimeout(15000); const sk = await p.evaluate(() => ({ en: window.__hf.S.en.length, kills: window.__hf.S.kills })); console.log('battle', JSON.stringify(sk));
}
console.log('errors', errors); await b.close();
