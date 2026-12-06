// Hollowfire — main loop, input, saves, updates.
import { VERSION, NIGHTS, PLOTS, runReward, DIFFS, ENEMIES } from './data.js';
import * as Sim from './sim.js';
import * as R from './render.js';
import * as UI from './ui.js';
import * as M from './meta.js';
import { sfx, unlock, setSound, setMusic, mood } from './audio.js';
import { makeBot } from './bot.js';

const meta = M.load();
let S = null, mode = 'home', speed = 1, paused = false, bot = null, acc = 0;
const canvas = document.getElementById('hf-c');
R.init(canvas, meta.settings.gfx);
// a quiet camp behind the menus
const demo = Sim.newRun({ diff: 'normal', heroes: M.teamOpts(meta), seed: 7 });
demo.plots[0].b = { type: 'hut', lv: 2, hp: 1, max: 1, spent: 0 }; demo.plots[3].b = { type: 'tower', lv: 1, hp: 1, max: 1, spent: 0 }; demo.plots[8].b = { type: 'torch', lv: 1, hp: 1, max: 1, spent: 0 }; demo.plots[13].b = { type: 'torch', lv: 1, hp: 1, max: 1, spent: 0 }; demo.plots[1].b = { type: 'totem', lv: 2, hp: 1, max: 1, spent: 0 };
demo.phase = 'night'; demo.pt = 5; demo.plen = 999; demo.fuel = 80;
R.setState(demo, 'home');

const hasRunSave = () => { try { return !!localStorage.getItem(M.RUN_KEY); } catch (e) { return false; } };
const saveMeta = () => M.save(meta);
function applySettings() { setSound(meta.settings.sound); setMusic(meta.settings.music); R.setQuality(meta.settings.gfx); }

// ---------------------------------------------------------------- app actions used by the UI
const app = {
  meta, sfx, saveMeta, applySettings, hasRunSave,
  startRun() { const opts = { diff: meta.diff, heroes: M.teamOpts(meta), ups: meta.ups }; S = Sim.newRun(opts); beginRun(); },
  continueRun() { try { S = Sim.deserialize(localStorage.getItem(M.RUN_KEY)); } catch (e) { S = null; } if (!S) { localStorage.removeItem(M.RUN_KEY); UI.show('home'); return; } beginRun(true); },
  pause(v) { paused = v; },
  giveUp() { if (!S) return; S.lost = true; S.over = true; finishRun(); },
  cycleSpeed() { speed = speed >= 3 ? 1 : speed + 1; },
  toHome() { mode = 'home'; S = null; R.setState(demo, 'home'); mood(false); UI.show('home'); },
  doSummon(n) { const o = M.summon(meta, n); if (o) saveMeta(); return o; },
  levelHero(id) { const ok = M.levelUp(meta, id); if (ok) saveMeta(); return ok; },
  starHero(id) { const ok = M.starUp(meta, id); if (ok) saveMeta(); return ok; },
  buyUp(id) { const ok = M.buyUp(meta, id); if (ok) saveMeta(); return ok; },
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
  mode = 'run'; paused = false; acc = 0; speed = 1;
  R.setState(S, 'run'); UI.show('hud'); UI.hudStart(S);
  if (!resumed) { meta.runs++; saveMeta(); }
  mood(S.phase === 'night');
  UI.banner(resumed ? `Day ${S.night}` : 'Day 1', resumed ? 'Your camp waits' : 'Gather wood before dark');
  if (!meta.seenHow) { meta.seenHow = true; saveMeta(); paused = true; UI.showHow(); app.onModalClose = () => { paused = false; app.onModalClose = null; }; }
  bot = window.__auto ? makeBot({ skill: 0.8 }) : null;
}
function finishRun() {
  const nights = S.won ? NIGHTS : S.night - 1, rw = runReward(nights, S.won, S.kills, S.diff);
  meta.embers += rw.embers; meta.shards += rw.shards; if (S.won) meta.wins++;
  const score = S.won ? NIGHTS + 1 : S.night, newBest = nights > 0 && score > (meta.best[S.diff] || 0); if (newBest) meta.best[S.diff] = score;
  saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
  S.won ? sfx.win() : sfx.lose();
  UI.endScreen(S, rw, { nights, newBest });
  window.__lastResult = { won: S.won, nights, rw };
}

