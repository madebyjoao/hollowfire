// Hollowfire — main loop, input, saves, updates.
import { VERSION, PLOTS, ENEMIES, stageInfo, recPower, BLESSINGS, CHAPTERS, VB, VB_ORDER, VB_PLOT, LORDS, nodeStage } from './data.js';
import * as Sim from './sim.js';
import * as R from './render.js';
import * as UI from './ui.js';
import * as M from './meta.js';
import { sfx, unlock, setSound, setMusic, mood } from './audio.js';
import { makeBot } from './bot.js';
import { loadCore } from './models.js';

const meta = M.load();
let S = null, mode = 'home', speed = 1, paused = false, bot = null, acc = 0;
const canvas = document.getElementById('hf-c');
R.init(canvas, meta.settings.gfx);
// a quiet camp behind the menus
const demo = Sim.newRun({ stage: Math.min(meta.stage, 30), diff: 'normal', heroes: M.teamOpts(meta), seed: 7 });
// the home camp shows your village: each building on its plot, scaffolding while it is being raised
function syncVillage() {
  M.vTick(meta).forEach(id => { UI.toast(`${VB[id].name} reached level ${meta.village.b[id]}!`, 2600); sfx.ssr(); saveMeta(); });
  demo.plots.forEach(p => { p.b = null; });
  for (const id of VB_ORDER) { const lv = meta.village.b[id]; if (lv) demo.plots[VB_PLOT[id]].b = { type: id, lv, hp: 1, max: 1, spent: 0, up: !!M.vJob(meta, id) }; }
}
syncVillage();
demo.phase = 'day'; demo.pt = 10; demo.plen = 1e9; demo.fuel = 85;
R.setState(demo, 'home');

const hasRunSave = () => { try { return !!localStorage.getItem(M.RUN_KEY); } catch (e) { return false; } };
const saveMeta = () => M.save(meta);
function applySettings() { setSound(meta.settings.sound); setMusic(meta.settings.music); R.setQuality(meta.settings.gfx); }

// ---------------------------------------------------------------- app actions used by the UI
const app = {
  meta, sfx, saveMeta, applySettings, hasRunSave, syncVillage,
  startStage(n, diff) { meta.diff = diff; saveMeta(); S = Sim.newRun({ stage: n, diff, heroes: M.teamOpts(meta), ups: meta.ups }); UI.toast('Lighting the fire…', 3000); R.prepare(S).then(() => beginRun()); },
  startMode(mode) { const ch = Math.min(CHAPTERS.length, stageInfo(Math.min(30, meta.stage)).c); S = Sim.newRun({ mode, heroes: M.teamOpts(meta), ups: meta.ups, theme: CHAPTERS[Math.floor(Math.random() * ch)].theme }); UI.toast('Lighting the fire…', 3000); R.prepare(S).then(() => beginRun()); },
  runBless() { return S ? Object.entries(S.bless || {}).filter(([, n]) => n > 0) : []; },
  runMode() { return S ? S.mode : 'stage'; },
  startSiege(id) { const n = M.wNode(meta, id), L = LORDS.find(x => x.id === n.lord); S = Sim.newRun({ mode: 'siege', siege: { id, lv: n.lv, stage: nodeStage(n), lord: L.id, name: L.name, tint: L.tint }, heroes: M.teamOpts(meta), ups: meta.ups, theme: CHAPTERS[Math.min(2, Math.floor((n.lv - 1) / 4))].theme }); UI.toast('Marching to the castle…', 3000); R.prepare(S).then(() => beginRun()); },
  choose(id) { if (S && Sim.choose(S, id)) { sfx.buy(); paused = false; saveRun(); } },
  continueRun() { try { S = Sim.deserialize(localStorage.getItem(M.RUN_KEY)); } catch (e) { S = null; } if (!S) { try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ } UI.show('home'); return; } R.prepare(S).then(() => beginRun(true)); },
  pause(v) { paused = v; },
  giveUp() { if (!S) return; S.lost = true; S.over = true; finishRun(); },
  cycleSpeed() { speed = speed >= 3 ? 1 : speed + 1; },
  toHome() { if (app._pendingReload) { location.reload(); return; } mode = 'home'; S = null; syncVillage(); R.setState(demo, 'home'); mood(false); UI.show('home'); },
  onSheetClose() { R.select(-1); },
  act(what, a, b) {
    if (!S || S.over) return;
    if (what === 'nova') { if (Sim.nova(S)) sfx.nova(); else sfx.deny(); }
    else if (what === 'feed') { if (Sim.feed(S)) sfx.feed(); else { sfx.deny(); if (S.wood < 10) UI.toast('Not enough wood'); } }
    else if (what === 'skip') { if (Sim.skipDay(S)) sfx.tap(); }
    else if (what === 'follow') { const h = S.heroes[a]; if (h) { Sim.setFollow(S, a, !h.follow); sfx.tap(); UI.toast(`${h.id[0].toUpperCase() + h.id.slice(1)} will ${h.follow ? 'follow you' : 'guard the fire'}`); } }
    else if (what === 'build') { if (Sim.build(S, a, b)) { sfx.build(); UI.closeSheet(); } else { sfx.deny(); UI.toast('Not enough wood or souls'); } }
    else if (what === 'upgrade') { if (Sim.upgrade(S, a)) { sfx.build(); UI.sheetRefresh(S); } else { sfx.deny(); UI.toast('Not enough wood or souls'); } }
    else if (what === 'demolish') { if (Sim.demolish(S, a)) { sfx.ruin(); UI.closeSheet(); } }
  },
};
UI.init(app);
applySettings();

