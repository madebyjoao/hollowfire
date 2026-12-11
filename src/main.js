// Hollowfire — main loop, input, saves, updates.
import { HEROES } from './data.js';
import { VERSION, PLOTS, ENEMIES, stageInfo, recPower, BLESSINGS, CHAPTERS, VB, VB_ORDER, VB_PLOT, WALL_GATE, LORDS, nodeStage, DAILY } from './data.js';
const TWN = (id) => (DAILY.twists.find(t => t.id === id) || { name: '', desc: '' });
const vPos = (id) => VB_PLOT[id] !== undefined ? PLOTS[VB_PLOT[id]] : WALL_GATE;
import { WS } from './worldmap.js';
import * as Sim from './sim.js';
import * as R from './render.js';
import * as UI from './ui.js';
import * as M from './meta.js';
import { sfx, unlock, setSound, setMusic, mood } from './audio.js';
import { makeBot } from './bot.js';
import { loadCore } from './models.js';
import * as Cq from './cq_sim.js';
import { aiTick } from './cq_ai.js';

const meta = M.load();
let S = null, mode = 'home', speed = 1, paused = false, bot = null, acc = 0;
const canvas = document.getElementById('hf-c');
R.init(canvas, meta.settings.gfx);
// saving is defined before syncVillage: a building that finished while the game was closed saves at startup (v0.12.3 fix)
let restoring = false;
const saveMeta = () => { if (!restoring) M.save(meta); };
// a quiet camp behind the menus
const demo = Sim.newRun({ stage: Math.min(meta.stage, 30), diff: 'normal', heroes: M.teamOpts(meta), seed: 7 });
// the home camp shows your village: each building on its plot, scaffolding while it is being raised
function syncVillage() {
  M.vTick(meta).forEach(id => { UI.toast(`${VB[id].name} reached level ${meta.village.b[id]}!`, 2600); sfx.ssr(); if (id === 'keep' && meta.village.b.keep >= 2) M.popTrigger(meta, 'keep'); saveMeta(); });
  demo.plots.forEach(p => { p.b = null; });
  for (const id of VB_ORDER) { const lv = meta.village.b[id]; if (lv && VB_PLOT[id] !== undefined) demo.plots[VB_PLOT[id]].b = { type: id, lv, hp: 1, max: 1, spent: 0, up: !!M.vJob(meta, id) }; }
  R.setWalls(meta.village.b.wall || 0, !!M.vJob(meta, 'wall'));
}
syncVillage();
demo.phase = 'day'; demo.pt = 10; demo.plen = 1e9; demo.fuel = 85;
R.setState(demo, 'home');

const hasRunSave = () => { try { return !!localStorage.getItem(M.RUN_KEY); } catch (e) { return false; } };
function applySettings() { setSound(meta.settings.sound); setMusic(meta.settings.music); R.setQuality(meta.settings.gfx); }

