// Heroes window at phone sizes: gear slots fully visible, shards x/y, buttons stable. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let errors = 0;
for (const vp of [{ width: 844, height: 390 }, { width: 956, height: 440 }, { width: 740, height: 360 }]) {
  const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 9, stage: 12, gold: 1234567, gems: 3000,
    heroes: { kael: { lv: 37, stars: 3, shards: 41 }, wren: { lv: 60, stars: 6, shards: 0 }, bran: { lv: 5, stars: 1, shards: 3 } }, team: ['kael', 'wren'], village: { b: { keep: 4, tavern: 3, forge: 3, altar: 2, store: 3, market: 3 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    gear: [{ uid: 1, slot: 'weapon', rar: 'M', lv: 30, eq: 'kael' }, { uid: 2, slot: 'armor', rar: 'L', lv: 22, eq: 'kael' }, { uid: 3, slot: 'shield', rar: 'E', lv: 12, eq: 'kael' }, { uid: 4, slot: 'charm', rar: 'M', lv: 30, eq: 'kael' }],
    login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
  await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 }); await p.waitForTimeout(2500);
  await p.evaluate(() => { document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.UI.show('heroes'); }); await p.waitForTimeout(600);
  for (const id of ['kael', 'wren']) {
    await p.evaluate((id) => { document.querySelectorAll(".M.on").forEach(m => m.classList.remove("on")); window.__hf.UI.show("heroes"); document.querySelector(`#hf-hgrid .card[data-id="${id}"]`).click(); }, id); await p.waitForTimeout(400); await p.waitForFunction(() => window.__hf.UI.screen() === 'heroes' && !document.querySelector('.M.on'), null, { timeout: 15000 }).catch(() => {});
    await p.evaluate((id) => { document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.UI.show('heroes'); document.querySelector(`#hf-hgrid .card[data-id="${id}"]`).click(); }, id); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const box = document.querySelector('#hf-hdet .info').getBoundingClientRect(); return [...document.querySelectorAll('#hf-hdet .gslot')].map(s => { const q = s.getBoundingClientRect(); return q.left >= box.left - 1 && q.right <= box.right + 1; }); });
    const sh = await p.evaluate(() => (document.querySelector('#hf-hdet .sbar span') || {}).textContent);
    console.log(vp.width, id, 'slots inside', r.join(','), '| shards:', sh); if (r.includes(false)) errors++;
    await p.screenshot({ path: `${OUT}/heroui_${vp.width}_${id}.png` });
  }
  await p.context().close();
}
console.log('errors', errors); await b.close();
