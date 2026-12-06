// v0.3 screens: blessing cards, elites + goblin + damage numbers, building range and stats, modes panel, achievements, star chest, mode end. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const OUT = process.env.OUT || '/home/claude/shots', SZ = { L: [844, 390, [0, 21, 47, 47]], S: [667, 375, [0, 0, 0, 0]] }[process.env.SIZE || 'L'];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: SZ[0], height: SZ[1] }, isMobile: true, hasTouch: true })).newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); }); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) { errors++; console.log('CON', m.text()); } });
await p.addInitScript((s) => { if (sessionStorage.getItem('k')) return; sessionStorage.setItem('k', 1); localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 5, stage: 14, gold: 30000, gems: 2000,
  heroes: { bran: { lv: 14, stars: 2, shards: 0 }, wren: { lv: 14, stars: 2, shards: 0 }, kael: { lv: 10, stars: 1, shards: 0 }, mira: { lv: 5, stars: 1, shards: 0 } }, team: ['kael', 'wren'],
  stars: { 1: { normal: 3, easy: 3 }, 2: { normal: 3 }, 3: { normal: 2 }, 4: { normal: 3 }, 5: { normal: 2 } }, stats: { kills: 2400, bosses: 4, elites: 12, goblins: 1, summons: 6 }, records: { endless: 7, rush: 2 },
  login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } }));
  const st = document.createElement('style'); st.textContent = `:root{--st:${s[0]}px!important;--sb:${s[1]}px!important;--sl:${s[2]}px!important;--sr:${s[3]}px!important}`; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st)); }, SZ[2]);
await p.goto('http://localhost:8124/index.html'); await p.waitForTimeout(6500);
const js = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${OUT}/v03_${process.env.SIZE || 'L'}_${n}.png` });
await js(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
await p.click('#hf-battle'); await p.waitForTimeout(500); await shot('01map');
const hidden = await js(() => [...document.querySelectorAll('#hf-mapv .node')].filter(n => n.getBoundingClientRect().width === 0).map(n => n.dataset.n)); if (hidden.length) { errors++; console.log('HIDDEN NODES', hidden); }
await p.click('#hf-schest'); await p.waitForTimeout(600); await shot('02starchest'); await js(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
await js(() => window.__hf.UI.show('map')); await p.click('[data-mm="endless"]'); await p.waitForTimeout(400); await shot('03endless');
await p.click('[data-mm="rush"]'); await p.waitForTimeout(400); await shot('04rush');
await js(() => window.__hf.UI.show('quests')); await p.click('[data-qt="ach"]'); await p.waitForTimeout(400); await shot('05ach');
await js(() => window.__hf.app.startStage(12, 'normal')); await p.waitForFunction(() => document.querySelector('#hf-hud.on'), null, { timeout: 90000 }); await p.waitForTimeout(1800); await shot('06bless');
await p.click('#hf-mbless [data-b]'); await p.waitForTimeout(400);
await js(() => { const { S, Sim } = window.__hf; S.wood = 400; S.souls = 200; for (const [i, t] of [[6, 'tower'], [11, 'tower'], [1, 'totem'], [8, 'torch'], [0, 'hut']]) Sim.build(S, i, t); Sim.upgrade(S, 6); });
await p.waitForTimeout(300);
await js(() => { const { S, Sim } = window.__hf; Sim.skipDay(S); Sim.update(S, 0.05); S.spawnQ = S.spawnQ.filter(q => q.type === 'goblin'); S.plen = 999; S.sh.x = 0; S.sh.z = -1.5;
  for (const [t, x, z, el] of [['husk', -2.5, -6.5, 1], ['rogue', -1, -7], ['wolf', 3, -6.5, 1], ['husk', 1, -7.5], ['caster', -4, -5.5]]) { const e = Sim.debugSpawn(S, t, x, z, el); }
  Sim.debugSpawn(S, 'goblin', 7, -8); });
await p.waitForTimeout(2600); await shot('07elites');
const pt = await js(() => window.__hf.R.toScreen(...(() => { const P = [[3.8 * Math.cos(Math.PI / 6 + 0), 3.8 * Math.sin(Math.PI / 6)]]; return [0, 0, 0]; })())); 
await js(() => { const { S, R, UI } = window.__hf; const i = S.plots.findIndex(p => p.b && p.b.type === 'tower'); R.select(i); UI.openSheet(S, i); });
await p.waitForTimeout(700); await shot('08tower');
await js(() => { const { S } = window.__hf; S.fuel = 0; }); await p.waitForTimeout(3000); await shot('09end');
await js(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on'))); await js(() => window.__hf.app.toHome());
await js(() => window.__hf.app.startMode('endless')); await p.waitForFunction(() => document.querySelector('#hf-hud.on'), null, { timeout: 90000 }); await p.waitForTimeout(1200);
await js(() => { const { S, Sim } = window.__hf; if (S.choice) Sim.choose(S, S.choice[0]); document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.app.pause(false); S.night = 6; S.fuel = 0; });
await p.waitForTimeout(3000); await shot('10endmode');
console.log('errors', errors); await b.close();