function beginRun(resumed) {
  mode = 'run'; paused = false; acc = 0; speed = 1; bot = window.__auto ? makeBot({ skill: 0.8 }) : null;
  R.setState(S, 'run'); UI.show('hud'); UI.hudStart(S);
  mood(S.phase === 'night');
  const I = stageInfo(S.stage);
  const title = S.mode === 'siege' ? `Siege of ${S.siege.name}` : S.mode === 'endless' ? 'Endless Nights' : S.mode === 'rush' ? 'Boss Rush' : `Stage ${I.name}`, sub = S.mode === 'siege' ? `Hold ${S.nights} nights, then face the lord` : S.mode === 'endless' ? `Survive as long as you can · best ${meta.records.endless || 0}` : S.mode === 'rush' ? `${S.nights} boss fights · best ${meta.records.rush || 0}` : `${I.chapter.name} · survive ${S.nights} nights`;
  UI.banner(resumed ? `Day ${S.night}` : title, resumed ? 'Your camp waits' : sub);
  if (S.choice) showChoice();
  if (!meta.seenHow) { meta.seenHow = true; saveMeta(); paused = true; UI.showHow(); app.onHowClose = () => { paused = false; }; }
}
function showChoice() { if (!S || !S.choice) return; if (bot) { Sim.choose(S, S.choice[0]); return; } paused = true; UI.closeSheet(); UI.blessings(S); }
function finishRun() {
  UI.closeSheet();
  const nights = S.won ? S.nights : S.night - 1, stars = Sim.starsOf(S), run = { loot: S.loot, goldK: S.goldK, elites: S.elites, goblins: S.goblins, bossKills: S.bossKills };
  if (S.mode === 'siege') {
    const res = M.finishSiege(meta, S.siege.id, S.won, S.kills, run);
    saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
    S.won ? sfx.win() : sfx.lose(); UI.endSiege(S, res); window.__lastResult = { mode: 'siege', won: S.won, rw: res.rw }; return;
  }
  if (S.mode !== 'stage') {
    const res = M.finishMode(meta, S.mode, nights, S.kills, Math.random, run);
    saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
    res.record ? sfx.win() : sfx.lose(); UI.endMode(S, { ...res, nights });
    window.__lastResult = { mode: S.mode, nights, rw: res.rw, record: res.record }; return;
  }
  const res = M.finishStage(meta, S.stage, S.diff, S.won, nights, S.nights, stars, S.kills, Math.random, run);
  saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
  S.won ? sfx.win() : sfx.lose();
  UI.endScreen(S, { ...res, stars, nights, power: M.teamPower(meta), rec: recPower(S.stage) });
  window.__lastResult = { won: S.won, nights, stars, rw: res.rw };
}

