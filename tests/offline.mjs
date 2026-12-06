// Load, let the service worker cache everything, go offline, reload, start a run with models. Serve dist/ on :8124 (localhost allows SW).
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); let errors = 0;
page.on('pageerror', e => { errors++; console.log('PAGEERROR', e.message); });
await page.addInitScript(() => { if (!localStorage.getItem('hollowfire.meta.v1')) localStorage.setItem('hollowfire.meta.v1', JSON.stringify({ v: 1, seenHow: true, runs: 3, settings: { sound: false, music: false } })); });
await page.goto('http://localhost:8124/index.html');
await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 30000 }).catch(() => console.log('no controller yet'));
await page.waitForTimeout(3000);
await ctx.setOffline(true);
await page.reload(); await page.waitForTimeout(3000);
const ok = await page.evaluate(() => !!document.querySelector('#hf-home.on'));
await page.click('#hf-h-play'); await page.click('#hf-p-go'); await page.waitForTimeout(2500);
const models = await page.evaluate(() => window.__hf.R && document.querySelector('#hf-hud.on') !== null);
await page.screenshot({ path: '/home/claude/shots/offline.png' });
console.log('offline home', ok, 'run', models, 'errors', errors); await browser.close();