// ---------------------------------------------------------------- app actions used by the UI
let isle = 1;
const app = {
  meta, sfx, saveMeta, applySettings, hasRunSave, syncVillage,
  restoreMeta(m) { restoring = true; M.save(m); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* blocked */ } UI.toast('Save restored', 2000); setTimeout(() => location.reload(), 600); },
  startStage(n, diff) { meta.diff = diff; saveMeta(); S = Sim.newRun({ stage: n, diff, heroes: M.teamOpts(meta), ups: meta.ups, shaman: M.shamanOpts(meta) }); UI.toast('Lighting the fire…', 3000); app.busy = true; R.prepare(S).then(() => beginRun()); },
  startMode(mode) { const ch = Math.min(CHAPTERS.length, stageInfo(Math.min(30, meta.stage)).c); S = Sim.newRun({ mode, heroes: M.teamOpts(meta), ups: meta.ups, shaman: M.shamanOpts(meta), theme: CHAPTERS[Math.floor(Math.random() * ch)].theme }); UI.toast('Lighting the fire…', 3000); app.busy = true; R.prepare(S).then(() => beginRun()); },
  onScreen(name) {
    if (mode === 'run' || mode === 'conquest') return;
    if (name === 'village') { mode = 'village'; R.setState(demo, 'village'); }
    else if (name === 'world') { mode = 'world'; if (isle === 2 && !M.isleOpen(meta)) isle = 1; R.enterWorld(meta, M.isleNodes(meta, isle).filter(n => n.t !== 'event'), isle).then(() => { if (mode === 'world') { R.worldSync(meta); } }); }
    else if (mode === 'village' || mode === 'world') { mode = 'home'; R.setState(demo, 'home'); }
  },
  worldSync() { R.worldSync(meta); },
  // ---- Conquest (v0.15)
  cqS: () => CQ.S,
  cqSave() { try { const s = localStorage.getItem(CQ_KEY); return s ? JSON.parse(s).meta : null; } catch (e) { return null; } },
  cqRender: { screen: () => R.cqScreen(), ghostAt: () => R.cqGhostScreen(), view: () => R.cqView(), select: (u, b) => R.cqSelect(u, b), ghost: (g) => R.cqGhost(g), center: () => R.cqCenter(), focus: (x, z) => R.cqFocus(x, z), mark: (x, z, a) => R.cqMark(x, z, a) },
  cqSpeed() { CQ.speed = CQ.speed === 1 ? 2 : CQ.speed === 2 ? 3 : 1; return CQ.speed; },
  cqPause(p) { CQ.paused = p; },
  startConquest(diff, champ) {
    const heroes = Object.keys(meta.heroes), pool = Object.keys(HEROES).filter(id => HEROES[id].rar !== 'R' && id !== champ);
    const aiK = { easy: 1.3, normal: 1.8, hard: 1.8 }[diff], pick = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0], lord = (id) => ({ id, k: aiK, ranged: !['tank', 'melee'].includes(HEROES[id].role) });
    const ca = M.cqChampion(meta, champ);
    const S = Cq.newMatch({ diff, seed: (Math.random() * 1e9) | 0, champ: { a: ca, b: lord(pick()), c: lord(pick()) } });
    // first match: the guide runs and the enemy's first attack comes 2 minutes later
    if (!M.cqState(meta).tut) { S.tut = true; for (const k of Cq.sidesOf(S)) if (k !== 'a') S.ai[k].nextWave = (S.ai[k].nextWave || Cq.CQ.DIFF[diff].first) + 120; }
    try { localStorage.removeItem(CQ_KEY); } catch (e) { /* blocked */ }
    openCq(S, { diff, champ });
  },
  resumeConquest() { try { const o = JSON.parse(localStorage.getItem(CQ_KEY)); openCq(Cq.deserialize(o.S), o.meta); } catch (e) { UI.toast('That save could not be loaded'); try { localStorage.removeItem(CQ_KEY); } catch (e2) { /* */ } } },
  leaveConquest(keep) { R.cqFog(null); UI.cqFogSet(null); if (keep && CQ.S && !CQ.S.over) saveCq(); else try { localStorage.removeItem(CQ_KEY); } catch (e) { /* */ } R.exitConquest(); CQ.S = null; mode = 'home'; R.setState(demo, 'home'); UI.show('home'); },
  cqSurrender() { const S = CQ.S; if (!S) return; S.over = true; S.win = 'b'; endCq(); },

  isle: () => isle,
  setIsle(i, then) { if (i === 2 && !M.isleOpen(meta)) return false; isle = i; R.cams.world.x = 0; R.cams.world.z = 1.5; R.enterWorld(meta, M.isleNodes(meta, i).filter(n => n.t !== 'event'), i).then(() => { if (mode === 'world') { R.worldSync(meta); UI.worldRefresh(); if (then) then(); } }); return true; },
  worldFocus(id) { const n = M.wNode(meta, id); if (n && (n.isl || 1) !== isle) { app.setIsle(n.isl || 1, () => app.worldFocus(id)); return; } R.worldSync(meta); const o = R.worldObj(id); if (o) { R.cams.world.x = o.x; R.cams.world.z = o.z + 2; } },
  runBless() { return S ? Object.entries(S.bless || {}).filter(([, n]) => n > 0) : []; },
  runMode() { return S ? S.mode : 'stage'; },
  startTower() { const d = M.towerStart(meta); if (!d) return false; const th = CHAPTERS[Math.min(CHAPTERS.length - 1, Math.floor((d.stage - 1) / 10))].theme; S = Sim.newRun({ mode: 'tower', tower: d, heroes: M.teamOpts(meta), ups: meta.ups, shaman: M.shamanOpts(meta), theme: th }); S.towerInfo = d; app.busy = true; R.prepare(S).then(() => beginRun()); return true; },
  startDaily() { const d = M.dailyStart(meta); if (!d) { UI.toast('No tries left today'); return false; } saveMeta(); const th = CHAPTERS[Math.min(CHAPTERS.length - 1, Math.floor((d.stage - 1) / 10))].theme; S = Sim.newRun({ mode: 'daily', daily: d, heroes: M.teamOpts(meta), ups: meta.ups, shaman: M.shamanOpts(meta), theme: th }); S.dailyInfo = d; app.busy = true; R.prepare(S).then(() => beginRun()); return true; },
  startWeekly() { const wk = M.weeklyStart(meta); if (!wk) { UI.toast('No tries left today'); return false; } saveMeta(); const th = { colossus: 'wood', brood: 'wood', necro: 'marsh', frost: 'frost', abom: 'grave', lich: 'grave', warlord: 'marsh' }[wk.boss]; S = Sim.newRun({ mode: 'weekly', weekly: wk, heroes: M.teamOpts(meta), ups: meta.ups, shaman: M.shamanOpts(meta), theme: th }); UI.toast('The boss awaits…', 3000); app.busy = true; R.prepare(S).then(() => beginRun()); return true; },
  startRaid() { const c = meta.world.raid.cur; if (!c) return; const L = LORDS.find(x => x.id === c.lord); S = Sim.newRun({ mode: 'siege', siege: { id: 'raid', raid: true, lv: L.lv, stage: Math.max(1, 3 * L.lv - 2), lord: L.id, name: L.name, tint: L.tint }, heroes: M.teamOpts(meta), ups: meta.ups, shaman: M.shamanOpts(meta), troops: Object.assign({}, meta.army.home), troopK: M.troopsK(meta) }); mode = 'run'; app.busy = true; R.prepare(S).then(() => beginRun(false)); },
  startSiege(id) { const n = M.wNode(meta, id), L = LORDS.find(x => x.id === n.lord); S = Sim.newRun({ mode: 'siege', siege: { id, lv: n.lv, stage: nodeStage(n), lord: L.id, name: L.name, tint: L.tint }, heroes: M.teamOpts(meta), ups: meta.ups, shaman: M.shamanOpts(meta), theme: n.isl === 2 ? 'grave' : CHAPTERS[Math.min(2, Math.floor((n.lv - 1) / 4))].theme }); UI.toast('Marching to the castle…', 3000); app.busy = true; R.prepare(S).then(() => beginRun()); },
  choose(id) { if (S && Sim.choose(S, id)) { sfx.buy(); paused = false; saveRun(); } },
  continueRun() { try { S = Sim.deserialize(localStorage.getItem(M.RUN_KEY)); } catch (e) { S = null; } if (!S) { try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ } UI.show('home'); return; } app.busy = true; R.prepare(S).then(() => beginRun(true)); },
  pause(v) { paused = v; },
  giveUp() { if (!S) return; S.lost = true; S.over = true; finishRun(); },
  cycleSpeed() { speed = speed >= 3 ? 1 : speed + 1; },
  toHome() { if (app._pendingReload) { location.reload(); return; } mode = 'home'; S = null; syncVillage(); R.setState(demo, 'home'); mood(false); UI.show('home'); },
  onSheetClose() { R.select(-1); },
  act(what, a, b) {
    if (!S || S.over) return;
    if (what === 'nova') { if (Sim.nova(S)) sfx.nova(); else sfx.deny(); }
    if (what === 's2') { if (Sim.skill2(S)) sfx.nova(); else sfx.deny(); }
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
  app.busy = false;
  mode = 'run'; paused = false; acc = 0; speed = 1; bot = window.__auto ? makeBot({ skill: 0.8 }) : null;
  R.setState(S, 'run'); UI.show('hud'); UI.hudStart(S);
  mood(S.phase === 'night');
  const I = stageInfo(S.stage);
  const title = S.mode === 'tower' ? `Hollow Spire: floor ${S.towerInfo.f}` : S.mode === 'daily' ? `Daily Dungeon: ${DAILY.twists.find(t => t.id === S.twist).name}` : S.mode === 'weekly' ? `Weekly Boss: ${ENEMIES[S.wk.boss].name}` : S.mode === 'siege' ? `Siege of ${S.siege.name}` : S.mode === 'endless' ? 'Endless Nights' : S.mode === 'rush' ? 'Boss Rush' : `Stage ${I.name}`, sub = S.mode === 'tower' ? (S.twist ? `${TWN(S.twist).name}: ${TWN(S.twist).desc}` : `Survive ${S.nights} nights to climb higher`) : S.mode === 'daily' ? DAILY.twists.find(t => t.id === S.twist).desc : S.mode === 'weekly' ? `Deal as much damage as you can before time runs out` : S.mode === 'siege' ? `Hold ${S.nights} nights, then face the lord` : S.mode === 'endless' ? `Survive as long as you can · best ${meta.records.endless || 0}` : S.mode === 'rush' ? `${S.nights} boss fights · best ${meta.records.rush || 0}` : `${I.chapter.name} · survive ${S.nights} nights`;
  UI.banner(resumed ? `Day ${S.night}` : title, resumed ? 'Your camp waits' : sub);
  if (S.choice) showChoice();
  if (!meta.seenHow) { meta.seenHow = true; saveMeta(); paused = true; UI.showHow(); app.onHowClose = () => { paused = false; }; }
}
function showChoice() { if (!S || !S.choice) return; if (bot) { Sim.choose(S, S.choice[0]); return; } paused = true; UI.closeSheet(); UI.blessings(S); }
function finishRun() {
  UI.closeSheet();
  const nights = S.won ? S.nights : S.night - 1, stars = Sim.starsOf(S), run = { loot: S.loot, goldK: S.goldK, elites: S.elites, goblins: S.goblins, bossKills: S.bossKills };
  // season tokens for every battle (v0.13)
  const tok = M.seasonGain(meta, S.mode === 'siege' && S.siege.raid ? 'raid' : S.mode, S.won, nights), addTok = (res) => { if (tok && res && res.rw) { if (Array.isArray(res.rw)) res.rw.push({ k: 'token', n: tok }); else res.rw.token = tok; } return res; };
  if (S.mode === 'siege' && S.siege.raid) {
    const res = M.finishRaidBattle(meta, S.won, S.kills, run);
    addTok(res); saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
    S.won ? sfx.win() : sfx.lose(); UI.endRaid(S, res); window.__lastResult = { mode: 'raid', won: S.won, rw: res.rw }; return;
  }
  if (S.mode === 'tower') {
    const res = M.finishTower(meta, S.towerInfo, S.won, nights, S.kills, run);
    addTok(res); saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
    S.won ? sfx.win() : sfx.lose(); UI.endTower(S, res); window.__lastResult = { mode: 'tower', won: S.won, floor: res.floor, rw: res.rw }; return;
  }
  if (S.mode === 'daily') {
    const res = M.finishDaily(meta, S.dailyInfo, S.won, nights, S.kills, run);
    addTok(res); saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
    S.won ? sfx.win() : sfx.lose(); UI.endDaily(S, res); window.__lastResult = { mode: 'daily', won: S.won, rw: res.rw }; return;
  }
  if (S.mode === 'weekly') {
    const res = M.finishWeekly(meta, S.wk.boss, S.stage, S.wk.dmg, S.kills, run);
    addTok(res); saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
    res.newTiers ? sfx.win() : sfx.lose(); UI.endWeekly(S, res); window.__lastResult = { mode: 'weekly', dmg: S.wk.dmg, tier: res.tier, rw: res.rw }; return;
  }
  if (S.mode === 'siege') {
    const res = M.finishSiege(meta, S.siege.id, S.won, S.kills, run);
    addTok(res); saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
    S.won ? sfx.win() : sfx.lose(); UI.endSiege(S, res); window.__lastResult = { mode: 'siege', won: S.won, rw: res.rw }; return;
  }
  if (S.mode !== 'stage') {
    const res = M.finishMode(meta, S.mode, nights, S.kills, Math.random, run);
    addTok(res); saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
    res.record ? sfx.win() : sfx.lose(); UI.endMode(S, { ...res, nights });
    window.__lastResult = { mode: S.mode, nights, rw: res.rw, record: res.record }; return;
  }
  const before = meta.stage, res = M.finishStage(meta, S.stage, S.diff, S.won, nights, S.nights, stars, S.kills, Math.random, run);
  if (!S.won) M.popTrigger(meta, 'lose'); else if (Math.ceil(meta.stage / 10) > Math.ceil(before / 10)) M.popTrigger(meta, 'chapter');
  addTok(res); saveMeta(); try { localStorage.removeItem(M.RUN_KEY); } catch (e) { /* */ }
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
// village view and world map: drag to pan (with a little glide), pinch / wheel to zoom, tap a building or a place
const freeBg = (e) => e.target === canvas || e.target.id === 'hf-cq' || e.target.id === 'hf-village' || e.target.id === 'hf-world' || e.target.id === 'hf-vlab' || e.target.id === 'hf-wlab';
let fd = null, fpinch = null, glide = { vx: 0, vy: 0 };
const freeOn = () => mode === 'village' || mode === 'world' || mode === 'conquest';
addEventListener('touchstart', (e) => {
  if (!freeOn() || !freeBg(e)) return;
  if (e.touches.length >= 2) { const [a, b] = e.touches; fpinch = { d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: 1 }; if (fd) { clearTimeout(fd.lp); if (fd.box) UI.cqBox(null); } fd = null; return; }
  const t = e.changedTouches[0]; fd = { id: t.identifier, x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, t: performance.now(), lt: performance.now(), moved: false }; glide.vx = glide.vy = 0; cqDown(fd);
}, { passive: true });
addEventListener('touchmove', (e) => {
  if (!freeOn()) return;
  if (fpinch && e.touches.length >= 2) { const [a, b] = e.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); R.zoomBy(fpinch.d0 / d / fpinch.z); fpinch.z = fpinch.d0 / d; return; }
  if (!fd) return; const t = [...e.touches].find(q => q.identifier === fd.id); if (!t) return;
  if (cqMove(fd, t.clientX, t.clientY)) return;
  const now = performance.now(), dt = Math.max(1, now - fd.lt); R.pan(fd.x, fd.y, t.clientX, t.clientY);
  glide.vx = (t.clientX - fd.x) / dt * 16; glide.vy = (t.clientY - fd.y) / dt * 16; fd.x = t.clientX; fd.y = t.clientY; fd.lt = now;
  if (Math.hypot(fd.x - fd.x0, fd.y - fd.y0) > 10) fd.moved = true;
}, { passive: true });
addEventListener('touchend', (e) => {
  if (fpinch && e.touches.length < 2) { fpinch = null; return; } if (!fd || ![...e.changedTouches].some(q => q.identifier === fd.id)) return;
  if (cqUp(fd)) { fd = null; return; }
  if (!fd.moved && performance.now() - fd.t < 400) freeTap(fd.x, fd.y); else if (performance.now() - fd.lt > 80) glide.vx = glide.vy = 0;
  fd = null;
}, { passive: true });
addEventListener('mousedown', (e) => { if (!freeOn() || !freeBg(e)) return; fd = { id: 'm', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), lt: performance.now(), moved: false }; glide.vx = glide.vy = 0; cqDown(fd); });
addEventListener('mousemove', (e) => { if (!fd || fd.id !== 'm') return; if (cqMove(fd, e.clientX, e.clientY)) return; R.pan(fd.x, fd.y, e.clientX, e.clientY); glide.vx = e.clientX - fd.x; glide.vy = e.clientY - fd.y; fd.x = e.clientX; fd.y = e.clientY; if (Math.hypot(fd.x - fd.x0, fd.y - fd.y0) > 6) fd.moved = true; });
addEventListener('mouseup', () => { if (!fd || fd.id !== 'm') return; if (cqUp(fd)) { fd = null; return; } if (!fd.moved) freeTap(fd.x, fd.y); fd = null; });
addEventListener('wheel', (e) => { if (freeOn()) R.zoomBy(1 + Math.sign(e.deltaY) * 0.08); }, { passive: true });
// Conquest touch: a finger that starts on the building ghost drags it; hold still for a moment, then drag, to box-select
function cqDown(f) { if (mode !== 'conquest') return; if (UI.cqGhostHit(f.x0, f.y0)) { f.ghost = true; return; }
  f.lp = setTimeout(() => { if (fd !== f || f.moved) return; f.box = true; glide.vx = glide.vy = 0; sfx.tap(); UI.cqBox([f.x0, f.y0, f.x, f.y]); }, 380); }
