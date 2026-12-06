// Contact sheet: node tools/gallery/gal.mjs out.png cols "m/a.glb,m/b.glb" [anim glbs] [clip] [yaw]
// Paths are inside /home/claude/galserve (a folder of copied models), served on :8125 by tools/gallery/serve.sh.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const [out, cols, list, anim, clip, yaw] = process.argv.slice(2);
const files = list.split(',').map(f => '/' + f);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 200 * +cols, height: 220 * Math.ceil(files.length / +cols) } });
p.on('console', m => { if (/ERR/.test(m.text())) console.log(m.text()); });
let q = `?c=${cols}&f=${encodeURIComponent(JSON.stringify(files))}`;
if (anim) q += `&a=${anim.split(',').map(a => '/' + a).join(',')}`; if (clip) q += `&clip=${clip}`; if (yaw) q += `&yaw=${yaw}`;
await p.goto('http://localhost:8125/index.html' + q); await p.waitForFunction(() => document.title === 'done', null, { timeout: 280000 });
await p.screenshot({ path: out, fullPage: true }); await b.close(); console.log('ok', out);
