// Boots a build with different saves and reports errors / whether loading finished. PORT=8130 node tests/boot.mjs
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const PORT = process.env.PORT || 8124;
const now = Date.now(), day = Math.floor(now / 864e5), iso = new Date().toISOString().slice(0, 10);
const base = { v: 2, seenHow: true, runs: 300, stage: 33, gold: 999999, gems: 3000, souls: 900, medals: 40,
  heroes: { kael: { lv: 50, stars: 6, shards: 30, skin: 'ember', skinAt: { ember: now - 9e7 }, skins: ['ember'] }, ember: { lv: 50, stars: 5, shards: 0 }, seraph: { lv: 50, stars: 5, shards: 0 }, bran: { lv: 30, stars: 4, shards: 3 } }, team: ['kael', 'ember', 'seraph'],
  village: { b: { keep: 9, lumber: 8, quarry: 8, farm: 8, store: 8, market: 6, forge: 5, altar: 4, tavern: 5, warhall: 3, tower: 6, wall: 5, barracks: 5 }, res: { wood: 100, stone: 100, food: 100 }, col: {}, jobs: [], builders: 1 },
  army: { home: { spear: 20, archer: 10, knight: 4 }, q: [] },
  world: { seed: 4242, own: {}, col: {}, lairAt: {}, marches: [], reports: [], lords: { red: true, green: true }, taken: 10, raid: { next: now + 9e9, cur: null, strikes: {}, won: 0, lost: 0 }, events: [], evNext: now - 1000, evN: 0 },
  weekly: { week: 0, best: 52000, claimed: 3, tries: 2, day: iso, extra: 0 },
  flash: { next: now + 9e9 }, login: { day: 1, last: iso }, settings: { sound: false, music: false, gfx: 'low' } };
const variants = {
  fresh: null,
  late: base,
  v120daily: { ...base, daily: { day, quests: [{ id: 'win', base: 0, done: false }, { id: 'kills', base: 0, done: false }], bonus: false, tries: null, extra: 0, best: 2 } },
  v120dailyNoQuests: { ...base, daily: { day, tries: 1, extra: 0, best: 0 } },
  jobDoneOffline: { ...base, village: { ...base.village, jobs: [{ id: 'market', to: 7, until: now - 60000, total: 900 }] } },
  weeklyThisWeek: { ...base, weekly: { week: Math.floor((now / 864e5 + 3) / 7), best: 52000, claimed: 3, tries: 2, day: iso, extra: 0 } },
};
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, save] of Object.entries(variants)) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.addInitScript((s) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); if (s) localStorage.setItem('hollowfire.meta.v1', JSON.stringify(s)); }, save);
  await p.goto(`http://localhost:${PORT}/index.html`);
  const ok = await p.waitForFunction(() => { const l = document.getElementById('hf-load'); return window.__hf && window.__hf.meta && (!l || l.style.display === 'none' || l.classList.contains('off') || getComputedStyle(l).opacity === '0'); }, null, { timeout: 40000 }).then(() => true).catch(() => false);
  console.log(name, ok ? 'BOOTED' : 'STUCK', errs.slice(0, 4).join(' || '));
  await p.close();
}
await b.close();