function cqMove(f, x, y) { if (mode !== 'conquest') return false;
  if (f.ghost) { f.x = x; f.y = y; f.moved = true; const q = R.pick(x, y - 30); if (q) UI.cqGhostTo(q); return true; }   // a little above the finger so you can see it
  if (f.box) { f.x = x; f.y = y; UI.cqBox([f.x0, f.y0, x, y]); return true; }
  if (Math.hypot(x - f.x0, y - f.y0) > 10) clearTimeout(f.lp); return false; }
function cqUp(f) { if (mode !== 'conquest') return false; clearTimeout(f.lp);
  if (f.ghost) { if (!f.moved) freeTap(f.x, f.y); return true; }
  if (f.box) { UI.cqBoxEnd([f.x0, f.y0, f.x, f.y]); return true; } return false; }
function freeTap(x, y) {
  if (mode === 'conquest') { const q = R.pick(x, y); if (q) UI.cqTap(q, x, y); return; }
  const p = R.worldPick(x, y); if (!p) return;
  if (mode === 'village') { let best = null, bd = 2.4 * 2.4; for (const id of VB_ORDER) { if (!meta.village.b[id]) continue; const q = vPos(id), dd = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (dd < bd) { bd = dd; best = id; } } if (best) { sfx.tap(); UI.openVB(best); } }
  else { let best = null, bd = 2.6 * 2.6; for (const [id, o] of Object.entries(R.worldObjs())) { const dd = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; if (dd < bd) { bd = dd; best = id; } } if (best === 'home') { sfx.tap(); UI.show('village'); } else if (best) { sfx.tap(); UI.openNode(best); } }
}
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

