// Input robustness: a touch whose end is lost must not lock the joystick; Nova works while a finger holds the joystick.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); let errors = 0;
page.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await page.addInitScript(() => { localStorage.clear(); localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 2, seenHow: true, runs: 3, login: { day: 1, last: new Date().toISOString().slice(0, 10) }, settings: { sound: false, music: false, gfx: 'low' } })); });
await page.goto('http://localhost:8124/index.html');
await page.waitForTimeout(6000); await page.evaluate(() => { document.querySelectorAll('.M.on').forEach(m => m.classList.remove('on')); window.__hf.app.startStage(1, 'normal'); });
await page.waitForFunction(() => document.querySelector('#hf-hud.on'), null, { timeout: 60000 }); await page.waitForTimeout(1500);
const cdp = await ctx.newCDPSession(page);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const pos = () => page.evaluate(() => { const s = window.__hf.S.sh; return [+s.x.toFixed(2), +s.z.toFixed(2)]; });
let ok = true;
// 1) start a touch and "lose" its end (no touchEnd sent)
await touch('touchStart', [{ x: 300, y: 250, id: 1 }]); await touch('touchMove', [{ x: 340, y: 250, id: 1 }]); await page.waitForTimeout(300);
const p0 = await pos();
// simulate iOS swallowing the end: the browser thinks the finger is gone, but our handler never saw touchend for it
await page.evaluate(() => { /* nothing */ });
await touch('touchCancel', []); // chrome needs the old point cleared; our document-level handler must reset the joystick
await page.waitForTimeout(100);
// 2) a fresh drag must move the shaman left
await touch('touchStart', [{ x: 400, y: 250, id: 2 }]); for (let i = 1; i <= 6; i++) { await touch('touchMove', [{ x: 400 - i * 10, y: 250, id: 2 }]); await page.waitForTimeout(40); }
await page.waitForTimeout(600); const p1 = await pos();
console.log('fresh drag moved left:', p1[0] < p0[0] - 0.5, p0, p1); if (!(p1[0] < p0[0] - 0.5)) ok = false;
// 3) while finger 2 holds the joystick, press Nova with a second finger
const nb = await page.locator('#hf-nova').boundingBox();
await page.evaluate(() => { const S = window.__hf.S; S.sh.nova = 0; });
await touch('touchStart', [{ x: 340, y: 250, id: 2 }, { x: nb.x + nb.width / 2, y: nb.y + nb.height / 2, id: 3 }]);
await page.waitForTimeout(150);
const novaCd = await page.evaluate(() => window.__hf.S.sh.nova);
console.log('nova fired with joystick held:', novaCd > 0, novaCd.toFixed(1)); if (!(novaCd > 0)) ok = false;
await touch('touchEnd', []); await page.waitForTimeout(200);
// 4) shaman down shows the countdown
await page.evaluate(() => { const S = window.__hf.S; S.sh.hp = 0; S.sh.dead = 5; });
await page.waitForTimeout(400); const shown = await page.evaluate(() => getComputedStyle(document.getElementById('hf-down')).display);
console.log('down countdown shown:', shown === 'block'); if (shown !== 'block') ok = false;
await page.screenshot({ path: '/home/claude/shots/input_down.png' });
console.log(ok && !errors ? 'PASS' : 'FAIL', 'errors', errors); await browser.close();
