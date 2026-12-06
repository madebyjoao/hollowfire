// World map (v0.5): open at Keep 2, map + node panel, march + speed-up + report, plot income, lord siege start/end. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = process.env.OUT || '/home/claude/shots', SZ = { L: [844, 390, [0, 21, 47, 47]], S: [667, 375, [0, 0, 0, 0]] }[process.env.SIZE || 'L'], tag = process.env.SIZE || 'L';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: SZ[0], height: SZ[1] }, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); }); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) { errors++; console.log('CON', m.text()); } });
await p.addInitScript((s) => { if (sessionStorage.getItem('k')) return; sessionStorage.setItem('k', 1); localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 20, stage: 12, gold: 20000, gems: 3000,
  heroes: { bran: { lv: 20, stars: 2, shards: 0 }, wren: { lv: 20, stars: 2, shards: 0 }, kael: { lv: 15, stars: 2, shards: 0 } }, team: ['bran', 'wren', 'kael'],
  village: { b: { keep: 5, lumber: 6, quarry: 5, farm: 5, store: 6, market: 4, forge: 3, altar: 2, tavern: 3, warhall: 1 }, res: { wood: 3000, stone: 3000, food: 3000 }, jobs: [], builders: 1, col: {}, frac: {} },
  world: { seed: 4242, own: {}, col: {}, lairAt: {}, marches: [], reports: [], lords: {}, taken: 0 },
  login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } }));
  const st = document.createElement('style'); st.textContent = `:root{--st:${s[0]}px!important;--sb:${s[1]}px!important;--sl:${s[2]}px!important;--sr:${s[3]}px!important}`; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st)); }, SZ[2]);
await p.goto('http://localhost:8124/index.html'); await p.waitForTimeout(7000);
const js = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${OUT}/wld_${tag}_${n}.png` });
await js(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on'))); await p.waitForTimeout(500); await shot('00home');
await p.click('#hf-worldb'); await p.waitForTimeout(6000); await shot('01map');
// best target in reach
const id = await js(() => { const { M, meta } = window.__hf; const c = M.worldNodes(meta).map(n => ({ n, c: M.wCan(meta, n.id) })).filter(x => x.c.ok && !x.c.siege).sort((a, b) => b.c.chance - a.c.chance); return c[0].n.id; });
await js((id) => window.__hf.UI.openNode(id), id); await p.waitForTimeout(400); await shot('02node');
await p.click('#hf-wgo'); await p.waitForTimeout(600); await shot('03march');
await js(() => { Math.random = () => 0.001; }); await p.click('#hf-wside [data-wsp]'); await p.waitForTimeout(2200); await shot('04report');
const own = await js((id) => window.__hf.meta.world.own[id] || window.__hf.meta.world.lairAt[id] ? 'taken' : 'not taken', id); console.log('node', id, own); if (own !== 'taken') { errors++; }
await js(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
// red lord: take his forts, then siege
await js(() => { const { M, meta } = window.__hf; for (const n of M.worldNodes(meta)) if (n.t === 'fort' && n.lord === 'red') meta.world.own[n.id] = 'you'; window.__hf.UI.show('world'); });
await p.waitForTimeout(500); const cap = await js(() => { const { M, meta } = window.__hf; return M.worldNodes(meta).find(n => n.t === 'capital' && n.lord === 'red').id; });
await js((cap) => window.__hf.app.worldFocus(cap), cap); await p.waitForTimeout(2500); await shot('05reds');
await js((cap) => window.__hf.UI.openNode(cap), cap); await p.waitForTimeout(400); await shot('06siege');
await p.click('#hf-wgo'); await p.waitForFunction(() => document.querySelector('#hf-hud.on'), null, { timeout: 90000 }); await p.waitForTimeout(1500);
await js(() => { const { S, Sim } = window.__hf; if (S.choice) Sim.choose(S, S.choice[0]); document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.app.pause(false); S.night = S.nights; Sim.skipDay(S); });
await p.waitForTimeout(2500); await js(() => document.getElementById('hf-ban').classList.remove('on')); await shot('07lordnight');
await js(() => { const { S } = window.__hf; S.won = true; S.over = true; S.ev.push({ t: 'win' }); }); await p.waitForTimeout(3000); await shot('08siegewon');
const lords = await js(() => JSON.stringify(window.__hf.meta.world.lords)); console.log('lords', lords); if (!/red/.test(lords)) errors++;
await js(() => { document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.app.toHome(); window.__hf.UI.show('world'); }); await p.waitForTimeout(4000);
await js(() => { const c = window.__hf.R.cams.world; c.x = 0; c.z = 3; }); await p.waitForTimeout(1500);
const tp = await js(() => { const o = window.__hf.R.worldObj('home'); return window.__hf.R.toScreen(o.x, 0.5, o.z); }); await p.touchscreen.tap(tp.x, tp.y); await p.waitForTimeout(1500);
const scr = await js(() => window.__hf.UI.screen()); console.log('tap village on map ->', scr); if (scr !== 'village') errors++;
console.log('errors', errors); await b.close();