// ---------------------------------------------------------------- Conquest loop helpers
// fog of war for your side: 0 unexplored, 128 explored, 255 in sight; explored cells are kept in the save (S.fog)
const FOG = { grid: new Uint8Array(72 * 72), t: 0 };
function fogLoad(S) { FOG.grid.fill(0); if (typeof S.fog === 'string' && S.fog.length === 72 * 72) for (let i = 0; i < FOG.grid.length; i++) if (S.fog.charCodeAt(i) === 49) FOG.grid[i] = 128; fogUpdate(S); }
function fogUpdate(S) { const g = FOG.grid; for (let i = 0; i < g.length; i++) if (g[i] === 255) g[i] = 128;
  const mark = (x, z, r) => { const c0 = Math.floor(x + 36), d0 = Math.floor(z + 36), rr = Math.ceil(r); for (let d = d0 - rr; d <= d0 + rr; d++) { if (d < 0 || d > 71) continue; for (let c = c0 - rr; c <= c0 + rr; c++) { if (c < 0 || c > 71) continue; const dx = c + 0.5 - (x + 36), dz = d + 0.5 - (z + 36); if (dx * dx + dz * dz <= r * r) g[d * 72 + c] = 255; } } };
  for (const u of S.units) if (u.side === 'a') mark(u.x, u.z, (Cq.CQ.U[u.k].sight || 5) + 0.5);
  for (const b of S.blds) if (b.side === 'a') mark(b.x, b.z, (b.done ? Cq.CQ.B[b.k].sight || 4 : 2) + Cq.CQ.B[b.k].size / 2);
  R.cqFog(g); }