// ---------------------------------------------------------------- sim events -> sounds, banners, saves
function handle(evs) {
  for (const e of evs) {
    switch (e.t) {
      case 'night': sfx.night(); mood(true); UI.banner(e.mode === 'rush' ? `Boss ${e.n}/${e.of}` : `Night ${e.n}`, e.boss ? `${e.boss.map(b => b === 'warlord' && S && S.siege ? S.siege.name : ENEMIES[b].name).join(' and ')} ${e.boss.length > 1 ? 'awaken' : 'awakens'}!` : e.n === e.of ? 'The last night' : 'They are coming', 2400); UI.closeSheet(); showArrows(e.paths); break;
      case 'dawn': sfx.dawn(); mood(false); UI.banner(`Day ${e.n}`, 'The light holds. Choose a blessing.'); saveRun(); break;
      case 'choice': setTimeout(showChoice, S && S.night > 1 ? 900 : 300); break;
      case 'goblin': sfx.boss(); UI.toast('A Treasure Goblin! Catch it before it escapes', 3200); break;
      case 'escape': UI.toast('The Treasure Goblin escaped'); break;
      case 'loot': sfx.buy(); UI.toast(e.goblin ? `Goblin caught! +${e.gems} gems, +${e.gold} gold` : `Elite defeated: +${e.gems} gems`, 2200); break;
      case 'recruit': setTimeout(() => UI.toast(`${e.n} new villager${e.n > 1 ? 's' : ''} joined the camp`), 1500); break;
      case 'boss': sfx.boss(); UI.toast(`${e.type === 'warlord' && S && S.siege ? S.siege.name : ENEMIES[e.type].name} approaches!`, 2600); break;
      case 'die': if (e.boss) sfx.boom(); else sfx.die(); break;
      case 'cast': sfx.cast(); break;
      case 'dn': if (mode === 'run' && !paused) { const p = R.toScreen(e.x, 1.7, e.z); UI.dmgNum(p.x, p.y, e.n, e.s, e.big); } break;
      case 'chain': sfx.chain(); break;
      case 'boom': sfx.boom(); break;
      case 'skill': sfx.skill(); break;
      case 'ruin': sfx.ruin(); UI.toast('A building was destroyed'); if (UI.sheetOpen()) UI.sheetRefresh(S); break;
      case 'vdie': UI.toast('A villager was lost'); break;
      case 'hurt': sfx.hurt(); break;
      case 'hattack': { const h = S.heroes[e.i]; if (h && (h.id === 'wren' || h.id === 'corvin')) sfx.arrow(); break; }
      case 'win': case 'lose': setTimeout(finishRun, 1600); break;
    }
  }
}
function saveRun() { if (!S || S.over) return; try { localStorage.setItem(M.RUN_KEY, Sim.serialize(S)); } catch (e) { /* */ } }
function showArrows(paths) {
  const W = innerWidth, H = innerHeight, out = [];
  for (const a of paths) {
    const p = R.toScreen(Math.cos(a) * 12, 0, Math.sin(a) * 12), c = R.toScreen(0, 0, 0);
    let dx = p.x - c.x, dy = p.y - c.y; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
    const pad = 50, k = Math.min((W / 2 - pad) / Math.abs(dx || 1e-6), (H / 2 - pad) / Math.abs(dy || 1e-6));
    out.push({ x: W / 2 + dx * k, y: H / 2 + dy * k, rot: Math.atan2(dy, dx) + Math.PI / 2 });
  }
  UI.arrows(out);
}

