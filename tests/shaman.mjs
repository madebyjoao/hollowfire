// Shaman upgrades: level/talents/skill/looks pages (portrait-free landscape phone), second skill in battle, save backup. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let errors = 0;
for (const vp of [{ width: 844, height: 390 }, { width: 956, height: 440 }]) {
  const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 5, stage: 8, gold: 90000, gems: 3000, souls: 400, heroes: { bran: { lv: 10, stars: 1, shards: 0 }, wren: { lv: 10, stars: 1, shards: 0 } }, team: ['bran', 'wren'],
    shaman: { lv: 16, tal: { bolt: 3, quick: 1 }, s2: null, masks: ['spirit'], mask: 'spirit', staffs: ['oak'], staff: 'oak' }, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
  await p.goto('http://localhost:8124/index.html'); await p.waitForTimeout(6000);
  await p.evaluate(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
  const tag = vp.width;
  await p.tap('#hf-home .me'); await p.waitForTimeout(400);
  if (await p.evaluate(() => window.__hf.UI.screen()) !== 'shaman') { errors++; console.log('tap on player card did not open the shaman page'); }
  const lv0 = await p.evaluate(() => window.__hf.meta.shaman.lv); await p.tap('#hf-shup'); await p.waitForTimeout(200);
  const lv1 = await p.evaluate(() => window.__hf.meta.shaman.lv); console.log('level', lv0, '->', lv1); if (lv1 !== lv0 + 1) errors++;
  await p.tap('.hf-tal[data-id="rdmg"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => window.__hf.meta.shaman.tal.rdmg) !== 1) { errors++; console.log('talent not added'); }
  await p.screenshot({ path: `${OUT}/sh_tal_${tag}.png` });
  await p.tap('#hf-shtabs [data-t="s2"]'); await p.waitForTimeout(200); await p.tap('.hf-s2c[data-id="wolves"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => window.__hf.meta.shaman.s2) !== 'wolves') { errors++; console.log('skill not equipped'); }
  await p.screenshot({ path: `${OUT}/sh_s2_${tag}.png` });
  await p.tap('#hf-shtabs [data-t="look"]'); await p.waitForTimeout(200); await p.tap('.hf-look[data-k="mask"][data-id="ember"]'); await p.waitForTimeout(250); await p.tap('#hf-cfy'); await p.waitForTimeout(250); await p.tap('.hf-look[data-k="staff"][data-id="sun"]'); await p.waitForTimeout(250); await p.tap('#hf-cfy'); await p.waitForTimeout(250);
  const look = await p.evaluate(() => [window.__hf.meta.shaman.mask, window.__hf.meta.shaman.staff, window.__hf.meta.gems]); console.log('look', look); if (look[0] !== 'ember' || look[1] !== 'sun') errors++;
  await p.screenshot({ path: `${OUT}/sh_look_${tag}.png` });
  if (tag === 844) {
    // battle: second skill button, wolves appear, shaman model in the new look
    await p.evaluate(() => { window.__hf.app.startStage(3, 'normal'); }); await p.waitForTimeout(7000);
    if (await p.$('#hf-mbless.on')) { await p.tap('#hf-mbless [data-b]'); await p.waitForTimeout(500); }
    await p.evaluate(() => { window.__hf.app.act('skip'); }); await p.waitForTimeout(6000);
    const btn = await p.evaluate(() => { const e = document.querySelector('#hf-s2'); return e && e.offsetParent ? e.textContent : ''; }); console.log('s2 button:', btn); if (!/Wolves/.test(btn)) errors++;
    await p.tap('#hf-s2'); await p.waitForTimeout(1500);
    const wolves = await p.evaluate(() => window.__hf.S.allies.filter(a => a.kind === 'wolf').length); console.log('wolves', wolves); if (wolves !== 2) errors++;
    const sh = await p.evaluate(() => ({ max: window.__hf.S.sh.max, look: window.__hf.S.look })); console.log('run shaman', JSON.stringify(sh));
    await p.screenshot({ path: `${OUT}/sh_battle.png` });
  }
  await p.context().close();
}
console.log('errors', errors); await b.close();
