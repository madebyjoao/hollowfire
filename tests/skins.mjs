// Hero skins: picker, buy, wear, card filter, skin in battle. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 9, stage: 31, gold: 99999, gems: 2000,
    heroes: { kael: { lv: 37, stars: 3, shards: 0 }, wren: { lv: 30, stars: 3, shards: 0, skins: ['shadow', 'ember', 'frost'], skin: 'frost' } }, team: ['kael', 'wren'],
    village: { b: { keep: 4, tavern: 3, forge: 3, altar: 2, store: 3, market: 3 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 });
await p.waitForSelector('#hf-mlogin.on', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(400);
await p.evaluate(() => { document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')); window.__hf.UI.show('heroes'); document.querySelector('#hf-hgrid .card[data-id="kael"]').click(); }); await p.waitForTimeout(500);
await p.tap('#hf-skins'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/skins_pick.png` });
const p0 = await p.evaluate(() => window.__hf.M.power(window.__hf.meta, 'kael')), g0 = await p.evaluate(() => window.__hf.meta.gems);
await p.tap('#hf-mpick [data-sk="royal"]'); await p.waitForTimeout(300);
const g1 = await p.evaluate(() => window.__hf.meta.gems); console.log('tap a skin: gems', g0, '->', g1, '(must not change)'); if (g1 !== g0) errors++;
await p.screenshot({ path: `${OUT}/skins_preview.png` });
await p.tap('#hf-skbuy'); await p.waitForTimeout(300); if (!(await p.$('#hf-mconfirm.on'))) { errors++; console.log('no confirm'); }
await p.waitForTimeout(400); console.log('confirm text', await p.evaluate(() => { const e = document.querySelector('#hf-mconfirm .hf-cfm .sub'); const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), e.scrollWidth, getComputedStyle(e).whiteSpace, e.closest('.P') && getComputedStyle(e.closest('.P')).transform]; }));
await p.screenshot({ path: `${OUT}/skins_confirm.png` });
await p.tap('#hf-cfn'); await p.waitForTimeout(200); if (await p.evaluate(() => window.__hf.meta.gems) !== g0) errors++;
await p.tap('#hf-skbuy'); await p.waitForTimeout(300); await p.tap('#hf-cfy'); await p.waitForTimeout(400);
const st = await p.evaluate(() => [window.__hf.meta.heroes.kael.skin, window.__hf.meta.gems, window.__hf.M.power(window.__hf.meta, 'kael')]); console.log('bought', st, 'power before', p0); if (st[0] !== 'royal' || st[2] <= p0) errors++;
await p.tap('#hf-skret'); await p.waitForTimeout(300); await p.tap('#hf-cfy'); await p.waitForTimeout(300);
const back = await p.evaluate(() => [window.__hf.meta.heroes.kael.skin, window.__hf.meta.gems]); console.log('returned', back); if (back[1] !== g0) errors++;
await p.tap('#hf-skbuy'); await p.waitForTimeout(300); await p.tap('#hf-cfy'); await p.waitForTimeout(300);
// skins bought before the update can be returned for 24 h
const ret = await p.evaluate(() => ['shadow', 'ember', 'frost'].map(k => window.__hf.M.skinReturnable(window.__hf.meta, 'wren', k) > 0)); console.log('old skins returnable', ret); if (ret.includes(false)) errors++;
await p.evaluate(() => { const M = window.__hf.M, m = window.__hf.meta; M.returnSkin(m, 'wren', 'shadow'); M.returnSkin(m, 'wren', 'ember'); });
console.log('after returning 2 old skins', await p.evaluate(() => [window.__hf.meta.gems, JSON.stringify(window.__hf.meta.heroes.wren.skins)]));
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on'))); await p.waitForTimeout(300);
await p.screenshot({ path: `${OUT}/skins_hero.png` });
await p.evaluate(() => window.__hf.app.startStage(31, 'normal')); await p.waitForTimeout(7000);
if (await p.$('#hf-mbless.on')) { await p.tap('#hf-mbless [data-b]'); await p.waitForTimeout(400); }
const sk = await p.evaluate(() => window.__hf.S.heroes.map(h => h.id + ':' + h.skin).join(' ')); console.log('battle', sk); if (!/kael:royal/.test(sk)) errors++;
await p.evaluate(() => window.__hf.app.act('skip')); await p.waitForTimeout(6000); await p.screenshot({ path: `${OUT}/skins_battle_ch4.png` });
console.log('errors', errors); await b.close();