// ---------------------------------------------------------------- input: drag = floating joystick, tap = build spot, two fingers = zoom
let touch = null, pinch = null; const JOY_R = 48;
function down(id, x, y) { if (mode !== 'run' || paused) return; touch = { id, x0: x, y0: y, x, y, t: performance.now(), drag: false }; unlock(); }
function move(id, x, y) {
  if (!touch || touch.id !== id) return; touch.x = x; touch.y = y;
  let dx = x - touch.x0, dy = y - touch.y0; const m = Math.hypot(dx, dy);
  if (!touch.drag && m > 10) { touch.drag = true; UI.hideHint(); if (UI.sheetOpen()) UI.closeSheet(); }
  if (touch.drag) {
    if (m > JOY_R * 1.3) { touch.x0 = x - dx / m * JOY_R * 1.3; touch.y0 = y - dy / m * JOY_R * 1.3; dx = x - touch.x0; dy = y - touch.y0; }
    const k = Math.min(1, Math.hypot(dx, dy) / JOY_R), mm = Math.hypot(dx, dy) || 1;
    if (S) { S.sh.vx = dx / mm * Math.max(0.35, k); S.sh.vz = dy / mm * Math.max(0.35, k); }
    UI.joy(true, touch.x0, touch.y0, Math.max(-JOY_R, Math.min(JOY_R, dx)), Math.max(-JOY_R, Math.min(JOY_R, dy)));
  }
}
function up(id) {
  if (!touch || touch.id !== id) return;
  if (!touch.drag && performance.now() - touch.t < 400 && S && !S.over) tap(touch.x, touch.y);
  touch = null; if (S) { S.sh.vx = 0; S.sh.vz = 0; } UI.joy(false);
}
function tap(x, y) {
  const p = R.pick(x, y); if (!p) return;
  let best = -1, bd = 1.7 * 1.7;
  PLOTS.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; best = i; } });
  if (best >= 0) { sfx.tap(); R.select(best); UI.openSheet(S, best); } else if (UI.sheetOpen()) UI.closeSheet();
}
const tdist = (ts) => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (touch && touch.id !== 'm' && ![...e.touches].some(t => t.identifier === touch.id)) { touch = null; if (S) { S.sh.vx = 0; S.sh.vz = 0; } UI.joy(false); }
  const onCanvas = [...e.touches].filter(t => t.target === canvas);
  if (mode === 'run' && onCanvas.length >= 2) { pinch = { d0: tdist(onCanvas), z0: R.getZoom(), ids: [onCanvas[0].identifier, onCanvas[1].identifier] }; if (touch) { touch = null; if (S) { S.sh.vx = 0; S.sh.vz = 0; } UI.joy(false); } return; }
  for (const t of e.changedTouches) if (!touch && !pinch) down(t.identifier, t.clientX, t.clientY);
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (pinch) { const ts = pinch.ids.map(id => [...e.touches].find(t => t.identifier === id)).filter(Boolean); if (ts.length === 2) R.setZoom(pinch.z0 * pinch.d0 / Math.max(20, tdist(ts))); return; }
  for (const t of e.changedTouches) move(t.identifier, t.clientX, t.clientY);
}, { passive: false });
const endT = (e) => { if (pinch && [...e.changedTouches].some(t => pinch.ids.includes(t.identifier))) { pinch = null; return; } for (const t of e.changedTouches) up(t.identifier); };
canvas.addEventListener('touchend', endT); canvas.addEventListener('touchcancel', endT);
document.addEventListener('touchend', (e) => { if (touch && touch.id !== 'm' && ![...e.touches].some(t => t.identifier === touch.id)) up(touch.id); if (pinch && e.touches.length < 2) pinch = null; }, { passive: true });
document.addEventListener('touchcancel', (e) => { if (touch && touch.id !== 'm' && ![...e.touches].some(t => t.identifier === touch.id)) up(touch.id); pinch = null; }, { passive: true });
// home screen: tap a village building to open it
let homeTap = null;
const homeBg = (e) => e.target === canvas || e.target.id === 'hf-home' || e.target.id === 'hf-vlab';
addEventListener('pointerdown', (e) => { homeTap = mode === 'home' && homeBg(e) ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
addEventListener('pointerup', (e) => {
  if (mode !== 'home' || !homeTap || UI.screen() !== 'home' || !homeBg(e)) return; const d = Math.hypot(e.clientX - homeTap.x, e.clientY - homeTap.y); homeTap = null; if (d > 12) return;
  const p = R.pick(e.clientX, e.clientY); if (!p) return; let best = null, bd = 2.4 * 2.4;
  for (const id of VB_ORDER) { if (!meta.village.b[id]) continue; const q = PLOTS[VB_PLOT[id]], dd = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (dd < bd) { bd = dd; best = id; } }
  if (best) { sfx.tap(); UI.openVB(best); }
});
canvas.addEventListener('mousedown', (e) => down('m', e.clientX, e.clientY));
addEventListener('mousemove', (e) => move('m', e.clientX, e.clientY));
addEventListener('mouseup', () => up('m'));
canvas.addEventListener('wheel', (e) => { if (mode === 'run') R.setZoom(R.getZoom() * (1 + Math.sign(e.deltaY) * 0.08)); }, { passive: true });
document.addEventListener('touchstart', () => unlock(), { passive: true });
document.addEventListener('click', () => unlock());
const keys = {};
addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; if (e.key === ' ') app.act('nova'); if (e.key.toLowerCase() === 'f') app.act('feed'); });
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
function keyMove() {
  if (!S || touch) return; const x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), z = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (x || z || keyMove.was) { S.sh.vx = x; S.sh.vz = z; keyMove.was = !!(x || z); }
}

