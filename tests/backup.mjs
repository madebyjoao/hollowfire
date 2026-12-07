// Save backup code: export from Settings, start fresh, paste it back, progress returns. Serve dist on :8124.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); let errors = 0;
p.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await p.goto('http://localhost:8124/index.html');
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 42, stage: 17, gold: 12345, gems: 777, souls: 99, heroes: { bran: { lv: 22, stars: 2, shards: 0 }, wren: { lv: 20, stars: 1, shards: 0 } }, team: ['bran', 'wren'],
  shaman: { lv: 12, tal: { bolt: 2 }, s2: 'wall', masks: ['spirit', 'frost'], mask: 'frost', staffs: ['oak'], staff: 'oak' }, settings: { sound: false, music: false, gfx: 'low' } })); });
await p.reload(); await p.waitForTimeout(6000);
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
await p.tap('#hf-set'); await p.waitForTimeout(300); await p.tap('#hf-bkx'); await p.waitForTimeout(500);
const code = await p.$eval('#hf-bkt', t => t.value); console.log('code length', code.length, code.slice(0, 12)); if (!/^HF[ZP]1\./.test(code)) errors++;
await p.screenshot({ path: '/home/claude/shots/backup.png' });
// wipe and start fresh
await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(6000);
const fresh = await p.evaluate(() => window.__hf.meta.stage); console.log('fresh stage', fresh);
await p.waitForSelector('#hf-mlogin.on', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(300); for (let i = 0; i < 4; i++) { const x = await p.$('.M.on .xb'); if (!x) break; await x.tap().catch(() => {}); await p.waitForTimeout(400); }
await p.evaluate(() => document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')));
await p.tap('#hf-set'); await p.waitForTimeout(300); await p.tap('#hf-bki'); await p.waitForTimeout(300);
await p.fill('#hf-bkt', 'nonsense'); await p.tap('#hf-bkr'); await p.waitForTimeout(400);
if (await p.evaluate(() => window.__hf.meta.stage) !== fresh) errors++;
console.log('direct import', await p.evaluate(async (c) => { const m = await window.__hf.M.importCode(c); return m ? m.stage : 'null'; }, code));
console.log('toast', await p.evaluate(() => document.querySelector('#hf-toast') && document.querySelector('#hf-toast').textContent));
await p.fill('#hf-bkt', code); await p.tap('#hf-bkr'); await p.waitForTimeout(300); console.log('toast after', await p.evaluate(() => document.querySelector('#hf-toast').textContent)); await p.waitForTimeout(4000); await p.waitForFunction(() => window.__hf && window.__hf.meta, null, { timeout: 30000 }); await p.waitForTimeout(500);
const m = await p.evaluate(() => ({ stage: window.__hf.meta.stage, gold: window.__hf.meta.gold, gems: window.__hf.meta.gems, lv: window.__hf.meta.shaman.lv, mask: window.__hf.meta.shaman.mask, bran: window.__hf.meta.heroes.bran.lv }));
console.log('restored', JSON.stringify(m)); if (m.stage !== 17 || m.gold !== 12345 || m.lv !== 12 || m.mask !== 'frost' || m.bran !== 22) errors++;
console.log('errors', errors); await b.close();