const fogAt = (x, z) => FOG.grid[Math.max(0, Math.min(71, Math.floor(z + 36))) * 72 + Math.max(0, Math.min(71, Math.floor(x + 36)))];
const fogStr = () => Array.from(FOG.grid, v => (v ? '1' : '0')).join('');
const CQ_KEY = 'hollowfire.cq.v1', CQ = { S: null, speed: 1, paused: false, acc: 0, ai: 0, meta: null, ended: false };
function saveCq() { if (!CQ.S || CQ.S.over) return; CQ.S.fog = fogStr(); try { localStorage.setItem(CQ_KEY, JSON.stringify({ meta: CQ.meta, S: Cq.serialize(CQ.S) })); } catch (e) { /* full */ } }
async function openCq(S, m) {
  CQ.S = S; CQ.meta = m; CQ.speed = 1; CQ.paused = false; CQ.acc = 0; CQ.ai = 0; CQ.ended = false; app.busy = true; UI.toast('Marching to the valley…', 2500);
  const champs = S.units.filter(u => u.k === 'champion').map(u => u.hero);
  try { await R.enterConquest(S, champs); } catch (e) { app.busy = false; UI.toast('Could not load the map'); console.error(e); return; }
  fogLoad(S); UI.cqFogSet({ at: fogAt });
  app.busy = false; mode = 'conquest'; const tc = S.blds.find(b => b.side === 'a' && b.k === 'tc'); R.cqFocus(tc.x + 2, tc.z - 3); UI.cqStart(); sfx.start ? sfx.start() : sfx.tap();
}
function endCq() {
  const S = CQ.S; if (!S || CQ.ended) return; CQ.ended = true; const won = S.win === 'a';
  const res = M.finishConquest(meta, S.diff, won, S); saveMeta(); try { localStorage.removeItem(CQ_KEY); } catch (e) { /* */ }
  won ? sfx.win() : sfx.lose(); setTimeout(() => UI.cqEnd(res, S), 900);
}
function cqFrame(dt) {
  const S = CQ.S; if (!S) return;
  if (!CQ.paused && !S.over && !app.busy) {
    CQ.acc += dt * CQ.speed; let n = 0;
    while (CQ.acc >= 0.1 && n < 8) { Cq.step(S, 0.1); CQ.ai += 0.1; if (CQ.ai >= 1) { CQ.ai = 0; for (const k of Cq.sidesOf(S)) if (k !== 'a' && !(S.dead && S.dead[k])) aiTick(S, k); } CQ.acc -= 0.1; n++; }
    if (n >= 8) CQ.acc = 0;
  }
  FOG.t -= dt; if (FOG.t <= 0) { FOG.t = 0.2; fogUpdate(S); }
  if (S.ev.length) { const evs = S.ev.splice(0); R.cqEvents(evs); for (const e of evs) cqHandle(e); }
  UI.cqHud(dt);
  if (S.over && !CQ.ended) endCq();
}
const cqSaid = {};
function cqHandle(e) {
  const S = CQ.S, c = R.cams.conquest, near = (x, z) => x !== undefined && Math.hypot(x - c.x, z - (c.z - 2)) < 16 + 10 * c.zoom;
  const B = Cq.CQ.B, U = Cq.CQ.U;
  switch (e.t) {
    case 'built': { const b = Cq.bldById(S, e.id); if (b && b.side === 'a') { UI.cqMsg(`${B[b.k].name} finished`); sfx.build(); } break; }
    case 'spawn': if (e.side === 'a') { sfx.skill(); if (e.k !== 'villager') UI.cqMsg(`${U[e.k].name} ready`); } break;
    case 'drop': if (e.side === 'a') { const u = Cq.unitById(S, e.id); if (u && near(u.x, u.z)) { sfx.wood(); const p = R.toScreen(u.x, 1.7, u.z); UI.cqFloat(p.x, p.y, e.n, e.k); } } break;
    case 'defeat': sfx.win(); UI.cqMsg('An enemy lord has fallen!'); break;
    case 'wave': if (e.side !== 'a') { sfx.horn(); UI.cqMsg('The enemy army is on the march!'); } break;
    case 'age': if (e.side === 'a') { sfx.win(); UI.cqMsg(`You reached the ${Cq.CQ.AGES[e.age]}!`); } else UI.cqMsg(`The enemy reached the ${Cq.CQ.AGES[e.age]}`); break;
    case 'research': if (e.side === 'a') { sfx.skill(); UI.cqMsg(`${Cq.CQ.R[e.k].name} done`); } break;
    case 'boom': if (near(e.x, e.z) && fogAt(e.x, e.z) > 200) sfx.boom(); break;
    case 'shot': if (near(e.x, e.z) && (fogAt(e.x, e.z) > 200 || fogAt(e.tx, e.tz) > 200)) sfx.arrow(); break;
    case 'swing': { const u = Cq.unitById(S, e.id); if (u && near(u.x, u.z) && fogAt(u.x, u.z) > 200) sfx.hit(); break; }
    case 'die': if (near(e.x, e.z) && fogAt(e.x, e.z) > 200) sfx.die(); break;
    case 'fall': sfx.ruin(); UI.cqMsg(e.side === 'a' ? `Your ${B[e.k].name} was destroyed` : `Enemy ${B[e.k].name} destroyed`); if (e.side === 'a') UI.cqAlert(e.x, e.z); break;
    case 'hit': if (e.side === 'a' && S.t - (cqSaid.hurt || -99) > 15) { const o = e.tk === 'b' ? Cq.bldById(S, e.id) : Cq.unitById(S, e.id); if (!o) break;
      // soldiers fighting in the field don't count, only the town: buildings, villagers, or anything near your Town Center
      const tc = S.blds.find(b => b.side === 'a' && b.k === 'tc'), home = tc && Math.hypot(o.x - tc.x, o.z - tc.z) < 16;
      if (e.tk === 'b' || o.k === 'villager' || home) { cqSaid.hurt = S.t; sfx.warn(); UI.cqAlert(o.x, o.z, e.tk === 'b' ? `Your ${B[o.k].name} is under attack!` : o.k === 'villager' ? 'Your villagers are under attack!' : 'Your town is under attack!'); } } break;
  }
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
  } else {
    demo.ev.length = 0;
    if (freeOn() && !fd && (Math.abs(glide.vx) > 0.3 || Math.abs(glide.vy) > 0.3)) { const cx = innerWidth / 2, cy = innerHeight / 2; R.pan(cx, cy, cx + glide.vx, cy + glide.vy); glide.vx *= 0.9; glide.vy *= 0.9; }
    if (mode === 'conquest') cqFrame(dt);
    if (mode === 'village') UI.vLabels((id) => { const q = vPos(id); return R.toScreen(q.x, 0, q.z); });
  }
  if (mode === 'world') { R.render(dt, { reach: M.wReach(meta), meta }); UI.wLabels((id) => { const o = R.worldObj(id); return o ? R.toScreen(o.x, o.n.t === 'capital' ? 3.6 : o.n.t === 'fort' ? 2.8 : 1.9, o.z) : null; }); }
  else R.render(paused ? 0 : dt * (mode === 'run' ? Math.min(speed, 2) : 1));
}
requestAnimationFrame(frame);
// loading: core models + the characters the home camp shows
(async () => {
  let p = 0; const tick = setInterval(() => { p = Math.min(0.9, p + 0.04); UI.setLoad(p); }, 120);
  await loadCore(); UI.setLoad(0.7); await R.prepare(demo).catch(() => {}); clearInterval(tick); UI.setLoad(1);
  window.__hfBooted = true; const l = document.getElementById('hf-load'); setTimeout(() => { l.style.opacity = 0; setTimeout(() => l.remove(), 500); }, 200);
  UI.show('home');
  if (M.canLogin(meta)) setTimeout(() => UI.openLogin(), 600);
})();
UI.show('home');
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'conquest') saveCq();
  if (document.hidden && mode === 'run' && S && !S.over) { saveRun(); if (!paused) UI.openPause(); } if (!document.hidden) checkUpdate(); });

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
  if (M.armyTick(meta)) saveMeta();
  if (!(S && S.siege && S.siege.raid)) { const rt = M.raidTick(meta); if (rt) { saveMeta(); if (rt.t === 'report') { if (mode !== 'run') UI.showReports(); else UI.toast(`Raid on your ${rt.rep.target === 'village' ? 'village' : 'land'}: ${rt.rep.won ? 'held!' : 'lost'}`, 3000); } else if (mode !== 'run') UI.raidAlert(); else UI.toast('A raid is coming! Check the world map after this battle', 3500); } }
  if (mode === 'run') return;
  if (meta.village.jobs.some(j => j.until <= Date.now())) syncVillage();
  if (['world', 'home', 'village'].includes(UI.screen())) UI.refreshHome();
  if (mode === 'world') R.worldSync(meta);
}, 1000);
window.__hf = { get S() { return S; }, get CQ() { return CQ; }, Cq, aiTick, meta, app, R, Sim, M, UI, VERSION, setSpeed(v) { speed = v; }, get mode() { return mode; } };