// ---------------------------------------------------------------- sim events -> sounds, banners, saves
function handle(evs) {
  for (const e of evs) {
    switch (e.t) {
      case 'night': sfx.night(); mood(true); UI.banner(`Night ${e.n}`, e.n === 4 ? 'Something big stirs…' : e.n === NIGHTS ? 'The Brood Mother wakes' : 'They are coming', 2400); UI.closeSheet(); showArrows(e.paths); break;
      case 'dawn': sfx.dawn(); mood(false); UI.banner(`Day ${e.n}`, 'The light holds. Rebuild and gather.'); saveRun(); break;
      case 'recruit': setTimeout(() => UI.toast(`${e.n} new villager${e.n > 1 ? 's' : ''} joined the camp`), 1500); break;
      case 'boss': sfx.boss(); UI.toast(`${ENEMIES[e.type].name} approaches!`, 2600); break;
      case 'die': if (e.boss) sfx.boom(); else sfx.die(); break;
      case 'cast': sfx.cast(); break;
      case 'chain': sfx.chain(); break;
      case 'boom': sfx.boom(); break;
      case 'skill': sfx.skill(); break;
      case 'ruin': sfx.ruin(); UI.toast('A building was destroyed'); if (UI.sheetOpen()) UI.sheetRefresh(S); break;
      case 'vdie': UI.toast('A villager was lost'); break;
      case 'hurt': sfx.hurt(); break;
      case 'down': break;
      case 'hattack': { const h = S.heroes[e.i]; if (h && (h.id === 'wren' || h.id === 'lyra')) sfx.arrow(); break; }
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
    const pad = 46, k = Math.min((W / 2 - pad) / Math.abs(dx || 1e-6), (H / 2 - pad) / Math.abs(dy || 1e-6));
    out.push({ x: W / 2 + dx * k, y: H / 2 + dy * k, rot: Math.atan2(dy, dx) + Math.PI / 2 });
  }
  UI.arrows(out);
}

// ---------------------------------------------------------------- input: drag = floating joystick, tap = build spot
let touch = null; const JOY_R = 48;
function down(id, x, y) { if (mode !== 'run' || paused) return; touch = { id, x0: x, y0: y, x, y, t: performance.now(), drag: false }; unlock(); }
function move(id, x, y) {
  if (!touch || touch.id !== id) return; touch.x = x; touch.y = y;
  let dx = x - touch.x0, dy = y - touch.y0; const m = Math.hypot(dx, dy);
  if (!touch.drag && m > 10) { touch.drag = true; UI.hideHint(); if (UI.sheetOpen()) UI.closeSheet(); }
  if (touch.drag) {
    if (m > JOY_R * 1.3) { touch.x0 = x - dx / m * JOY_R * 1.3; touch.y0 = y - dy / m * JOY_R * 1.3; dx = x - touch.x0; dy = y - touch.y0; }
    const k = Math.min(1, Math.hypot(dx, dy) / JOY_R);
    // screen up = world -z (camera looks down -z)
    const mm = Math.hypot(dx, dy) || 1; if (S) { S.sh.vx = dx / mm * Math.max(0.35, k); S.sh.vz = dy / mm * Math.max(0.35, k); }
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
  let best = -1, bd = 1.6 * 1.6;
  PLOTS.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; best = i; } });
  if (best >= 0) { sfx.tap(); R.select(best); UI.openSheet(S, best); } else if (UI.sheetOpen()) UI.closeSheet();
}
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  // a touch whose end we never got (iOS edge gestures can swallow it) must not lock the joystick forever
  if (touch && touch.id !== 'm' && ![...e.touches].some(t => t.identifier === touch.id)) { touch = null; if (S) { S.sh.vx = 0; S.sh.vz = 0; } UI.joy(false); }
  for (const t of e.changedTouches) if (!touch) down(t.identifier, t.clientX, t.clientY);
}, { passive: false });
document.addEventListener('touchend', (e) => { if (touch && touch.id !== 'm' && ![...e.touches].some(t => t.identifier === touch.id)) up(touch.id); }, { passive: true });
document.addEventListener('touchcancel', (e) => { if (touch && touch.id !== 'm' && ![...e.touches].some(t => t.identifier === touch.id)) up(touch.id); }, { passive: true });
canvas.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) move(t.identifier, t.clientX, t.clientY); }, { passive: false });
canvas.addEventListener('touchend', (e) => { for (const t of e.changedTouches) up(t.identifier); });
canvas.addEventListener('touchcancel', (e) => { for (const t of e.changedTouches) up(t.identifier); });
canvas.addEventListener('mousedown', (e) => down('m', e.clientX, e.clientY));
addEventListener('mousemove', (e) => move('m', e.clientX, e.clientY));
addEventListener('mouseup', () => up('m'));
document.addEventListener('touchstart', () => unlock(), { passive: true });
document.addEventListener('click', () => unlock());
// keyboard (desktop)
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
  } else { demo.ev.length = 0; }
  R.render(paused ? 0 : dt * (mode === 'run' ? Math.min(speed, 2) : 1));
}
requestAnimationFrame(frame);
// hero portraits for the menus
(async () => { const map = {}; for (const id of ['bran', 'wren', 'moss', 'sable', 'kael', 'lyra', 'ember']) map[id] = await R.portrait(id); UI.setPortraits(map); })();
setTimeout(() => { const l = document.getElementById('hf-load'); l.style.opacity = 0; setTimeout(() => l.remove(), 500); UI.show('home'); }, 350);
// keep the run when the app goes to the background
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
const _toHome = app.toHome; app.toHome = () => { if (app._pendingReload) { location.reload(); return; } _toHome(); };
if ('serviceWorker' in navigator && BUILD && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
setInterval(checkUpdate, 5 * 60 * 1000); checkUpdate();
// test hooks
window.__hf = { get S() { return S; }, meta, app, R, Sim, VERSION, setSpeed(v) { speed = v; }, get mode() { return mode; } };
