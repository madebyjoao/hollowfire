// Every gear rarity must be visible in the armory, on the hero page and in reward popups (a Mythic tile once got the modal class "M"). Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 5, stage: 8, heroes: { bran: { lv: 10, stars: 1, shards: 0 }, wren: { lv: 10, stars: 1, shards: 0 } }, team: ['bran', 'wren'],
  gear: ['C', 'R', 'E', 'L', 'M'].map((rar, i) => ({ uid: i + 1, slot: ['weapon', 'armor', 'helm', 'charm', 'weapon'][i], rar, lv: 1, eq: i >= 3 ? 'bran' : null })), gid: 9, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForTimeout(6000);
const vis = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter(e => e.offsetParent && e.getBoundingClientRect().width > 0).length, sel);
await p.evaluate(() => { document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.UI.show('armory'); }); await p.waitForTimeout(400);
for (const r of ['C', 'R', 'E', 'L', 'M']) { const n = await vis(`#hf-armory .gt.g${r}`); if (!n) { errors++; console.log('armory missing', r); } }
await p.evaluate(() => window.__hf.UI.show('heroes')); await p.waitForTimeout(300); await p.evaluate(() => { const c = document.querySelector('#hf-hgrid [data-h="bran"], #hf-hgrid [data-id="bran"]'); if (c) c.click(); }); await p.waitForTimeout(400);
const slotM = await vis('.gslot.gt.gM'); console.log('hero slot mythic visible:', slotM); if (!slotM) errors++;
await p.screenshot({ path: '/home/claude/shots/gear_hero.png' });
console.log('errors', errors); await b.close();
