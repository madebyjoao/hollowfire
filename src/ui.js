// Hollowfire — HTML interface (menus, HUD, build sheet). Class prefix hf-.
import { VERSION, HEROES, HERO_IDS, RARITY, BUILDINGS, BUILD_ORDER, DIFFS, NIGHTS, SHAMAN, FEED, WOOD_FUEL, SUMMON, UPGRADES, upCost, MAX_LV, MAX_STARS, heroMul, lvCost, starNeed, ENEMIES } from './data.js';
import { villagerCap, canAfford } from './sim.js';
import { teamSize, canLevel, canStar, canUp, heroBadge, anyAffordable } from './meta.js';

const $ = (s, r = document) => r.querySelector(s);
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
export const IC = {
  wood: '<svg class="hf-ic" viewBox="0 0 20 20"><rect x="2" y="7" width="16" height="7" rx="3.5" fill="#8a5a30"/><circle cx="16" cy="10.5" r="3.4" fill="#d9a86a" stroke="#6a4020" stroke-width="1"/><circle cx="16" cy="10.5" r="1.2" fill="#8a5a30"/></svg>',
  soul: '<svg class="hf-ic" viewBox="0 0 20 20"><path d="M10 2c3 4 6 6 6 10a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3 0-5 1-7z" fill="#6fd4ff"/><circle cx="8" cy="12" r="1.2" fill="#0a2a4a"/><circle cx="12" cy="12" r="1.2" fill="#0a2a4a"/></svg>',
  ember: '<svg class="hf-ic" viewBox="0 0 20 20"><path d="M10 1c4 5 7 8 7 12a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3-1-3 0-6 1-8z" fill="#ff9a3a"/><path d="M10 9c2 2 3 3 3 5a3 3 0 0 1-6 0c0-1 1-2 1-3 1 1 1 1 2 1 0-1 0-2 0-3z" fill="#ffe08a"/></svg>',
  shard: '<svg class="hf-ic" viewBox="0 0 20 20"><path d="M10 1l6 7-6 11-6-11z" fill="#9a7aff"/><path d="M10 1l6 7h-12z" fill="#c8b4ff"/><path d="M10 1l-2 7 2 11 2-11z" fill="#e0d4ff" opacity=".5"/></svg>',
  vill: '<svg class="hf-ic" viewBox="0 0 20 20"><circle cx="10" cy="6" r="3.5" fill="#e0b088"/><path d="M4 18c0-5 3-7 6-7s6 2 6 7z" fill="#a86a3a"/></svg>',
  sun: '<svg class="hf-ic" viewBox="0 0 20 20"><circle cx="10" cy="10" r="4.5" fill="#ffd27a"/><g stroke="#ffd27a" stroke-width="2" stroke-linecap="round"><path d="M10 1v2M10 17v2M1 10h2M17 10h2M3.6 3.6l1.4 1.4M15 15l1.4 1.4M3.6 16.4L5 15M15 5l1.4-1.4"/></g></svg>',
  moon: '<svg class="hf-ic" viewBox="0 0 20 20"><path d="M13 2a8 8 0 1 0 5 13A7 7 0 0 1 13 2z" fill="#b8c4ff"/></svg>',
  fire: '<svg class="hf-ic" viewBox="0 0 20 20"><path d="M10 1c4 5 7 8 7 12a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3-1-3 0-6 1-8z" fill="#4fb6ff"/><path d="M10 9c2 2 3 3 3 5a3 3 0 0 1-6 0c0-1 1-2 1-3 1 1 1 1 2 1 0-1 0-2 0-3z" fill="#dff4ff"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M13 3l-7 7 7 7" fill="none" stroke="#e9f1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pause: '<svg width="18" height="18" viewBox="0 0 18 18"><rect x="3" y="2" width="4" height="14" rx="1" fill="#e9f1ff"/><rect x="11" y="2" width="4" height="14" rx="1" fill="#e9f1ff"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="3" fill="none" stroke="#e9f1ff" stroke-width="2"/><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3M4 4l2 2M14 14l2 2M4 16l2-2M14 6l2-2" stroke="#e9f1ff" stroke-width="2" stroke-linecap="round"/></svg>',
};
const BIC = {
  hut: '<svg width="40" height="36" viewBox="0 0 40 36"><path d="M4 18L20 3l16 15z" fill="#c8a050"/><rect x="8" y="17" width="24" height="16" rx="2" fill="#8a6440"/><rect x="17" y="23" width="6" height="10" fill="#2a1a10"/></svg>',
  torch: '<svg width="40" height="36" viewBox="0 0 40 36"><rect x="18" y="14" width="4" height="20" fill="#5a3a22"/><rect x="14" y="12" width="12" height="4" rx="1" fill="#3a3a40"/><path d="M20 1c4 4 6 7 6 9a6 6 0 0 1-12 0c0-3 3-5 6-9z" fill="#ff9a3a"/></svg>',
  tower: '<svg width="40" height="36" viewBox="0 0 40 36"><path d="M10 12L20 2l10 10z" fill="#c8a050"/><rect x="11" y="12" width="18" height="6" fill="#553621"/><path d="M13 18l-2 16M27 18l2 16M14 26h12" stroke="#7a5232" stroke-width="3"/></svg>',
  totem: '<svg width="40" height="36" viewBox="0 0 40 36"><rect x="13" y="22" width="14" height="12" fill="#4a6a8a"/><rect x="14" y="12" width="12" height="10" fill="#7a5a3a"/><circle cx="20" cy="7" r="6" fill="#e3dac4"/><circle cx="17.5" cy="7" r="1.5" fill="#6fd4ff"/><circle cx="22.5" cy="7" r="1.5" fill="#6fd4ff"/><path d="M8 14l5 2M32 14l-5 2" stroke="#7a5a3a" stroke-width="3"/></svg>',
  lodge: '<svg width="40" height="36" viewBox="0 0 40 36"><path d="M5 17L20 6l15 11z" fill="#9a5a3a"/><rect x="8" y="17" width="24" height="15" fill="#7a5232"/><circle cx="34" cy="28" r="3" fill="#d9a86a"/><circle cx="34" cy="22" r="3" fill="#d9a86a"/></svg>',
  well: '<svg width="40" height="36" viewBox="0 0 40 36"><path d="M6 12L20 4l14 8z" fill="#c8a050"/><path d="M10 12v12M30 12v12" stroke="#553621" stroke-width="3"/><ellipse cx="20" cy="26" rx="12" ry="5" fill="#80838c"/><ellipse cx="20" cy="25" rx="8" ry="3" fill="#4fc0ff"/></svg>',
};