// ---------------------------------------------------------------- loop
let last = performance.now(), hudT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (mode === 'run' && S) {
    if (!paused && !S.over) {
      keyMove();
      acc += dt * speed; let steps = 0; const STEP = 1 / 30;
      while (acc >= STEP && steps < 12) { if (bot) bot(S, STEP); Sim.update(S, STEP); acc -= STEP; steps++; }
      if (steps >= 12) acc = 0;
    }
    if (S.ev.length) { const evs = S.ev.splice(0); R.events(S, evs); handle(evs); }
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; UI.hud(S, speed); }
  } else { demo.ev.length = 0; if (UI.screen() === 'home') UI.vLabels((id) => { const q = PLOTS[VB_PLOT[id]]; return R.toScreen(q.x, 0, q.z); }); }
  R.render(paused ? 0 : dt * (mode === 'run' ? Math.min(speed, 2) : 1));
}
requestAnimationFrame(frame);
// loading: core models + the characters the home camp shows
(async () => {
  let p = 0; const tick = setInterval(() => { p = Math.min(0.9, p + 0.04); UI.setLoad(p); }, 120);
  await loadCore(); UI.setLoad(0.7); await R.prepare(demo).catch(() => {}); clearInterval(tick); UI.setLoad(1);
  const l = document.getElementById('hf-load'); setTimeout(() => { l.style.opacity = 0; setTimeout(() => l.remove(), 500); }, 200);
  UI.show('home');
  if (M.canLogin(meta)) setTimeout(() => UI.openLogin(), 600);
})();
UI.show('home');
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'run' && S && !S.over) { saveRun(); if (!paused) UI.openPause(); } if (!document.hidden) checkUpdate(); });

// ---------------------------------------------------------------- updates: home-screen apps on iPhone can stay on an old copy
const BUILD = (document.querySelector('script[src^="app.js"]') || {}).getAttribute?.('src')?.split('v=')[1] || '';
async function checkUpdate() {
  if (!BUILD || !/^https?:$/.test(location.protocol)) return;
  try {
    const t = await (await fetch(`index.html?check=${Date.now()}`, { cache: 'no-store' })).text();
    const m = t.match(/app\.js\?v=([a-f0-9]+)/); if (!m || m[1] === BUILD) return;
    if (mode !== 'run') location.reload();
    else { saveRun(); UI.toast('Update ready: it installs when you return home', 4000); app._pendingReload = true; }
  } catch (e) { /* offline */ }
}
if ('serviceWorker' in navigator && BUILD && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
setInterval(checkUpdate, 5 * 60 * 1000); checkUpdate();
setInterval(() => {
  const reps = M.wTick(meta); if (reps.length) { saveMeta(); if (mode !== 'run') { UI.showReports(); } else UI.toast(`Battle report: ${reps.filter(r => r.won).length} won, ${reps.filter(r => !r.won).length} lost`); }
  if (mode === 'run') return;
  if (meta.village.jobs.some(j => j.until <= Date.now())) syncVillage();
  if (UI.screen() === 'world' || UI.screen() === 'home') UI.refreshHome();
}, 1000);
window.__hf = { get S() { return S; }, meta, app, R, Sim, M, UI, VERSION, setSpeed(v) { speed = v; }, get mode() { return mode; } };
