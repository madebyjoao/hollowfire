// v0.13: Spire, Expeditions, Arena, Season event. Serve dist on :8124. SIZE=S|L|X
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = '/home/claude/shots', SIZE = process.env.SIZE || 'S';
const vp = { S: { width: 844, height: 390 }, L: { width: 956, height: 440 }, X: { width: 740, height: 360 } }[SIZE];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: vp, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message, (e.stack || '').slice(0, 300)); });
await p.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
  localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 99, stage: 16, gold: 999999, gems: 900, souls: 50,
    heroes: { bran: { lv: 30, stars: 4, shards: 0 }, wren: { lv: 30, stars: 4, shards: 0 }, mira: { lv: 30, stars: 4, shards: 0 }, garrick: { lv: 25, stars: 3, shards: 0 }, sable: { lv: 25, stars: 3, shards: 0 }, tusk: { lv: 22, stars: 3, shards: 0 }, corvin: { lv: 20, stars: 2, shards: 0 } }, team: ['bran', 'wren', 'mira'],
    village: { b: { keep: 6, tavern: 3, forge: 3, altar: 2, store: 3, market: 3, warhall: 3 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
    stats: { wins: 40, kills: 900 }, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, flash: { next: Date.now() + 9e9 }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.goto('http://localhost:8124/index.html'); await p.waitForFunction(() => window.__hf && window.__hf.meta && window.__hfBooted, null, { timeout: 40000 });
await p.waitForTimeout(1200);
const clear = () => p.evaluate(() => document.querySelectorAll('.M.on').forEach(x => x.classList.remove('on')));
await clear(); await p.screenshot({ path: `${OUT}/v13_home_${SIZE}.png` });
const tabs = async (k) => { await clear(); await p.evaluate(() => window.__hf.UI.show('map')); await p.waitForTimeout(300); await p.evaluate((k) => document.querySelector(`#hf-mtabs [data-mm="${k}"]`).click(), k); await p.waitForTimeout(400); };
// spire
await tabs('tower'); await p.screenshot({ path: `${OUT}/v13_tower_${SIZE}.png` });
const tabsFit = await p.evaluate(() => { const t = document.querySelector('#hf-mtabs'); return [t.scrollWidth, t.clientWidth]; }); console.log('tabs scroll/client', tabsFit);
await p.tap('#hf-twgo'); await p.waitForTimeout(7000);
const st = await p.evaluate(() => [window.__hf.S.mode, window.__hf.S.stage, window.__hf.S.nights]); console.log('tower run', st); if (st[0] !== 'tower') errors++;
if (await p.$('#hf-mbless.on')) { await p.tap('#hf-mbless [data-b]'); await p.waitForTimeout(300); }
await p.evaluate(() => window.__hf.setSpeed(4)); await p.waitForTimeout(4000); await p.screenshot({ path: `${OUT}/v13_tower_run_${SIZE}.png` });
await p.evaluate(() => { const S = window.__hf.S; S.night = S.nights; S.won = true; S.over = true; S.ev.push({ t: 'win' }); });
await p.waitForFunction(() => window.__lastResult && window.__lastResult.mode === 'tower', null, { timeout: 20000 }).catch(() => console.log('tower run not finished'));
await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/v13_tower_end_${SIZE}.png` });
console.log('tower result', await p.evaluate(() => JSON.stringify([window.__lastResult, window.__hf.meta.tower, window.__hf.meta.season && window.__hf.meta.season.earned])));
await p.evaluate(() => window.__hf.app.toHome()); await p.waitForTimeout(800);
// expeditions
await clear(); await p.evaluate(() => window.__hf.UI.show('heroes')); await p.waitForTimeout(400); await p.tap('#hf-expb'); await p.waitForTimeout(400);
await p.screenshot({ path: `${OUT}/v13_exp_${SIZE}.png` });
await p.evaluate(() => document.querySelector('#hf-mexp [data-exs]').click()); await p.waitForTimeout(300);
const need = await p.evaluate(() => document.querySelector('#hf-mexpp .sub').textContent.match(/Pick (\d)/)[1]); for (let i = 0; i < +need; i++) await p.evaluate((i) => document.querySelectorAll('#hf-mexpp .card')[i].click(), i);
await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/v13_expp_${SIZE}.png` }); await p.tap('#hf-exgo'); await p.waitForTimeout(400);
await p.tap('#hf-mexp [data-exf]'); await p.waitForTimeout(300); if (await p.$('#hf-mconfirm.on')) await p.tap('#hf-cfy'); await p.waitForTimeout(400);
await p.screenshot({ path: `${OUT}/v13_exp2_${SIZE}.png` });
await p.tap('#hf-mexp [data-exc]'); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/v13_exprw_${SIZE}.png` });
console.log('exped', await p.evaluate(() => JSON.stringify([window.__hf.meta.exped.active.length, window.__hf.meta.exped.taken, window.__hf.meta.stats.exped])));
// arena
await tabs('arena'); await p.screenshot({ path: `${OUT}/v13_arena_${SIZE}.png` });
await p.evaluate(() => document.querySelector('[data-arf="1"]').click()); await p.waitForTimeout(3000); await p.screenshot({ path: `${OUT}/v13_arb_${SIZE}.png` });
await p.tap('#hf-arsk'); await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/v13_arend_${SIZE}.png` });
console.log('arena', await p.evaluate(() => JSON.stringify([window.__hf.meta.arena.r, window.__hf.meta.arena.w, window.__hf.meta.arena.l, window.__hf.meta.arena.used])));
// event
await clear(); await p.evaluate(() => { window.__hf.meta.season.earned += 300; window.__hf.meta.season.tokens += 300; window.__hf.UI.show('home'); }); await p.waitForTimeout(300);
await p.tap('#hf-seb'); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/v13_event_${SIZE}.png` });
await p.tap('#hf-sall'); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/v13_eventrw_${SIZE}.png` }); await clear();
await p.evaluate(() => document.querySelector('[data-sb="gold"]').click()); await p.waitForTimeout(400);
console.log('season', await p.evaluate(() => JSON.stringify([window.__hf.meta.season.earned, window.__hf.meta.season.tokens, window.__hf.meta.season.got.length, window.__hf.meta.season.shop])));
console.log('errors', errors); await b.close();