let app = null; const P = {};
export function init(a) {
  app = a; const root = $('#hf-ui');
  root.innerHTML = `
  <div class="hf-scr" id="hf-home">
    <div class="logo"><h1 class="hf-title">Hollowfire</h1><p>KEEP THE FLAME. SURVIVE THE DARK.</p></div>
    <div class="curs"><span class="hf-cur" id="hf-h-emb"></span><span class="hf-cur" id="hf-h-sh"></span></div>
    <button class="hf-sq gear" id="hf-h-set">${IC.gear}</button>
    <div class="menu">
      <button class="hf-btn go" id="hf-h-cont" style="display:none">Continue</button>
      <button class="hf-btn go play" id="hf-h-play">Play</button>
      <button class="hf-btn" id="hf-h-heroes">Heroes <span class="hf-badge" id="hf-b-h" style="display:none">!</span></button>
      <button class="hf-btn" id="hf-h-sum">Summon <span class="hf-badge" id="hf-b-s" style="display:none">!</span></button>
      <button class="hf-btn" id="hf-h-tribe">Tribe <span class="hf-badge" id="hf-b-t" style="display:none">!</span></button>
    </div>
    <div class="ver">v${VERSION}</div>
  </div>
  <div class="hf-scr hf-page" id="hf-prep"><div class="top"><button class="hf-back" data-home>${IC.back}</button><h2 class="hf-title">Prepare</h2></div>
    <div class="hf-body"><div class="hf-panel hf-detail" style="width:min(320px,42%)">
      <div class="sub">Difficulty</div><div class="hf-diff" id="hf-p-diff"></div><div class="sub" id="hf-p-dd" style="min-height:34px"></div>
      <div class="sub">Your heroes</div><div class="hf-slots" id="hf-p-slots"></div>
      <div style="flex:1"></div><button class="hf-btn go" id="hf-p-go" style="min-height:52px;font-size:19px">Light the fire</button>
    </div><div class="hf-grid hf-scroll" id="hf-p-grid" style="flex:1"></div></div></div>
  <div class="hf-scr hf-page" id="hf-heroes"><div class="top"><button class="hf-back" data-home>${IC.back}</button><h2 class="hf-title">Heroes</h2><span class="hf-cur" id="hf-he-emb"></span></div>
    <div class="hf-body"><div class="hf-grid hf-scroll" id="hf-he-grid" style="flex:1"></div><div class="hf-panel hf-detail hf-scroll" id="hf-he-det"></div></div></div>
  <div class="hf-scr hf-page" id="hf-sum"><div class="top"><button class="hf-back" data-home>${IC.back}</button><h2 class="hf-title">Spirit Altar</h2><span class="hf-cur" id="hf-su-sh"></span></div>
    <div class="hf-body"><div class="hf-altar" id="hf-su-main"></div></div></div>
  <div class="hf-scr hf-page" id="hf-tribe"><div class="top"><button class="hf-back" data-home>${IC.back}</button><h2 class="hf-title">Tribe</h2><span class="hf-cur" id="hf-tr-emb"></span></div>
    <div class="hf-body"><div class="hf-scroll" id="hf-tr-list" style="flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:8px;align-content:start"></div></div></div>
  <div class="hf-scr" id="hf-hud">
    <div class="hf-tl"><div class="hf-phase" id="hf-u-ph"><span id="hf-u-phi"></span><span id="hf-u-pht"></span><span class="pb"><i id="hf-u-pb"></i></span></div>
      <div class="hf-row" style="gap:5px"><span class="hf-cur" id="hf-u-wood"></span><span class="hf-cur" id="hf-u-soul"></span><span class="hf-cur" id="hf-u-vill"></span></div></div>
    <div class="hf-fuel" id="hf-u-fuel"><div class="lab">HOLLOWFIRE</div><div class="fb"><i id="hf-u-fb"></i></div></div>
    <div class="hf-boss" id="hf-u-boss"><div class="lab" id="hf-u-bn"></div><div class="bb"><i id="hf-u-bb"></i></div></div>
    <div class="hf-tr"><button class="hf-sq" id="hf-u-spd">1x</button><button class="hf-sq" id="hf-u-pause">${IC.pause}</button></div>
    <div class="hf-heroes" id="hf-u-heroes"></div>
    <button class="hf-btn go hf-skip" id="hf-u-skip">Start night</button>
    <div class="hf-br"><button class="hf-feed" id="hf-u-feed">${IC.wood}<span>FEED</span><span>${FEED}</span></button>
      <button class="hf-nova" id="hf-u-nova"><div class="cd" id="hf-u-ncd"></div><span>SPIRIT<br>RING</span></button></div>
    <div class="hf-joy" id="hf-u-joy"><i></i></div>
    <div class="hf-down" id="hf-u-down"></div>
    <div class="hf-hint" id="hf-u-hint">Drag to<br>move</div>
    <div class="hf-banner" id="hf-u-ban"><h2 class="hf-title" id="hf-u-bt"></h2><p id="hf-u-bs"></p></div>
    <div class="hf-toast" id="hf-u-toast" style="opacity:0"></div>
    <div id="hf-u-arrows"></div>
    <div class="hf-panel hf-sheet" id="hf-u-sheet"></div>
  </div>
  <div class="hf-modal" id="hf-m-pause"><div class="hf-panel"><h2 class="hf-title">Paused</h2>
    <div class="hf-toggles" id="hf-m-tog"></div>
    <div class="hf-row" style="justify-content:center;gap:10px;margin-top:8px"><button class="hf-btn" id="hf-m-how">How to play</button><button class="hf-btn" id="hf-m-quit">Give up</button><button class="hf-btn blue" id="hf-m-res">Resume</button></div></div></div>
  <div class="hf-modal" id="hf-m-set"><div class="hf-panel"><h2 class="hf-title">Settings</h2><div class="hf-toggles" id="hf-m-tog2"></div><button class="hf-btn blue" data-close>Close</button></div></div>
  <div class="hf-modal" id="hf-m-end"><div class="hf-panel" id="hf-m-endp"></div></div>
  <div class="hf-modal" id="hf-m-how2"><div class="hf-panel"><h2 class="hf-title">How to play</h2><div class="hf-howto">
    <p><b>Keep the Hollowfire burning.</b> Its fuel is your light and your life: if it goes out, the night wins.</p>
    <p><b>Day:</b> villagers chop trees inside the light. Tap a glowing rune to build. Tap <b>Feed</b> to turn ${FEED} wood into fuel; more fuel means more light.</p>
    <p><b>Night:</b> monsters come out of the dark. Light burns and slows them. Drag anywhere to move the shaman; he attacks on his own. Tap <b>Spirit Ring</b> to blast everything close.</p>
    <p><b>Heroes</b> fight by themselves. Tap a hero's picture to make them follow you or guard the fire.</p>
    <p>Survive ${NIGHTS} nights. Embers and shards are kept win or lose: level heroes, summon new ones and grow your tribe.</p></div>
    <button class="hf-btn blue" data-close style="margin-top:8px">Got it</button></div></div>`;
  root.querySelectorAll('[data-home]').forEach(b => b.onclick = () => { app.sfx.tap(); show('home'); });
  root.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { app.sfx.tap(); b.closest('.hf-modal').classList.remove('on'); app.onModalClose && app.onModalClose(); });
  $('#hf-h-play').onclick = () => { app.sfx.tap(); show('prep'); };
  $('#hf-h-cont').onclick = () => { app.sfx.tap(); app.continueRun(); };
  $('#hf-h-heroes').onclick = () => { app.sfx.tap(); show('heroes'); };
  $('#hf-h-sum').onclick = () => { app.sfx.tap(); show('sum'); };
  $('#hf-h-tribe').onclick = () => { app.sfx.tap(); show('tribe'); };
  $('#hf-h-set').onclick = () => { app.sfx.tap(); toggles('#hf-m-tog2'); $('#hf-m-set').classList.add('on'); };
  $('#hf-p-go').onclick = () => { app.sfx.tap(); app.startRun(); };
  press($('#hf-u-pause'), () => { app.sfx.tap(); openPause(); });
  $('#hf-m-res').onclick = () => { app.sfx.tap(); $('#hf-m-pause').classList.remove('on'); app.pause(false); };
  $('#hf-m-quit').onclick = () => { app.sfx.tap(); $('#hf-m-pause').classList.remove('on'); app.giveUp(); };
  $('#hf-m-how').onclick = () => { app.sfx.tap(); $('#hf-m-how2').classList.add('on'); };
  press($('#hf-u-spd'), () => { app.sfx.tap(); app.cycleSpeed(); });
  // in-run buttons fire on press, not click: iOS drops clicks while another finger is on the joystick
  press($('#hf-u-nova'), () => app.act('nova'));
  press($('#hf-u-feed'), () => app.act('feed'));
  press($('#hf-u-skip'), () => app.act('skip'));
  for (const id of ['hf-u-nova', 'hf-u-feed', 'hf-u-skip', 'hf-u-spd', 'hf-u-pause']) $('#' + id).addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
}
export function openPause() { app.pause(true); toggles('#hf-m-tog'); $('#hf-m-pause').classList.add('on'); }
export function press(el, fn) {
  if (!el) return;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); });
  el.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
}
export function showHow() { $('#hf-m-how2').classList.add('on'); }
function toggles(sel) {
  const m = app.meta, el = $(sel), s = m.settings;
  const opts = [['sound', 'Sound'], ['music', 'Music'], ['gfx', 'Graphics']];
  el.innerHTML = opts.map(([k, n]) => `<button class="hf-btn sm ${k === 'gfx' ? (s.gfx === 'high' ? 'blue' : '') : s[k] ? 'blue' : ''}" data-k="${k}">${n}: ${k === 'gfx' ? (s.gfx === 'high' ? 'High' : 'Low') : s[k] ? 'On' : 'Off'}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'gfx') s.gfx = s.gfx === 'high' ? 'low' : 'high'; else s[k] = !s[k]; app.applySettings(); app.saveMeta(); toggles(sel); });
}

// ---------------------------------------------------------------- screens
let cur = '';
export function show(name) {
  cur = name; document.querySelectorAll('.hf-scr').forEach(s => s.classList.toggle('on', s.id === 'hf-' + name));
  if (name === 'home') home(); else if (name === 'prep') prep(); else if (name === 'heroes') heroes(); else if (name === 'sum') summonPage(); else if (name === 'tribe') tribe();
  app.onScreen && app.onScreen(name);
}
export const screen = () => cur;
const curStr = (ic, v) => `${IC[ic]}${Math.floor(v).toLocaleString()}`;
function home() {
  const m = app.meta;
  $('#hf-h-emb').innerHTML = curStr('ember', m.embers); $('#hf-h-sh').innerHTML = curStr('shard', m.shards);
  $('#hf-h-cont').style.display = app.hasRunSave() ? '' : 'none';
  $('#hf-b-h').style.display = heroBadge(m) ? '' : 'none';
  $('#hf-b-s').style.display = m.shards >= SUMMON.cost ? '' : 'none';
  $('#hf-b-t').style.display = anyAffordable(m) ? '' : 'none';
}
function cardHTML(id, o = {}) {
  const D = HEROES[id], own = app.meta.heroes[id];
  return `<div class="hf-card ${D.rar} ${own ? '' : 'locked'} ${o.sel ? 'sel' : ''}" data-id="${id}"><img src="${P[id] || ''}" alt=""><span class="rr" style="color:${RARITY[D.rar].color}">${D.rar}</span>${own ? `<span class="lv">Lv ${own.lv}</span>` : ''}${o.pick ? `<span class="pick">${o.pick}</span>` : ''}${o.badge ? '<span class="hf-badge" style="position:absolute;right:4px;bottom:24px">!</span>' : ''}<div class="nm">${own ? D.name : '???'}</div></div>`;
}
export function setPortraits(map) { Object.assign(P, map); if (cur && cur !== 'hud') show(cur); }
function prep() {
  const m = app.meta;
  $('#hf-p-diff').innerHTML = Object.entries(DIFFS).map(([k, d]) => `<button class="${m.diff === k ? 'on' : ''}" data-d="${k}">${d.name}</button>`).join('');
  $('#hf-p-diff').querySelectorAll('button').forEach(b => b.onclick = () => { app.sfx.tap(); m.diff = b.dataset.d; app.saveMeta(); prep(); });
  const best = m.best[m.diff];
  $('#hf-p-dd').innerHTML = ({ easy: 'Fewer, weaker monsters. 0.8x rewards.', normal: 'The intended challenge.', hard: 'Tougher, hungrier monsters. 1.5x rewards.' })[m.diff] + (best ? `<br>Best: ${best >= NIGHTS + 1 ? 'Victory' : 'night ' + best}` : '');
  const n = teamSize(m); m.team = m.team.filter(id => m.heroes[id]).slice(0, n);
  $('#hf-p-slots').innerHTML = Array.from({ length: n }, (_, i) => { const id = m.team[i]; return `<div class="hf-slot">${id ? `<img src="${P[id] || ''}">` : 'Empty'}</div>`; }).join('') + (n < 3 ? `<div class="hf-slot" style="opacity:.5;font-size:11px;text-align:center">Third slot:<br>Tribe upgrade</div>` : '');
  const owned = HERO_IDS.filter(id => m.heroes[id]);
  $('#hf-p-grid').innerHTML = owned.map(id => cardHTML(id, { sel: m.team.includes(id), pick: m.team.includes(id) ? m.team.indexOf(id) + 1 : 0 })).join('');
  $('#hf-p-grid').querySelectorAll('.hf-card').forEach(c => c.onclick = () => { app.sfx.tap(); const id = c.dataset.id, i = m.team.indexOf(id); if (i >= 0) m.team.splice(i, 1); else { if (m.team.length >= n) m.team.shift(); m.team.push(id); } app.saveMeta(); prep(); });
}
let selHero = 'bran';
function heroes() {
  const m = app.meta; $('#hf-he-emb').innerHTML = curStr('ember', m.embers);
  if (!m.heroes[selHero]) selHero = Object.keys(m.heroes)[0];
  $('#hf-he-grid').innerHTML = HERO_IDS.map(id => cardHTML(id, { sel: id === selHero, badge: m.heroes[id] && (canStar(m, id) || m.newHeroes.includes(id)) })).join('');
  $('#hf-he-grid').querySelectorAll('.hf-card').forEach(c => c.onclick = () => { app.sfx.tap(); selHero = c.dataset.id; heroes(); });
  const id = selHero, D = HEROES[id], own = m.heroes[id];
  if (own && m.newHeroes.includes(id)) { m.newHeroes = m.newHeroes.filter(x => x !== id); app.saveMeta(); }
  const mul = own ? heroMul(own.lv, own.stars) : 1, nmul = own ? heroMul(Math.min(MAX_LV, own.lv + 1), own.stars) : 1;
  const stars = own ? `<span class="hf-stars">${Array.from({ length: MAX_STARS }, (_, i) => `<i class="hf-star ${i < own.stars ? 'on' : ''}"></i>`).join('')}</span>` : '';
  const role = { melee: 'Melee', ranged: 'Ranged', healer: 'Healer', mage: 'Mage', tank: 'Tank' }[D.role];
  $('#hf-he-det').innerHTML = `<div class="hd"><img src="${P[id] || ''}" style="${own ? '' : 'filter:brightness(0) opacity(.55)'}"><div><h3 class="hf-title">${D.name}</h3><div class="sub">${D.title} · ${role}</div><div style="color:${RARITY[D.rar].color};font-weight:800;font-family:Cinzel,serif">${D.rar}</div>${stars}</div></div>
    ${own ? `<div class="hf-stat"><span>Level</span><b>${own.lv} / ${MAX_LV}</b></div>` : '<div class="sub">Not yet summoned. Find this hero at the Spirit Altar.</div>'}
    <div class="hf-stat"><span>Health</span><b>${Math.round(D.hp * mul)}${own && own.lv < MAX_LV ? ` <span style="color:#7dff9a">→ ${Math.round(D.hp * nmul)}</span>` : ''}</b></div>
    <div class="hf-stat"><span>Damage</span><b>${Math.round(D.dmg * mul)}${own && own.lv < MAX_LV ? ` <span style="color:#7dff9a">→ ${Math.round(D.dmg * nmul)}</span>` : ''}</b></div>
    <div class="hf-stat"><span>Attacks per second</span><b>${D.rate}</b></div>
    <div class="hf-skill"><b>${D.skill.name}</b> (every ${D.skill.cd} s): ${D.skill.desc}</div>
    ${own ? `<button class="hf-btn ${canLevel(m, id) ? 'go' : 'off'}" id="hf-he-lv">${own.lv >= MAX_LV ? 'Max level' : `Level up ${IC.ember}${lvCost(own.lv)}`}</button>
    <button class="hf-btn ${canStar(m, id) ? 'blue' : 'off'}" id="hf-he-st">${own.stars >= MAX_STARS ? 'Max stars' : `Star up (${own.dupes}/${starNeed(own.stars)} copies)`}</button>
    <div class="sub" style="font-size:12px">Each star: +15% health and damage. Copies come from summoning the same hero again.</div>` : ''}`;
  const lv = $('#hf-he-lv'), st = $('#hf-he-st');
  if (lv) lv.onclick = () => { if (app.levelHero(id)) { app.sfx.buy(); heroes(); } else app.sfx.deny(); };
  if (st) st.onclick = () => { if (app.starHero(id)) { app.sfx.ssr(); heroes(); } else app.sfx.deny(); };
}
function summonPage(reveal) {
  const m = app.meta; $('#hf-su-sh').innerHTML = curStr('shard', m.shards);
  const r = SUMMON.rates;
  $('#hf-su-main').innerHTML = (reveal ? `<div class="hf-reveal">${reveal.map((x, i) => `<div style="animation-delay:${i * 0.08}s;position:relative" class="hf-card ${x.rar}"><img src="${P[x.id] || ''}"><span class="rr" style="color:${RARITY[x.rar].color}">${x.rar}</span><div class="nm">${HEROES[x.id].name}</div>${x.isNew ? '<div class="new">NEW</div>' : '<div class="new" style="font-size:11px">+1 copy</div>'}</div>`).join('')}</div>` : '<div class="orb"></div><div class="hf-title" style="font-size:18px">Call a spirit from the Hollow</div>') +
    `<div class="hf-row" style="gap:12px"><button class="hf-btn ${m.shards >= SUMMON.cost ? 'blue' : 'off'}" id="hf-su-1">Summon x1 ${IC.shard}${SUMMON.cost}</button><button class="hf-btn ${m.shards >= SUMMON.cost10 ? 'go' : 'off'}" id="hf-su-10">Summon x10 ${IC.shard}${SUMMON.cost10}</button></div>
    <div class="hf-rates">R ${Math.round(r.R * 100)}% · SR ${Math.round(r.SR * 100)}% · SSR ${Math.round(r.SSR * 100)}% · SSR guaranteed in ${SUMMON.pity - m.pity} summon${SUMMON.pity - m.pity === 1 ? '' : 's'}</div>`;
  $('#hf-su-1').onclick = () => { const o = app.doSummon(1); if (!o) { app.sfx.deny(); return; } o.some(x => x.rar === 'SSR') ? app.sfx.ssr() : app.sfx.summon(); summonPage(o); };
  $('#hf-su-10').onclick = () => { const o = app.doSummon(10); if (!o) { app.sfx.deny(); return; } o.some(x => x.rar === 'SSR') ? app.sfx.ssr() : app.sfx.summon(); summonPage(o); };
}
function tribe() {
  const m = app.meta; $('#hf-tr-emb').innerHTML = curStr('ember', m.embers);
  $('#hf-tr-list').innerHTML = Object.entries(UPGRADES).map(([id, U]) => { const lv = m.ups[id] || 0, max = lv >= U.max;
    return `<div class="hf-up"><div class="tx"><b>${U.name}</b><span>${U.desc}</span><div class="hf-pips">${Array.from({ length: U.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
      <button class="hf-btn sm ${max ? 'off' : canUp(m, id) ? 'go' : 'off'}" data-u="${id}">${max ? 'Max' : `${IC.ember}${upCost(id, lv)}`}</button></div>`; }).join('');
  $('#hf-tr-list').querySelectorAll('button').forEach(b => b.onclick = () => { if (app.buyUp(b.dataset.u)) { app.sfx.buy(); tribe(); } else app.sfx.deny(); });
}

// ---------------------------------------------------------------- HUD
let heroEls = [], sheetPlot = -1, lastHud = {};
export function hudStart(S) {
  const box = $('#hf-u-heroes'); box.innerHTML = '';
  heroEls = S.heroes.map((hh, i) => { const el = h(`<button class="hf-hp"><img src="${P[hh.id] || ''}"><div class="md">GUARD</div><div class="hb"><i></i></div><div class="rs" style="display:none"></div></button>`);
    press(el, () => app.act('follow', i)); box.appendChild(el); return el; });
  closeSheet(); lastHud = {}; $('#hf-u-arrows').innerHTML = '';
  $('#hf-u-hint').style.display = app.meta.runs < 2 ? '' : 'none';
}
export function hideHint() { $('#hf-u-hint').style.display = 'none'; }
const setTxt = (id, v) => { if (lastHud[id] === v) return; lastHud[id] = v; $('#' + id).innerHTML = v; };
export function hud(S, speed) {
  const night = S.phase === 'night';
  setTxt('hf-u-phi', night ? IC.moon : IC.sun);
  setTxt('hf-u-pht', `${night ? 'Night' : 'Day'} ${S.night}/${NIGHTS}`);
  $('#hf-u-ph').classList.toggle('night', night);
  $('#hf-u-pb').style.width = Math.min(100, S.pt / S.plen * 100) + '%';
  setTxt('hf-u-wood', curStr('wood', S.wood)); setTxt('hf-u-soul', curStr('soul', S.souls)); setTxt('hf-u-vill', `${IC.vill}${S.vill.length}/${villagerCap(S)}`);
  $('#hf-u-fb').style.width = Math.max(0, S.fuel / S.fuelMax * 100) + '%';
  $('#hf-u-fuel').classList.toggle('low', S.fuel < S.fuelMax * 0.25);
  setTxt('hf-u-spd', speed + 'x');
  const sh = S.sh; $('#hf-u-ncd').style.setProperty('--p', (sh.nova > 0 ? sh.nova / SHAMAN.nova.cd * 100 : 0) + '%');
  $('#hf-u-nova').style.opacity = sh.dead > 0 ? 0.4 : 1;
  const dn = $('#hf-u-down'); dn.style.display = sh.dead > 0 ? 'block' : 'none'; if (sh.dead > 0) setTxt('hf-u-down', `The shaman fell<br><b>Back in ${Math.ceil(sh.dead)}</b>`);
  $('#hf-u-feed').classList.toggle('off', S.wood < FEED || S.fuel >= S.fuelMax - 0.5);
  $('#hf-u-skip').style.display = !night && S.pt > 1 && sheetPlot < 0 ? '' : 'none';
  S.heroes.forEach((hh, i) => { const el = heroEls[i]; if (!el) return; el.classList.toggle('follow', hh.follow); el.classList.toggle('dead', hh.dead > 0);
    el.querySelector('.md').textContent = hh.follow ? 'FOLLOW' : 'GUARD'; el.querySelector('.hb i').style.width = (hh.hp / hh.max * 100) + '%';
    const rs = el.querySelector('.rs'); rs.style.display = hh.dead > 0 ? '' : 'none'; if (hh.dead > 0) rs.textContent = Math.ceil(hh.dead); });
  // boss bar
  const boss = S.en.find(e => ENEMIES[e.type].boss && e.hp > 0);
  $('#hf-u-boss').style.display = boss ? 'block' : 'none';
  if (boss) { setTxt('hf-u-bn', ENEMIES[boss.type].name); $('#hf-u-bb').style.width = (boss.hp / boss.max * 100) + '%'; }
  if (sheetPlot >= 0) refreshSheetCosts(S);
}
let banT = 0;
export function banner(t, s, dur = 2600) { $('#hf-u-bt').textContent = t; $('#hf-u-bs').textContent = s || ''; const b = $('#hf-u-ban'); b.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => b.classList.remove('on'), dur); }
let toastT = 0;
export function toast(msg, dur = 1800) { const t = $('#hf-u-toast'); t.textContent = msg; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => t.style.opacity = 0, dur); }
export function arrows(list) { // list of screen points/angles where monsters come from
  const box = $('#hf-u-arrows'); box.innerHTML = '';
  for (const a of list) { const el = h(`<div class="hf-arrow"></div>`); el.style.left = a.x - 14 + 'px'; el.style.top = a.y - 13 + 'px'; el.style.transform = `rotate(${a.rot}rad)`; box.appendChild(el); }
  setTimeout(() => box.innerHTML = '', 4500);
}
export function joy(show, x, y, dx, dy) { const j = $('#hf-u-joy'); j.style.display = show ? 'block' : 'none'; if (!show) return; j.style.left = x - 55 + 'px'; j.style.top = y - 55 + 'px'; j.firstChild.style.transform = `translate(${dx}px,${dy}px)`; }

// ---------------------------------------------------------------- build sheet
export function openSheet(S, i) { sheetPlot = i; renderSheet(S); $('#hf-u-sheet').classList.add('on'); }
export function closeSheet() { sheetPlot = -1; $('#hf-u-sheet').classList.remove('on'); app && app.onSheetClose && app.onSheetClose(); }
export const sheetOpen = () => sheetPlot >= 0;
const costHTML = (c) => `${c[0] ? `<span>${IC.wood}${c[0]}</span>` : ''}${c[1] ? `<span>${IC.soul}${c[1]}</span>` : ''}`;
function renderSheet(S) {
  const el = $('#hf-u-sheet'), p = S.plots[sheetPlot], b = p && p.b;
  if (!b) {
    el.innerHTML = `<div class="hd"><b>Build</b><button class="hf-x" id="hf-s-x"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="#e9f1ff" stroke-width="2.4" stroke-linecap="round"/></svg></button></div><div class="hf-bl">${BUILD_ORDER.map(t => { const B = BUILDINGS[t]; return `<button class="hf-bc ${canAfford(S, B.cost[0]) ? '' : 'no'}" data-t="${t}"><div class="bi">${BIC[t]}</div><div class="bn">${B.name}</div><div class="bp">${costHTML(B.cost[0])}</div></button>`; }).join('')}</div>`;
    el.querySelectorAll('.hf-bc').forEach(c => { c.onclick = () => app.act('build', sheetPlot, c.dataset.t); c.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); });
  } else {
    const B = BUILDINGS[b.type], up = b.lv < 3 ? B.cost[b.lv] : null;
    el.innerHTML = `<div class="hd"><b>${B.name} · level ${b.lv}</b><button class="hf-x" id="hf-s-x"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="#e9f1ff" stroke-width="2.4" stroke-linecap="round"/></svg></button></div><div class="hf-binfo"><div class="bi">${BIC[b.type]}</div><div class="tx">${B.desc}<br>${statLine(b.type, b.lv)}${up ? `<br><span style="color:#7dff9a">Next: ${statLine(b.type, b.lv + 1)}</span>` : ''}</div>
      <div style="display:flex;flex-direction:column;gap:6px">${up ? `<button class="hf-btn sm ${canAfford(S, up) ? 'go' : 'off'}" id="hf-s-up">Upgrade ${costHTML(up)}</button>` : '<span class="sub">Max level</span>'}<button class="hf-btn sm" id="hf-s-del">Tear down +${IC.wood}${Math.floor(b.spent * 0.5)}</button></div></div>`;
    const u = $('#hf-s-up'); if (u) u.onclick = () => app.act('upgrade', sheetPlot);
    $('#hf-s-del').onclick = () => app.act('demolish', sheetPlot);
  }
  el.querySelectorAll('button').forEach(x => x.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }));
  $('#hf-s-x').onclick = () => { app.sfx.tap(); closeSheet(); };
  el.dataset.sig = sheetSig(S);
}
function statLine(t, lv) {
  const B = BUILDINGS[t], i = lv - 1;
  return ({ hut: `Room for ${B.cap[i]} villagers`, torch: `Light radius ${B.light[i]}`, tower: `Damage ${B.dmg[i]}, range ${B.range[i]}`, totem: `Damage ${B.dmg[i]}, ${B.jumps[i]} jumps every ${B.every[i]} s`, lodge: `Chopping +${Math.round(B.chop[i] * 100)}%`, well: `+${B.fuel[i]} fuel per second` })[t] + ` · health ${B.hp[i]}`;
}
const sheetSig = (S) => { const p = S.plots[sheetPlot]; const b = p && p.b; return (b ? b.type + b.lv : '-') + '|' + Math.min(S.wood, 999) + '|' + Math.min(S.souls, 999); };
function refreshSheetCosts(S) { const el = $('#hf-u-sheet'); if (el.dataset.sig !== sheetSig(S)) renderSheet(S); }
export function sheetRefresh(S) { if (sheetPlot >= 0) renderSheet(S); }

// ---------------------------------------------------------------- end of run
export function endScreen(S, rw, info) {
  const el = $('#hf-m-endp');
  el.innerHTML = `<h2 class="hf-title" style="color:${S.won ? '#ffd27a' : '#9fb4d0'}">${S.won ? 'The dawn is yours' : 'The flame went out'}</h2>
    <div class="sub" style="color:#8fa3c0">${S.won ? `All ${NIGHTS} nights survived on ${DIFFS[S.diff].name}` : `Survived ${info.nights} night${info.nights === 1 ? '' : 's'} on ${DIFFS[S.diff].name}`} · ${S.kills} monsters</div>
    <div class="hf-rw"><span>${IC.ember} +${rw.embers}</span><span>${IC.shard} +${rw.shards}</span></div>
    ${info.newBest ? '<div style="color:#7dff9a;font-weight:800;margin-bottom:6px">New best!</div>' : ''}
    <div class="hf-row" style="justify-content:center;gap:10px"><button class="hf-btn" id="hf-e-home">Home</button><button class="hf-btn" id="hf-e-he">Heroes</button><button class="hf-btn go" id="hf-e-again">Play again</button></div>`;
  $('#hf-m-end').classList.add('on');
  $('#hf-e-home').onclick = () => { app.sfx.tap(); $('#hf-m-end').classList.remove('on'); app.toHome(); };
  $('#hf-e-he').onclick = () => { app.sfx.tap(); $('#hf-m-end').classList.remove('on'); app.toHome(); show('heroes'); };
  $('#hf-e-again').onclick = () => { app.sfx.tap(); $('#hf-m-end').classList.remove('on'); app.toHome(); show('prep'); };
}
