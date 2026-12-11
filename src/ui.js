// Hollowfire — HTML interface: home hub, campaign, heroes, armory, summon, shop, quests, pass, tribe, HUD and build sheet.
import { VERSION, HEROES, HERO_IDS, BUILDINGS, BUILD_ORDER, DIFFS, SHAMAN, FEED, SUMMON, UPGRADES, upCost, MAX_LV, MAX_STARS, STAR_COST, heroMul, AWAKEN, awakenK, lvCost, ENEMIES,
  RARITY, GEAR_SLOTS, GEAR_RNAME, GEAR_RCOL, GEAR_MAXLV, gearLvCost, gearStats, CHAPTERS, STAGES, stageInfo, recPower, BLESSINGS, RUSH, MODE_UNLOCK, endlessReward, rushReward, WIN_GEMS,
  VB, VB_ORDER, VRES, vRate, storeCap, vCapLv, KEEP_STAGE, BUILDER2_GEMS, V_HOURS,
  LORDS, PLOT_KIND, nodePower, nodeReward, WORLD_UNLOCK_KEEP, EMBLEM_BONUS, EVENTS, ISLES,
  RAR_BATTLE, DAILY, towerFloor, towerReward, EXPED, ARENA, arenaLeague, arenaDelta, SEASON, seasonNeed, seasonStep, dailyReward, WEEKLY, weeklyBoss, weekEnds, weeklyStage, weeklyTiers, BOSS_SHOP, weeklyRivals, RANK_REWARD,
  TROOPS, TROOP_IDS, troopCap, troopK, WALL_PCT, towerDef, HERO_DEF, raidReward, RAID_LOSS,
  SKINS, skinCss,
  SHAMAN_MAX_LV, shamanLvCost, shamanMul, talentPoints, TALENTS, BRANCHES, SKILL2, MASKS, STAFFS, RESPEC_GEMS } from './data.js';
import { villagerCap, canAfford, costOf } from './sim.js';
import * as M from './meta.js';
import * as Cq from './cq_sim.js';
import { CQ } from './cq_sim.js';
import { FACTIONS, ELEMENTS, MONSTER_EL, EL_WEAK, FACTION_BONUS } from './heroes2.js';
import { newFight, stepFight, runFight } from './arena.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const IMG = (k) => `assets/ui/i_${k}.png`, PORT = (id) => `assets/ui/p_${id}.png`, BODY = (id) => `assets/ui/b_${id}.png`;
const SKF = (id) => { const h = app.meta && app.meta.heroes[id]; return h && h.skin ? `filter:${skinCss(h.skin)}` : ''; };
const I = (k, cls = 'ic') => `<img class="${cls}" src="${IMG(k)}" alt="">`;
const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e4 ? Math.floor(n / 1e3) + 'K' : Math.floor(n).toLocaleString('en-US');
const SVG = {
  back: '<svg width="22" height="22" viewBox="0 0 20 20"><path d="M13 3l-7 7 7 7" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  pause: '<svg width="18" height="18" viewBox="0 0 18 18"><rect x="3" y="2" width="4.5" height="14" rx="1.5" fill="#fff"/><rect x="10.5" y="2" width="4.5" height="14" rx="1.5" fill="#fff"/></svg>',
  gear: '<svg width="22" height="22" viewBox="0 0 20 20"><circle cx="10" cy="10" r="3" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3M4 4l2 2M14 14l2 2M4 16l2-2M14 6l2-2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  sun: '<svg width="18" height="18" viewBox="0 0 20 20"><circle cx="10" cy="10" r="4.5" fill="#fff8d0"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 20 20"><path d="M13 2a8 8 0 1 0 5 13A7 7 0 0 1 13 2z" fill="#fff"/></svg>',
  soul: '<svg viewBox="0 0 20 20"><path d="M10 2c3 4 6 6 6 10a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3 0-5 1-7z" fill="#6fd4ff"/><circle cx="8" cy="12" r="1.2" fill="#0a2a4a"/><circle cx="12" cy="12" r="1.2" fill="#0a2a4a"/></svg>',
  vill: '<svg viewBox="0 0 20 20"><circle cx="10" cy="6" r="3.5" fill="#f0c098"/><path d="M4 18c0-5 3-7 6-7s6 2 6 7z" fill="#c8843a"/></svg>',
  lock: '<svg width="22" height="22" viewBox="0 0 20 20"><rect x="4" y="9" width="12" height="9" rx="2" fill="#ddd"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" fill="none" stroke="#ddd" stroke-width="2.4"/></svg>',
};
const svgImg = (s) => `data:image/svg+xml,${encodeURIComponent(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}`;
const SOUL = svgImg(SVG.soul), VILL = svgImg(SVG.vill);
const BICON = { hut: 'i_chest_wood', torch: 'i_heart', tower: 'i_w_R', totem: 'i_shards', lodge: 'i_wood', well: 'i_gem' };
const SLOTL = { weapon: 'w', armor: 'a', helm: 'h', charm: 'c' };
const gearImg = (g) => IMG(`${SLOTL[g.slot]}_${g.rar}`);
const RW_IMG = { token: 'token', coupon: 'coupon', medals: 'medals', souls: 'souls', gold: 'gold', gems: 'gems', scrolls: 'scrolls', stones: 'stones', xp: 'xp', wood: 'wood', stone: 'stone', food: 'food' };
const VIMG = (id) => `assets/ui/v_${id}.png`;

let app = null;
export function init(a) {
  app = a; const root = $('#hf-ui');
  root.innerHTML = `
  <div class="hf-scr" id="hf-home">
    <div class="top"><div class="me"><div class="av"><img src="${PORT('shaman')}"></div><div><div class="nm T">Hollow Shaman</div><div class="pw"><img src="${IMG('power')}"><span id="hf-pw"></span></div></div></div>
      <div class="vres" id="hf-vres"></div><div class="curs" id="hf-curs"></div><button class="sq" id="hf-set" style="margin-top:2px">${SVG.gear}</button></div>
    <div class="side l">
      <button class="ib" data-go="login"><div class="bb"><img src="${IMG('chest_gold')}"></div><div class="lb">Login</div></button>
      <button class="ib" data-go="quests"><div class="bb"><img src="${IMG('book')}"></div><div class="lb">Quests</div></button>
      <button class="ib" data-go="pass"><div class="bb"><img src="${IMG('xp')}"></div><div class="lb">Pass</div></button>
      <button class="ib" data-go="shop"><div class="bb"><img src="${IMG('gems')}"></div><div class="lb">Shop</div></button>
    </div>
    <div class="side r">
      <button class="ib" data-go="heroes"><div class="bb"><img src="${PORT('kael')}" style="border-radius:12px;width:48px;height:48px"></div><div class="lb">Heroes</div></button>
      <button class="ib" data-go="summon"><div class="bb"><img src="${IMG('scrolls')}"></div><div class="lb">Summon</div></button>
      <button class="ib" data-go="armory"><div class="bb"><img src="${IMG('w_L')}"></div><div class="lb">Armory</div></button>
      <button class="ib" data-go="village"><div class="bb"><img src="${VIMG('keep')}"></div><div class="lb">Village</div></button>
    </div>
    <button class="hf-seb" data-go="event" id="hf-seb"></button>
    <button class="afk" id="hf-afk"><img src="${IMG('chest_open')}"><span class="T" id="hf-afkt" style="font-size:15px"></span></button><button class="bchip" id="hf-bchip"></button>
    <div class="battle"><div style="display:flex;gap:8px"><button class="B o" id="hf-battle">Battle</button><button class="B g" id="hf-worldb">World</button></div><div class="st" id="hf-stage"></div></div>
    <button class="B x sm" id="hf-cont" style="position:absolute;right:calc(var(--sr) + 84px);bottom:calc(var(--sb) + 18px);display:none">Continue run</button>
    <div class="ver">v${VERSION}</div>
  </div>
  ${page('map', 'Campaign', `<div class="chap" id="hf-chaps"></div><div class="map" id="hf-mapv"></div>`)}
  ${page('heroes', 'Heroes', `<div class="grid scroll" id="hf-hgrid" style="flex:1"></div><div class="P hdet" id="hf-hdet"></div>`)}
  ${page('armory', 'Armory', `<div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:0"><div class="tabs" id="hf-atabs"></div><div class="P2 gtgrid scroll" id="hf-agrid" style="flex:1"></div></div><div class="P" style="width:230px;padding:12px;display:flex;flex-direction:column;gap:8px" id="hf-aside"></div>`)}
  ${page('summon', 'Spirit Altar', `<div class="P" style="flex:1;position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px" id="hf-sum"></div>`)}
  ${page('shop', 'Shop', `<div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:0"><div class="tabs" id="hf-stabs"></div><div class="P2 hscroll" id="hf-shopv" style="flex:1;display:flex;gap:12px;padding:14px;align-items:center"></div></div>`)}
  ${page('quests', 'Daily Quests', `<div class="P scroll" style="flex:1;padding:10px;display:flex;flex-direction:column;gap:6px" id="hf-questsv"></div>`)}
  ${page('event', 'Season Event', `<div class="P" style="flex:1;padding:8px 10px;display:flex;flex-direction:column;gap:6px;min-width:0" id="hf-eventv"></div>`)}
  ${page('pass', 'Spirit Pass', `<div class="P" style="flex:1;padding:10px;display:flex;flex-direction:column;gap:8px;min-width:0" id="hf-passv"></div>`)}
  <div class="hf-scr" id="hf-cq"><div class="hf-cqtop"><div id="hf-cqres"></div><div class="sp"></div><span class="T" id="hf-cqt">0:00</span><button class="B x sm" id="hf-cqsp">1x</button><button class="sq" id="hf-cqmenu">${SVG.pause || 'II'}</button></div>
    <div class="hf-cqside"><button class="B p sm" id="hf-cqarmy">Army</button><button class="B g sm" id="hf-cqidle">Idle</button><button class="B x sm" id="hf-cqhome">Base</button></div>
    <div class="hf-cqbox" id="hf-cqbox"></div><canvas id="hf-cqmini" class="hf-cqmini" width="200" height="200"></canvas><div class="hf-cqguide" id="hf-cqguide"></div><button class="hf-cqalert" id="hf-cqalert">!</button>
    <div class="hf-cqp" id="hf-cqp"></div><div class="hf-cqmsg" id="hf-cqmsg"></div></div>
  <div class="hf-scr pg3" id="hf-world"><div id="hf-wlab"></div><div class="hd"><button class="back" data-home>${SVG.back}</button><span class="ribbon">World</span><div class="curs" data-curs></div></div>
    <div class="P wside scroll" id="hf-wside"></div><button class="sq wtog" id="hf-wtog">${SVG.back}</button><div class="whint">Drag to explore · pinch to zoom</div></div>
  <div class="hf-scr pg3" id="hf-village"><div id="hf-vlab"></div><div class="hd"><button class="back" data-home>${SVG.back}</button><span class="ribbon">Village</span><div class="vres" id="hf-vres2"></div><div class="curs" data-curs></div></div>
    <button class="bchip" id="hf-bchip2"></button><div class="vbtns"><button class="B o sm" id="hf-vcall">Collect all</button><button class="B sm" id="hf-vlist">Buildings</button></div><div class="whint">Drag to look around · tap a building</div></div>
  ${page('shaman', 'Shaman', `<div class="P hf-shl" id="hf-shl"></div><div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:0"><div class="tabs" id="hf-shtabs"></div><div class="P2 scroll" id="hf-shb" style="flex:1;padding:8px"></div></div>`)}
  ${page('army', 'Barracks', `<div class="P hf-arl" id="hf-arl"></div><div class="P2 scroll" id="hf-arr" style="flex:1;padding:10px;display:flex;flex-direction:column;gap:8px"></div>`)}
  ${page('tribe', 'Village', `<div class="scroll" style="flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;align-content:start" id="hf-tribev"></div>`)}
  <div class="hf-scr" id="hf-hud">
    <div class="tl"><div class="phase" id="hf-ph"><span class="pi" id="hf-phi"></span><span id="hf-pht"></span><span class="pb"><i id="hf-pb"></i></span></div>
      <div class="res"><span class="pill nop" id="hf-wood"></span><span class="pill nop" id="hf-soul"></span><span class="pill nop" id="hf-vill"></span></div></div>
    <div class="fuel" id="hf-fuel"><div class="lab">HOLLOWFIRE</div><div class="fb"><i id="hf-fb"></i></div></div>
    <div class="boss" id="hf-boss"><div class="lab" id="hf-bn"></div><div class="bb"><i id="hf-bb"></i></div></div>
    <div class="tr"><button class="sq" id="hf-spd">1x</button><button class="sq" id="hf-pause">${SVG.pause}</button></div>
    <div class="heroes" id="hf-hudh"></div>
    <button class="B g skip" id="hf-skip">Start night</button>
    <div class="br"><button class="feed" id="hf-feed"><img src="${IMG('wood')}"><span>FEED</span><span>${FEED}</span></button><button class="nova hf-s2" id="hf-s2" style="display:none"><div class="cd" id="hf-s2cd"></div><span id="hf-s2n"></span></button><button class="nova" id="hf-nova"><div class="cd" id="hf-ncd"></div><span>SPIRIT<br>RING</span></button></div>
    <div class="joy" id="hf-joy"><i></i></div><div class="down" id="hf-down"></div>
    <div class="hint" id="hf-hint">Drag to<br>move</div>
    <div class="ban" id="hf-ban"><h2 class="T" id="hf-bt"></h2><p id="hf-bs"></p></div>
    <div class="toast" id="hf-toast" style="opacity:0"></div><div id="hf-arrows"></div>
    <div class="P hf-sheet" id="hf-sheet"></div>
  </div>
  ${modal('exp', 'Expeditions')}${modal('codex', 'Collection Book')}${modal('expp', '')}${modal('arb', '')}${modal('ev', '')}${modal('deal', '')}${modal('confirm', '')}${modal('sites', '')}${modal('vb', '')}${modal('wnode', '')}${modal('wrep', '')}${modal('bless', 'Choose a blessing')}${modal('stage', '')}${modal('reward', 'Rewards')}${modal('end', '')}${modal('login', 'Daily Login')}${modal('set', 'Settings')}${modal('pause', 'Paused')}${modal('how', 'How to play')}${modal('pick', 'Equip')}${modal('item', '')}`;
  $('#hf-map .hd .ribbon').outerHTML = '<div class="tabs" id="hf-mtabs"></div>'; $('#hf-quests .hd .ribbon').outerHTML = '<div class="tabs" id="hf-qtabs"></div>';
  $('#hf-hud .res').insertAdjacentHTML('beforeend', '<span class="pill nop" id="hf-loot" style="display:none"></span>');
  root.insertAdjacentHTML('beforeend', '<div id="hf-dn"></div>');
  $$('[data-home]').forEach(b => b.onclick = () => { app.sfx.tap(); show('home'); });
  $('#hf-tribe .back').onclick = () => { app.sfx.tap(); show('village'); };
  $$('[data-go]').forEach(b => b.onclick = () => { app.sfx.tap(); const g = b.dataset.go; if (g === 'login') openLogin(); else show(g); });
  $$('.M .xb').forEach(b => b.onclick = () => { app.sfx.tap(); closeModal(b.closest('.M').id.slice(4)); });
  $('#hf-home .me').onclick = () => { app.sfx.tap(); show('shaman'); };
  $('#hf-battle').onclick = () => { app.sfx.tap(); show('map'); };
  $('#hf-worldb').onclick = () => { if (!M.wOpen(app.meta)) { app.sfx.deny(); toast(`Raise the Keep to level ${WORLD_UNLOCK_KEEP} to open the world map`); return; } app.sfx.tap(); show('world'); };
  $('#hf-cont').onclick = () => { app.sfx.tap(); app.continueRun(); };
  $('#hf-set').onclick = () => { app.sfx.tap(); openSettings(); };
  $('#hf-afk').onclick = () => { const got = M.vCollect(app.meta); const list = Object.entries(got).map(([k, n]) => ({ k, n })); if (!list.length) { app.sfx.deny(); toast(M.vFullAny(app.meta) ? 'The Storehouse is full: raise it to hold more' : 'Nothing to collect yet'); return; } app.sfx.buy(); app.saveMeta(); rewards(list, 'Collected'); home(); };
  $('#hf-bchip').onclick = () => { app.sfx.tap(); show('village'); const j = app.meta.village.jobs[0]; if (j) openVB(j.id); };
  $('#hf-bchip2').onclick = () => { app.sfx.tap(); const j = app.meta.village.jobs[0]; if (j) openVB(j.id); else show('tribe'); };
  $('#hf-vlist').onclick = () => { app.sfx.tap(); show('tribe'); };
  $('#hf-vcall').onclick = () => { const got = M.vCollect(app.meta); const list = Object.entries(got).map(([k, n]) => ({ k, n })); if (!list.length) { app.sfx.deny(); toast(M.vFullAny(app.meta) ? 'The Storehouse is full: raise it to hold more' : 'Nothing to collect yet'); return; } app.sfx.buy(); app.saveMeta(); rewards(list, 'Collected'); villageView(); };
  $('#hf-wtog').onclick = () => { app.sfx.tap(); $('#hf-world').classList.toggle('closed'); };
  press($('#hf-nova'), () => app.act('nova')); press($('#hf-s2'), () => app.act('s2')); press($('#hf-feed'), () => app.act('feed')); press($('#hf-skip'), () => app.act('skip'));
  press($('#hf-spd'), () => { app.sfx.tap(); app.cycleSpeed(); }); press($('#hf-pause'), () => { app.sfx.tap(); openPause(); });
  setInterval(() => { if (cur === 'home') homeTick(); if (cur === 'shop') shopTick(); if (cur === 'army') armyTick(); const dm = $('#hf-mdeal.on [data-hot]'); if (dm) { const left = +dm.dataset.hot - Date.now(); dm.textContent = `Ends in ${mmss(left)}`; if (left <= 0) closeModal('deal'); } }, 1000);
}
const page = (id, title, body) => `<div class="hf-scr pg" id="hf-${id}"><div class="hd"><button class="back" data-home>${SVG.back}</button><span class="ribbon">${title}</span><div class="curs" data-curs></div></div><div class="bd">${body}</div></div>`;
const modal = (id, title) => `<div class="M" id="hf-m${id}"><div class="P"><span class="ribbon" ${title ? '' : 'style="display:none"'}>${title}</span><button class="xb">${SVG.x}</button><div class="mb"></div></div></div>`;
function openModal(id, html, title) { const m = $(`#hf-m${id}`); m.querySelector('.mb').innerHTML = html; if (title !== undefined) { const r = m.querySelector('.ribbon'); r.textContent = title; r.style.display = title ? '' : 'none'; } m.classList.add('on'); return m; }
function closeModal(id) { $(`#hf-m${id}`).classList.remove('on'); if (id === 'how' && app.onHowClose) { app.onHowClose(); app.onHowClose = null; } if (id === 'pause') app.pause(false); if (id === 'reward') nextReward(); if (id === 'vb') vbOpen = null; if (cur && cur !== 'hud') show(cur); }
export function press(el, fn) { if (!el) return; el.style.touchAction = 'none'; el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); }); el.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); }
const curPills = (m) => `<span class="pill"><img src="${IMG('gold')}">${fmt(m.gold)}<b class="plus" data-shop="gold">+</b></span><span class="pill"><img src="${IMG('gems')}">${fmt(m.gems)}<b class="plus" data-shop="deals">+</b></span>`;
function bindPlus(root) { $$('[data-shop]', root).forEach(b => b.onclick = (e) => { e.stopPropagation(); app.sfx.tap(); shopTab = b.dataset.shop === 'gold' ? 'gold' : 'deals'; show('shop'); }); }
function curs() { $$('[data-curs]').forEach(c => { c.innerHTML = curPills(app.meta); bindPlus(c); }); const hc = $('#hf-curs'); hc.innerHTML = curPills(app.meta); bindPlus(hc); }

// ---------------------------------------------------------------- screens
let cur = '';
export function show(name) {
  cur = name; $$('.hf-scr').forEach(s => s.classList.toggle('on', s.id === 'hf-' + name));
  if (name !== 'hud') curs();
  ({ home, map, heroes, armory, summon: summonPage, shop, quests, pass, tribe, world, village: villageView, shaman: shamanPage, army: armyPage, event: eventPage }[name] || (() => {}))();
  app.onScreen && app.onScreen(name);
}
export const screen = () => cur;
function home() {
  const m = app.meta, B = M.badges(m);
  evButton();
  $('#hf-pw').textContent = fmt(M.teamPower(m));
  $('#hf-stage').textContent = `Stage ${stageInfo(m.stage).name} · ${stageInfo(m.stage).chapter.name}`;
  $('#hf-cont').style.display = app.hasRunSave() ? '' : 'none';
  for (const [sel, on] of [['#hf-battle', B.battle], ['#hf-worldb', B.world]]) { const bb = $(sel); let bd = bb.querySelector('.badge'); if (on && !bd) bb.appendChild(h('<span class="badge">!</span>')); if (!on && bd) bd.remove(); }
  $('#hf-worldb').classList.toggle('x', !M.wOpen(m));
  for (const [k, v] of Object.entries({ login: B.login, quests: B.quests, pass: B.pass, shop: B.shop, heroes: B.heroes, summon: B.summon, armory: B.gear, tribe: B.village })) {
    const b = $(`.ib[data-go="${k}"]`); if (!b) continue; let bd = b.querySelector('.badge'); if (v && !bd) b.appendChild(h('<span class="badge">!</span>')); if (!v && bd) bd.remove(); }
  homeTick(); setTimeout(() => { if (cur === 'home') maybeDeal(); }, 700);
  { const me = $('#hf-home .me'), on = M.talentFree(m) > 0 || M.shamanCanLevel(m); let bd = me.querySelector('.badge'); if (on && !bd) me.appendChild(h('<span class="badge">!</span>')); if (!on && bd) bd.remove(); }
}
const VRI = (k) => k === 'stones' ? IMG('stones') : k === 'scrolls' ? IMG('scrolls') : IMG(k);
function homeTick() {
  const m = app.meta, P = M.vPending(m), cap = M.vCap(m);
  { const now = Date.now(), F = M.flash(m, now), D = M.popDeal(m, now) || F, b = $('.ib[data-go="shop"]'); let c = b.querySelector('.hf-flc');
    if (D && !c) { c = h('<span class="hf-flc"></span>'); b.appendChild(c); } if (!D && c) c.remove(); if (D) c.textContent = `${D === F ? 'FLASH' : 'DEAL'} ${mmss(D.ends - now)}`;
    if (D && !$('.M.on') && ((D === F && !m.flash.seen) || (D !== F && !m.pop.seen))) maybeDeal(); }
  { const rc = m.world.raid.cur, b = $('#hf-worldb'); let c = b.querySelector('.hf-flc'); if (rc && !c) { c = h('<span class="hf-flc"></span>'); b.appendChild(c); } if (!rc && c) c.remove(); if (rc) c.textContent = `RAID ${dur((rc.arrive - Date.now()) / 1000)}`; if (rc && !rc.seen) raidAlert(); }
  const show2 = ['wood', 'stone', 'food', 'gold'].filter(k => P[k] >= 1);
  $('#hf-afk').style.display = 'none';
  $('#hf-vres').innerHTML = VRES.map(k => `<span class="pill nop ${m.village.res[k] >= cap ? 'full' : ''}"><img src="${IMG(k)}">${fmt(m.village.res[k])}<small>/${fmt(cap)}</small></span>`).join('');
  const j = m.village.jobs[0];
  $('#hf-bchip').innerHTML = j ? `<img src="${VIMG(j.id)}"><span><b>${VB[j.id].name} → ${j.to}</b><i class="pb"><i style="width:${Math.min(100, 100 - (j.until - Date.now()) / 10 / j.total)}%"></i></i><small>${dur((j.until - Date.now()) / 1000)}</small></span>` : `<img src="${VIMG('keep')}"><span><b>Builder free</b><small>${M.vAnyUp(m) ? 'Tap to build' : 'Collect resources'}</small></span>`;
  $('#hf-bchip').classList.toggle('idle', !j && M.vAnyUp(m));
}
function villageView() {
  const m = app.meta, cap = M.vCap(m);
  $('#hf-vres2').innerHTML = VRES.map(k => `<span class="pill nop ${m.village.res[k] >= cap ? 'full' : ''}"><img src="${IMG(k)}">${fmt(m.village.res[k])}<small>/${fmt(cap)}</small></span>`).join('');
  const j = m.village.jobs[0], bc = $('#hf-bchip2');
  bc.innerHTML = j ? `<img src="${VIMG(j.id)}"><span><b>${VB[j.id].name} → ${j.to}</b><i class="pb"><i style="width:${Math.min(100, 100 - (j.until - Date.now()) / 10 / j.total)}%"></i></i><small>${dur((j.until - Date.now()) / 1000)}</small></span>` : `<img src="${VIMG('keep')}"><span><b>Builder free</b><small>${M.vAnyUp(m) ? 'Tap a building to raise it' : 'Collect resources'}</small></span>`;
  bc.classList.toggle('idle', !j && M.vAnyUp(m));
}
function collectOne(id, el) {
  const got = M.vCollect(app.meta, Date.now(), id), list = Object.entries(got);
  if (!list.length) { app.sfx.deny(); toast(M.vFull(app.meta, id) ? 'The Storehouse is full: raise it to hold more' : 'Nothing yet'); return; }
  app.sfx.buy(); app.saveMeta(); const r = el.getBoundingClientRect();
  list.forEach(([k, n], i) => { const f = h(`<div class="vfly"><img src="${VRI(k)}">+${fmt(n)}</div>`); f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top - 30 - i * 24 + 'px'; document.body.appendChild(f); setTimeout(() => f.remove(), 1100); });
  el.dataset.sig = ''; home();
}
export function refreshHome() { if (cur === 'home') home(); if (cur === 'village') villageView(); if (cur === 'tribe') tribe(); if (cur === 'world') worldTick(); if ($('#hf-mvb').classList.contains('on') && vbOpen) vbTick(); }
const dur = (sec) => { sec = Math.max(0, Math.ceil(sec)); if (sec >= 172800) return `${Math.floor(sec / 86400)}d ${Math.floor(sec % 86400 / 3600)}h`; const h = Math.floor(sec / 3600), mm = Math.floor(sec % 3600 / 60), ss = sec % 60; return h ? `${h}h ${String(mm).padStart(2, '0')}m` : mm ? `${mm}m ${String(ss).padStart(2, '0')}s` : `${ss}s`; };
// labels over the village buildings: level, timer, a bubble when something waits
let vlab = {};
export function vLabels(pos) {
  const m = app.meta, box = $('#hf-vlab'); if (!box) return; const now = Date.now(), P = M.vPending(m, now);
  for (const id of VB_ORDER) {
    const lv = m.village.b[id]; let el = vlab[id];
    if (!lv) { if (el) el.style.display = 'none'; continue; }
    if (!el) { el = vlab[id] = h(`<button class="vl"></button>`); box.appendChild(el); el.onclick = (e) => { if (e.target.closest('.bub')) { collectOne(id, el); return; } app.sfx.tap(); openVB(id); }; }
    const p = pos(id), j = M.vJob(m, id), can = !j && M.vCanUp(m, id, now).ok, pend = P.by[id] || 0, full = M.vFull(m, id, now);
    el.style.display = ''; el.style.left = p.x + 'px'; el.style.top = (p.y + 6) + 'px';
    const sig = `${lv}|${j ? dur((j.until - now) / 1000) : ''}|${can}|${pend >= 1 ? Math.floor(Math.log10(pend + 1) * 3) : 0}|${full}`;
    if (el.dataset.sig === sig) continue; el.dataset.sig = sig;
    el.innerHTML = `<span class="lvb">${lv}</span>${j ? `<span class="tm">${dur((j.until - now) / 1000)}</span>` : ''}${can ? '<span class="up">▲</span>' : ''}${!j && pend >= 1 && VB[id].prod ? `<span class="bub ${full ? 'full' : ''}"><img src="${VRI(VB[id].prod)}"></span>` : ''}`;
  }
}
export function setLoad(p) { const b = $('#hf-lbar'); if (b) b.style.width = Math.round(p * 100) + '%'; }

// ---------- campaign ----------
let chap = 0, mapMode = 'stage';
function map() {
  const m = app.meta; if (chap === 0) chap = stageInfo(m.stage).c;
  $('#hf-mtabs').innerHTML = [['stage', 'Campaign'], ['conquest', 'Conquest'], ['daily', 'Daily'], ['tower', 'Spire'], ['arena', 'Arena'], ['weekly', 'Weekly'], ['endless', 'Endless'], ['rush', 'Rush']].map(([k, n]) => `<button class="${mapMode === k ? 'on' : ''}" data-mm="${k}">${n}${k !== 'stage' && !M.modeOpen(m, k) ? ' ' + SVG.lock.replace('width="22" height="22"', 'width="14" height="14"') : ''}</button>`).join('');
  $$('#hf-mtabs [data-mm]').forEach(b => b.onclick = () => { const k = b.dataset.mm; if (k !== 'stage' && !M.modeOpen(m, k)) { app.sfx.deny(); toast(`Reach stage ${stageInfo(MODE_UNLOCK[k]).name} to unlock`); return; } app.sfx.tap(); mapMode = k; map(); });
  if (mapMode === 'weekly') return weeklyPanel();
  if (mapMode === 'daily') return dailyPanel();
  if (mapMode === 'tower') return towerPanel();
  if (mapMode === 'arena') return arenaPanel();
  if (mapMode === 'conquest') return conquestPanel();
  if (mapMode !== 'stage') return modePanel(mapMode);
  $('#hf-chaps').innerHTML = CHAPTERS.map((C, i) => { const n0 = i * 10 + 1, open = m.stage >= n0, st = Array.from({ length: 10 }, (_, k) => M.bestStars(m, n0 + k)).reduce((a, b) => a + b, 0);
    return `<button class="P2 hf-chb" data-c="${i + 1}" style="${chap === i + 1 ? 'border-color:#ffd257;box-shadow:0 0 12px rgba(255,210,90,.5)' : ''};${open ? '' : 'opacity:.5'}"><div class="T" style="font-size:14px">${i + 1}. ${C.name}</div><div class="sub" style="font-size:11px">${open ? `${st}/30 stars` : 'Locked'}</div></button>`; }).join('') +
    starChestBox(m);
  const scb = $('#hf-schest'); if (scb) scb.onclick = () => { const out = M.claimStarChest(m); if (!out) { app.sfx.deny(); toast(`Collect ${M.STAR_CHEST} stars for each chest: win stages on any difficulty`); return; } app.sfx.ssr(); app.saveMeta(); rewards(out, 'Star chest'); map(); curs(); };
  $$('#hf-chaps [data-c]').forEach(b => b.onclick = () => { const c = +b.dataset.c; if (m.stage < (c - 1) * 10 + 1) { app.sfx.deny(); toast('Clear the previous chapter first'); return; } app.sfx.tap(); chap = c; map(); });
  const C = CHAPTERS[chap - 1], el = $('#hf-mapv'); el.className = 'map ' + C.theme; $('#hf-chaps').style.display = '';
  const pts = Array.from({ length: 10 }, (_, k) => ({ x: 7 + k * 9.6, y: k % 2 ? 30 + (k % 4 === 1 ? 0 : 6) : 70 - (k % 4 === 0 ? 0 : 6) }));
  el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M${pts.map(p => `${p.x} ${p.y}`).join(' L')}" fill="none" stroke="rgba(255,230,160,.55)" stroke-width="1.4" stroke-dasharray="2 2" vector-effect="non-scaling-stroke" style="stroke-width:5px"/></svg>` +
    pts.map((p, k) => { const n = (chap - 1) * 10 + k + 1, I2 = stageInfo(n), open = M.unlocked(m, n), stars = M.bestStars(m, n);
      return `<button class="node ${I2.boss ? 'boss' : ''} ${open ? '' : 'lock'} ${n === m.stage ? 'cur' : ''}" data-n="${n}" style="left:${p.x}%;top:${p.y}%">${!open ? SVG.lock : I2.boss ? `<img src="${IMG('skull')}">` : I2.name}${open ? `<span class="stars">${[1, 2, 3].map(s => `<i class="star ${s <= stars ? 'on' : ''}"></i>`).join('')}</span>` : ''}</button>`; }).join('');
  $$('#hf-mapv .node').forEach(b => b.onclick = () => { const n = +b.dataset.n; if (!M.unlocked(m, n)) { app.sfx.deny(); toast('Clear the stage before it first'); return; } app.sfx.tap(); openStage(n); });
}
function starChestBox(m) {
  const tot = M.totalStars(m), need = (m.starChests + 1) * M.STAR_CHEST, ready = M.canStarChest(m), into = tot - m.starChests * M.STAR_CHEST;
  return `<button class="P2" id="hf-schest" style="padding:6px 8px;margin-top:auto;display:flex;align-items:center;gap:6px;text-align:left;${ready ? 'border-color:#ffd257;box-shadow:0 0 14px rgba(255,210,90,.6)' : ''}"><img src="${IMG(ready ? 'chest_gold' : 'chest_silver')}" style="width:38px;height:38px;${ready ? 'animation:hfbob 1s infinite' : ''}"><div style="flex:1"><div class="T" style="font-size:13px">${ready ? 'Open chest!' : 'Star chest'}</div><div class="sbar" style="height:12px;margin-top:3px"><i style="width:${Math.min(100, into / M.STAR_CHEST * 100)}%"></i><span style="font-size:9px">${Math.min(tot, need)}/${need}</span></div></div></button>`;
}
// ---------- endless nights / boss rush ----------
function dailyPanel() {
  const m = app.meta, now = Date.now(), DI = M.dailyInfo(m, now), left = M.dailyLeft(m, now), D = M.dailyState(m, now), R = dailyReward(DI.stage, DAILY.nights, true), H = HEROES[DI.hero];
  $('#hf-chaps').style.display = 'none';
  const el = $('#hf-mapv'); el.className = 'map marsh'; const tom = new Date(now); tom.setUTCHours(24, 0, 0, 0);
  el.innerHTML = `<div class="P" style="position:absolute;inset:6px;padding:8px 12px;display:flex;gap:12px;background:rgba(20,14,40,.9)">
    <div style="flex:1;display:flex;flex-direction:column;gap:5px;min-width:0">
      <div class="T" style="font-size:20px">Daily Dungeon: <span style="color:#7dffea">${DI.twist.name}</span></div>
      <div class="sub" style="font-size:12px">${DI.twist.desc} Survive ${DAILY.nights} nights at stage ${stageInfo(DI.stage).name} strength. A new twist and featured hero in <b>${dur((tom - now) / 1000)}</b>.</div>
      <div class="hf-wkstats"><div><div class="sub">Tries</div><b>${left}/${DAILY.tries + D.extra}</b></div><div><div class="sub">Team power</div><b>${fmt(M.teamPower(m))}</b></div><div><div class="sub">Rec</div><b>${fmt(recPower(DI.stage))}</b></div></div>
      <div class="sub">Win: ${I('shards')}${R.shards} ${H.name} shards, ${I('gold')}${fmt(R.gold)}, ${I('gems')}${R.gems}${R.gear ? ', gear' : ''} (less if you fall)</div>
      <div style="display:flex;gap:6px;align-items:center;margin-top:auto">${left > 0 ? '<button class="B r" id="hf-dygo">Enter</button>' : `<button class="B p sm" id="hf-dybuy">Extra try ${I('gems')}${M.DAILY_TRY_GEMS}</button>`}</div>
    </div>
    <div class="hf-dyhero"><div class="sub">Today's hero</div><img src="${BODY(DI.hero)}"><b class="T">${H.name}</b><span class="rar" style="color:${RARITY[H.rar].color}">${H.rar}</span><span class="sub" style="font-size:11px">${m.heroes[DI.hero] ? `You have ${m.heroes[DI.hero].shards} shards` : 'Collect shards to unlock'}</span></div></div>`;
  const go = $('#hf-dygo'); if (go) go.onclick = () => { app.sfx.tap(); app.startDaily(); };
  const buy = $('#hf-dybuy'); if (buy) buy.onclick = () => confirmIt('Extra try?', 'Buy one more Daily Dungeon try for today?', { gems: M.DAILY_TRY_GEMS }, () => { if (!M.dailyBuyTry(m)) { app.sfx.deny(); toast(`Need ${M.DAILY_TRY_GEMS} gems`); return; } app.sfx.buy(); app.saveMeta(); curs(); dailyPanel(); });
}
// ---------- season events (v0.13) ----------
const SKIP_K = { gems: 'gems', gold: 'gold', stones: 'stones', scrolls: 'scrolls', souls: 'souls', skinTokens: 'coupon' };
function stepTile(g, hero) { const k = g.skinTokens ? 'skinTokens' : g.gems && !g.shards ? 'gems' : g.shards ? 'shards' : Object.keys(g)[0]; const n = g[k];
  return `${k === 'shards' ? `<img src="${PORT(hero)}" style="border-radius:8px">` : `<img src="${IMG(SKIP_K[k] || k)}">`}<b>${k === 'skinTokens' ? 'Skin coupon' : k === 'shards' ? 'x' + n : fmt(n)}</b>`; }
export function evButton() {
  const b = $('#hf-seb'); if (!b) return; const m = app.meta, now = Date.now(), { E, T, ends } = M.seasonInfo(m, now), rd = M.seasonReady(m, now);
  b.style.setProperty('--c', T.color); b.innerHTML = `<img src="${IMG('token')}" style="filter:hue-rotate(${T.hue}deg)"><div><b>${T.name}</b><span>${dur((ends - now) / 1000)} left</span></div>${rd ? `<span class="hf-dot">${rd}</span>` : ''}`;
}
function eventPage() {
  const m = app.meta, now = Date.now(), { E, T, ends } = M.seasonInfo(m, now), Q = M.seasonQuests(m, now), H = HEROES[T.hero], tf = `filter:hue-rotate(${T.hue}deg)`;
  let next = 0; while (next < 20 && E.earned >= seasonNeed(next)) next++;
  const track = Array.from({ length: 20 }, (_, i) => { const g = seasonStep(i, T.hero), have = E.earned >= seasonNeed(i), got = E.got.includes(i);
    return `<button class="hf-st ${got ? 'got' : have ? 'ready' : ''} ${i === 9 || i === 19 ? 'big' : ''}" data-sst="${i}"><span class="n">${seasonNeed(i)}</span>${stepTile(g, T.hero)}${got ? '<i class="ck">✓</i>' : ''}</button>`; }).join('');
  $('#hf-eventv').innerHTML = `<div style="display:flex;gap:10px;align-items:center">
      <div class="T" style="font-size:20px;color:${T.color}">${T.name}</div><span class="sub">${dur((ends - now) / 1000)} left · featured hero <b style="color:#fff">${H.name}</b></span>
      <div style="margin-left:auto;display:flex;gap:8px;align-items:center"><span class="hf-tk"><img src="${IMG('token')}" style="${tf}"><b>${fmt(E.tokens)}</b> ${T.token}</span>${M.seasonReady(m, now) ? '<button class="B g sm" id="hf-sall">Claim all</button>' : ''}</div></div>
    <div class="sub" style="font-size:11px">Every battle pays ${T.token}: campaign, Spire, Arena, Daily, raids, sieges and more. ${next < 20 ? `Next step at ${seasonNeed(next)} earned (you have ${E.earned}).` : 'Track complete!'}</div>
    <div class="hf-strk scroll" id="hf-strk">${track}</div>
    <div style="display:flex;gap:10px;flex:1;min-height:0">
      <div class="hf-sq">${Q.map(q => `<div class="row"><div style="flex:1;min-width:0"><b>${q.text}</b><div class="bar"><i style="width:${q.prog / q.n * 100}%"></i></div></div><span class="sub">${q.prog}/${q.n}</span>${q.done ? '<span class="sub">Done</span>' : `<button class="B ${q.ready ? 'g' : 'off'} sm" data-sq="${q.id}"><img src="${IMG('token')}" style="${tf};width:14px;height:14px;vertical-align:-2px">${q.tokens}</button>`}</div>`).join('')}</div>
      <div class="hf-sshop scroll">${SEASON.shop.map(it => { const left = it.max - (E.shop[it.id] || 0), g = it.give, img = g.shards ? PORT(T.hero) : g.gear ? IMG('w_L') : IMG(Object.keys(g)[0]);
        return `<div class="it"><img src="${img}" style="${g.shards ? 'border-radius:8px' : ''}"><b>${g.shards ? `${H.name} x10` : it.name}</b><span class="sub">${left} left</span><button class="B ${left > 0 && E.tokens >= it.cost ? 'g' : 'off'} sm" data-sb="${it.id}"><img src="${IMG('token')}" style="${tf};width:14px;height:14px;vertical-align:-2px">${it.cost}</button></div>`; }).join('')}</div></div>`;
  const st = $('#hf-strk'); if (st) st.scrollLeft = Math.max(0, (next - 2) * 74);
  $$('[data-sst]').forEach(b => b.onclick = () => { const r = M.seasonClaim(m, +b.dataset.sst); if (!r) { app.sfx.tap(); return; } app.sfx.buy(); app.saveMeta(); curs(); rewards(r, T.name); eventPage(); evButton(); });
  $$('[data-sq]').forEach(b => b.onclick = () => { const r = M.seasonQuestClaim(m, b.dataset.sq); if (!r) { app.sfx.deny(); return; } app.sfx.buy(); app.saveMeta(); eventPage(); evButton(); });
  $$('[data-sb]').forEach(b => b.onclick = () => { const it = SEASON.shop.find(x => x.id === b.dataset.sb), left = it.max - (E.shop[it.id] || 0); if (left <= 0 || E.tokens < it.cost) { app.sfx.deny(); toast(left <= 0 ? 'Sold out this season' : `Need ${it.cost} ${T.token}`); return; }
    const go = () => { const r = M.seasonBuy(m, it.id); if (!r) { app.sfx.deny(); return; } app.sfx.buy(); app.saveMeta(); curs(); rewards(r, T.name); eventPage(); };
    if (it.cost >= 100) confirmIt('Buy?', `${g2n(it, H)} for ${it.cost} ${T.token}?`, null, go, { yes: 'Buy' }); else go(); });
  const all = $('#hf-sall'); if (all) all.onclick = () => { const r = M.seasonClaimAll(m); if (!r.length) return; app.sfx.buy(); app.saveMeta(); curs(); rewards(r, T.name); eventPage(); evButton(); };
}
const g2n = (it, H) => it.give.shards ? `${H.name} shards x10` : it.name;
// ---------- expeditions (v0.13) ----------
const EXP_IMG = { gold: 'gold', stones: 'stones', shards: 'shards', gems: 'gems', souls: 'souls', goods: 'wood', scrolls: 'scrolls' };
const ROLE_N = { tank: 'Tank', melee: 'Melee', ranged: 'Ranged', mage: 'Mage', healer: 'Healer', summoner: 'Summoner' };
const misRew = (R) => [R.gems && `${I('gems')}${R.gems}`, R.shards && `${I('shards')}${R.shards} ${HEROES[R.hero].name}`, R.scrolls && `${I('scrolls')}${R.scrolls}`, R.stones && `${I('stones')}${R.stones}`, R.souls && `${I('souls')}${R.souls}`, R.wood && `${I('wood')}${R.wood} ${I('stone')}${R.stone} ${I('food')}${R.food}`, `${I('gold')}${fmt(R.gold)}`].filter(Boolean).join(' ');
let expTimer = 0;
function expeditions() {
  const m = app.meta, now = Date.now(), X = M.expState(m, now), L = M.expList(m, now), slots = M.expSlots(m), nb = (M.expBoard(now) + 1) * EXPED.refreshH * 3600e3;
  const act = X.active.map((a, i) => { const done = M.expDone(a, now); return `<div class="hf-exa ${done ? 'done' : ''}"><div class="hs">${a.heroes.map(id => `<img src="${PORT(id)}" style="${SKF(id)}">`).join('')}</div><div class="tx"><b>${a.mis.name}</b><span class="sub">${done ? (a.ok ? 'Back with the full haul' : 'Back, but it went badly: half rewards') : `Back in <span data-exend="${a.end}">${dur((a.end - now) / 1000)}</span> · ${Math.round(a.chance * 100)}%`}</span></div>${done ? `<button class="B g sm" data-exc="${i}">Collect</button>` : `<button class="B p sm" data-exf="${i}">${I('gems')}${M.expFinishGems(a, now)}</button>`}</div>`; }).join('');
  const board = L.map(x => `<div class="hf-exm"><img class="ki" src="${IMG(EXP_IMG[x.kind])}"><div class="tx"><b>${x.name}</b><span class="sub">${x.dur} h · ${x.n} hero${x.n > 1 ? 'es' : ''} · ${ROLE_N[x.role]} helps · power ${fmt(x.need)}</span><span class="rw2">${misRew(x.rew)}</span></div><button class="B ${X.active.length < slots ? 'r' : 'off'} sm" data-exs="${x.id}">Send</button></div>`).join('');
  openModal('exp', `<div style="width:min(720px,88vw);display:flex;flex-direction:column;gap:6px">
    <div class="sub">Heroes outside your team can go on missions. Busy ${X.active.length}/${slots} · new missions in ${dur((nb - now) / 1000)}</div>
    ${act ? `<div class="hf-exl">${act}</div>` : ''}
    <div class="hf-exl scroll" style="max-height:${act ? 150 : 250}px">${board || '<div class="sub" style="text-align:center;padding:12px">All missions taken. New ones soon.</div>'}</div></div>`, 'Expeditions');
  $$('#hf-mexp [data-exs]').forEach(b => b.onclick = () => { if (X.active.length >= slots) { app.sfx.deny(); toast(`All ${slots} expedition slots are busy`); return; } app.sfx.tap(); expPicker(b.dataset.exs, []); });
  $$('#hf-mexp [data-exc]').forEach(b => b.onclick = () => { const r = M.expCollect(m, +b.dataset.exc); if (!r) return; app.sfx.buy(); app.saveMeta(); curs(); rewards(r.rw, r.ok ? 'Expedition success' : 'Expedition: half rewards'); expeditions(); if (cur === 'heroes') heroes(); });
  $$('#hf-mexp [data-exf]').forEach(b => b.onclick = () => { const i = +b.dataset.exf, a = X.active[i], g = M.expFinishGems(a); gemCheck(g, 'Finish now?', `Bring ${a.mis.name} home now?`, () => { if (!M.expFinishNow(m, i)) { app.sfx.deny(); toast('Not enough gems'); return; } app.sfx.buy(); app.saveMeta(); curs(); expeditions(); }); });
  clearInterval(expTimer); expTimer = setInterval(() => { if (!$('#hf-mexp.on')) { clearInterval(expTimer); return; } const t = Date.now(); let flip = false; $$('#hf-mexp [data-exend]').forEach(e => { const left = (+e.dataset.exend - t) / 1000; if (left <= 0) flip = true; else e.textContent = dur(left); }); if (flip) expeditions(); }, 1000);
}
function expPicker(mid, sel) {
  const m = app.meta, mis = M.expList(m).find(x => x.id === mid); if (!mis) return expeditions();
  const ids = M.expPick(m).sort((a, b) => (HEROES[b].role === mis.role) - (HEROES[a].role === mis.role) || M.power(m, b) - M.power(m, a));
  const odds = sel.length ? M.expOdds(m, mis, sel) : 0, ready = sel.length === mis.n;
  openModal('expp', `<div style="width:min(620px,86vw)"><div class="T" style="font-size:18px;text-align:center">${mis.name}</div>
    <div class="sub" style="text-align:center">Pick ${mis.n} hero${mis.n > 1 ? 'es' : ''} (not in your team) · ${ROLE_N[mis.role]} heroes add 10% · ${mis.dur} h · ${misRew(mis.rew)}</div>
    ${ids.length ? `<div class="grid scroll" style="max-height:170px;margin:6px 0;grid-template-columns:repeat(auto-fill,minmax(82px,1fr))">${ids.map(id => heroCard(id, { sel: sel.includes(id), pick: sel.includes(id) ? sel.indexOf(id) + 1 : 0, power: true })).join('')}</div>` : '<div class="sub" style="text-align:center;padding:16px">No free heroes: everyone is in your team or away.</div>'}
    <div style="display:flex;gap:10px;align-items:center;justify-content:center"><span class="sub">Success: <b style="color:${odds >= 0.8 ? '#8cf05a' : odds >= 0.5 ? '#ffcf5a' : '#ff8a6a'}">${sel.length ? Math.round(odds * 100) + '%' : '-'}</b> (a failed mission still pays half)</span><button class="B ${ready ? 'r' : 'off'} sm" id="hf-exgo">Send</button></div></div>`, '');
  $$('#hf-mexpp .card').forEach(c => c.onclick = () => { app.sfx.tap(); const id = c.dataset.id, i = sel.indexOf(id); if (i >= 0) sel.splice(i, 1); else { if (sel.length >= mis.n) sel.shift(); sel.push(id); } expPicker(mid, sel); });
  $('#hf-exgo').onclick = () => { if (!ready) { app.sfx.deny(); toast(`Pick ${mis.n} hero${mis.n > 1 ? 'es' : ''}`); return; } if (!M.expSend(m, mid, sel)) { app.sfx.deny(); return; } app.sfx.ok ? app.sfx.ok() : app.sfx.tap(); app.saveMeta(); $('#hf-mexpp').classList.remove('on'); expeditions(); if (cur === 'heroes') heroes(); };
}
// ---------- Conquest (v0.15) ----------
let cqDiff = null, cqChamp = null, cqSel = { u: [], b: null }, cqPlace = null, cqHudT = 0;
const CQI = { wood: 'wood', food: 'food', stone: 'stone', gold: 'gold' };
const cqCost = (c) => Object.entries(c).map(([k, n]) => `<span class="c">${I(CQI[k])}${n}</span>`).join('');
const CQ_BI = { house: 'v_longhouse', farm: 'v_farm', lumber: 'v_lumber', mine: 'v_quarry', barracks: 'v_barracks', range: 'v_warhall', tower: 'v_tower', tc: 'v_keep', smith: 'v_forge', wall: 'v_wall', workshop: 'v_workshop' }, CQ_UI = { villager: 'i_wood', spear: 'i_tr_spear', archer: 'i_tr_archer', knight: 'i_tr_knight', ram: 'v_workshop', catapult: 'i_stone' };
const CQ_DESC = { house: '+5 population', farm: 'Endless food for one villager', lumber: 'Drop wood here', mine: 'Drop stone and gold here', barracks: 'Trains spearmen and knights', range: 'Trains archers', tower: 'Shoots arrows at enemies', tc: 'Trains villagers, drop anything', smith: 'Attack and armour upgrades for soldiers', wall: 'Blocks the way until it is broken', workshop: 'Builds rams and catapults' };
function conquestPanel() {
  const m = app.meta, C = M.cqState(m), save = app.cqSave && app.cqSave(), team = m.team.filter(id => m.heroes[id]);
  if (!cqChamp || !m.heroes[cqChamp]) cqChamp = team[0] || Object.keys(m.heroes)[0];
  if (!cqDiff) cqDiff = C.wins.easy ? 'normal' : 'easy';
  $('#hf-chaps').style.display = 'none';
  const el = $('#hf-mapv'); el.className = 'map'; const ch = M.cqChampion(m, cqChamp), R = M.CQ_REWARD[cqDiff];
  el.innerHTML = `<div class="P" style="position:absolute;inset:6px;padding:8px 12px;display:flex;gap:12px;background:rgba(20,14,40,.9)">
    <div style="flex:1;display:flex;flex-direction:column;gap:5px;min-width:0">
      <div class="T" style="font-size:20px">Conquest</div>
      <div class="sub" style="font-size:12px">Build a town, gather wood, food, stone and gold, train an army and destroy the enemy Town Center before it destroys yours. Your champion fights at your side. About 15 minutes.</div>
      <div class="diff">${Object.entries(CQ.DIFF).map(([k, d]) => `<button data-cqd="${k}" class="${cqDiff === k ? 'on' : ''}">${d.name}${C.wins[k] ? ' ✓' : ''}</button>`).join('')}</div>
      <div class="sub" style="font-size:12px;color:#ffd257">${{ easy: 'One enemy lord who gathers slowly', normal: 'One enemy lord, as strong as you', hard: 'Two enemy lords allied against you, each as strong as you' }[cqDiff]}</div>
      <div class="sub">Win: ${I('gold')}${fmt(R.gold)} ${I('gems')}${R.gems}${C.wins[cqDiff] ? '' : ` + first win ${I('gems')}${R.first}`} ${I('souls')}${R.souls}</div>
      <div style="display:flex;gap:6px;margin-top:auto">${save ? '<button class="B g" id="hf-cqcont">Continue</button>' : ''}<button class="B r" id="hf-cqgo">${save ? 'New match' : 'Start'}</button></div>
    </div>
    <div class="hf-dyhero"><div class="sub">Champion</div><img src="${BODY(cqChamp)}" style="${SKF(cqChamp)}"><b class="T">${HEROES[cqChamp].name}</b><span class="sub" style="font-size:11px">x${ch.k.toFixed(1)} strength${ch.ranged ? ', ranged' : ''}</span><button class="B x sm" id="hf-cqch">Change</button></div></div>`;
  $$('[data-cqd]').forEach(b => b.onclick = () => { app.sfx.tap(); cqDiff = b.dataset.cqd; conquestPanel(); });
  $('#hf-cqch').onclick = () => { app.sfx.tap(); const ids = Object.keys(m.heroes).sort((a, b) => M.power(m, b) - M.power(m, a)); openModal('pick', `<div class="sub" style="text-align:center;margin-bottom:6px">Pick your champion</div><div class="grid" style="width:min(560px,80vw);grid-template-columns:repeat(auto-fill,minmax(88px,1fr))">${ids.map(id => heroCard(id, { sel: id === cqChamp, power: true })).join('')}</div>`, 'Champion');
    $$('#hf-mpick .card').forEach(c => c.onclick = () => { app.sfx.tap(); cqChamp = c.dataset.id; closeModal('pick'); conquestPanel(); }); };
  const go = () => { app.sfx.tap(); app.startConquest(cqDiff, cqChamp); };
  $('#hf-cqgo').onclick = () => save ? confirmIt('New match?', 'Start a new match? The saved one will be lost.', null, go, { yes: 'Start', danger: true }) : go();
  const cont = $('#hf-cqcont'); if (cont) cont.onclick = () => { app.sfx.tap(); app.resumeConquest(); };
}
export function cqStart() { cqSel = { u: [], b: null }; cqPlace = null; cqPanelSig = ''; cqMiniInit(); cqGuideStart(); cqAlertAt = null; $('#hf-cqalert').classList.remove('on'); R_cqSelect(); cqButtons(); $('#hf-cqsp').textContent = '1x'; show('cq'); cqPanel(); }
const R_cqSelect = () => app.cqRender.select(cqSel.u, cqSel.b);
const cqS = () => app.cqS();
function cqWork(S) { const w = { wood: 0, food: 0, gold: 0, stone: 0, idle: 0 }, nk = { tree: 'wood', berry: 'food', gold: 'gold', stone: 'stone' };
  for (const u of S.units) { if (u.side !== 'a' || u.k !== 'villager') continue; const t = u.task; if (!t) w.idle++; else if (t.t === 'farm') w.food++; else if (t.t === 'gather') { const n = S.nodes.find(x => x.id === t.nid); if (n) w[nk[n.k]]++; else w.idle++; } }
  return w; }
function cqRes() { const S = cqS(); if (!S) return; const r = S.res.a, w = cqWork(S); $('#hf-cqres').innerHTML = ['wood', 'food', 'gold', 'stone'].map(k => `<span>${I(CQI[k])}<b>${Math.floor(r[k])}</b><i>${w[k]}</i></span>`).join('') + `<span class="pop">Pop <b>${Cq.popUsed(S, 'a')}/${Cq.popCap(S, 'a')}</b></span><span class="age">${cqAgeName(Cq.ageOf(S, 'a'))}</span>`;
  const army = S.units.filter(u => u.side === 'a' && CQ.U[u.k].mil).length;
  const setH = (id, h) => { const e = $(id); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };   // only when it changes: replacing a button's content mid-tap can lose the tap
  setH('#hf-cqidle', `Idle${w.idle ? `<span class="n">${w.idle}</span>` : ''}`); setH('#hf-cqarmy', `Army${army ? `<span class="n a">${army}</span>` : ''}`);
  const t = Math.floor(S.t); $('#hf-cqt').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
export function cqHud(dt) { cqMini(dt); cqHudT -= dt; if (cqHudT > 0) return; cqHudT = 0.25; cqRes(); const S = cqS(); if (!S) return; cqGuide(S); cqAlertTick(S);
  cqSel.u = cqSel.u.filter(id => S.units.some(u => u.id === id)); if (cqSel.b && !S.blds.some(b => b.id === cqSel.b)) cqSel.b = null; R_cqSelect(); cqPanel(true); }
let cqPanelSig = '';
const cqPl = (n, name) => n === 1 ? name : name.endsWith('man') ? name.slice(0, -3) + 'men' : name + 's';
const cqItem = (k) => CQ.U[k] || CQ.R[k];
const cqAgeName = (n) => CQ.AGES[n].replace(' Age', '');
function cqPlaceWall(S) { const w = cqPlace; const cells = w.a ? Cq.wallCells(S, w.a.x, w.a.z, (w.b || w.a).x, (w.b || w.a).z) : []; w.n = cells.filter(c => c.ok).length; w.ok = w.n > 0;
  app.cqRender.ghost(w.a ? { k: 'wall', cells } : null); }
function cqPanel(soft) {
  const S = cqS(), el = $('#hf-cqp'); if (!S) return;
  const us = cqSel.u.map(id => S.units.find(u => u.id === id)).filter(Boolean), b = cqSel.b && S.blds.find(x => x.id === cqSel.b);
  const vills = us.filter(u => u.k === 'villager'), age = Cq.ageOf(S, 'a'), rs = (S.done && S.done.a || []).join(',');
  const money = ['wood', 'food', 'gold', 'stone'].map(k => Math.floor(S.res.a[k] / 25)).join(':');
  let sig = cqPlace ? `place${cqPlace.k}${cqPlace.ok}${cqPlace.n || ''}${cqPlace.a ? 1 : 0}` : b ? `b${b.id}:${b.done}:${b.q.join(',')}:${money}:${Cq.popUsed(S, 'a')}:${age}:${rs}` : `u${us.map(u => u.id).join('.')}:${Math.round(us.reduce((a, u) => a + u.hp / u.max, 0) * 5)}:${money}:${age}`;
  if (b && b.q.length) { const pr = el.querySelector('.qbar i'); if (pr) pr.style.width = Math.min(100, b.qt / cqItem(b.q[0]).time * 100) + '%'; }
  if (soft && sig === cqPanelSig) return; cqPanelSig = sig;
  if (cqPlace) { const wall = cqPlace.k === 'wall', hint = wall ? (!cqPlace.a ? 'Tap where the wall starts' : `Tap where it ends · ${cqPlace.n || 0} pieces, ${(cqPlace.n || 0) * CQ.B.wall.cost.stone} stone`) : `Tap the map to move it${cqPlace.ok ? '' : ': <span style="color:#ff8a6a">blocked here</span>'}`;
    el.innerHTML = `<div class="row"><b>${CQ.B[cqPlace.k].name}</b><span class="sub">${hint}</span><button class="B g sm" id="hf-cqok">Place</button><button class="B x sm" id="hf-cqno">Cancel</button></div>`;
    $('#hf-cqok').onclick = () => { if (!cqPlace.ok) { app.sfx.deny(); toast(wall ? 'Tap two points on the map first' : 'Pick a clear spot'); return; }
      if (wall) { const ws = Cq.placeWall(S, 'a', cqPlace.a.x, cqPlace.a.z, (cqPlace.b || cqPlace.a).x, (cqPlace.b || cqPlace.a).z); if (!ws.length) { app.sfx.deny(); toast('Not enough stone'); return; } if (ws.length < cqPlace.n) toast(`Stone ran out: ${ws.length} pieces placed`); app.sfx.build(); const first = ws.slice().sort((p, q) => Math.hypot(p.x - vills[0].x, p.z - vills[0].z) - Math.hypot(q.x - vills[0].x, q.z - vills[0].z))[0]; Cq.cmdBuild(S, cqSel.u, first.id); }
      else { const bb = Cq.place(S, 'a', cqPlace.k, cqPlace.x, cqPlace.z); if (!bb) { app.sfx.deny(); toast('Not enough resources'); return; } app.sfx.build(); Cq.cmdBuild(S, cqSel.u, bb.id); }
      cqPlace = null; app.cqRender.ghost(null); cqPanel(); };
    $('#hf-cqno').onclick = () => { app.sfx.tap(); cqPlace = null; app.cqRender.ghost(null); cqPanel(); }; return; }
  if (b) { const D = CQ.B[b.k];
    // research buttons: the Town Center shows the next age, the Blacksmith the next Attack and Armour
    const res = (D.research || []).filter(k => { const why = Cq.canResearch(S, 'a', k); return why !== 'done' && why !== 'need' && !(k.startsWith('age') && why === 'age' && CQ.R[k].age > age); })
      .filter((k, i, L) => !L.some((j, jj) => jj < i && j.slice(0, 3) === k.slice(0, 3)));
    const resBtn = (k) => { const r = CQ.R[k], why = Cq.canResearch(S, 'a', k); return `<button class="B ${why ? 'off' : 'g'} sm hf-cqr" data-cqrs="${k}"><b>${r.name}</b>${why === 'age' ? `<span class="c">${cqAgeName(r.age + (k.startsWith('age') ? 0 : 0))} Age</span>` : why === 'queued' ? '<span class="c">researching</span>' : cqCost(r.cost)}</button>`; };
    const trBtn = (k) => { const ok = Cq.unlocked(S, 'a', k); const nq = b.q.filter(x => x === k).length; return `<button class="B ${ok ? 'p' : 'off'} sm" data-cqtr="${k}">${nq ? `<span class="n">${nq}</span>` : ''}<img src="assets/ui/${CQ_UI[k]}.png"><b>${CQ.U[k].name}</b>${ok ? cqCost(CQ.U[k].cost) : `<span class="c">${cqAgeName(CQ.U[k].age)} Age</span>`}</button>`; };
    el.innerHTML = `<div class="row"><b>${D.name}</b><span class="sub">${Math.ceil(b.hp)}/${b.max}${b.done ? '' : ' · being built'}</span>${b.q.length ? `<span class="q">${b.q.map(k => cqItem(k).name).join(', ')}<span class="qbar"><i></i></span></span><button class="B x sm" id="hf-cqcan">Cancel</button>` : ''}</div>
      ${b.done && (D.trains || res.length) ? `<div class="btns">${(D.trains || []).map(trBtn).join('')}${res.map(resBtn).join('')}${D.trains ? '<span class="sub">Tap the map to set where new units go</span>' : `<span class="sub">${res.length ? CQ.R[res[0]].desc : 'All done'}</span>`}</div>` : ''}`;
    $$('[data-cqtr]').forEach(x => x.onclick = () => { const k = x.dataset.cqtr; if (!Cq.unlocked(S, 'a', k)) { app.sfx.deny(); toast(`${CQ.U[k].name} needs the ${CQ.AGES[CQ.U[k].age]}: research it at the Town Center`); return; } if (Cq.popUsed(S, 'a') >= Cq.popCap(S, 'a')) { app.sfx.deny(); toast('Build houses for more population'); return; } if (!Cq.train(S, 'a', b.id, k)) { app.sfx.deny(); toast('Not enough resources'); return; } app.sfx.tap(); cqPanel(); });
    $$('[data-cqrs]').forEach(x => x.onclick = () => { const k = x.dataset.cqrs, why = Cq.canResearch(S, 'a', k); if (why) { app.sfx.deny(); toast(why === 'age' ? `Needs the ${CQ.AGES[CQ.R[k].age]}` : why === 'queued' ? 'Already researching' : 'Not yet'); return; } if (!Cq.research(S, 'a', b.id, k)) { app.sfx.deny(); toast('Not enough resources'); return; } app.sfx.tap(); toast(CQ.R[k].desc, 1800); cqPanel(); });
    const can = $('#hf-cqcan'); if (can) can.onclick = () => { Cq.cancelTrain(S, 'a', b.id); app.sfx.tap(); cqPanel(); }; return; }
  if (vills.length) { el.innerHTML = `<div class="row"><b>${vills.length} villager${vills.length > 1 ? 's' : ''}${us.length > vills.length ? ` + ${us.length - vills.length}` : ''}</b><span class="sub">Tap a tree, bush or mine to gather, ground to move</span></div>
      <div class="btns">${CQ.BUILD_ORDER.map(k => { const ok = Cq.unlocked(S, 'a', k); return `<button class="B ${ok && Cq.canPay(S, 'a', CQ.B[k].cost) ? 'o' : 'off'} sm" data-cqb="${k}"><img src="assets/ui/${CQ_BI[k]}.png"><b>${CQ.B[k].name}</b>${ok ? cqCost(CQ.B[k].cost) + (k === 'wall' ? '<span class="c">each</span>' : '') : `<span class="c">${cqAgeName(CQ.B[k].age)} Age</span>`}</button>`; }).join('')}</div>`;
    $$('[data-cqb]').forEach(x => x.onclick = () => { const k = x.dataset.cqb;
      if (!Cq.unlocked(S, 'a', k)) { app.sfx.deny(); toast(`${CQ.B[k].name} needs the ${CQ.AGES[CQ.B[k].age]}: research it at the Town Center`); return; }
      if (!Cq.canPay(S, 'a', CQ.B[k].cost)) { app.sfx.deny(); toast(`${CQ.B[k].name}: ${CQ_DESC[k]}. Not enough resources`); return; } app.sfx.tap();
      if (k === 'wall') { cqPlace = { k, a: null, b: null, ok: false, n: 0 }; app.cqRender.ghost(null); toast('Tap where the wall starts, then where it ends. Leave gaps for your units', 2600); cqPanel(); return; }
      const c = app.cqRender.center(), p = cqSpot(S, k, c.x, c.z); cqPlace = { k, x: p.x, z: p.z, ok: Cq.canPlace(S, k, p.x, p.z) }; app.cqRender.ghost({ k, x: p.x, z: p.z, ok: cqPlace.ok, size: CQ.B[k].size }); toast(CQ_DESC[k], 1400); cqPanel(); }); return; }
  if (us.length) { const ch = us.find(u => u.k === 'champion'), kinds = {}; for (const u of us) kinds[u.k] = (kinds[u.k] || 0) + 1;
    const hp = us.reduce((a, u) => a + u.hp, 0) / us.reduce((a, u) => a + u.max, 0);
    // what is selected, by kind: tap a kind to keep only those
    const chips = Object.keys(kinds).length > 1 ? `<div class="btns cqk">${Object.entries(kinds).map(([k, n]) => `<button class="B x sm" data-cqk="${k}">${k === 'champion' ? `<img src="${BODY(ch.hero)}" style="${SKF(ch.hero)}">` : `<img src="assets/ui/${CQ_UI[k]}.png">`}<b>${n} ${k === 'champion' ? HEROES[ch.hero].name : cqPl(n, CQ.U[k].name)}</b></button>`).join('')}<span class="sub">Tap one to keep only those</span></div>` : '';
    el.innerHTML = `<div class="row"><b>${us.length === 1 ? (ch ? HEROES[ch.hero].name : CQ.U[us[0].k].name) : `${us.length} units`}</b><span class="hpb"><i style="width:${Math.round(hp * 100)}%"></i></span><span class="sub">${us.some(u => u.k === 'ram') ? 'Rams only attack buildings. ' : ''}Tap the ground to move (they fight on the way), an enemy to attack</span><button class="B x sm" id="hf-cqstop">Stop</button></div>${chips}`;
    $$('[data-cqk]').forEach(x => x.onclick = () => { const k = x.dataset.cqk; cqSel = { u: us.filter(u => u.k === k).map(u => u.id), b: null }; app.sfx.tap(); R_cqSelect(); cqPanel(); });
    $('#hf-cqstop').onclick = () => { for (const u of us) { u.task = null; u.path = null; } app.sfx.tap(); }; return; }
  el.innerHTML = '<div class="row"><span class="sub">Tap a unit or building to select it. Tap a unit twice for all of its kind on screen. Hold, then drag, to select a group.</span></div>';
}
// ---- minimap: trees drawn once into a layer (redrawn every few seconds), units/buildings/view box every frame
const MM = { N: 72, S: 200, layer: null, t: 0, pings: [] };
const mmXY = (x, z) => [(x / MM.N + 0.5) * MM.S, (z / MM.N + 0.5) * MM.S];
function cqMiniInit() { MM.t = 0; MM.pings = []; const cv = $('#hf-cqmini');
  const go = (e) => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - 0.5) * MM.N, z = ((e.clientY - r.top) / r.height - 0.5) * MM.N; app.cqRender.focus(Math.max(-34, Math.min(34, x)), Math.max(-34, Math.min(34, z)) - 2); };
  cv.onpointerdown = (e) => { e.stopPropagation(); cv.setPointerCapture(e.pointerId); go(e); cv.onpointermove = go; };
  cv.onpointerup = cv.onpointercancel = () => { cv.onpointermove = null; }; }
function cqMiniLayer(S) { const c = MM.layer || (MM.layer = document.createElement('canvas')); c.width = c.height = MM.S; const g = c.getContext('2d'), k = MM.S / MM.N;
  g.fillStyle = '#4c7a34'; g.fillRect(0, 0, MM.S, MM.S); g.fillStyle = '#1f4a22';
  for (const n of S.nodes) if (n.k === 'tree') { const [x, y] = mmXY(n.x, n.z); g.fillRect(x - k * 0.6, y - k * 0.6, k * 1.2, k * 1.2); }
  for (const n of S.nodes) if (n.k !== 'tree') { const [x, y] = mmXY(n.x, n.z); g.fillStyle = n.k === 'berry' ? '#ff5a8a' : n.k === 'gold' ? '#fff0a0' : '#d0d0d8'; g.beginPath(); g.arc(x, y, n.k === 'berry' ? k * 0.7 : k * 1.3, 0, 7); g.fill(); } }
function cqMini(dt) { const S = cqS(), cv = $('#hf-cqmini'); if (!S || !cv) return; MM.t -= dt; if (MM.t <= 0 || !MM.layer) { MM.t = 4; cqMiniLayer(S); }
  const g = cv.getContext('2d'), k = MM.S / MM.N;
  g.drawImage(MM.layer, 0, 0);
  if (cqFogF) cqFogDraw(g);
  for (const b of S.blds) { if (b.side !== 'a' && !cqExp(b.x, b.z)) continue; const [x, y] = mmXY(b.x, b.z), w = (CQ.B[b.k].size || 2) * k + 2; g.fillStyle = '#000'; g.fillRect(x - w / 2 - 1.5, y - w / 2 - 1.5, w + 3, w + 3); g.fillStyle = b.side === 'a' ? '#5aa8ff' : '#ffcf3a'; g.fillRect(x - w / 2, y - w / 2, w, w); }
  for (const u of S.units) { if (u.side !== 'a' && !cqVis(u.x, u.z)) continue; const [x, y] = mmXY(u.x, u.z), r = u.k === 'champion' ? 5 : 3.2; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fill(); g.fillStyle = u.side === 'a' ? '#5aa8ff' : '#ffcf3a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const v = app.cqRender.view(); if (v.length === 4) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); v.forEach((p, i) => { const [x, y] = mmXY(Math.max(-40, Math.min(40, p.x)), Math.max(-40, Math.min(40, p.z))); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke(); }
  MM.pings = MM.pings.filter(p => { p.t -= dt; const [x, y] = mmXY(p.x, p.z), a = (p.t % 0.8) / 0.8; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 6 + (1 - a) * 16, 0, 7); g.stroke(); g.strokeStyle = '#ff4a3a'; g.lineWidth = 2.5; g.stroke(); return p.t > 0; }); }
let cqFogF = null; const fogImg = { c: null };
export function cqFogSet(f) { cqFogF = f; }
const cqVis = (x, z) => !cqFogF || cqFogF.at(x, z) > 200, cqExp = (x, z) => !cqFogF || cqFogF.at(x, z) >= 100;
function cqFogDraw(g) { const c = fogImg.c || (fogImg.c = document.createElement('canvas')); c.width = c.height = 72; const x = c.getContext('2d'), im = x.createImageData(72, 72);
  for (let d = 0; d < 72; d++) for (let cc = 0; cc < 72; cc++) { const v = cqFogF.at(cc - 35.5, d - 35.5), i = (d * 72 + cc) * 4; im.data[i + 3] = v > 200 ? 0 : v >= 100 ? 110 : 235; }
  x.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, MM.S, MM.S); }
// ---- attack alert: a pulsing button that jumps to the fight, plus a ping on the minimap
let cqAlertAt = null, cqAlertT = 0;
export function cqAlert(x, z, text) { cqAlertAt = { x, z }; cqAlertT = 10; MM.pings.push({ x, z, t: 4 }); const b = $('#hf-cqalert'); b.classList.add('on'); b.onclick = () => { app.sfx.tap(); app.cqRender.focus(cqAlertAt.x, cqAlertAt.z); b.classList.remove('on'); }; if (text) cqMsg(text); }
function cqAlertTick() { if (cqAlertT > 0) { cqAlertT -= 0.25; if (cqAlertT <= 0) $('#hf-cqalert').classList.remove('on'); } }
// ---- guided first match: one hint at a time, the button to press pulses
const GUIDE = [
  { t: 'Tap one of your villagers (blue ring) to select it', hi: null, ok: () => cqSel.u.some(id => cqUnit(id)?.k === 'villager') },
  { t: 'Now tap a tree: the villager cuts wood and brings it to the Town Center', hi: null, ok: (S) => cqGathering(S, 'tree') },
  { t: 'Houses give room for 5 more people. Select a villager, tap House, then Place', hi: '[data-cqb="house"], #hf-cqok', ok: (S) => S.blds.some(b => b.side === 'a' && b.k === 'house') },
  { t: 'Tap Base to select your Town Center, then train a Villager', hi: '#hf-cqhome, [data-cqtr="villager"]', ok: (S) => S.blds.some(b => b.side === 'a' && b.k === 'tc' && b.q.length) || S.units.filter(u => u.side === 'a' && u.k === 'villager').length > 4 },
  { t: 'Food: send a villager to the red berry bushes', hi: null, ok: (S) => cqGathering(S, 'berry') },
  { t: 'Tap Idle to find villagers with nothing to do. Build a Barracks to train soldiers', hi: '#hf-cqidle, [data-cqb="barracks"], #hf-cqok', ok: (S) => S.blds.some(b => b.side === 'a' && b.k === 'barracks') },
  { t: 'When it is built, select the Barracks and train 3 Spearmen', hi: '[data-cqtr="spear"]', ok: (S) => S.units.filter(u => u.side === 'a' && u.k === 'spear').length >= 3 },
  { t: 'Tap Army (or hold a finger down, then drag around units) and tap an enemy to attack. Find the enemy base and destroy its Town Center to win!', hi: '#hf-cqarmy', ok: (S, g) => g.t > 14 },
];
const cqUnit = (id) => cqS().units.find(u => u.id === id);
const cqGathering = (S, k) => S.units.some(u => u.side === 'a' && u.task && u.task.t === 'gather' && (S.nodes.find(n => n.id === u.task.nid) || {}).k === k);
let cqG = null;
function cqGuideStart() { const m = app.meta, C = M.cqState(m), S = cqS(); cqG = !C.tut && S && S.tut ? { i: 0, t: 0 } : null; cqGuideShow(); }
function cqGuideShow() { const el = $('#hf-cqguide'); $$('.hf-cqhi').forEach(x => x.classList.remove('hf-cqhi'));
  if (!cqG) { el.classList.remove('on'); return; } const st = GUIDE[cqG.i];
  el.innerHTML = `<div class="sub"><span>Guide ${cqG.i + 1}/${GUIDE.length}</span><a id="hf-cqgskip">${cqG.i === GUIDE.length - 1 ? 'Got it' : 'Skip guide'}</a></div><b>${st.t}</b>`; el.classList.add('on');
  $('#hf-cqgskip').onclick = () => { app.sfx.tap(); cqGuideDone(); }; }
function cqGuideDone() { M.cqState(app.meta).tut = true; app.saveMeta(); cqG = null; cqGuideShow(); }
function cqGuide(S) { if (!cqG) return; const st = GUIDE[cqG.i]; cqG.t += 0.25;
  if (st.hi) $$(st.hi).forEach(x => x.classList.add('hf-cqhi'));
  if (st.ok(S, cqG)) { cqG.i++; cqG.t = 0; if (cqG.i >= GUIDE.length) { cqGuideDone(); return; } app.sfx.buy(); cqGuideShow(); } }
// the nearest clear spot to where the camera looks, so Place usually works straight away
function cqSpot(S, k, x, z) { for (let r = 0; r <= 9; r++) for (let i = -r; i <= r; i++) for (const [dx, dz] of [[i, -r], [i, r], [-r, i], [r, i]]) { const p = Cq.snap(k, x + dx, z + dz); if (Cq.canPlace(S, k, p.x, p.z)) return p; } return Cq.snap(k, x, z); }
// the unit nearest a screen point (within a finger's width), preferring enemies when you have units to send
function cqUnitAt(sx, sy, wantFoe) { if (sx === undefined) return null; let best = null, bd = 34 * 34;
  for (const o of app.cqRender.screen()) { if (o.side !== 'a' && !cqVis(cqUnit(o.id)?.x, cqUnit(o.id)?.z)) continue; let d = (o.x - sx) ** 2 + (o.y - sy) ** 2; if (wantFoe && o.side !== 'a') d *= 0.5; if (d < bd) { bd = d; best = o; } }
  return best && cqUnit(best.id); }
const cqOnScreen = (k) => app.cqRender.screen().filter(o => o.side === 'a' && (!k || o.k === k) && o.x > 0 && o.y > 0 && o.x < innerWidth && o.y < innerHeight).map(o => o.id);
export function cqTap(p, sx, sy) {
  const S = cqS(); if (!S || S.over) return;
  if (cqPlace && cqPlace.k === 'wall') { const q = Cq.snap('wall', p.x, p.z); if (!cqPlace.a) cqPlace.a = q; else cqPlace.b = q; cqPlaceWall(S); app.sfx.tap(); cqPanel(); return; }
  if (cqPlace) { const q = Cq.snap(cqPlace.k, p.x, p.z); cqPlace.x = q.x; cqPlace.z = q.z; cqPlace.ok = Cq.canPlace(S, cqPlace.k, q.x, q.z); app.cqRender.ghost({ k: cqPlace.k, x: q.x, z: q.z, ok: cqPlace.ok, size: CQ.B[cqPlace.k].size }); cqPanel(); return; }
  const su = cqUnitAt(sx, sy, cqSel.u.length > 0); let th = su ? { k: 'u', o: su } : Cq.thingAt(S, p.x, p.z, 'a'); let hidden = false; if (th && th.o.side && th.o.side !== 'a' && (th.k === 'u' ? !cqVis(th.o.x, th.o.z) : !cqExp(th.o.x, th.o.z))) { th = null; hidden = true; }
  if (th && th.k === 'u' && th.o.side === 'a') { const id = th.o.id; if (cqSel.u.length === 1 && cqSel.u[0] === id) { const all = cqOnScreen(th.o.k); cqSel = { u: all.length ? all : [id], b: null }; if (all.length > 1) toast(`${all.length} ${cqPl(all.length, CQ.U[th.o.k].name).toLowerCase()} selected`, 1000); } else cqSel = { u: [id], b: null }; app.sfx.tap(); R_cqSelect(); cqPanel(); return; }
  // your own building: villagers build it or farm it; otherwise the tap selects the building
  if (cqSel.u.length && th && th.k === 'b' && th.o.side === 'a') { const hasV = cqSel.u.some(id => cqUnit(id)?.k === 'villager'), b = th.o;
    if (!(hasV && (!b.done || (CQ.B[b.k].farm)))) { cqSel = { u: [], b: b.id }; app.sfx.tap(); R_cqSelect(); cqPanel(); return; } }
  if (cqSel.u.length && hidden) { Cq.cmdMove(S, cqSel.u, p.x, p.z, true); app.cqRender.mark(p.x, p.z, false); app.sfx.tap(); return; }
  if (cqSel.u.length && th && th.k === 'u' && th.o.side !== 'a') { Cq.cmdAttack(S, cqSel.u, 'u', th.o.id); app.cqRender.mark(th.o.x, th.o.z, true); app.sfx.hit(); return; }
  if (cqSel.u.length) { const r = Cq.smart(S, 'a', cqSel.u, p.x, p.z); app.cqRender.mark(p.x, p.z, r === 'attack'); app.sfx.tap(); if (r !== 'move') cqPanel(); return; }
  if (th && th.k === 'b' && th.o.side === 'a') { cqSel = { u: [], b: th.o.id }; app.sfx.tap(); R_cqSelect(); cqPanel(); return; }
  if (cqSel.b) { const b = S.blds.find(x => x.id === cqSel.b); if (b && CQ.B[b.k].trains) { const n = th && th.k === 'n' ? th.o : null; b.rally = { x: p.x, z: p.z, nid: n ? n.id : null }; app.cqRender.mark(p.x, p.z, false); app.sfx.tap(); return; } }
  cqSel = { u: [], b: null }; R_cqSelect(); cqPanel();
}
// dragging the building ghost with a finger
export function cqGhostHit(sx, sy) { if (!cqPlace || cqPlace.k === 'wall') return false; const g = app.cqRender.ghostAt(); return !!g && Math.hypot(g.x - sx, g.y - sy) < 70; }
export function cqGhostTo(p) { if (!cqPlace || cqPlace.k === 'wall') return; const S = cqS(), q = Cq.snap(cqPlace.k, p.x, p.z); if (q.x === cqPlace.x && q.z === cqPlace.z) return;
  cqPlace.x = q.x; cqPlace.z = q.z; cqPlace.ok = Cq.canPlace(S, cqPlace.k, q.x, q.z); app.cqRender.ghost({ k: cqPlace.k, x: q.x, z: q.z, ok: cqPlace.ok, size: CQ.B[cqPlace.k].size }); cqPanel(); }
// hold, then drag: a box that selects your units inside it (soldiers only, if there are any)
export function cqBox(r) { const el = $('#hf-cqbox'); if (!r) { el.style.display = 'none'; return; } const [x0, y0, x1, y1] = r;
  Object.assign(el.style, { display: 'block', left: Math.min(x0, x1) + 'px', top: Math.min(y0, y1) + 'px', width: Math.abs(x1 - x0) + 'px', height: Math.abs(y1 - y0) + 'px' }); }
export function cqBoxEnd(r) { cqBox(null); const [x0, y0, x1, y1] = r, S = cqS(); if (!S) return; const pad = Math.hypot(x1 - x0, y1 - y0) < 20 ? 40 : 6;
  const L = Math.min(x0, x1) - pad, T = Math.min(y0, y1) - pad, Rr = Math.max(x0, x1) + pad, B = Math.max(y0, y1) + pad;
  let ids = app.cqRender.screen().filter(o => o.side === 'a' && o.x >= L && o.x <= Rr && o.y >= T && o.y <= B).map(o => o.id); if (!ids.length) { toast('Nobody there', 900); return; }
  const mil = ids.filter(id => CQ.U[cqUnit(id).k].mil); if (mil.length) ids = mil;
  cqSel = { u: ids, b: null }; app.sfx.tap(); R_cqSelect(); cqPanel(); toast(`${ids.length} selected`, 900); }
// "+10" over a villager dropping off resources
export function cqFloat(x, y, n, k) { const el = document.createElement('div'); el.className = 'hf-cqfl'; el.innerHTML = `+${n}${I(CQI[k])}`; el.style.left = x + 'px'; el.style.top = y + 'px'; $('#hf-cq').appendChild(el); setTimeout(() => el.remove(), 1100); }
export function cqButtons() {
  $('#hf-cqarmy').onclick = () => { const S = cqS(); const a = S.units.filter(u => u.side === 'a' && CQ.U[u.k].mil); if (!a.length) { toast('No army yet: build a barracks'); return; } cqSel = { u: a.map(u => u.id), b: null }; app.sfx.tap(); R_cqSelect(); cqPanel(); const c = a.reduce((o, u) => ({ x: o.x + u.x / a.length, z: o.z + u.z / a.length }), { x: 0, z: 0 }); app.cqRender.focus(c.x, c.z); };
  $('#hf-cqidle').onclick = () => { const S = cqS(); const idle = S.units.filter(u => u.side === 'a' && u.k === 'villager' && !u.task); if (!idle.length) { toast('Every villager is working'); return; } cqButtons.i = ((cqButtons.i || 0) + 1) % idle.length; const u = idle[cqButtons.i]; cqSel = { u: [u.id], b: null }; app.sfx.tap(); R_cqSelect(); cqPanel(); app.cqRender.focus(u.x, u.z); };
  $('#hf-cqhome').onclick = () => { const S = cqS(); const tc = S.blds.find(b => b.side === 'a' && b.k === 'tc'); if (tc) { app.cqRender.focus(tc.x, tc.z); cqSel = { u: [], b: tc.id }; R_cqSelect(); cqPanel(); } app.sfx.tap(); };
  $('#hf-cqsp').onclick = () => { app.sfx.tap(); $('#hf-cqsp').textContent = app.cqSpeed() + 'x'; };
  $('#hf-cqmenu').onclick = () => { app.sfx.tap(); app.cqPause(true); openModal('confirm', `<div class="hf-cfm"><div class="sub" style="font-size:14px">Paused</div><div style="display:flex;gap:10px;justify-content:center;margin-top:8px;flex-wrap:wrap"><button class="B g" id="hf-cqres1">Resume</button><button class="B x" id="hf-cqsave">Save and leave</button><button class="B r" id="hf-cqgiveup">Surrender</button></div></div>`, 'Conquest');
    $('#hf-cqres1').onclick = () => { closeModal('confirm'); app.cqPause(false); };
    $('#hf-cqsave').onclick = () => { closeModal('confirm'); app.leaveConquest(true); };
    $('#hf-cqgiveup').onclick = () => { closeModal('confirm'); confirmIt('Surrender?', 'Give up this match? You get a small reward for trying.', null, () => app.cqSurrender(), { yes: 'Surrender', danger: true }); }; };
}
export function cqMsg(t) { const e = $('#hf-cqmsg'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
export function cqEnd(res, S) {
  openModal('end', `${res.won ? '<div class="rays" style="inset:-30%"></div>' : ''}<div style="text-align:center;min-width:min(500px,80vw)">
    <div class="sub">Conquest · ${CQ.DIFF[S.diff].name}</div>
    <div class="T" style="font-size:30px;color:${res.won ? '#ffd257' : '#b9b2d6'}">${res.won ? 'Victory!' : 'Your Town Center fell'}</div>
    <div class="sub">${Math.floor(S.t / 60)} min · enemies defeated ${S.stats.a.kills} · gathered ${fmt(Math.round(S.stats.a.gathered))}${res.first ? ' · first win!' : ''}</div>
    <div class="rw" style="margin:10px 0">${res.rw.map((x, i) => `<div class="rwi" style="animation-delay:${i * 0.08}s"><img src="${IMG(RW_IMG[x.k] || x.k)}"><b>+${fmt(x.n)}</b></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="B x sm" id="hf-eh">Home</button><button class="B sm" id="hf-ecq">Conquest</button></div></div>`, '');
  $('#hf-mend .xb').style.display = 'none';
  const close = () => $('#hf-mend').classList.remove('on');
  $('#hf-eh').onclick = () => { app.sfx.tap(); close(); app.leaveConquest(false); };
  $('#hf-ecq').onclick = () => { app.sfx.tap(); close(); app.leaveConquest(false); mapMode = 'conquest'; show('map'); };
}
// ---------- arena (v0.13) ----------
function arenaPanel() {
  const m = app.meta, now = Date.now(), A = M.arenaState(m, now), L = arenaLeague(A.r), nx = ARENA.leagues.find(x => x.at > A.r), left = M.arenaLeft(m, now), O = M.arenaOpps(m, now), pw = M.teamPower(m);
  $('#hf-chaps').style.display = 'none';
  const el = $('#hf-mapv'); el.className = 'map frost'; const tom = new Date(now); tom.setUTCHours(24, 0, 0, 0);
  el.innerHTML = `<div class="P" style="position:absolute;inset:6px;padding:8px 12px;display:flex;gap:12px;background:rgba(20,14,40,.9)">
    <div style="width:min(270px,36%);display:flex;flex-direction:column;gap:5px">
      <div class="T" style="font-size:20px">Arena</div>
      <div class="hf-lg" style="--c:${L.color}"><b>${L.name}</b><span>${A.r} rating${nx ? ` · ${nx.name} at ${nx.at}` : ''}</span></div>
      <div class="hf-wkstats"><div><div class="sub">Tickets</div><b>${left}/${ARENA.tickets + A.extra}</b></div><div><div class="sub">Won</div><b>${A.w}</b></div><div><div class="sub">Best</div><b>${A.best}</b></div></div>
      <div class="sub" style="font-size:11px">Daily ${L.name} reward: ${I('gems')}${L.gems}${L.scrolls ? ` ${I('scrolls')}${L.scrolls}` : ''}, paid in ${dur((tom - now) / 1000)}. Stronger teams wait higher up.</div>
      ${A.pay ? `<button class="B g sm" id="hf-arclaim">Claim ${I('gems')}${A.pay.gems}${A.pay.scrolls ? ` ${I('scrolls')}${A.pay.scrolls}` : ''}</button>` : ''}
      <div style="display:flex;gap:6px;margin-top:auto">${left > 0 ? '' : `<button class="B p sm" id="hf-arbuy">Ticket ${I('gems')}${ARENA.ticketGems}</button>`}<button class="B x sm" id="hf-arref">New rivals</button></div>
    </div>
    <div class="hf-ops">${O.map(o => `<div class="hf-op"><div class="hd2"><b>${o.name}</b><span style="color:${arenaLeague(o.r).color}">${o.r}</span></div><div class="hs">${o.team.map(h => `<div class="hc"><img src="${PORT(h.id)}"><i>${h.lv}</i></div>`).join('')}</div>
      <div class="sub">Power <b style="color:${o.power > pw * 1.08 ? '#ff8a6a' : o.power < pw * 0.92 ? '#8cf05a' : '#ffcf5a'}">${fmt(o.power)}</b> · win ${arenaDelta(A.r, o.r, true) > 0 ? '+' : ''}${arenaDelta(A.r, o.r, true)} / lose ${arenaDelta(A.r, o.r, false)}</div>
      <button class="B ${left > 0 ? 'r' : 'off'} sm" data-arf="${o.i}">Fight</button></div>`).join('')}</div></div>`;
  $$('[data-arf]').forEach(b => b.onclick = () => { if (M.arenaLeft(m) <= 0) { app.sfx.deny(); toast('No tickets left today'); return; } if (!m.team.length) { app.sfx.deny(); return; } const res = M.arenaFight(m, +b.dataset.arf, runFight); if (!res) return; app.sfx.tap(); app.saveMeta(); curs(); arenaBattle(res); });
  $('#hf-arref').onclick = () => { app.sfx.tap(); M.arenaRefresh(m); app.saveMeta(); arenaPanel(); };
  const buy = $('#hf-arbuy'); if (buy) buy.onclick = () => confirmIt('Extra ticket?', 'Buy one more Arena ticket for today?', { gems: ARENA.ticketGems }, () => { if (!M.arenaBuyTicket(m)) { app.sfx.deny(); toast(`Need ${ARENA.ticketGems} gems`); return; } app.sfx.buy(); app.saveMeta(); curs(); arenaPanel(); });
  const cl = $('#hf-arclaim'); if (cl) cl.onclick = () => { const r = M.arenaClaim(m); if (!r) return; app.sfx.buy(); app.saveMeta(); curs(); rewards(r, 'Arena league reward'); arenaPanel(); };
}
let arAnim = 0;
function arenaBattle(res) {
  const F = newFight(res.mine, res.opp.team, res.seed); let speed = 1, last = performance.now(), done = false;
  const card = (u) => `<div class="hf-au ${u.side}" id="au-${u.k}"><img src="${PORT(u.id)}" style="${u.side === 'a' ? SKF(u.id) : ''}"><div class="hp"><i></i></div><div class="en"><i></i></div><span class="nm">${HEROES[u.id].name}</span></div>`;
  openModal('arb', `<div class="hf-arena"><div class="row b">${F.u.filter(u => u.side === 'b').map(card).join('')}</div><div class="mid"><span class="sub">${res.opp.name}</span><b class="T" id="hf-art">0</b><span class="sub">You</span></div><div class="row a">${F.u.filter(u => u.side === 'a').map(card).join('')}</div>
    <div class="ctl"><button class="B x sm" id="hf-arsp">1x</button><button class="B p sm" id="hf-arsk">Skip</button></div></div>`, '');
  $('#hf-marb .xb').style.display = 'none';
  const pop = (k, txt, cls) => { const c = $(`#au-${k}`); if (!c) return; const d = document.createElement('div'); d.className = 'hf-afl ' + cls; d.textContent = txt; d.style.left = (30 + Math.random() * 40) + '%'; c.appendChild(d); setTimeout(() => d.remove(), 900); };
  const draw = () => { for (const u of F.u) { const c = $(`#au-${u.k}`); if (!c) continue; c.querySelector('.hp i').style.width = Math.max(0, u.hp / u.max * 100) + '%'; c.querySelector('.en i').style.width = u.en + '%'; c.classList.toggle('dead', u.hp <= 0); c.classList.toggle('sh', u.shield > 0); } $('#hf-art').textContent = Math.floor(F.t) + 's'; };
  const evs = () => { for (const e of F.ev) { if (e.t === 'hit') { pop(e.to, (e.crit ? 'Crit ' : '') + fmt(e.n), e.kind === 'skill' ? 'sk' : e.crit ? 'cr' : ''); const a = $(`#au-${e.from}`); if (a && e.kind !== 'thorns') { a.classList.remove('atk'); void a.offsetWidth; a.classList.add('atk'); } const t = $(`#au-${e.to}`); if (t) { t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); } }
      else if (e.t === 'heal') pop(e.k, '+' + fmt(e.n), 'hl'); else if (e.t === 'miss') pop(e.to, 'Miss', 'ms'); else if (e.t === 'skill') { pop(e.k, e.name, 'nm2'); app.sfx.skill ? app.sfx.skill() : 0; } } F.ev.length = 0; };
  const finish = () => { if (done) return; done = true; cancelAnimationFrame(arAnim); while (!F.over) { stepFight(F, 0.1); F.ev.length = 0; } draw(); setTimeout(() => arenaEnd(res), 500); };
  const loop = (t) => { if (!$('#hf-marb.on')) return; const dt = Math.min(0.1, (t - last) / 1000) * speed; last = t; let acc = dt; while (acc > 0 && !F.over) { stepFight(F, Math.min(0.1, acc)); acc -= 0.1; evs(); } draw(); if (F.over) finish(); else arAnim = requestAnimationFrame(loop); };
  arAnim = requestAnimationFrame(loop);
  $('#hf-arsp').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; $('#hf-arsp').textContent = speed + 'x'; };
  $('#hf-arsk').onclick = () => { app.sfx.tap(); finish(); };
  window.__arena = F;
}
function arenaEnd(res) {
  $('#hf-marb').classList.remove('on'); res.win ? app.sfx.win() : app.sfx.lose();
  openModal('end', `${res.win ? '<div class="rays" style="inset:-30%"></div>' : ''}<div style="text-align:center;min-width:min(480px,80vw)">
    <div class="sub">Arena vs ${res.opp.name}</div>
    <div class="T" style="font-size:30px;color:${res.win ? '#ffd257' : '#b9b2d6'}">${res.win ? 'Victory!' : 'Defeat'}</div>
    <div class="T" style="font-size:18px;color:${res.d > 0 ? '#8cf05a' : '#ff8a6a'}">${res.d > 0 ? '+' : ''}${res.d} rating · ${res.r}${res.up ? ` · ${arenaLeague(res.r).name}!` : ''}</div>
    <div class="rw" style="margin:10px 0">${res.rw.map((x, i) => `<div class="rwi" style="animation-delay:${i * 0.08}s"><img src="${IMG(RW_IMG[x.k] || x.k)}"><b>+${fmt(x.n)}</b></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="B x sm" id="hf-eh">Home</button><button class="B sm" id="hf-ear">Arena</button></div></div>`, '');
  $('#hf-mend .xb').style.display = 'none';
  const close = () => $('#hf-mend').classList.remove('on');
  $('#hf-eh').onclick = () => { app.sfx.tap(); close(); show('home'); };
  $('#hf-ear').onclick = () => { app.sfx.tap(); close(); mapMode = 'arena'; show('map'); };
}
// ---------- factions, elements, collection book (v0.14) ----------
const elTag = (el) => el ? `<span class="hf-el" style="--c:${ELEMENTS[el].color}">${ELEMENTS[el].name}</span>` : '';
const facTag = (f) => f ? `<span style="color:${FACTIONS[f].color}">${FACTIONS[f].name}</span>` : '';
function weakLine(types) { const c = {}; for (const t of types) { const W = MONSTER_EL[t]; if (W && W[0]) c[W[0]] = (c[W[0]] || 0) + 1; } const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => elTag(k));
  return top.length ? `<div class="sub" style="font-size:12px">Weak to ${top.join(' ')}: heroes of these elements deal ${Math.round((EL_WEAK - 1) * 100)}% more</div>` : ''; }
function factionLine(m) { const c = M.teamFactions(m), on = Object.entries(c).filter(([, n]) => n >= 2); return on.length ? `<div class="sub" style="font-size:12px">${on.map(([f, n]) => `${facTag(f)} x${n}: +${FACTION_BONUS[Math.min(3, n)]}% health and damage`).join(', ')}</div>` : ''; }
let codexF = 'dawn';
function codex() {
  const m = app.meta, n = M.codexCount(m), tot = HERO_IDS.length, bon = Math.floor(n / 5);
  const ids = HERO_IDS.filter(id => HEROES[id].faction === codexF).sort((a, b) => ({ R: 0, SR: 1, SSR: 2 })[HEROES[a].rar] - ({ R: 0, SR: 1, SSR: 2 })[HEROES[b].rar]);
  const got = ids.filter(id => m.heroes[id]).length, F = FACTIONS[codexF];
  openModal('codex', `<div style="width:min(720px,88vw);display:flex;flex-direction:column;gap:6px">
    <div class="sub">Found <b style="color:#fff">${n}/${tot}</b> heroes: +${bon}% health and damage for all heroes (+1% per 5 found). Complete a faction: +5% more for its heroes.</div>
    <div class="hf-cxt">${Object.entries(FACTIONS).map(([k, f]) => { const a = HERO_IDS.filter(id => HEROES[id].faction === k), g = a.filter(id => m.heroes[id]).length; return `<button class="${k === codexF ? 'on' : ''}" data-cf="${k}" style="--c:${f.color}">${f.name}<i>${g}/${a.length}</i></button>`; }).join('')}</div>
    <div class="sub" style="font-size:11px">${F.desc} ${got === ids.length ? '<b style="color:#8cf05a">Complete: +5% for these heroes</b>' : `${ids.length - got} to go for +5%`}</div>
    <div class="hf-cxg scroll">${ids.map(id => { const H = HEROES[id], own = m.heroes[id]; return `<div class="cx ${own ? '' : 'no'} ${H.rar}"><img src="${PORT(id)}"><b>${own ? H.name : '???'}</b><span>${H.rar} · ${elTag(H.el)}</span></div>`; }).join('')}</div></div>`, 'Collection Book');
  $$('#hf-mcodex [data-cf]').forEach(b => b.onclick = () => { app.sfx.tap(); codexF = b.dataset.cf; codex(); });
}
// ---------- the Hollow Spire (v0.13) ----------
const TWN = (id) => DAILY.twists.find(t => t.id === id) || { name: '', desc: '' };
const rwLine = (R) => [R.gems && `${I('gems')}${R.gems}`, R.gold && `${I('gold')}${fmt(R.gold)}`, R.souls && `${I('souls')}${R.souls}`, R.stones && `${I('stones')}${R.stones}`, R.scrolls && `${I('scrolls')}${R.scrolls}`, R.chest && `${R.chest === 'gold' ? 'Gold' : 'Silver'} chest`].filter(Boolean).join(' ');
function towerPanel() {
  const m = app.meta, T = M.towerState(m), F = M.towerNext(m), pw = M.teamPower(m), R = towerReward(F.f);
  $('#hf-chaps').style.display = 'none';
  const el = $('#hf-mapv'); el.className = 'map grave';
  const floors = []; for (let f = F.f + 4; f >= Math.max(1, F.f - 2); f--) floors.push(towerFloor(f));
  el.innerHTML = `<div class="P" style="position:absolute;inset:6px;padding:8px 12px;display:flex;gap:12px;background:rgba(20,14,40,.9)">
    <div style="flex:1;display:flex;flex-direction:column;gap:5px;min-width:0">
      <div class="T" style="font-size:20px">The Hollow Spire</div>
      <div class="sub" style="font-size:12px">Climb one floor at a time: 2 nights each, a twist on every 3rd floor and chapter bosses on every 10th. Try as often as you like; each floor pays once.</div>
      <div class="hf-wkstats"><div><div class="sub">Best floor</div><b>${T.best}</b></div><div><div class="sub">Next</div><b>${F.f}</b></div><div><div class="sub">Team power</div><b style="color:${pw >= F.rec ? '#8cf05a' : '#ffcf5a'}">${fmt(pw)}</b></div><div><div class="sub">Rec</div><b>${fmt(F.rec)}</b></div></div>
      <div class="sub">Floor ${F.f}${F.twist ? `: <b style="color:#7dffea">${TWN(F.twist).name}</b> ${TWN(F.twist).desc}` : ': no twist.'}</div>
      <div class="sub">First clear: ${rwLine(R)}</div>
      <div style="display:flex;gap:6px;align-items:center;margin-top:auto"><button class="B r" id="hf-twgo">Climb</button></div>
    </div>
    <div class="hf-tower">${floors.map(x => `<div class="fl ${x.f === F.f ? 'cur' : x.f <= T.best ? 'done' : ''} ${x.f % 10 === 0 ? 'boss' : ''}"><b>${x.f}</b><span>${x.f <= T.best ? 'Cleared' : x.f % 10 === 0 ? 'Bosses' : x.twist ? TWN(x.twist).name : `Stage ${stageInfo(x.stage).name}`}</span><i>${fmt(x.rec)}</i></div>`).join('')}</div></div>`;
  $('#hf-twgo').onclick = () => { app.sfx.tap(); app.startTower(); };
}
export function endTower(S, res) {
  openModal('end', `${res.won ? '<div class="rays" style="inset:-30%"></div>' : ''}<div style="text-align:center;min-width:min(520px,80vw)">
    <div class="sub">Hollow Spire</div>
    <div class="T" style="font-size:30px;color:${res.won ? '#ffd257' : '#b9b2d6'}">${res.won ? `Floor ${res.floor} cleared!` : `Fell on floor ${res.floor}`}</div>
    <div class="rw" style="margin:10px 0">${res.rw.map((x, i) => `<div class="rwi" style="animation-delay:${i * 0.08}s">${x.k === 'gear' ? `<img src="${gearImg(x.g)}">` : x.k === 'shards' ? `<img src="${PORT(x.id)}" style="border-radius:10px">` : `<img src="${IMG(RW_IMG[x.k] || x.k)}">`}<b>${x.k === 'gear' ? GEAR_RNAME[x.g.rar] : (x.k === 'shards' ? 'x' : '') + fmt(x.n)}</b></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="B x sm" id="hf-eh">Home</button><button class="B sm" id="hf-etw">Spire</button>${res.won ? '<button class="B r sm" id="hf-etn">Next floor</button>' : ''}</div></div>`, '');
  $('#hf-mend .xb').style.display = 'none';
  const close = () => $('#hf-mend').classList.remove('on');
  $('#hf-eh').onclick = () => { app.sfx.tap(); close(); app.toHome(); };
  $('#hf-etw').onclick = () => { app.sfx.tap(); close(); app.toHome(); mapMode = 'tower'; show('map'); };
  const nx = $('#hf-etn'); if (nx) nx.onclick = () => { app.sfx.tap(); close(); app.startTower(); };
}
export function endDaily(S, res) {
  openModal('end', `${res.won ? '<div class="rays" style="inset:-30%"></div>' : ''}<div style="text-align:center;min-width:min(520px,80vw)">
    <div class="sub">Daily Dungeon: ${DAILY.twists.find(t => t.id === S.twist).name}</div>
    <div class="T" style="font-size:30px;color:${res.won ? '#ffd257' : '#b9b2d6'}">${res.won ? 'Dungeon cleared!' : `Fell on night ${res.nights + 1}`}</div>
    <div class="rw" style="margin:10px 0">${res.rw.map((x, i) => `<div class="rwi" style="animation-delay:${i * 0.08}s">${x.k === 'gear' ? `<img src="${gearImg(x.g)}">` : x.k === 'shards' ? `<img src="${PORT(x.id)}" style="border-radius:10px">` : `<img src="${IMG(RW_IMG[x.k] || x.k)}">`}<b>${x.k === 'gear' ? GEAR_RNAME[x.g.rar] : (x.k === 'shards' ? 'x' : '') + fmt(x.n)}</b></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="B x sm" id="hf-eh">Home</button><button class="B sm" id="hf-edy">Daily</button></div></div>`, '');
  $('#hf-mend .xb').style.display = 'none';
  const close = () => $('#hf-mend').classList.remove('on');
  $('#hf-eh').onclick = () => { app.sfx.tap(); close(); app.toHome(); };
  $('#hf-edy').onclick = () => { app.sfx.tap(); close(); app.toHome(); mapMode = 'daily'; show('map'); };
}
const MYTH = (i) => i < 5 ? WEEKLY.names[i] : `Mythic ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i - 5] || i - 4}`;
function weeklyPanel() {
  const m = app.meta, now = Date.now(), boss = weeklyBoss(now), W = M.weeklyState(m, now), st = weeklyStage(m.stage), T = W.T || weeklyTiers(boss, st), left = M.weeklyTriesLeft(m, now);
  const rank = W.best > 0 ? M.weeklyRank(W.week, T, W.best) : 0, show = Math.max(5, W.claimed + 1);
  $('#hf-chaps').style.display = 'none';
  const el = $('#hf-mapv'); el.className = 'map grave';
  el.innerHTML = `<div class="P" style="position:absolute;inset:6px;padding:8px 12px;display:flex;gap:12px;background:rgba(20,14,40,.9)">
    <div style="flex:1;display:flex;flex-direction:column;gap:5px;min-width:0">
      <div class="T" style="font-size:20px">Weekly Boss: <span style="color:#ff8a7a">${ENEMIES[boss].name}</span></div>
      <div class="sub" style="font-size:11px">One long night vs a giant ${ENEMIES[boss].name} (${WEEKLY.hp}x health) and its army: deal as much damage as you can in ${Math.round(WEEKLY.len / 60 * 10) / 10} min. Every try pays Boss Medals; tiers pay once a week; your best sets your rank. New boss in <b id="hf-wkt">${dur((weekEnds(now) - now) / 1000)}</b>.</div>
      ${W.last && !W.last.seen ? `<div class="hf-wklast">Last week: rank <b>#${W.last.rank}</b> of 51 · paid ${I('gems')}${W.last.rw.gems} ${I('medals')}${W.last.rw.medals}</div>` : ''}
      <div class="hf-wkstats"><div><div class="sub">Best</div><b>${fmt(Math.round(W.best))}</b></div><div><div class="sub">Rank</div><b>${rank ? '#' + rank : '-'}</b></div><div><div class="sub">Tries</div><b>${left}/${WEEKLY.tries + W.extra}</b></div><div><div class="sub">Medals</div><b>${I('medals')}${fmt(m.medals || 0)}</b></div></div>
      <div style="display:flex;gap:6px;align-items:center;margin-top:auto;flex-wrap:wrap">${left > 0 ? `<button class="B r" id="hf-wkgo">Fight</button>` : `<button class="B p sm" id="hf-wkbuy">Extra try ${I('gems')}${M.WEEKLY_TRY_GEMS}</button>`}<button class="B o sm" id="hf-wkshop">Boss Shop</button><button class="B sm" id="hf-wkriv">Rivals</button></div>
    </div>
    <div class="hf-wktiers">${Array.from({ length: show }, (_, i) => { const got = W.claimed > i, need = M.tierNeed(T, i), R = i < 5 ? WEEKLY.rewards[i] : { gems: 80, medals: 15 };
      return `<div class="hf-wkt ${got ? 'got' : ''} ${i >= 5 ? 'myth' : ''}"><b>${MYTH(i)}</b><span class="sub">${fmt(need)} dmg</span><span class="hf-wkr">${Object.entries(R).map(([k, n]) => `${I(k)}${fmt(n)}`).join(' ')}</span>${got ? '<span class="hf-wkok">Done</span>' : ''}</div>`; }).join('')}</div></div>`;
  if (W.last && !W.last.seen) { W.last.seen = true; app.saveMeta(); }
  const go = $('#hf-wkgo'); if (go) go.onclick = () => { app.sfx.tap(); app.startWeekly(); };
  const buy = $('#hf-wkbuy'); if (buy) buy.onclick = () => gemCheck(M.WEEKLY_TRY_GEMS, 'Extra try?', 'Buy one more Weekly Boss try for today?', () => { if (!M.weeklyBuyTry(m)) { app.sfx.deny(); toast(`Need ${M.WEEKLY_TRY_GEMS} gems`); return; } app.sfx.buy(); app.saveMeta(); curs(); weeklyPanel(); });
  $('#hf-wkshop').onclick = () => { app.sfx.tap(); bossShop(); };
  $('#hf-wkriv').onclick = () => { app.sfx.tap(); rivals(T, W); };
}
function bossShop() {
  const m = app.meta, W = M.weeklyState(m);
  openModal('sites', `<div class="hf-sitesw"><div style="display:flex;justify-content:space-between;align-items:center"><span class="sub">Spend Boss Medals. Limits reset every Monday.</span><span class="pill"><img src="${IMG('medals')}">${fmt(m.medals || 0)}</span></div>
    <div class="hf-bshop">${BOSS_SHOP.map(it => { const n = W.shop[it.id] || 0, out = n >= it.limit, k = Object.keys(it.give)[0];
      return `<div class="hf-bsi ${out ? 'out' : ''}"><img src="${IMG(k === 'skinTokens' ? 'gems' : k === 'gear' ? 'chest_gold' : RW_IMG[k] || k)}"><b>${it.name}</b><span class="sub" style="font-size:10px">${it.desc || `${it.limit - n} left this week`}</span><button class="B ${out ? 'x' : (m.medals || 0) >= it.cost ? 'g' : 'off'} sm" data-bs="${it.id}">${out ? 'Sold out' : `${I('medals')}${it.cost}`}</button></div>`; }).join('')}</div></div>`, 'Boss Shop');
  $$('#hf-msites [data-bs]').forEach(b => b.onclick = () => { const it = BOSS_SHOP.find(x => x.id === b.dataset.bs);
    if ((W.shop[it.id] || 0) >= it.limit) return; if ((m.medals || 0) < it.cost) { app.sfx.deny(); toast('Not enough medals: fight the weekly boss to earn more'); return; }
    confirmIt('Buy?', `Buy <b>${it.name}</b> for ${it.cost} Boss Medals?`, null, () => { const out = M.bossShopBuy(m, it.id); if (!out) { app.sfx.deny(); return; } app.sfx.buy(); app.saveMeta(); curs(); closeModal('sites'); if (out[0] && out[0].k === 'skin') toast('Skin Coupon: your next hero skin is free'); else rewards(out, it.name); if (cur === 'map') weeklyPanel(); }); });
}
function rivals(T, W) {
  const L = weeklyRivals(W.week, T), me = { name: 'You', dmg: Math.round(W.best), me: true }, all = [...L, me].sort((a, b) => b.dmg - a.dmg), myI = all.indexOf(me);
  const row = (r, i) => `<div class="hf-rv ${r.me ? 'me' : ''}"><b>#${i + 1}</b><span>${r.name}</span><span class="sub">${fmt(r.dmg)}</span></div>`;
  const top = all.slice(0, 10).map(row).join(''), near = myI >= 10 ? '<div class="sub" style="text-align:center">…</div>' + all.slice(Math.max(10, myI - 2), myI + 3).map((r, k) => row(r, Math.max(10, myI - 2) + k)).join('') : '';
  openModal('sites', `<div class="hf-sitesw"><div class="sub">This week's best damage vs 50 rivals. Ranks pay out on Monday: #1 ${I('gems')}${RANK_REWARD(1).gems}, top 3 ${I('gems')}${RANK_REWARD(2).gems}, top 10 ${I('gems')}${RANK_REWARD(5).gems}, top 25 ${I('gems')}${RANK_REWARD(20).gems}, others ${I('gems')}${RANK_REWARD(40).gems} (plus medals).</div><div class="hf-slist">${top}${near}</div></div>`, 'Rivals');
}
export function endWeekly(S, res) {
  const T = res.tiers;
  openModal('end', `${res.newTiers ? '<div class="rays" style="inset:-30%"></div>' : ''}<div style="text-align:center;min-width:min(520px,80vw)">
    <div class="sub">Weekly Boss: ${ENEMIES[S.wk.boss].name}</div>
    <div class="T" style="font-size:30px;color:#ffd257">${fmt(Math.round(res.dmg))} damage</div>
    <div class="sub">Rank <b>#${res.rank}</b> · ${res.tier ? `${MYTH(res.tier - 1)} tier reached` : 'No tier yet'}${res.newTiers ? ` · ${res.newTiers} new tier${res.newTiers > 1 ? 's' : ''} paid out!` : ''} · next tier at ${fmt(M.tierNeed(T, res.tier))}${res.record ? ' · best this week!' : ''}</div>
    <div class="rw" style="margin:10px 0">${res.rw.map((x, i) => `<div class="rwi" style="animation-delay:${i * 0.08}s">${x.k === 'gear' ? `<img src="${gearImg(x.g)}">` : `<img src="${IMG(RW_IMG[x.k] || x.k)}">`}<b>${x.k === 'gear' ? GEAR_RNAME[x.g.rar] : fmt(x.n)}</b></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="B x sm" id="hf-eh">Home</button><button class="B sm" id="hf-ewk">Weekly Boss</button></div></div>`, '');
  $('#hf-mend .xb').style.display = 'none';
  const close = () => $('#hf-mend').classList.remove('on');
  $('#hf-eh').onclick = () => { app.sfx.tap(); close(); app.toHome(); };
  $('#hf-ewk').onclick = () => { app.sfx.tap(); close(); app.toHome(); mapMode = 'weekly'; show('map'); };
}
function modePanel(mode) {
  const m = app.meta, best = m.records[mode] || 0, pw = M.teamPower(m), ts = M.teamSize(m);
  $('#hf-chaps').style.display = 'none';
  const el = $('#hf-mapv'); el.className = 'map ' + (mode === 'endless' ? 'marsh' : 'frost');
  const ex = mode === 'endless' ? endlessReward(Math.max(5, best + 3), best) : rushReward(Math.min(8, best + 1), best);
  const desc = mode === 'endless' ? 'Survive night after night. Monsters get stronger every night and a boss comes every 5 nights. Each night survived pays gold and gems, and nights past your record pay 20 extra gems.'
    : `${RUSH.length} boss fights in a row, each harder than the last, with a blessing between fights. Every boss beaten pays gold and gems; the first time you reach a round pays 60 extra gems.`;
  el.innerHTML = `<div class="P" style="position:absolute;inset:6px;padding:12px 14px;display:flex;gap:14px;background:rgba(20,14,40,.88)">
    <div style="flex:1;display:flex;flex-direction:column;gap:7px;min-width:0">
      <div class="T" style="font-size:24px">${mode === 'endless' ? 'Endless Nights' : 'Boss Rush'}</div>
      <div class="sub" style="font-size:12px">${desc}</div>
      <div style="display:flex;gap:16px;align-items:center"><div><div class="sub">Best</div><div class="T" style="font-size:22px;color:#ffd257">${mode === 'endless' ? `Night ${best}` : `${best} / ${RUSH.length}`}</div></div><div><div class="sub">Team power</div><div class="pow"><img src="${IMG('power')}">${fmt(pw)}</div></div></div>
      ${mode === 'rush' ? `<div style="display:flex;gap:4px;flex-wrap:wrap">${RUSH.map((r, i) => `<span class="pill nop" style="height:24px;font-size:11px;padding:0 8px;${i < best ? 'color:#8cf05a' : ''}">${i + 1}. ${r.bosses.map(b => ENEMIES[b].name.replace(/^The /, '').split(' ').pop()).join(' + ')}</span>`).join('')}</div>` : ''}
    </div>
    <div style="width:200px;display:flex;flex-direction:column;gap:7px">
      <div class="sub">Team</div><div style="display:flex;gap:6px">${Array.from({ length: 3 }, (_, i) => { const id = m.team[i]; if (i >= ts) return `<div class="card" style="width:58px;height:74px;opacity:.4;display:flex;align-items:center;justify-content:center;font-size:10px;text-align:center">Tribe<br>upgrade</div>`; return `<button class="card ${id ? HEROES[id].rar : ''}" data-slot="${i}" style="width:58px;height:74px">${id ? `<img src="${PORT(id)}" style="${SKF(id)}"><div class="nb"><div class="nm" style="font-size:11px">Lv ${m.heroes[id].lv}</div></div>` : '<span class="T" style="font-size:28px;line-height:70px">+</span>'}</button>`; }).join('')}</div>
      <div class="sub">${mode === 'endless' ? `Reaching night ${Math.max(5, best + 3)} pays` : `Beating round ${Math.min(8, best + 1)} pays`}</div><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill nop" style="height:28px"><img src="${IMG('gems')}">${fmt(ex.gems)}</span><span class="pill nop" style="height:28px"><img src="${IMG('gold')}">${fmt(ex.gold)}</span></div>
      <button class="B g" id="hf-mgo" style="margin-top:auto;min-height:54px;font-size:24px">Start</button>
    </div></div>`;
  $$('#hf-mapv [data-slot]').forEach(b => b.onclick = () => { app.sfx.tap(); pickTeam(0, () => { show('map'); }); });
  $('#hf-mgo').onclick = () => { if (!m.team.length) { app.sfx.deny(); return; } app.sfx.tap(); app.startMode(mode); };
}
let stageDiff = 'normal';
function openStage(n) {
  const m = app.meta, I2 = stageInfo(n), pw = M.teamPower(m), rec2 = m.stars[n] || {};
  if (stageDiff === 'hard' && !(rec2.normal > 0)) stageDiff = 'normal';
  const rec = Math.round(recPower(n) * { easy: 0.7, normal: 1, hard: 1.45 }[stageDiff] / 10) * 10;
  const ts = M.teamSize(m);
  const enemies = Object.keys(ENEMIES).filter(t => !ENEMIES[t].boss && I2.chapter.pool.includes(t));
  openModal('stage', `<div style="display:flex;gap:14px;min-width:min(560px,80vw)">
    <div style="flex:1;display:flex;flex-direction:column;gap:7px">
      <div class="T" style="font-size:26px">Stage ${I2.name}${I2.boss ? ` <span style="color:#ff8a7a">· Boss</span>` : ''}</div>
      <div class="sub">${I2.chapter.name} · ${I2.nights} nights${I2.boss ? ` · ${I2.boss.map(b => ENEMIES[b].name).join(' + ')}` : ''}</div>
      <div class="sub" style="font-size:12px">Monsters: ${enemies.map(t => ENEMIES[t].name).join(', ')}</div>
      ${weakLine(enemies.concat(I2.boss || []))}${factionLine(m)}
      <div style="display:flex;gap:16px;align-items:center"><div><div class="sub">Your power</div><div class="pow ${pw >= rec ? 'ok' : 'bad'}"><img src="${IMG('power')}">${fmt(pw)}</div></div><div><div class="sub">Recommended</div><div class="pow"><img src="${IMG('power')}">${fmt(rec)}</div></div></div>
      ${pw < rec * 0.8 ? '<div style="color:#ff8a7a;font-size:13px">Your heroes look too weak. Level them up, star them up or equip better gear.</div>' : ''}
      <div class="diff">${Object.entries(DIFFS).map(([k, d]) => `<button data-d="${k}" class="${stageDiff === k ? 'on' : ''} ${k === 'hard' && !(rec2.normal > 0) ? 'lock' : ''}">${d.name}${rec2[k] ? ` ${'★'.repeat(0)}` : ''}</button>`).join('')}</div>
      <div class="sub" style="font-size:12px">${stageDiff === 'easy' ? 'Weaker monsters, 70% gold.' : stageDiff === 'hard' ? 'Unlocked by clearing Normal. 1.6x gold, more gems.' : 'The intended challenge.'} Elites and treasure goblins drop extra gems.</div>
    </div>
    <div style="width:210px;display:flex;flex-direction:column;gap:7px">
      <div class="sub">Team</div><div style="display:flex;gap:6px" id="hf-team">${Array.from({ length: 3 }, (_, i) => { const id = m.team[i]; if (i >= ts) return `<div class="card" style="width:62px;height:80px;opacity:.4;display:flex;align-items:center;justify-content:center;font-size:10px;text-align:center">Tribe<br>upgrade</div>`; return `<button class="card ${id ? HEROES[id].rar : ''}" data-slot="${i}" style="width:62px;height:80px">${id ? `<img src="${PORT(id)}" style="${SKF(id)}"><div class="nb"><div class="nm" style="font-size:11px">Lv ${m.heroes[id].lv}</div></div>` : '<span class="T" style="font-size:28px;line-height:74px">+</span>'}</button>`; }).join('')}</div>
      <div class="sub">Win rewards${rec2[stageDiff] ? '' : ' (first clear)'}</div><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill nop" style="height:28px"><img src="${IMG('gems')}">${WIN_GEMS[stageDiff] + (rec2[stageDiff] ? 0 : (I2.boss ? 120 : 40) + (stageDiff === 'hard' ? 60 : 0))}</span><span class="pill nop" style="height:28px"><img src="${IMG('gold')}">${fmt(Math.round((150 + 40 * n) * DIFFS[stageDiff].reward))}</span></div>
      <button class="B g" id="hf-fight" style="margin-top:auto;min-height:54px;font-size:24px">Fight</button>
    </div></div>`, '');
  $$('#hf-mstage [data-d]').forEach(b => b.onclick = () => { if (b.classList.contains('lock')) { app.sfx.deny(); toast('Clear this stage on Normal first'); return; } app.sfx.tap(); stageDiff = b.dataset.d; openStage(n); });
  $$('#hf-mstage [data-slot]').forEach(b => b.onclick = () => { app.sfx.tap(); pickTeam(n); });
  $('#hf-fight').onclick = () => { if (!m.team.length) { app.sfx.deny(); return; } app.sfx.tap(); closeModal('stage'); app.startStage(n, stageDiff); };
}
function pickTeam(n, back) {
  const m = app.meta, ts = M.teamSize(m);
  const away = M.expBusy(m), ids = HERO_IDS.filter(id => m.heroes[id]).sort((a, b) => away.has(a) - away.has(b) || M.power(m, b) - M.power(m, a));
  openModal('pick', `<div class="sub" style="text-align:center;margin-bottom:6px">Pick up to ${ts} heroes</div><div class="grid" style="width:min(560px,80vw);grid-template-columns:repeat(auto-fill,minmax(88px,1fr))">${ids.map(id => heroCard(id, { sel: m.team.includes(id), pick: m.team.includes(id) ? m.team.indexOf(id) + 1 : 0, power: true, away: away.has(id) })).join('')}</div><div style="text-align:center;margin-top:8px"><button class="B g" id="hf-pdone">Done</button></div>`, 'Team');
  $$('#hf-mpick .card').forEach(c => c.onclick = () => { if (away.has(c.dataset.id)) { app.sfx.deny(); toast(`${HEROES[c.dataset.id].name} is on an expedition`); return; } app.sfx.tap(); const id = c.dataset.id, i = m.team.indexOf(id); if (i >= 0) m.team.splice(i, 1); else { if (m.team.length >= ts) m.team.pop(); m.team.push(id); } app.saveMeta(); pickTeam(n, back); });
  $('#hf-pdone').onclick = () => { app.sfx.tap(); $('#hf-mpick').classList.remove('on'); if (back) back(); else openStage(n); };
}

// ---------- heroes ----------
const heroCard = (id, o = {}) => { const D = HEROES[id], own = app.meta.heroes[id];
  return `<button class="card ${D.rar} ${own ? '' : 'lock'} ${o.sel ? 'sel' : ''}" data-id="${id}"><img src="${PORT(id)}" style="${SKF(id)}"><span class="rr" style="color:${D.rar === 'SSR' ? '#ffd257' : D.rar === 'SR' ? '#e0a8ff' : '#a8d4ff'}">${D.rar}</span>${D.el ? `<i class="hf-eld" style="background:${ELEMENTS[D.el].color}"></i>` : ''}${own ? `<span class="lv">Lv ${own.lv}</span>` : ''}${o.pick ? `<span class="pick">${o.pick}</span>` : ''}${o.badge ? '<span class="badge">!</span>' : ''}${o.away ? '<span class="hf-away">Away</span>' : ''}
  <div class="nb"><div class="nm">${D.name}</div>${own ? `<div class="stars">${Array.from({ length: MAX_STARS }, (_, i) => `<i class="star ${i < own.stars ? 'on' : ''}"></i>`).join('')}</div>${own.aw ? `<div class="hf-cawk">${'I'.repeat(own.aw)}</div>` : ''}${own.stars < MAX_STARS ? `<div class="hf-csh ${own.shards >= STAR_COST[own.stars] ? 'ok' : ''}">${own.shards}/${STAR_COST[own.stars]}</div>` : ''}` : '<div class="sub" style="font-size:10px">Not found</div>'}${o.power && own ? `<div style="font-size:11px;color:#ffd257">${fmt(M.power(app.meta, id))}</div>` : ''}</div></button>`; };
let selHero = 'bran';
function heroes() {
  const m = app.meta; if (!m.heroes[selHero]) selHero = Object.keys(m.heroes)[0];
  const order = HERO_IDS.slice().sort((a, b) => (m.heroes[b] ? 1 : 0) - (m.heroes[a] ? 1 : 0) || M.power(m, b) - M.power(m, a));
  const busy = M.expBusy(m);
  $('#hf-hgrid').innerHTML = order.map(id => heroCard(id, { sel: id === selHero, badge: m.heroes[id] && (M.canStar(m, id) || m.newHeroes.includes(id)), away: busy.has(id) })).join('');
  const hd = $('#hf-heroes .hd'); let xb = $('#hf-expb'); if (!xb) { xb = document.createElement('button'); xb.className = 'B p sm'; xb.id = 'hf-expb'; hd.insertBefore(xb, hd.querySelector('[data-curs]')); xb.onclick = () => { app.sfx.tap(); expeditions(); }; }
  const rd = M.expReady(m); xb.innerHTML = `Expeditions${rd ? `<span class="hf-dot">${rd}</span>` : ''}`;
  let cb = $('#hf-cxb'); if (!cb) { cb = document.createElement('button'); cb.className = 'B x sm'; cb.id = 'hf-cxb'; hd.insertBefore(cb, hd.querySelector('[data-curs]')); cb.onclick = () => { app.sfx.tap(); codex(); }; }
  cb.textContent = `Book ${M.codexCount(m)}/${HERO_IDS.length}`;
  $$('#hf-hgrid .card').forEach(c => c.onclick = () => { app.sfx.tap(); selHero = c.dataset.id; heroes(); });
  heroDetail();
}
function heroDetail() {
  const m = app.meta, id = selHero, D = HEROES[id], own = m.heroes[id], gm = M.gearMods(m, id);
  if (own && m.newHeroes.includes(id)) { m.newHeroes = m.newHeroes.filter(x => x !== id); app.saveMeta(); }
  const awk = (own ? awakenK(own.aw) : 1) * (D.bk || 1) * RAR_BATTLE[D.rar], mul = own ? heroMul(own.lv, own.stars) * awk : 1, nmul = own ? heroMul(Math.min(MAX_LV, own.lv + 1), own.stars) * awk : 1;
  const aw = own ? own.aw || 0 : 0, maxS = own && own.stars >= MAX_STARS, awNeed = maxS && aw < AWAKEN.max ? AWAKEN.shards[aw] : 0;
  const role = { melee: 'Melee', ranged: 'Ranged', healer: 'Healer', mage: 'Mage', tank: 'Tank', summoner: 'Summoner' }[D.role];
  const need = own && own.stars < MAX_STARS ? STAR_COST[own.stars] : 0;
  $('#hf-hdet').innerHTML = `<div class="art"><img src="${BODY(id)}" style="${own ? SKF(id) : 'filter:brightness(0) opacity(.55)'}">${own ? `<button class="B sm p hf-skb" id="hf-skins">Skins${own.skin ? ': ' + SKINS[own.skin].name : ''}</button>` : ''}</div><div class="info">
    <h3 class="T">${D.name}</h3><div class="sub">${D.title} · ${role} · <span style="color:${D.rar === 'SSR' ? '#ffd257' : D.rar === 'SR' ? '#e0a8ff' : '#a8d4ff'}">${D.rar}</span></div><div class="sub" style="font-size:11px">${facTag(D.faction)} · ${elTag(D.el)}</div>
    ${own ? `<div class="pow" style="font-size:17px"><img src="${IMG('power')}" style="width:24px;height:24px">${fmt(M.power(m, id))}</div>
    <div class="stat"><span>Level</span><b>${own.lv} / ${MAX_LV}</b></div>
    <div class="stat"><span>Health</span><b>${fmt(D.hp * mul * (1 + gm.hp / 100))}${own.lv < MAX_LV ? ` <span style="color:#8cf05a">+${fmt(D.hp * (nmul - mul) * (1 + gm.hp / 100))}</span>` : ''}</b></div>
    <div class="stat"><span>Damage</span><b>${fmt(D.dmg * mul * (1 + gm.dmg / 100))}${own.lv < MAX_LV ? ` <span style="color:#8cf05a">+${fmt(D.dmg * (nmul - mul) * (1 + gm.dmg / 100))}</span>` : ''}</b></div>
    <div class="slots">${Object.keys(GEAR_SLOTS).map(s => { const g = m.gear.find(x => x.eq === id && x.slot === s); return `<button class="gslot ${g ? 'gt g' + g.rar : ''}" data-slot="${s}" style="${g ? 'border-style:solid' : ''}">${g ? `<img src="${gearImg(g)}"><span class="gl">${g.lv}</span>` : `<img src="${IMG(SLOTL[s] + '_C')}" style="opacity:.25">`}</button>`; }).join('')}</div>
    <div class="hf-shrow"><img src="${IMG('shards')}"><div class="sbar ${maxS ? 'aw' : ''}"><i style="width:${need || awNeed ? Math.min(100, own.shards / (need || awNeed) * 100) : 100}%;${(need && own.shards >= need) || (awNeed && own.shards >= awNeed) ? 'background:linear-gradient(#c8ff8a,#5ac83a)' : ''}"></i><span>${!maxS ? `${own.shards} / ${need} shards` : awNeed ? `Awaken ${aw + 1}: ${own.shards} / ${awNeed} shards` : `Fully awakened · ${own.shards} shards`}</span></div></div>
    <div class="hf-hbtns"><button class="B ${M.canLevel(m, id) ? 'g' : 'off'} sm" id="hf-lv">${own.lv >= MAX_LV ? 'Max level' : `Level ${I('gold')}${fmt(lvCost(own.lv))}`}</button>${maxS ? `<button class="B ${!M.awakenCan(m, id) ? 'p' : 'off'} sm" id="hf-aw">${aw >= AWAKEN.max ? 'Awakened' : 'Awaken'}</button>` : `<button class="B ${M.canStar(m, id) ? 'p' : 'off'} sm" id="hf-st">Star up</button>`}</div>
    <div class="skill"><b>${D.skill.name}${aw ? ` <span class="hf-awk">Awakened ${'I'.repeat(aw)}</span>` : ''}</b> (${+(D.skill.cd * AWAKEN.cd[aw]).toFixed(1)} s): ${D.skill.desc}${aw ? ` <span style="color:#8cf05a">Skill effect +${Math.round((AWAKEN.skill[aw] - 1) * 100)}%.</span>` : maxS ? ` <span class="sub">Awaken for a stronger skill.</span>` : ''}</div>` : `<div class="skill"><b>${D.skill.name}</b>: ${D.skill.desc}</div><div class="sub">Summon this hero at the Spirit Altar, or collect shards from chests and deals.</div><button class="B o sm" data-go2="summon">Go to the Altar</button>`}</div>`;
  const lv = $('#hf-lv'), st = $('#hf-st');
  if (lv) lv.onclick = () => { if (M.levelUp(m, id)) { app.sfx.buy(); app.saveMeta(); heroes(); curs(); flash('#hf-hdet .art'); } else { app.sfx.deny(); toast(own.lv >= MAX_LV ? 'Max level' : 'Not enough gold'); } };
  const awb = $('#hf-aw');
  if (awb) awb.onclick = () => { const why = M.awakenCan(m, id); if (why) { app.sfx.deny(); toast(why); return; }
    confirmIt(`Awaken ${D.name}?`, `Level ${aw + 1} of ${AWAKEN.max}: +8% health and damage${aw === 0 ? ', skill +30% and 20% shorter cooldown' : aw === 2 ? ', skill +20% more' : ''}. This cannot be undone.`, { gold: AWAKEN.gold[aw] }, () => { if (M.awaken(m, id)) { app.sfx.ssr(); app.saveMeta(); heroes(); curs(); flash('#hf-hdet .art'); } }, { yes: 'Awaken', note: `Uses ${AWAKEN.shards[aw]} ${D.name} shards.` }); };
  if (st) st.onclick = () => { if (M.starUp(m, id)) { app.sfx.ssr(); app.saveMeta(); heroes(); flash('#hf-hdet .art'); } else { app.sfx.deny(); toast('Not enough shards'); } };
  $$('#hf-hdet [data-slot]').forEach(b => b.onclick = () => { app.sfx.tap(); pickGear(id, b.dataset.slot); });
  const skb = $('#hf-skins'); if (skb) skb.onclick = () => { app.sfx.tap(); skinPick(id); };
  $$('#hf-hdet [data-go2]').forEach(b => b.onclick = () => { app.sfx.tap(); show(b.dataset.go2); });
}
let skinSel = {};
function skinPick(id) {
  const m = app.meta, h = m.heroes[id], owned = h.skins || [], now = Date.now(), sel = id in skinSel ? skinSel[id] : (h.skin || null), S = sel ? SKINS[sel] : null, own = !sel || owned.includes(sel);
  const card = (k) => { const K = k ? SKINS[k] : null, o = !k || owned.includes(k), worn = (h.skin || null) === (k || null);
    return `<button class="hf-skc ${sel === (k || null) ? 'on' : ''}" data-sk="${k || ''}"><img src="${BODY(id)}" style="${k ? `filter:${skinCss(k)}` : ''}"><b>${K ? K.name : 'Classic'}</b><span class="hf-skp">${worn ? 'Worn' : o ? 'Owned' : `${I('gems')}${K.gems}`}</span></button>`; };
  const ret = sel && own && M.skinReturnable(m, id, sel, now);
  openModal('pick', `<div class="hf-skw"><div class="hf-skprev"><img src="${BODY(id)}" style="${sel ? `filter:${skinCss(sel)}` : ''}"><b class="T">${S ? S.name : 'Classic'}</b><span class="sub">${S ? `+${S.bonus}% health & damage` : 'No bonus'}</span>
      ${(h.skin || null) === sel ? '<span class="hf-skp">Worn</span>' : own ? '<button class="B g sm" id="hf-skwear">Wear</button>' : `<button class="B p sm" id="hf-skbuy">Buy ${I('gems')}${S.gems}</button>${m.skinTokens > 0 ? `<button class="B o sm" id="hf-skcp">Use coupon (${m.skinTokens})</button>` : ''}`}
      ${ret ? `<button class="B x sm" id="hf-skret">Return (+${S.gems})</button><span class="sub" style="font-size:10px">Refund for ${dur(ret / 1000)}</span>` : ''}</div>
    <div class="hf-skg">${[null, ...Object.keys(SKINS)].map(card).join('')}</div></div>`, `Skins: ${HEROES[id].name}`);
  $$('#hf-mpick [data-sk]').forEach(b => b.onclick = () => { app.sfx.tap(); skinSel[id] = b.dataset.sk || null; skinPick(id); });
  const wear = $('#hf-skwear'); if (wear) wear.onclick = () => { M.wearSkin(m, id, sel); app.sfx.tap(); app.saveMeta(); skinPick(id); heroes(); };
  const buy = $('#hf-skbuy'); if (buy) buy.onclick = () => confirmIt('Buy skin?', `Buy the <b>${S.name}</b> skin for <b>${HEROES[id].name}</b>? You can return it within 24 hours.`, { gems: S.gems }, () => {
    if (!M.buySkin(m, id, sel, Date.now())) { app.sfx.deny(); toast(`Need ${S.gems} gems`); return; } app.sfx.ssr(); app.saveMeta(); curs(); skinPick(id); heroes(); });
  const cp = $('#hf-skcp'); if (cp) cp.onclick = () => confirmIt('Use coupon?', `Use a Skin Coupon on the <b>${S.name}</b> skin for <b>${HEROES[id].name}</b>? Coupons can't be returned.`, null, () => { if (!M.buySkin(m, id, sel, Date.now(), true)) { app.sfx.deny(); return; } app.sfx.ssr(); app.saveMeta(); skinPick(id); heroes(); }, { yes: 'Use coupon' });
  const rt = $('#hf-skret'); if (rt) rt.onclick = () => confirmIt('Return skin?', `Return the <b>${S.name}</b> skin of ${HEROES[id].name} and get your gems back?`, null, () => {
    const g = M.returnSkin(m, id, sel, Date.now()); if (!g) { app.sfx.deny(); toast('Too late to return it'); return; } app.sfx.buy(); app.saveMeta(); curs(); toast(`Returned: +${g} gems`); skinPick(id); heroes(); }, { yes: 'Return' });
}
function flash(sel) { const e = $(sel); if (!e) return; e.animate([{ filter: 'brightness(2.2)', transform: 'scale(1.06)' }, { filter: 'none', transform: 'none' }], { duration: 450 }); }
function pickGear(id, slot) {
  const m = app.meta, list = m.gear.filter(g => g.slot === slot).sort((a, b) => 'MLERC'.indexOf(a.rar) - 'MLERC'.indexOf(b.rar) || b.lv - a.lv);
  const curG = m.gear.find(g => g.eq === id && g.slot === slot);
  openModal('pick', `<div class="sub" style="text-align:center;margin-bottom:6px">${GEAR_SLOTS[slot].name} for ${HEROES[id].name}</div><div class="gtgrid" style="width:min(520px,80vw);max-height:60vh;overflow:auto">${list.map(g => gearTile(g)).join('') || '<div class="sub">No items of this kind yet. Open chests in the Shop or win stages.</div>'}</div>${curG ? '<div style="text-align:center;margin-top:8px"><button class="B r sm" id="hf-unq">Take off</button></div>' : ''}`, 'Equip');
  $$('#hf-mpick .gt').forEach(t => t.onclick = () => { app.sfx.buy(); M.equip(m, +t.dataset.uid, id); app.saveMeta(); $('#hf-mpick').classList.remove('on'); heroes(); });
  const u = $('#hf-unq'); if (u) u.onclick = () => { app.sfx.tap(); M.unequip(m, curG.uid); app.saveMeta(); $('#hf-mpick').classList.remove('on'); heroes(); };
}
const gearTile = (g) => `<button class="gt g${g.rar}" data-uid="${g.uid}"><img src="${gearImg(g)}"><span class="gl">Lv ${g.lv}</span>${g.eq ? `<span class="ge"><img src="${PORT(g.eq)}" style="${SKF(g.eq)}"></span>` : ''}</button>`;

// ---------- armory ----------
let aTab = 'all', aSel = 0;
function armory() {
  const m = app.meta;
  $('#hf-atabs').innerHTML = [['all', 'All'], ...Object.entries(GEAR_SLOTS).map(([k, s]) => [k, s.name])].map(([k, n]) => `<button class="${aTab === k ? 'on' : ''}" data-t="${k}">${n}</button>`).join('');
  $$('#hf-atabs button').forEach(b => b.onclick = () => { app.sfx.tap(); aTab = b.dataset.t; armory(); });
  const list = m.gear.filter(g => aTab === 'all' || g.slot === aTab).sort((a, b) => 'MLERC'.indexOf(a.rar) - 'MLERC'.indexOf(b.rar) || b.lv - a.lv);
  $('#hf-agrid').innerHTML = list.map(gearTile).join('') || '<div class="sub" style="padding:10px">Your armory is empty. Win stages and open chests to find gear.</div>';
  $$('#hf-agrid .gt').forEach(t => t.onclick = () => { app.sfx.tap(); aSel = +t.dataset.uid; armory(); });
  const g = m.gear.find(x => x.uid === aSel), groups = M.mergeGroups(m);
  const side = $('#hf-aside');
  if (g) { const s = gearStats(g), c = gearLvCost(g.lv), S = GEAR_SLOTS[g.slot];
    side.innerHTML = `<div style="display:flex;gap:8px;align-items:center">${gearTile(g)}<div><div class="T" style="font-size:16px;color:${GEAR_RCOL[g.rar]}">${M.gearName(g)}</div><div class="sub">${GEAR_RNAME[g.rar]} ${S.name} · Lv ${g.lv}/${GEAR_MAXLV[g.rar]}</div></div></div>
      ${Object.entries(s).filter(([, v]) => v > 0).map(([k, v]) => `<div class="stat"><span>${{ dmg: 'Damage', hp: 'Health', rate: 'Attack speed', cd: 'Skill cooldown' }[k]}</span><b>${k === 'cd' ? '-' : '+'}${v.toFixed(1)}%</b></div>`).join('')}
      <button class="B ${M.canGearUp(m, g) ? 'g' : 'off'} sm" id="hf-gup">${g.lv >= GEAR_MAXLV[g.rar] ? 'Max level' : `Upgrade ${I('gold')}${fmt(c.gold)} ${I('stones')}${c.stones}`}</button>
      <div class="sub">${g.eq ? `Worn by ${HEROES[g.eq].name}` : 'Not equipped'}</div>`;
    $('#hf-gup').onclick = () => { if (M.gearUp(m, g.uid)) { app.sfx.buy(); app.saveMeta(); armory(); curs(); } else { app.sfx.deny(); toast(g.lv >= GEAR_MAXLV[g.rar] ? 'Max level: merge 3 to raise the rarity' : 'Not enough gold or stones'); } };
  } else side.innerHTML = `<div class="T" style="font-size:17px">Forge</div><div class="sub">Merge 3 items of the same kind and rarity into one of the next rarity: Common, Rare, Epic, Legendary, Mythic.</div><div class="pill nop" style="height:30px"><img src="${IMG('stones')}">${fmt(m.stones)} stones</div>`;
  side.appendChild(h(`<button class="B ${groups.length ? 'p' : 'off'} sm" id="hf-merge" style="margin-top:auto">Merge all${groups.length ? ` (${groups.length})` : ''}</button>`));
  $('#hf-merge').onclick = () => { if (!M.mergeGroups(m).length) { app.sfx.deny(); toast('Nothing to merge yet'); return; } confirmIt('Merge gear?', 'Merge every set of 3 matching items into 1 of the next rarity? This cannot be undone. Equipped items are kept.', null, () => doMerge(), { yes: 'Merge' }); };
  const doMerge = () => { const out = M.mergeAll(m); if (!out.length) { app.sfx.deny(); toast('Nothing to merge yet'); return; } app.sfx.ssr(); app.saveMeta(); rewards(out.map(g2 => ({ k: 'gear', g: g2 })), 'Merged!'); armory(); };
}

// ---------- summon ----------
function summonPage(reveal) {
  const m = app.meta, r = SUMMON.rates, left = SUMMON.pity - m.pity;
  const feat = HERO_IDS.filter(id => HEROES[id].rar === 'SSR');
  $('#hf-sum').innerHTML = `<div class="rays"></div>` + (reveal ? `<div class="rw" style="max-width:640px">${reveal.map((x, i) => `<div style="animation:hfpop .45s ${i * 0.09}s backwards;position:relative;width:${reveal.length > 5 ? 84 : 100}px">${heroCard(x.id)}<div class="T" style="position:absolute;left:0;right:0;top:44%;text-align:center;font-size:${x.isNew ? 18 : 12}px;color:${x.isNew ? '#ffd257' : '#fff'}">${x.isNew ? 'NEW!' : `+${x.shards} shards`}</div></div>`).join('')}</div>`
    : `<div style="display:flex;gap:4px;align-items:flex-end">${feat.slice(0, 5).map((id, i) => `<img src="${BODY(id)}" style="height:${i === 2 ? 170 : 130}px;filter:drop-shadow(0 0 10px rgba(255,200,80,.5))">`).join('')}</div><div class="T" style="font-size:20px;margin-top:-6px">Summon legendary heroes!</div>`) +
    `<div style="display:flex;gap:12px"><button class="B ${m.scrolls >= 1 || m.gems >= SUMMON.gems ? 'o' : 'off'}" id="hf-s1">Summon x1 ${m.scrolls >= 1 ? `${I('scrolls')}1` : `${I('gems')}${SUMMON.gems}`}</button><button class="B ${m.scrolls >= 10 || m.gems >= SUMMON.gems10 ? 'p' : 'off'}" id="hf-s10">Summon x10 ${m.scrolls >= 10 ? `${I('scrolls')}10` : `${I('gems')}${fmt(SUMMON.gems10)}`}</button></div>
    <div class="sub" style="${reveal ? 'display:none' : ''}">You have ${m.scrolls} scroll${m.scrolls === 1 ? '' : 's'} · R ${Math.round(r.R * 100)}% · SR ${Math.round(r.SR * 100)}% · SSR ${Math.round(r.SSR * 100)}% · <span style="color:#ffd257">SSR guaranteed in ${left}</span></div>`;
  const go = (n) => { if (m.scrolls < n) { const g = n >= 10 ? SUMMON.gems10 : SUMMON.gems * n; return gemCheck(g, 'Summon?', `Summon ${n} hero${n > 1 ? 'es' : ''} for gems?`, () => go2(n)); } go2(n); };
  const go2 = (n) => { const o = M.summon(m, n); if (!o) { app.sfx.deny(); toast('Not enough gems or scrolls'); return; } o.some(x => x.rar === 'SSR') ? app.sfx.ssr() : app.sfx.summon(); app.saveMeta(); curs(); summonPage(o); };
  $('#hf-s1').onclick = () => go(1); $('#hf-s10').onclick = () => go(10);
}

// ---------- shop ----------
let shopTab = 'deals';
const giveHtml = (give, extra = {}) => Object.entries(give).map(([k, v]) => k === 'chests' ? Object.entries(v).map(([t, n]) => `<span>${I('chest_' + t)}x${n}</span>`).join('') : k === 'gear' ? `<span>${I('w_' + v)}${GEAR_RNAME[v]}</span>` : k === 'shards' ? `<span><img class="ic" src="${PORT(extra.hero)}" style="border-radius:6px">x${give.n}</span>` : k === 'n' ? '' : `<span>${I(RW_IMG[k] || k)}${fmt(v)}</span>`).join('');
function shop() {
  const m = app.meta;
  $('#hf-stabs').innerHTML = [['deals', 'Daily Deals'], ['chests', 'Chests'], ['offers', 'Offers'], ['gold', 'Gold']].map(([k, n]) => `<button class="${shopTab === k ? 'on' : ''}" data-t="${k}">${n}</button>`).join('') + (shopTab === 'deals' ? `<button class="B p sm" id="hf-dref" style="margin-left:auto">New deals ${I('gems')}${M.DEAL_REFRESH}</button>` : shopTab === 'offers' ? `<button class="B p sm" id="hf-oref" style="margin-left:auto">New offers ${I('gems')}${M.OFFER_REFRESH}</button>` : '');
  { const ob = $('#hf-oref'); if (ob) ob.onclick = () => confirmIt('New offers?', 'Swap the 3 limited offers for new ones? Their timers start again.', { gems: M.OFFER_REFRESH }, () => { if (!M.refreshOffers(app.meta)) { app.sfx.deny(); toast(`Need ${M.OFFER_REFRESH} gems`); return; } app.sfx.buy(); app.saveMeta(); curs(); shop(); }, { yes: 'Refresh' }); }
  $$('#hf-stabs button[data-t]').forEach(b => b.onclick = () => { app.sfx.tap(); shopTab = b.dataset.t; shop(); });
  const el = $('#hf-shopv'); const now = Date.now();
  if (shopTab === 'deals') {
    el.innerHTML = M.deals(m, now).map(d => { const sold = m.shop.bought.includes(d.id), k = d.give.gold ? 'gold' : d.give.gems ? 'gems' : d.give.scrolls ? 'scrolls' : d.give.stones ? 'stones' : d.give.gear ? 'w_' + d.give.gear : null;
      return `<div class="P2 deal ${sold ? 'sold' : ''}">${d.tag ? `<span class="tag">${d.tag}</span>` : ''}${k ? `<img class="big" src="${IMG(k)}">` : `<img class="big" src="${PORT(d.hero)}" style="border-radius:14px">`}<div class="dn">${d.name}${d.hero ? `<br>${HEROES[d.hero].name}` : ''}</div><div style="font-size:12px">${giveHtml(d.give, d)}</div>
        <button class="B ${sold ? 'x' : d.free ? 'g' : d.gold ? 'o' : 'p'} sm" data-deal="${d.id}" style="width:100%">${sold ? 'Sold' : d.free ? 'Free' : d.gold ? `${I('gold')}${fmt(d.gold)}` : `${I('gems')}${fmt(d.gems)}`}</button></div>`; }).join('') + `<div class="timer" style="flex:none;width:90px;text-align:center" id="hf-dtime"></div>`;
    $('#hf-dref').onclick = () => confirmIt('New deals?', 'Swap today\'s deals for a new set? Deals you already bought come back for sale.', { gems: M.DEAL_REFRESH }, () => { if (!M.refreshDeals(m)) { app.sfx.deny(); toast(`Need ${M.DEAL_REFRESH} gems`); return; } app.sfx.buy(); app.saveMeta(); curs(); shop(); }, { yes: 'Refresh' });
    $$('[data-deal]').forEach(b => b.onclick = () => { const D = M.deals(m, Date.now()).find(x => x.id === b.dataset.deal); if (D && D.gems >= CONFIRM_GEMS && !m.shop.bought.includes(D.id)) return confirmIt('Buy deal?', `Buy <b>${D.name}</b>${D.hero ? ` (${HEROES[D.hero].name})` : ''}?`, { gems: D.gems }, () => buyD(b)); buyD(b); });
    const buyD = (b) => { const out = M.buyDeal(m, b.dataset.deal, Date.now()); if (!out) { app.sfx.deny(); toast('Not enough gems or gold'); return; } app.sfx.buy(); app.saveMeta(); rewards(out); shop(); curs(); };
  } else if (shopTab === 'chests') {
    const fin = M.freeChestIn(m, now);
    el.innerHTML = Object.entries(M.CHESTS).map(([k, C]) => `<div class="P2 deal" style="width:170px"><img class="big" src="${IMG('chest_' + k)}" style="width:96px;height:96px"><div class="dn T" style="font-size:17px">${C.name}</div><div class="sub" style="text-align:center;font-size:11px">${C.gear[0]} gear${C.shards ? `, ${C.shards} hero shards` : ''}${C.scroll ? ', 1 scroll' : ''}, gold, stones${k === 'gold' ? '<br>Legendary chance 14%' : ''}</div>
      <button class="B ${k === 'wood' && fin === 0 ? 'g' : 'p'} sm" data-chest="${k}" style="width:100%" id="hf-ch-${k}">${k === 'wood' && fin === 0 ? 'Open free' : `${I('gems')}${C.gems}`}</button>${k === 'wood' && fin > 0 ? `<div class="timer" id="hf-ftime"></div>` : ''}</div>`).join('');
    $$('[data-chest]').forEach(b => b.onclick = () => { const k = b.dataset.chest, C = M.CHESTS[k]; if (!(k === 'wood' && M.freeChestIn(m, Date.now()) === 0)) return gemCheck(C.gems, 'Open chest?', `Buy and open a <b>${C.name}</b>?`, () => buyC(b)); buyC(b); });
    const buyC = (b) => { const out = M.buyChest(m, b.dataset.chest, Date.now()); if (!out) { app.sfx.deny(); toast('Not enough gems'); return; } app.sfx.ssr(); app.saveMeta(); rewards(out, M.CHESTS[b.dataset.chest].name); shop(); curs(); };
  } else if (shopTab === 'offers') {
    const F = M.flash(m, now), P = M.popDeal(m, now);
    const hot = (D, kind) => `<div class="P offer hf-hot ${kind}"><span class="val">-${D.off}%</span><h4 class="T">${kind === 'flash' ? 'FLASH DEAL' : D.name}</h4><div class="sub" style="text-align:center">${kind === 'flash' ? D.name : 'Special offer'}</div><div class="items">${giveHtml(D.give, D)}</div><div class="timer hf-hott" data-hot="${D.ends}"></div><div class="hf-was">${I('gems')}${fmt(D.was)}</div><button class="B g" data-hot="${kind}">${I('gems')}${fmt(D.gems)}</button></div>`;
    el.innerHTML = (F ? hot(F, 'flash') : '') + (P ? hot(P, 'pop') : '') + M.offers(m, now).map(o => { const sold = false;
      return `<div class="P offer ${sold ? 'deal sold' : ''}"><span class="val">${o.value}</span><h4 class="T">${o.name}</h4><div class="items">${giveHtml(o.give, o)}</div><div class="timer" data-ends="${o.ends}">${o.once ? 'One time only' : ''}</div><button class="B ${sold ? 'x' : 'o'}" data-offer="${o.key}">${sold ? 'Bought' : `${I('gems')}${fmt(o.gems)}`}</button></div>`; }).join('');
    $$('[data-offer]').forEach(b => b.onclick = () => { const O = M.offers(m, Date.now()).find(o => o.key === b.dataset.offer); confirmIt('Buy bundle?', `Buy <b>${O.name}</b>?`, { gems: O.gems }, () => buyO(b)); });
    const buyO = (b) => { const out = M.buyOffer(m, b.dataset.offer, Date.now()); if (!out) { app.sfx.deny(); toast('Not enough gems'); return; } app.sfx.ssr(); app.saveMeta(); rewards(out, 'Bundle unlocked! A new offer is in its place.'); shop(); curs(); };
    $$('button[data-hot]').forEach(b => b.onclick = () => buyHot(b.dataset.hot, () => shop()));
  } else {
    const packs = [[100, 6000], [450, 30000], [1200, 90000]];
    el.innerHTML = packs.map(([g, n], i) => `<div class="P2 deal" style="width:160px"><img class="big" src="${IMG('gold')}" style="width:${70 + i * 14}px;height:${70 + i * 14}px"><div class="dn T" style="font-size:20px">${fmt(n)}</div><button class="B p sm" data-gold="${i}" style="width:100%">${I('gems')}${fmt(g)}</button></div>`).join('');
    $$('[data-gold]').forEach(b => b.onclick = () => { const [g, n] = packs[+b.dataset.gold]; if (m.gems < g) { app.sfx.deny(); toast('Not enough gems'); return; } m.gems -= g; m.gold += n; m.stats.buys++; app.sfx.buy(); app.saveMeta(); rewards([{ k: 'gold', n }]); shop(); curs(); });
  }
  shopTick();
}
const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// ask before anything that costs real effort to earn back: gem spends of 50+, merges, ending a run
export const CONFIRM_GEMS = 50;
function confirmIt(title, what, cost, yes, opts = {}) {
  const m = app.meta, short = cost && cost.gems && m.gems < cost.gems;
  openModal('confirm', `<div class="hf-cfm"><div class="sub" style="font-size:14px">${what}</div>
    ${cost ? `<div class="hf-cfc">${cost.gems ? `${I('gems')}<b>${fmt(cost.gems)}</b>` : ''}${cost.gold ? `${I('gold')}<b>${fmt(cost.gold)}</b>` : ''}${cost.gems ? `<span class="sub">You have ${fmt(m.gems)}</span>` : ''}</div>` : ''}
    ${opts.note ? `<div class="sub" style="font-size:11px">${opts.note}</div>` : ''}
    <div style="display:flex;gap:10px;justify-content:center;margin-top:6px"><button class="B x" id="hf-cfn">Cancel</button><button class="B ${short ? 'off' : opts.danger ? 'r' : 'g'}" id="hf-cfy">${opts.yes || 'Buy'}</button></div></div>`, title);
  $('#hf-cfn').onclick = () => { app.sfx.tap(); closeModal('confirm'); };
  $('#hf-cfy').onclick = () => { if (short) { app.sfx.deny(); toast('Not enough gems'); return; } closeModal('confirm'); yes(); };
}
// run fn now if it is cheap, else confirm first
const gemCheck = (gems, title, what, fn, opts) => gems >= CONFIRM_GEMS ? confirmIt(title, what, { gems }, fn, opts) : fn();
function buyHot(kind, after) { const m = app.meta, D = kind === 'flash' ? M.flash(m) : M.popDeal(m); if (!D) return; confirmIt('Buy deal?', `Buy <b>${D.name}</b>?`, { gems: D.gems }, () => buyHot2(kind, after)); }
function buyHot2(kind, after) { const m = app.meta, out = kind === 'flash' ? M.buyFlash(m, Date.now()) : M.buyPop(m, Date.now()); if (!out) { app.sfx.deny(); toast('Not enough gems'); return; } app.sfx.ssr(); app.saveMeta(); closeModal('deal'); rewards(out, kind === 'flash' ? 'Flash deal!' : 'Deal unlocked!'); curs(); if (after) after(); }
// a pop-up deal (once, the first time you are home after it starts), else a new flash deal (once)
function maybeDeal() {
  const m = app.meta, now = Date.now(); if ($('.M.on') || app.busy || cur !== 'home') return;
  const P = M.popDeal(m, now), F = M.flash(m, now), D = P && !m.pop.seen ? P : F && !m.flash.seen ? F : null; if (!D) return;
  const kind = D === P ? 'pop' : 'flash'; (kind === 'pop' ? m.pop : m.flash).seen = true; app.saveMeta();
  openModal('deal', `<div class="hf-dealm"><div class="sub" style="text-align:center">${kind === 'pop' ? D.why : 'Only for a few minutes:'}</div><div class="T" style="font-size:24px;text-align:center;color:#ffd257">${D.name}</div>
    <div class="items hf-dealit">${giveHtml(D.give, D)}</div><div class="hf-dealp"><span class="hf-off">-${D.off}%</span><span class="hf-was">${I('gems')}${fmt(D.was)}</span><span class="timer" data-hot="${D.ends}">Ends in ${mmss(D.ends - now)}</span></div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="B g" id="hf-dealb">${I('gems')}${fmt(D.gems)}</button><button class="B x" id="hf-deall">Later</button></div></div>`, kind === 'pop' ? 'Special offer' : 'FLASH DEAL');
  $('#hf-dealb').onclick = () => buyHot(kind); $('#hf-deall').onclick = () => { app.sfx.tap(); closeModal('deal'); };
  app.sfx.ssr();
}
const hms = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; };
function shopTick() {
  const now = Date.now(), d = new Date(now); const mid = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  const dt = $('#hf-dtime'); if (dt) dt.innerHTML = `New deals in<br>${hms(mid - now)}`;
  const ft = $('#hf-ftime'); if (ft) { const left = M.freeChestIn(app.meta, now); ft.textContent = left > 0 ? `Free in ${hms(left)}` : 'Free now!'; if (left === 0 && shopTab === 'chests') shop(); }
  $$('[data-ends]').forEach(e => { if (!e.textContent.startsWith('One')) e.textContent = `Ends in ${hms(+e.dataset.ends - now)}`; });
  let gone = false; $$('[data-hot]:not(button)').forEach(e => { const left = +e.dataset.hot - now; if (left <= 0) gone = true; e.textContent = `Ends in ${mmss(left)}`; });
  if (shopTab === 'offers' && ($$('[data-ends]').some(e => +e.dataset.ends > 0 && +e.dataset.ends <= now) || gone)) shop();
}

// ---------- quests, login, pass ----------
let qTab = 'daily';
function quests() {
  const m = app.meta, AL = M.achList(m);
  $('#hf-qtabs').innerHTML = [['daily', 'Daily Quests'], ['ach', 'Achievements']].map(([k, n]) => `<button class="${qTab === k ? 'on' : ''}" data-qt="${k}">${n}${k === 'ach' && AL.some(a => a.ready) ? '<span class="badge" style="top:-6px;right:-6px">!</span>' : ''}</button>`).join('');
  $$('#hf-qtabs [data-qt]').forEach(b => b.onclick = () => { app.sfx.tap(); qTab = b.dataset.qt; quests(); });
  if (qTab === 'ach') return achievements(AL);
  const L = M.questList(m), D = M.daily(m), all = L.every(q => q.done);
  $('#hf-questsv').innerHTML = L.map(q => `<div class="P2 q ${q.done ? 'done' : ''}"><div class="qt"><b>${q.text}</b><div class="sbar" style="margin-top:4px"><i style="width:${q.prog / q.n * 100}%;background:linear-gradient(#8cf05a,#2f8c1c)"></i><span>${q.prog} / ${q.n}</span></div></div><div class="qr">${I('gems', '')}${q.gems} ${I('xp', '')}${q.xp}</div>
    <button class="B ${q.ready ? 'g' : 'x'} sm" data-q="${q.id}" style="width:90px">${q.done ? 'Done' : q.ready ? 'Claim' : 'Go'}</button></div>`).join('') +
    `<div class="P2 q"><div class="qt"><b>Finish all 5 quests</b><div class="sub">Silver Chest</div></div><img src="${IMG('chest_silver')}" style="width:46px;height:46px"><button class="B ${all && !D.bonus ? 'o' : 'x'} sm" id="hf-qb" style="width:90px">${D.bonus ? 'Done' : 'Claim'}</button></div>`;
  $$('[data-q]').forEach(b => b.onclick = () => { const q = L.find(x => x.id === b.dataset.q); if (q.done) return; if (!q.ready) { app.sfx.tap(); show(q.id === 'summon' ? 'summon' : q.id === 'level' ? 'heroes' : q.id === 'chest' ? 'shop' : q.id === 'gear' ? 'armory' : q.id === 'afk' ? 'home' : 'map'); return; } const out = M.claimQuest(m, q.id); if (out) { app.sfx.buy(); app.saveMeta(); rewards(out); quests(); curs(); } });
  $('#hf-qb').onclick = () => { const out = M.claimQuestBonus(m); if (!out) { app.sfx.deny(); return; } app.sfx.ssr(); app.saveMeta(); rewards(out, 'All quests done!'); quests(); curs(); };
}
const loginIcon = (R) => R.chest ? 'chest_' + R.chest : R.gems ? 'gems' : R.gold ? 'gold' : R.scrolls ? 'scrolls' : 'stones';
const loginNum = (R) => R.gems || R.gold || R.scrolls || R.stones || '';
export function openLogin() {
  const m = app.meta, can = M.canLogin(m), day = m.login.day % 7;
  openModal('login', `<div class="login" style="width:min(620px,84vw)">${M.LOGIN.map((R, i) => `<div class="P2 lday ${i < day || (i === day - 1) ? 'got' : ''} ${i === day && can ? 'today' : ''}"><span class="d">Day ${i + 1}</span><img src="${IMG(loginIcon(R))}"><span class="n">${loginNum(R) ? fmt(loginNum(R)) : ''}</span></div>`).join('')}</div>
    <div style="text-align:center;margin-top:10px"><button class="B ${can ? 'g' : 'x'}" id="hf-lg">${can ? 'Claim' : 'Come back tomorrow'}</button></div>`, 'Daily Login');
  $('#hf-lg').onclick = () => { const out = M.claimLogin(m); if (!out) { app.sfx.deny(); return; } app.sfx.ssr(); app.saveMeta(); $('#hf-mlogin').classList.remove('on'); rewards(out, `Day ${day + 1} reward`); if (cur === 'home') home(); };
}
const prizeHtml = (R, cls) => { const k = R.ssr ? null : loginIcon(R); return `<div class="prize ${cls}">${R.ssr ? `<img src="${IMG('shards')}"><b>SSR</b>` : `<img src="${IMG(k)}"><b>${loginNum(R) ? fmt(loginNum(R)) : ''}</b>`}</div>`; };
function pass() {
  const m = app.meta, lv = M.passLevel(m), into = m.pass.xp - lv * M.PASS.xp;
  const tiers = Array.from({ length: M.PASS.tiers }, (_, i) => i + 1);
  $('#hf-passv').innerHTML = `<div style="display:flex;align-items:center;gap:12px"><div class="T" style="font-size:20px">Level ${lv}</div><div class="sbar" style="flex:1;height:16px"><i style="width:${lv >= M.PASS.tiers ? 100 : into}%;background:linear-gradient(#ffe08a,#f08a12)"></i><span>${lv >= M.PASS.tiers ? 'Complete' : `${into} / ${M.PASS.xp} XP`}</span></div>
    ${m.pass.prem ? '<span class="pill nop" style="color:#ffd257">Premium</span>' : `<button class="B p sm" id="hf-prem">Unlock Premium ${I('gems')}${fmt(M.PASS.premGems)}</button>`}<button class="B g sm" id="hf-pall">Claim all</button></div>
    <div class="sub" style="font-size:12px">Earn pass XP from stages and daily quests. Premium track: scrolls, chests, gems and a free SSR hero at level 30.</div>
    <div class="pass hscroll" id="hf-ptrack">${tiers.map(t => `<div class="tier ${t <= lv ? 'reached' : ''}"><div class="tn">${t}</div>
      <button data-tr="free" data-t="${t}" style="padding:0">${prizeHtml(M.passReward('free', t), 'free ' + (m.pass.free.includes(t) ? 'got' : M.canClaimTier(m, 'free', t) ? 'ready' : ''))}</button>
      <button data-tr="prem" data-t="${t}" style="padding:0">${prizeHtml(M.passReward('prem', t), 'paid ' + (m.pass.paid.includes(t) ? 'got' : M.canClaimTier(m, 'prem', t) ? 'ready' : m.pass.prem ? '' : 'locked'))}</button></div>`).join('')}</div>`;
  $$('#hf-passv [data-tr]').forEach(b => b.onclick = () => { const out = M.claimTier(m, b.dataset.tr, +b.dataset.t); if (!out) { app.sfx.deny(); if (b.dataset.tr === 'prem' && !m.pass.prem) toast('Unlock Premium to claim'); return; } app.sfx.buy(); app.saveMeta(); rewards(out); pass(); curs(); });
  const pr = $('#hf-prem'); if (pr) pr.onclick = () => { if (!M.buyPremium(m)) { app.sfx.deny(); toast('Not enough gems'); return; } app.sfx.ssr(); app.saveMeta(); pass(); curs(); };
  $('#hf-pall').onclick = () => { const out = M.claimAllPass(m); if (!out.length) { app.sfx.deny(); return; } app.sfx.ssr(); app.saveMeta(); rewards(out); pass(); curs(); };
  const tr = $('#hf-ptrack'); if (tr) tr.scrollLeft = Math.max(0, (lv - 2) * 82);
}
function tribe() {
  const m = app.meta, v = m.village, now = Date.now();
  const P = M.vPending(m, now), pend = ['wood', 'stone', 'food', 'gold'].filter(k => P[k] >= 1);
  const builder = `<div class="P2" style="padding:8px 10px;display:flex;align-items:center;gap:10px;grid-column:1/-1"><button class="B ${pend.length ? 'o' : 'off'} sm" id="hf-vall">Collect all</button><div style="flex:1"><b class="T" style="font-size:16px">Builders: ${v.jobs.length} / ${v.builders} busy</b><div class="sub" style="font-size:12px">Keep level ${v.b.keep}${v.b.keep < 10 ? ` · next Keep needs stage ${stageInfo(KEEP_STAGE[v.b.keep + 1]).name}` : ''} · Storehouse holds ${fmt(M.vCap(m))} of each</div></div>${v.builders < 2 ? `<button class="B p sm" id="hf-b2">2nd builder ${I('gems')}${BUILDER2_GEMS}</button>` : ''}</div>`;
  $('#hf-tribev').innerHTML = builder + VB_ORDER.map(id => { const B = VB[id], lv = v.b[id] || 0, j = M.vJob(m, id), c = M.vCanUp(m, id, now), locked = v.b.keep < B.unlock;
    return `<button class="P2 vcard ${locked ? 'lock' : ''}" data-vb="${id}"><img src="${VIMG(id)}" style="${locked ? 'filter:grayscale(1) brightness(.6)' : ''}"><div class="tx"><b>${B.name}</b><span class="sub">${locked ? `Keep ${B.unlock} needed` : lv ? `Level ${lv} / ${vCapLv(id, v.b.keep)}` : 'Not built'}</span><span class="sub ef">${vEffect(id, Math.max(1, lv), m)}</span></div>
      ${j ? `<span class="pill nop tmr">${dur((j.until - now) / 1000)}</span>` : c.ok ? `<span class="pill nop go">${lv ? 'Upgrade' : 'Build'}</span>` : ''}</button>`; }).join('');
  $$('#hf-tribev [data-vb]').forEach(b => b.onclick = () => { app.sfx.tap(); openVB(b.dataset.vb); });
  $('#hf-vall').onclick = () => { const got = M.vCollect(m); const list = Object.entries(got).map(([k, n]) => ({ k, n })); if (!list.length) { app.sfx.deny(); toast(M.vFullAny(m) ? 'The Storehouse is full' : 'Nothing to collect yet'); return; } app.sfx.buy(); app.saveMeta(); rewards(list, 'Collected'); tribe(); curs(); };
  const b2b = $('#hf-b2'); if (b2b) b2b.onclick = () => confirmIt('Hire a builder?', 'Hire a second builder so two buildings can upgrade at once?', { gems: BUILDER2_GEMS }, () => { if (M.buyBuilder(m)) { app.sfx.ssr(); app.saveMeta(); tribe(); curs(); toast('A second builder joined the village'); } else { app.sfx.deny(); toast('Not enough gems'); } });
}
function vEffect(id, lv, m) {
  const st = m.stage;
  switch (id) {
    case 'keep': return `Heroes +${2 * (lv - 1)}% health and damage`;
    case 'lumber': case 'quarry': case 'farm': return `${fmt(vRate(id, lv, st))} ${VB[id].prod} per hour`;
    case 'store': return `Holds ${fmt(storeCap(lv))} wood, stone and food`;
    case 'market': return `${fmt(vRate(id, lv, st))} gold per hour`;
    case 'forge': return `${vRate(id, lv, st).toFixed(1)} forge stones per hour`;
    case 'altar': return `1 summon scroll every ${Math.round(48 / lv)} hours`;
    case 'tavern': return `Hero level-ups ${3 * lv}% cheaper`;
    case 'hearth': return `Battles: +${10 * lv} max fuel, +${15 * lv} wood`;
    case 'workshop': return `Battles: +${8 * lv}% chopping, +${12 * lv}% building health`;
    case 'longhouse': return `Battles: +${lv} villager${lv > 1 ? 's' : ''}`;
    case 'wall': return `Defense +${WALL_PCT * lv}%`;
    case 'barracks': return `${troopCap(lv)} troops, ${Math.round((troopK(lv) - 1) * 100)}% stronger`;
    case 'tower': return `+${fmt(towerDef(lv))} defense, raids seen ${15 * lv} min sooner`;
    case 'shrine': return `Battles: +${10 * lv}% shaman damage`;
    case 'warhall': return 'Bring a third hero into battle';
  }
  return '';
}
let vbOpen = null, vbS = '';
const vbSig = (m, id) => { const j = M.vJob(m, id), c = M.vCanUp(m, id); return JSON.stringify([m.village.b[id], !!j, c.ok, c.why, m.village.jobs.length]); };
// every second: refresh timer, ready amount and finish-now price in place; rebuild only when the state changed
function vbTick() {
  const m = app.meta, id = vbOpen; if (vbSig(m, id) !== vbS) { openVB(id); return; }
  const now = Date.now(), j = M.vJob(m, id), rd = $('#hf-vrdy'), bar = $('#hf-vbar'), sp = $('#hf-vsp');
  if (rd) rd.textContent = `Ready: ${fmt(M.vPending(m, now).by[id] || 0)} ${VB[id].prod}${M.vFull(m, id, now) ? ' (full)' : ''}`;
  if (j && bar) { bar.querySelector('i').style.width = Math.min(100, 100 - (j.until - now) / 10 / j.total) + '%'; bar.querySelector('span').textContent = `Level ${j.to} in ${dur((j.until - now) / 1000)}`; }
  if (j && sp) { const g = M.vSpeedCost(m, id, now), html = g ? `Finish now ${I('gems')}${g}` : 'Finish now (free)'; if (sp.innerHTML !== html) sp.innerHTML = html; }
}
const costPills = (m, cost) => Object.entries(cost).map(([k, n]) => { const have = k === 'gold' ? m.gold : m.village.res[k]; return `<span class="pill nop ${have < n ? 'short' : ''}" style="height:28px"><img src="${IMG(k)}">${fmt(n)}</span>`; }).join('');
export function openVB(id) {
  const m = app.meta, v = m.village, B = VB[id], lv = v.b[id] || 0, now = Date.now(), j = M.vJob(m, id), c = M.vCanUp(m, id, now), P = M.vPending(m, now), pend = P.by[id] || 0;
  vbOpen = id; vbS = vbSig(m, id);
  openModal('vb', `<div style="display:flex;gap:14px;min-width:min(560px,82vw);align-items:flex-start">
    <div style="width:110px;text-align:center"><img src="${VIMG(id)}" style="width:104px;height:104px"><div class="T" style="font-size:15px">${lv ? `Level ${lv}` : 'Not built'}</div><div class="sub" style="font-size:11px">max ${vCapLv(id, v.b.keep)} now, ${B.max} total</div></div>
    <div style="flex:1;display:flex;flex-direction:column;gap:6px;min-width:0">
      <div class="T" style="font-size:24px">${B.name}</div>
      <div class="sub" style="font-size:12px">${B.desc}</div>
      ${lv ? `<div class="stat"><span>Now</span><b>${vEffect(id, lv, m)}</b></div>` : ''}
      ${lv < B.max ? `<div class="stat"><span>${lv ? 'Next' : 'When built'}</span><b style="color:#8cf05a">${vEffect(id, lv + 1, m)}</b></div>` : ''}
      ${B.prod && lv && !j ? `<div style="display:flex;align-items:center;gap:8px"><span class="sub" id="hf-vrdy">Ready: ${fmt(pend)} ${B.prod}${M.vFull(m, id, now) ? ' (full)' : ''}</span><button class="B ${pend >= 1 ? 'o' : 'off'} sm" id="hf-vcol">Collect</button></div>` : ''}
      ${j ? `<div class="sbar" id="hf-vbar" style="height:16px"><i style="width:${Math.min(100, 100 - (j.until - now) / 10 / j.total)}%"></i><span>Level ${j.to} in ${dur((j.until - now) / 1000)}</span></div>
        <div style="display:flex;gap:8px"><button class="B p" id="hf-vsp">${M.vSpeedCost(m, id, now) ? `Finish now ${I('gems')}${M.vSpeedCost(m, id, now)}` : 'Finish now (free)'}</button>${B.open ? `<button class="B sm" id="hf-vop">Open</button>` : ''}</div>`
      : lv < B.max ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${costPills(m, c.cost)}<span class="pill nop" style="height:28px">${dur(c.time)}</span></div>
        <div style="display:flex;gap:8px;align-items:center"><button class="B ${c.ok ? 'g' : 'off'}" id="hf-vup">${lv ? 'Upgrade' : 'Build'}</button>${B.open && lv ? `<button class="B sm" id="hf-vop">Open</button>` : ''}${!c.ok ? `<span style="color:#ff8a7a;font-size:13px">${c.why}</span>` : ''}</div>`
      : `<div class="sub">Max level</div>${B.open ? `<button class="B sm" id="hf-vop">Open</button>` : ''}`}
    </div></div>`, '');
  const up = $('#hf-vup'); if (up) up.onclick = () => { if (M.vUpgrade(m, id)) { app.sfx.build(); app.saveMeta(); app.syncVillage(); openVB(id); curs(); if (cur === 'home') home(); } else { app.sfx.deny(); toast(c.why || 'Not possible yet'); } };
  const sp = $('#hf-vsp'); if (sp) sp.onclick = () => gemCheck(M.vSpeedCost(m, id, Date.now()), 'Finish now?', `Finish the ${B.name} upgrade right away?`, () => vsp2()); const vsp2 = () => { const was = v.b[id]; if (M.vSpeed(m, id)) { app.sfx.ssr(); app.saveMeta(); app.syncVillage(); toast(`${B.name} reached level ${v.b[id] || was + 1}!`); openVB(id); curs(); if (cur === 'home') home(); } else { app.sfx.deny(); toast('Not enough gems'); } };
  const op = $('#hf-vop'); if (op) op.onclick = () => { app.sfx.tap(); $('#hf-mvb').classList.remove('on'); vbOpen = null; show(B.open); };
  const cl = $('#hf-vcol'); if (cl) cl.onclick = () => { const got = M.vCollect(m, Date.now(), id); const list = Object.entries(got).map(([k, n]) => ({ k, n })); if (!list.length) { app.sfx.deny(); toast(M.vFull(m, id) ? 'The Storehouse is full' : 'Nothing yet'); return; } app.sfx.buy(); app.saveMeta(); rewards(list, 'Collected'); openVB(id); curs(); if (cur === 'home') home(); };
}
function openSettings() {
  const s = app.meta.settings;
  openModal('set', `<div class="toggles">${[['sound', 'Sound'], ['music', 'Music'], ['gfx', 'Graphics']].map(([k, n]) => `<button class="B ${k === 'gfx' ? (s.gfx === 'high' ? 'g' : 'x') : s[k] ? 'g' : 'x'} sm" data-k="${k}">${n}: ${k === 'gfx' ? (s.gfx === 'high' ? 'High' : 'Low') : s[k] ? 'On' : 'Off'}</button>`).join('')}</div><div class="sub" style="text-align:center">High: shadows and glow. Low: smoother on older phones.</div><div style="text-align:center;margin-top:8px"><button class="B sm" id="hf-howb">How to play</button></div><div class="sub" style="text-align:center;margin-top:8px;font-size:10px;opacity:.75">Art: KayKit (Kay Lousberg), Quaternius. Effects: Super Pixel Effects Gigapack - Will Tice / unTied Games.</div>`, 'Settings');
  $$('#hf-mset [data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'gfx') s.gfx = s.gfx === 'high' ? 'low' : 'high'; else s[k] = !s[k]; app.applySettings(); app.saveMeta(); openSettings(); });
  $('#hf-howb').onclick = () => { app.sfx.tap(); showHow(); };
  $('#hf-mset .mb').insertAdjacentHTML('beforeend', `<div class="sub" style="text-align:center;margin-top:10px">Save backup: keep a code somewhere safe to bring your progress back on another phone.</div>
    <div style="display:flex;gap:8px;justify-content:center;margin-top:6px"><button class="B p sm" id="hf-bkx">Backup code</button><button class="B x sm" id="hf-bki">Restore</button></div>`);
  $('#hf-bkx').onclick = async () => { app.sfx.tap(); app.saveMeta(); const code = await M.exportCode(app.meta);
    openModal('set', `<div class="sub" style="margin-bottom:6px;max-width:min(520px,76vw)">Copy this code and keep it in your Notes. Restore it from Settings to get this progress back.</div>
      <textarea class="hf-code" id="hf-bkt" readonly>${code}</textarea><div style="display:flex;gap:8px;justify-content:center;margin-top:8px"><button class="B g sm" id="hf-bkc">Copy</button><button class="B x sm" id="hf-bkb">Back</button></div>`, 'Save backup');
    $('#hf-bkc').onclick = async () => { const t = $('#hf-bkt'); let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { t.focus(); t.select(); t.setSelectionRange(0, code.length); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } }
      app.sfx.tap(); toast(ok ? 'Code copied' : 'Select the code and copy it'); };
    $('#hf-bkb').onclick = () => { app.sfx.tap(); openSettings(); $('#hf-mset .ribbon').textContent = 'Settings'; }; };
  $('#hf-bki').onclick = () => { app.sfx.tap();
    openModal('set', `<div class="sub" style="margin-bottom:6px;max-width:min(520px,76vw)">Paste a backup code. <b style="color:#ff9a7a">This replaces your current progress.</b></div>
      <textarea class="hf-code" id="hf-bkt" placeholder="HFZ1..."></textarea><div style="display:flex;gap:8px;justify-content:center;margin-top:8px"><button class="B g sm" id="hf-bkr">Restore</button><button class="B x sm" id="hf-bkb">Back</button></div>`, 'Restore save');
    $('#hf-bkr').onclick = async () => { const m = await M.importCode($('#hf-bkt').value); if (!m) { app.sfx.deny(); toast('That code does not look right'); return; } app.restoreMeta(m); };
    $('#hf-bkb').onclick = () => { app.sfx.tap(); openSettings(); $('#hf-mset .ribbon').textContent = 'Settings'; }; };
}
function achievements(AL) {
  const m = app.meta; AL = AL.slice().sort((a, b) => (b.ready - a.ready) || (a.done - b.done));
  $('#hf-questsv').innerHTML = AL.map(a => `<div class="P2 q ${a.done ? 'done' : ''}"><div class="qt"><b>${a.name} <span class="sub" style="font-size:11px">${a.done ? 'complete' : `tier ${a.tier + 1}/${a.tiers}`}</span></b><div class="sub" style="font-size:11px">${a.text}</div><div class="sbar" style="margin-top:3px"><i style="width:${a.done ? 100 : Math.min(100, a.val / a.goal * 100)}%;background:linear-gradient(#ffe08a,#f08a12)"></i><span>${a.done ? 'Done' : `${fmt(Math.min(a.val, a.goal))} / ${fmt(a.goal)}`}</span></div></div><div class="qr">${a.done ? '' : `${I('gems', '')}${a.gems}`}</div>
    <button class="B ${a.ready ? 'g' : 'x'} sm" data-ach="${a.id}" style="width:90px">${a.done ? 'Done' : a.ready ? 'Claim' : '...'}</button></div>`).join('');
  $$('[data-ach]').forEach(b => b.onclick = () => { const out = M.claimAch(m, b.dataset.ach); if (!out) { app.sfx.deny(); return; } app.sfx.buy(); app.saveMeta(); rewards(out, 'Achievement'); quests(); curs(); });
}
// ---------- dawn blessings ----------
const blessIcon = (S, id) => { const k = BLESSINGS[id].icon;
  if (k === 'wood' || k === 'gold') return `<img src="${IMG(k)}">`; if (k === 'soul') return `<img src="${SOUL}">`;
  if (k === 'shaman') return `<img src="${PORT('shaman')}" style="border-radius:14px">`; if (k === 'hero') return `<img src="${PORT(S.heroes[0] ? S.heroes[0].id : 'bran')}" style="border-radius:14px">`;
  if (k === 'fire') return '<svg width="56" height="56" viewBox="0 0 40 40"><path d="M20 3c6 8 12 12 12 21a12 12 0 0 1-24 0c0-6 4-8 6-12 0 4 2 6 4 6 0-6 0-10 2-15z" fill="#4fc6ff"/><path d="M20 16c3 4 6 6 6 10a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3 0-4 1-7z" fill="#e8fbff"/></svg>';
  return BSVG[k] ? BSVG[k].replace('width="44" height="40"', 'width="60" height="54"') : ''; };
export function blessings(S) {
  if (!S.choice) return;
  const have = Object.entries(S.bless).filter(([, n]) => n > 0);
  openModal('bless', `<div class="sub" style="text-align:center;margin-bottom:8px">${S.night === 1 && S.phase === 'day' && S.pt === 0 ? 'A gift for the start of the battle.' : 'You made it through the night.'} Pick one:</div>
    <div style="display:flex;gap:10px;justify-content:center">${S.choice.map((id, i) => { const B = BLESSINGS[id], n = S.bless[id] || 0;
      return `<button class="P2 bcard" data-b="${id}" style="animation-delay:${i * 0.08}s"><div class="bic">${blessIcon(S, id)}</div><div class="T" style="font-size:16px">${B.name}</div><div class="sub" style="font-size:12px;line-height:1.25">${B.desc}</div>${n ? `<div class="sub" style="font-size:11px;color:#8cf05a">Taken ${n}x</div>` : ''}</button>`; }).join('')}</div>
    ${have.length ? `<div class="sub" style="text-align:center;margin-top:8px;font-size:11px">Your blessings: ${have.map(([id, n]) => `${BLESSINGS[id].name}${n > 1 ? ' x' + n : ''}`).join(', ')}</div>` : ''}`, 'Choose a blessing');
  $('#hf-mbless .xb').style.display = 'none';
  $$('#hf-mbless [data-b]').forEach(b => press(b, () => { $('#hf-mbless').classList.remove('on'); app.choose(b.dataset.b); }));
}
export function openPause() {
  app.pause(true); const s = app.meta.settings;
  openModal('pause', `<div class="toggles">${[['sound', 'Sound'], ['music', 'Music'], ['gfx', 'Graphics']].map(([k, n]) => `<button class="B ${k === 'gfx' ? (s.gfx === 'high' ? 'g' : 'x') : s[k] ? 'g' : 'x'} sm" data-k="${k}">${n}: ${k === 'gfx' ? (s.gfx === 'high' ? 'High' : 'Low') : s[k] ? 'On' : 'Off'}</button>`).join('')}</div>
    ${app.runBless && app.runBless().length ? `<div class="sub" style="text-align:center;margin-top:8px;font-size:12px">Blessings: ${app.runBless().map(([id, n]) => `${BLESSINGS[id].name}${n > 1 ? ' x' + n : ''}`).join(', ')}</div>` : ''}
    <div style="display:flex;gap:10px;justify-content:center;margin-top:8px"><button class="B sm" id="hf-phow">How to play</button><button class="B r sm" id="hf-quit">${app.runMode && app.runMode() !== 'stage' ? 'End run' : 'Give up'}</button><button class="B g" id="hf-res">Resume</button></div>`, 'Paused');
  $$('#hf-mpause [data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'gfx') s.gfx = s.gfx === 'high' ? 'low' : 'high'; else s[k] = !s[k]; app.applySettings(); app.saveMeta(); openPause(); });
  $('#hf-res').onclick = () => { app.sfx.tap(); closeModal('pause'); };
  $('#hf-quit').onclick = () => { app.sfx.tap(); const endless = app.runMode && app.runMode() !== 'stage'; confirmIt(endless ? 'End the run?' : 'Give up?', endless ? 'End this run now? You keep the rewards for every night you finished; the night you are in does not count.' : 'Give up this battle? It counts as a loss.', null, () => { $('#hf-mpause').classList.remove('on'); app.giveUp(); }, { yes: endless ? 'End run' : 'Give up', danger: true }); };
  $('#hf-phow').onclick = () => { app.sfx.tap(); showHow(); };
}
export function showHow() {
  openModal('how', `<div class="howto"><p><b>Keep the Hollowfire burning.</b> Its fuel is your light and your life: if it goes out, the night wins.</p>
    <p><b>Day:</b> villagers chop trees inside the light. Tap a glowing rune to build. Tap <b>Feed</b> to turn ${FEED} wood into fuel; more fuel means more light.</p>
    <p><b>Night:</b> monsters pour out of the dark. Light burns and slows them. Drag anywhere to move the shaman; he attacks on his own. Tap <b>Spirit Ring</b> to blast everything close.</p>
    <p><b>Blessings:</b> at the start and after every night, pick 1 of 3 upgrades for this battle. <b>Glowing elites</b> and the <b>Treasure Goblin</b> (chase it before it escapes) drop gems.</p>
    <p><b>Heroes</b> fight by themselves. Tap a hero's picture to make them follow you or guard the fire.</p>
    <p><b>Between battles:</b> level heroes with gold, collect shards for stars, equip and merge gear, and summon new heroes. Your <b>Power</b> should match the stage.</p></div>
    <div style="text-align:center;margin-top:8px"><button class="B g" id="hf-hok">Got it</button></div>`, 'How to play');
  $('#hf-hok').onclick = () => { app.sfx.tap(); closeModal('how'); };
}

// ---------- rewards popup (queued) ----------
const rq = [];
export function rewards(list, title = 'You got') { if (!list || !list.length) return; rq.push({ list, title }); if (!$('#hf-mreward').classList.contains('on')) nextReward(); }
function nextReward() {
  const r = rq.shift(); if (!r) return;
  const merged = []; for (const x of r.list) { const k = x.k === 'shards' || x.k === 'hero' ? x.k + x.id : x.k; const ex = merged.find(y => y.key === k && x.k !== 'gear'); if (ex) ex.n += x.n || 0; else merged.push({ ...x, key: k }); }
  openModal('reward', `<div class="rays" style="inset:-30%"></div><div class="rw" style="max-width:520px;margin-top:4px">${merged.map((x, i) => { const img = x.k === 'gear' ? gearImg(x.g) : x.k === 'shards' || x.k === 'hero' ? PORT(x.id) : IMG(RW_IMG[x.k] || x.k);
    const lab = x.k === 'gear' ? `<span style="color:${GEAR_RCOL[x.g.rar]}">${GEAR_RNAME[x.g.rar]}</span>` : x.k === 'hero' ? HEROES[x.id].name : x.k === 'shards' ? `${HEROES[x.id].name} x${x.n}` : fmt(x.n);
    return `<div class="rwi ${x.k === 'gear' ? 'gt g' + x.g.rar : ''}" style="animation-delay:${i * 0.08}s;${x.k === 'gear' ? 'width:72px;height:76px' : ''}"><img src="${img}" style="${x.k === 'shards' || x.k === 'hero' ? 'border-radius:12px' : ''}"><b style="font-size:${x.k === 'shards' ? 10 : 14}px">${lab}</b></div>`; }).join('')}</div>
    <div style="text-align:center;margin-top:12px"><button class="B g" id="hf-rok">Collect</button></div>`, r.title);
  $('#hf-rok').onclick = () => { app.sfx.tap(); closeModal('reward'); };
}

// ---------------------------------------------------------------- shaman: level, talents, second skill, looks
let shTab = 'tal';
function shamanStats(m) {
  const S = m.shaman, mul = shamanMul(S.lv), mk = MASKS[S.mask], sf = STAFFS[S.staff], t = S.tal;
  const dmg = mul * (1 + (mk.dmg || 0) / 100);
  return { hp: Math.round(SHAMAN.hp * mul * (1 + (mk.hp || 0) / 100)), bolt: Math.round(SHAMAN.dmg * dmg * (1 + 0.08 * (t.bolt || 0)) * (1 + (sf.bolt || 0) / 100)),
    rate: (SHAMAN.rate * (1 + 0.06 * (t.quick || 0)) * (1 + (sf.rate || 0) / 100)).toFixed(2), ring: Math.round(SHAMAN.nova.dmg * dmg * (1 + 0.12 * (t.rdmg || 0)) * (1 + (mk.ring || 0) / 100)),
    rcd: (SHAMAN.nova.cd * (1 - 0.08 * (t.rcd || 0))).toFixed(1) };
}
function shamanPage() {
  const m = app.meta, S = m.shaman, st = shamanStats(m), c = shamanLvCost(S.lv), max = S.lv >= SHAMAN_MAX_LV;
  $('#hf-shl').innerHTML = `<div class="art"><img src="${BODY('shaman_' + S.mask)}"></div>
    <div class="T" style="font-size:20px;text-align:center">Hollow Shaman</div><div class="sub" style="text-align:center">Level <b>${S.lv}</b> / ${SHAMAN_MAX_LV}</div>
    <div class="stat"><span>Health</span><b>${st.hp}</b></div><div class="stat"><span>Bolt damage</span><b>${st.bolt}</b></div><div class="stat"><span>Bolts a second</span><b>${st.rate}</b></div>
    <div class="stat"><span>Spirit Ring</span><b>${st.ring} · ${st.rcd}s</b></div>
    <div class="sub" style="text-align:center;margin-top:2px">${I('souls')} ${fmt(m.souls)} souls</div>
    <button class="B ${M.shamanCanLevel(m) ? 'g' : 'off'} sm" id="hf-shup">${max ? 'Max level' : `Level up ${I('gold')}${fmt(c.gold)} ${I('souls')}${c.souls}`}</button>`;
  $('#hf-shup').onclick = () => { if (!M.shamanLevelUp(m)) { app.sfx.deny(); toast(max ? 'The shaman is at max level' : m.souls < c.souls ? 'Need more souls: win battles to earn them' : 'Need more gold'); return; } app.sfx.buy(); app.saveMeta(); curs(); shamanPage(); };
  const free = M.talentFree(m);
  $('#hf-shtabs').innerHTML = [['tal', 'Talents' + (free > 0 ? ` (${free})` : '')], ['s2', 'Skill'], ['look', 'Looks']].map(([k, n]) => `<button class="${shTab === k ? 'on' : ''}" data-t="${k}">${n}</button>`).join('');
  $$('#hf-shtabs button').forEach(b => b.onclick = () => { app.sfx.tap(); shTab = b.dataset.t; shamanPage(); });
  const box = $('#hf-shb');
  if (shTab === 'tal') {
    box.innerHTML = `<div class="hf-talbar"><span>Talent points: <b>${free}</b> <span class="sub">(1 every 2 levels)</span></span><button class="B ${M.talentSpent(m) && m.gems >= RESPEC_GEMS ? 'p' : 'off'} sm" id="hf-respec">Reset ${I('gems')}${RESPEC_GEMS}</button></div>
      <div class="hf-talg">${Object.entries(BRANCHES).map(([br, bn]) => `<div class="hf-talc"><div class="T hf-talh">${bn} <span class="sub">${M.talentSpent(m, br)}</span></div>${Object.entries(TALENTS).filter(([, T]) => T.br === br).sort((a, b) => a[1].tier - b[1].tier).map(([id, T]) => {
        const r = S.tal[id] || 0, why = M.talentCan(m, id), locked = M.talentSpent(m, br) < (T.tier - 1) * 3;
        return `<button class="hf-tal ${r ? 'got' : ''} ${locked ? 'lock' : ''} ${!why ? 'can' : ''}" data-id="${id}"><div class="tn">${T.name}<span class="tr">${'<i class="on"></i>'.repeat(r)}${'<i></i>'.repeat(T.max - r)}</span></div><div class="td">${T.desc(Math.max(1, r))}</div></button>`; }).join('')}</div>`).join('')}</div>`;
    $$('#hf-shb .hf-tal').forEach(b => b.onclick = () => { const why = M.talentCan(m, b.dataset.id); if (why) { app.sfx.deny(); toast(why); return; } M.talentAdd(m, b.dataset.id); app.sfx.buy(); app.saveMeta(); shamanPage(); });
    $('#hf-respec').onclick = () => { if (!M.talentSpent(m)) { app.sfx.deny(); toast('No points spent yet'); return; } confirmIt('Reset talents?', 'Take back every talent point so you can spend them again?', { gems: RESPEC_GEMS }, () => respec2()); };
    const respec2 = () => { if (!M.talentReset(m)) { app.sfx.deny(); toast(M.talentSpent(m) ? `Need ${RESPEC_GEMS} gems` : 'No points spent yet'); return; } app.sfx.buy(); app.saveMeta(); curs(); shamanPage(); };
  } else if (shTab === 's2') {
    box.innerHTML = `<div class="sub" style="margin-bottom:6px">Pick one second skill. It gets its own button next to the Spirit Ring.</div><div class="hf-s2g">${Object.entries(SKILL2).map(([id, K]) => { const open = M.skill2Open(m, id), on = S.s2 === id;
      return `<button class="hf-s2c ${on ? 'on' : ''} ${open ? '' : 'lock'}" data-id="${id}"><div class="nova hf-s2 ${id}"><span>${K.name.replace(' ', '<br>')}</span></div><div style="flex:1;text-align:left"><div class="T" style="font-size:16px">${K.name}</div><div class="sub">${K.desc}</div><div class="sub">Cooldown ${K.cd}s</div></div><b class="hf-s2s">${on ? 'Equipped' : open ? 'Equip' : `Level ${K.lv}`}</b></button>`; }).join('')}</div>`;
    $$('#hf-shb .hf-s2c').forEach(b => b.onclick = () => { const id = b.dataset.id; if (!M.skill2Open(m, id)) { app.sfx.deny(); toast(`Unlocks at shaman level ${SKILL2[id].lv}`); return; } M.setSkill2(m, S.s2 === id ? null : id); app.sfx.tap(); app.saveMeta(); shamanPage(); });
  } else {
    const card = (kind, id, L) => { const own = (kind === 'mask' ? S.masks : S.staffs).includes(id), on = S[kind] === id;
      return `<button class="hf-look ${on ? 'on' : ''}" data-k="${kind}" data-id="${id}"><img src="${kind === 'mask' ? BODY('shaman_' + id) : IMG('st_' + id)}"><div class="T" style="font-size:13px">${L.name}</div><div class="sub" style="font-size:11px">${L.bonus}</div><b>${on ? 'Equipped' : own ? 'Equip' : `${I('gems')}${L.gems}`}</b></button>`; };
    box.innerHTML = `<div class="T hf-talh">Masks</div><div class="hf-lookg">${Object.entries(MASKS).map(([id, L]) => card('mask', id, L)).join('')}</div>
      <div class="T hf-talh" style="margin-top:8px">Staffs</div><div class="hf-lookg">${Object.entries(STAFFS).map(([id, L]) => card('staff', id, L)).join('')}</div>`;
    $$('#hf-shb .hf-look').forEach(b => b.onclick = () => { const k = b.dataset.k, id = b.dataset.id, T = k === 'mask' ? MASKS : STAFFS, own = (k === 'mask' ? S.masks : S.staffs).includes(id);
      if (S[k] === id) return; if (!own) return confirmIt(k === 'mask' ? 'Buy mask?' : 'Buy staff?', `Buy the <b>${T[id].name}</b> for the shaman?`, { gems: T[id].gems }, () => { if (!M.buyLook(m, k, id)) { app.sfx.deny(); toast(`Need ${T[id].gems} gems`); return; } app.sfx.buy(); app.saveMeta(); curs(); shamanPage(); });
      if (!M.buyLook(m, k, id)) { app.sfx.deny(); toast(`Need ${T[id].gems} gems`); return; } own ? app.sfx.tap() : app.sfx.buy(); app.saveMeta(); curs(); shamanPage(); });
  }
}

// ---------------------------------------------------------------- army (Barracks): train troops, see your defense
const TIMG = { spear: 'tr_spear', archer: 'tr_archer', knight: 'tr_knight' }, TPL = { spear: 'spearmen', archer: 'archers', knight: 'knights' };
let arSig = '';
const armySig = (m) => JSON.stringify([m.army.home, m.army.q.map(b => [b.k, b.n]), m.village.b.barracks, m.village.res, m.gold, m.gems >= M.trainSpeedCost(m), !!m.world.raid.cur]);
function armyTick() { const m = app.meta; if (armySig(m) !== arSig) { armyPage(); return; } const q = $('#hf-arq'); if (q) { const left = M.trainLeft(m); q.querySelector('span').textContent = `${M.troopsQueued(m)} in training · ${dur(left / 1000)}`; const g = M.trainSpeedCost(m); const b = $('#hf-arsp'); if (b) b.innerHTML = g ? `Finish ${I('gems')}${g}` : 'Finish (free)'; } const rt = $('#hf-artm'); if (rt && m.world.raid.cur) rt.textContent = dur((m.world.raid.cur.arrive - Date.now()) / 1000); }
function armyPage() {
  const m = app.meta, v = m.village, bl = v.b.barracks || 0; arSig = armySig(m);
  const tdef = M.armyDef(m), tw = towerDef(v.b.tower || 0), wl = WALL_PCT * (v.b.wall || 0), hero = Math.round(HERO_DEF * M.teamPower(m)), cur2 = m.world.raid.cur, L = M.raidLord(m);
  $('#hf-arl').innerHTML = `<div class="sub">Defense power</div><div class="pow"><img src="${IMG('power')}">${fmt(M.defPower(m))}</div>
    <div class="stat"><span>Troops</span><b>${fmt(tdef)}</b></div><div class="stat"><span>Watchtower</span><b>${fmt(tw)}</b></div><div class="stat"><span>Walls</span><b>+${wl}%</b></div><div class="stat"><span>Heroes (half)</span><b>${fmt(hero)}</b></div>
    <div class="sub" style="margin-top:6px">March bonus</div><div class="stat"><span>Troop attack</span><b>+${fmt(M.armyAtk(m))}</b></div>
    ${cur2 ? `<div class="hf-raidbox"><b>${L.name} is coming</b><div class="sub">to your ${cur2.target === 'village' ? 'village' : 'land'} in <span id="hf-artm">${dur((cur2.arrive - Date.now()) / 1000)}</span></div><div class="sub">Raid ${fmt(cur2.power)} · hold ${Math.round(M.raidChance(m) * 100)}%</div></div>` : ''}`;
  const room = M.armyRoom(m), cap = M.armyCap(m), n = M.troopsHome(m), away = M.troopsAway(m);
  $('#hf-arr').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><span>Troops <b>${n}</b>${away ? ` <span class="sub">(+${away} marching)</span>` : ''} / ${cap}</span><span class="sub">Barracks level ${bl}</span></div>
    ${m.army.q.length ? `<div style="display:flex;gap:8px;align-items:center"><div class="sbar" id="hf-arq" style="flex:1;height:16px"><i style="width:100%;background:linear-gradient(#ffd27a,#c88a1c)"></i><span>${M.troopsQueued(m)} in training · ${dur(M.trainLeft(m) / 1000)}</span></div><button class="B p sm" id="hf-arsp">${M.trainSpeedCost(m) ? `Finish ${I('gems')}${M.trainSpeedCost(m)}` : 'Finish (free)'}</button></div>` : ''}
    ${TROOP_IDS.map(k => { const T = TROOPS[k], locked = bl < T.lv, K = troopK(bl);
      return `<div class="hf-troop ${locked ? 'lock' : ''}"><img src="${IMG(TIMG[k])}"><div style="flex:1;min-width:0"><div class="T" style="font-size:16px">${T.name} <span class="sub">x${m.army.home[k]}</span></div><div class="sub" style="font-size:11px">${T.desc} Attack ${Math.round(T.atk * K)} · defense ${Math.round(T.def * K)} · ${T.t}s each</div><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:2px">${costPills(m, M.trainCost(k, 1))}</div></div>
        ${locked ? `<span class="sub">Barracks ${T.lv}</span>` : [1, 5, 10].map(q => `<button class="B ${M.trainCan(m, k, q) ? 'off' : 'g'} sm" data-tr="${k}" data-n="${q}">+${q}</button>`).join('')}</div>`; }).join('')}
    ${room <= 0 && bl ? '<div class="sub">The Barracks is full: raise it to hold more troops.</div>' : ''}`;
  $$('#hf-arr [data-tr]').forEach(b => b.onclick = () => { const k = b.dataset.tr, q = +b.dataset.n, why = M.trainCan(m, k, q); if (why) { app.sfx.deny(); toast(why); return; } M.train(m, k, q); app.sfx.build(); app.saveMeta(); curs(); armyPage(); });
  const sp = $('#hf-arsp'); if (sp) sp.onclick = () => gemCheck(M.trainSpeedCost(m), 'Finish training?', 'Finish training every troop in the queue now?', () => arsp2()); const arsp2 = () => { if (!M.trainSpeed(m)) { app.sfx.deny(); toast('Not enough gems'); return; } app.sfx.ssr(); app.saveMeta(); curs(); armyPage(); };
}
// a raid is on its way: shown once when you are on a menu
export function raidAlert() {
  const m = app.meta, c = m.world.raid.cur, L = M.raidLord(m); if (!c || c.seen || $('.M.on') || cur === 'hud' || app.busy) return;
  c.seen = true; app.saveMeta(); const ch = M.raidChance(m), tn = c.target !== 'village' && M.wNode(m, c.target);
  openModal('wrep', `<div style="text-align:center;min-width:min(500px,80vw)"><div class="T" style="font-size:26px;color:${L.color}">${L.name} is coming!</div>
    <div class="sub">Their army reaches ${tn ? `your ${wName(tn)}` : 'your village'} in <b>${dur((c.arrive - Date.now()) / 1000)}</b>.</div>
    <div class="clash" style="margin:8px 0"><div class="cside"><img src="${VIMG('wall')}"><b>Your defense</b><div class="pow">${fmt(M.defPower(m))}</div></div><div class="vs T">VS</div><div class="cside"><img src="${IMG('w_castle_' + L.id)}"><b>Raid</b><div class="pow">${fmt(c.power)}</div></div></div>
    <div class="sub">Chance to hold: <b style="color:${ch >= 0.7 ? '#8cf05a' : ch >= 0.4 ? '#ffd257' : '#ff8a7a'}">${Math.round(ch * 100)}%</b>. If it falls you lose ${tn ? 'that land' : `${RAID_LOSS.res * 100}% of your wood, stone and food and some gold`}, and half the troops at home.</div>
    <div class="sub">Train troops and raise Walls and the Watchtower, or fight the raid yourself: win the battle and the raid is stopped, with double rewards.</div>
    <div style="display:flex;gap:8px;justify-content:center;margin-top:8px"><button class="B r" id="hf-rdf">Defend (battle)</button><button class="B p sm" id="hf-rar">Barracks</button><button class="B x sm" id="hf-rok">Later</button></div></div>`, 'Raid!');
  $('#hf-rdf').onclick = () => { app.sfx.tap(); $('#hf-mwrep').classList.remove('on'); app.startRaid(); };
  $('#hf-rar').onclick = () => { app.sfx.tap(); $('#hf-mwrep').classList.remove('on'); show(M.vLv(m, 'barracks') ? 'army' : 'village'); };
  $('#hf-rok').onclick = () => { app.sfx.tap(); $('#hf-mwrep').classList.remove('on'); };
  app.sfx.deny();
}
const troopLine = (o) => Object.entries(o || {}).filter(([, n]) => n).map(([k, n]) => `${n} ${n > 1 ? TPL[k] : TROOPS[k].name.toLowerCase()}`).join(', ');
function raidReport(r) {
  const m = app.meta, L = lordOf(r.lord), tn = r.target !== 'village' && M.wNode(m, r.target);
  openModal('wrep', `<div style="text-align:center;min-width:min(480px,80vw)"><div class="sub">Raid by ${L.name} on ${tn ? `your ${wName(tn)}` : 'your village'}</div>
    <div class="T rres" style="font-size:30px;color:${r.won ? '#ffd257' : '#ff8a7a'};animation-delay:.2s">${r.won ? 'Raid held!' : 'The raid broke through'}</div>
    <div class="sub" style="font-size:12px">${r.battle ? 'You beat them in battle.' : `Chance to hold was ${Math.round(r.chance * 100)}%.`}${troopLine(r.lost) ? ` Lost: ${troopLine(r.lost)}.` : ''}${r.retaken ? ` ${wName(M.wNode(m, r.retaken))} was taken back.` : ''}</div>
    ${r.stolen ? `<div class="sub" style="color:#ff8a7a">Stolen:</div><div class="rw" style="margin:4px 0">${Object.entries(r.stolen).map(([k, n], i) => `<div class="rwi" style="animation-delay:${0.4 + i * 0.08}s"><img src="${IMG(k)}"><b>-${fmt(n)}</b></div>`).join('')}</div>` : ''}
    <div class="rw" style="margin:6px 0">${r.rw.map((x, i) => `<div class="rwi" style="animation-delay:${0.4 + i * 0.08}s"><img src="${IMG(RW_IMG[x.k] || x.k)}"><b>${fmt(x.n)}</b></div>`).join('')}</div>
    <button class="B g" id="hf-wrok">OK</button></div>`, 'Raid report');
  $('#hf-wrok').onclick = () => { app.sfx.tap(); $('#hf-mwrep').classList.remove('on'); setTimeout(showReports, 200); if (cur === 'world') world(); };
  setTimeout(() => r.won ? app.sfx.win() : app.sfx.lose(), 500);
}
// end of a raid battle
export function endRaid(S, res) {
  const L = res.lord, c = app.meta.world.raid.cur;
  openModal('end', `${res.won ? '<div class="rays" style="inset:-30%"></div>' : ''}<div style="text-align:center;min-width:min(520px,80vw)">
    <div class="T" style="font-size:30px;color:${res.won ? '#ffd257' : '#b9b2d6'}">${res.won ? 'Raid stopped!' : 'They got past you'}</div>
    <div class="sub">${res.won ? `${L ? L.name : 'The lord'}'s army runs home. Double rewards.` : c ? `Your defenders will still meet the raid when it arrives in ${dur((c.arrive - Date.now()) / 1000)}. Train troops or try again.` : ''}</div>
    <div class="rw" style="margin:10px 0">${res.rw.map((x, i) => `<div class="rwi" style="animation-delay:${i * 0.08}s"><img src="${IMG(RW_IMG[x.k] || x.k)}"><b>${fmt(x.n)}</b></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="B x sm" id="hf-eh">Home</button>${!res.won && c ? '<button class="B r" id="hf-ea">Try again</button>' : ''}</div></div>`, '');
  $('#hf-mend .xb').style.display = 'none';
  const close = () => $('#hf-mend').classList.remove('on');
  $('#hf-eh').onclick = () => { app.sfx.tap(); close(); app.toHome(); };
  const a = $('#hf-ea'); if (a) a.onclick = () => { app.sfx.tap(); close(); app.startRaid(); };
}

// ---------------------------------------------------------------- HUD
let heroEls = [], sheetPlot = -1, last = {};
export function hudStart(S) {
  const box = $('#hf-hudh'); box.innerHTML = '';
  heroEls = S.heroes.map((hh, i) => { const el = h(`<button class="hp"><img src="${PORT(hh.id)}" style="${SKF(hh.id)}"><div class="md">GUARD</div><div class="hb"><i></i></div><div class="rs" style="display:none"></div></button>`); press(el, () => app.act('follow', i)); box.appendChild(el); return el; });
  closeSheet(); last = {}; $('#hf-arrows').innerHTML = '';
  $('#hf-hint').style.display = app.meta.runs < 2 ? '' : 'none';
}
export function hideHint() { $('#hf-hint').style.display = 'none'; }
const setH = (id, v) => { if (last[id] === v) return; last[id] = v; const e = document.getElementById(id); if (e) e.innerHTML = v; };
export function hud(S, speed) {
  const night = S.phase === 'night';
  setH('hf-phi', night ? SVG.moon : SVG.sun); setH('hf-pht', S.mode === 'endless' ? `${night ? 'Night' : 'Day'} ${S.night}` : S.mode === 'rush' ? `${night ? 'Boss' : 'Day'} ${S.night}/${S.nights}` : `${night ? 'Night' : 'Day'} ${S.night}/${S.nights}`);
  const lt = $('#hf-loot'); if (S.loot && S.loot.gems > 0) { lt.style.display = ''; setH('hf-loot', `<img src="${IMG('gems')}">${S.loot.gems}`); } else lt.style.display = 'none';
  $('#hf-ph').classList.toggle('night', night); $('#hf-pb').style.width = Math.min(100, S.pt / S.plen * 100) + '%';
  setH('hf-wood', `<img src="${IMG('wood')}">${S.wood}`); setH('hf-soul', `<img src="${SOUL}" style="width:28px;height:28px;left:-3px;top:-2px">${S.souls}`); setH('hf-vill', `<img src="${VILL}" style="width:28px;height:28px;left:-3px;top:-2px">${S.vill.length}/${villagerCap(S)}`);
  $('#hf-fb').style.width = Math.max(0, S.fuel / S.fuelMax * 100) + '%'; $('#hf-fuel').classList.toggle('low', S.fuel < S.fuelMax * 0.25);
  setH('hf-spd', speed + 'x');
  const sh = S.sh; $('#hf-ncd').style.setProperty('--p', (sh.nova > 0 ? sh.nova / SHAMAN.nova.cd * 100 : 0) + '%'); $('#hf-nova').style.opacity = sh.dead > 0 ? 0.4 : 1;
  const s2b = $('#hf-s2'); if (sh.s2) { const K = SKILL2[sh.s2.id]; if (s2b.dataset.id !== sh.s2.id) { s2b.dataset.id = sh.s2.id; s2b.className = 'nova hf-s2 ' + sh.s2.id; setH('hf-s2n', K.name.replace(' ', '<br>')); s2b.style.display = ''; } $('#hf-s2cd').style.setProperty('--p', (sh.s2.cd > 0 ? sh.s2.cd / K.cd * 100 : 0) + '%'); s2b.style.opacity = sh.dead > 0 ? 0.4 : 1; } else if (s2b.style.display !== 'none') { s2b.style.display = 'none'; s2b.dataset.id = ''; }
  const dn = $('#hf-down'); dn.style.display = sh.dead > 0 ? 'block' : 'none'; if (sh.dead > 0) setH('hf-down', `The shaman fell<b>Back in ${Math.ceil(sh.dead)}</b>`);
  $('#hf-feed').classList.toggle('off', S.wood < FEED || S.fuel >= S.fuelMax - 0.5);
  $('#hf-skip').style.display = !night && S.pt > 1 && sheetPlot < 0 ? '' : 'none';
  S.heroes.forEach((hh, i) => { const el = heroEls[i]; if (!el) return; el.classList.toggle('follow', hh.follow); el.classList.toggle('dead', hh.dead > 0);
    el.querySelector('.md').textContent = hh.follow ? 'FOLLOW' : 'GUARD'; el.querySelector('.hb i').style.width = (hh.hp / hh.max * 100) + '%';
    const rs = el.querySelector('.rs'); rs.style.display = hh.dead > 0 ? '' : 'none'; if (hh.dead > 0) rs.textContent = Math.ceil(hh.dead); });
  const boss = S.en.find(e => ENEMIES[e.type].boss && e.hp > 0);
  $('#hf-boss').style.display = boss ? 'block' : 'none';
  if (boss) { setH('hf-bn', S.wk ? `${ENEMIES[boss.type].name} · ${fmt(Math.round(S.wk.dmg))} dmg · ${Math.max(0, Math.ceil(S.plen - S.pt))}s` : boss.type === 'warlord' && S.siege ? S.siege.name : ENEMIES[boss.type].name); $('#hf-bb').style.width = (boss.hp / boss.max * 100) + '%'; }
  if (sheetPlot >= 0) refreshSheet(S);
}
let banT = 0, toastT = 0;
export function banner(t, s, dur = 2400) { $('#hf-bt').textContent = t; $('#hf-bs').textContent = s || ''; const b = $('#hf-ban'); b.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => b.classList.remove('on'), dur); }
export function toast(msg, dur = 1800) { const t = $('#hf-toast'); if (!t) return; t.textContent = msg; t.style.opacity = 1; if (cur !== 'hud') { t.style.position = 'fixed'; t.style.zIndex = 40; } clearTimeout(toastT); toastT = setTimeout(() => t.style.opacity = 0, dur); }
export function arrows(list) { const box = $('#hf-arrows'); box.innerHTML = ''; for (const a of list) { const el = h('<div class="arrow"></div>'); el.style.left = a.x - 15 + 'px'; el.style.top = a.y - 14 + 'px'; el.style.transform = `rotate(${a.rot}rad)`; box.appendChild(el); } setTimeout(() => box.innerHTML = '', 4500); }
export function joy(show, x, y, dx, dy) { const j = $('#hf-joy'); j.style.display = show ? 'block' : 'none'; if (!show) return; j.style.left = x - 55 + 'px'; j.style.top = y - 55 + 'px'; j.firstChild.style.transform = `translate(${dx}px,${dy}px)`; }

// ---------- build sheet ----------
export function openSheet(S, i) { sheetPlot = i; renderSheet(S); $('#hf-sheet').classList.add('on'); }
export function closeSheet() { sheetPlot = -1; $('#hf-sheet').classList.remove('on'); app && app.onSheetClose && app.onSheetClose(); }
export const sheetOpen = () => sheetPlot >= 0;
const costHTML = (c) => `${c[0] ? `<span>${I('wood')}${c[0]}</span>` : ''}${c[1] ? `<span><img class="ic" src="${SOUL}">${c[1]}</span>` : ''}`;
const BIMG = { hut: 'assets/ui/i_chest_wood.png' };
function renderSheet(S) {
  const el = $('#hf-sheet'), p = S.plots[sheetPlot], b = p && p.b;
  if (!b) {
    el.innerHTML = `<div class="sh"><b>Build</b><button class="xs" id="hf-sx">${SVG.x}</button></div><div class="bl hscroll">${BUILD_ORDER.map(t => { const B = BUILDINGS[t]; return `<button class="bc ${canAfford(S, B.cost[0]) ? '' : 'no'}" data-t="${t}"><div class="bi">${bIcon(t)}</div><div class="bn">${B.name}</div><div class="bp">${costHTML(costOf(S, B.cost[0]))}</div><div class="bd2">${BSHORT[t]}</div></button>`; }).join('')}</div>`;
    $$('.bc', el).forEach(c => { c.onclick = () => app.act('build', sheetPlot, c.dataset.t); c.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); });
  } else {
    const B = BUILDINGS[b.type], up = b.lv < 3 ? B.cost[b.lv] : null;
    el.innerHTML = `<div class="sh"><b>${B.name} · level ${b.lv}</b><button class="xs" id="hf-sx">${SVG.x}</button></div><div class="binfo"><div class="bi">${bIcon(b.type)}</div><div class="tx">${B.desc}<br>${statLine(b.type, b.lv)}${up ? `<br><span style="color:#8cf05a">Next: ${statLine(b.type, b.lv + 1)}</span>` : ''}<br><span style="color:#ffd27a">${didLine(S, b)}</span></div>
      <div style="display:flex;flex-direction:column;gap:6px">${up ? `<button class="B ${canAfford(S, up) ? 'g' : 'off'} sm" id="hf-sup">Upgrade ${costHTML(costOf(S, up))}</button>` : '<span class="sub">Max level</span>'}<button class="B x sm" id="hf-sdel">Tear down +${I('wood')}${Math.floor(b.spent * 0.5)}</button></div></div>`;
    const u = $('#hf-sup'); if (u) u.onclick = () => app.act('upgrade', sheetPlot);
    $('#hf-sdel').onclick = () => app.act('demolish', sheetPlot);
  }
  $$('button', el).forEach(x => x.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }));
  $('#hf-sx').onclick = () => { app.sfx.tap(); closeSheet(); };
  el.dataset.sig = sheetSig(S);
}
const BSVG = {
  hut: '<svg width="44" height="40" viewBox="0 0 40 36"><path d="M4 18L20 3l16 15z" fill="#e0a850"/><rect x="8" y="17" width="24" height="16" rx="2" fill="#9a6a40"/><rect x="17" y="23" width="6" height="10" fill="#2a1a10"/></svg>',
  torch: '<svg width="44" height="40" viewBox="0 0 40 36"><rect x="18" y="14" width="4" height="20" fill="#5a3a22"/><rect x="13" y="8" width="14" height="9" rx="2" fill="#3a3a40"/><rect x="15" y="10" width="10" height="5" fill="#ffd27a"/></svg>',
  tower: '<svg width="44" height="40" viewBox="0 0 40 36"><path d="M10 12L20 2l10 10z" fill="#4a7ad0"/><rect x="12" y="12" width="16" height="22" fill="#a8acb8"/><rect x="18" y="26" width="5" height="8" fill="#5a3a22"/></svg>',
  totem: '<svg width="44" height="40" viewBox="0 0 40 36"><rect x="11" y="18" width="18" height="16" fill="#a8acb8"/><rect x="14" y="10" width="12" height="9" fill="#c8ccd8"/><circle cx="20" cy="6" r="4.5" fill="#7fe3ff"/></svg>',
  lodge: '<svg width="44" height="40" viewBox="0 0 40 36"><path d="M5 17L20 6l15 11z" fill="#4a7ad0"/><rect x="8" y="17" width="24" height="15" fill="#9a6a40"/><circle cx="34" cy="28" r="3" fill="#e0b080"/><circle cx="34" cy="22" r="3" fill="#e0b080"/></svg>',
  well: '<svg width="44" height="40" viewBox="0 0 40 36"><path d="M6 12L20 4l14 8z" fill="#4a7ad0"/><path d="M10 12v12M30 12v12" stroke="#5a3a22" stroke-width="3"/><ellipse cx="20" cy="26" rx="12" ry="5" fill="#a8acb8"/><ellipse cx="20" cy="25" rx="8" ry="3" fill="#4fc0ff"/></svg>',
};
const bIcon = (t) => BSVG[t];
const BSHORT = { hut: '+villagers', torch: 'light, burns', tower: 'archer', totem: 'lightning', lodge: 'chop faster', well: 'feeds fire' };
function didLine(S, b) {
  const d = Math.round(b.dealt || 0), i = S.plots.findIndex(p => p.b === b);
  if (b.type === 'tower' || b.type === 'totem') return `This battle: ${fmt(d)} damage dealt`;
  if (b.type === 'torch') return `This battle: ${fmt(d)} burn damage · also lets villagers chop here`;
  if (b.type === 'well') return `This battle: ${fmt(d)} fuel added`;
  if (b.type === 'hut') return `Sheltering ${S.vill.filter(v => v.home === i).length} at night · camp holds ${villagerCap(S)} villagers`;
  if (b.type === 'lodge') return `All villagers chop faster while it stands`;
  return '';
}
function statLine(t, lv) {
  const B = BUILDINGS[t], i = lv - 1;
  const L = { hut: () => `Room for ${B.cap[i]} villagers`, torch: () => `Light radius ${B.light[i]}`, tower: () => `Damage ${B.dmg[i]}, range ${B.range[i]}`, totem: () => `Damage ${B.dmg[i]}, ${B.jumps[i]} jumps every ${B.every[i]} s`, lodge: () => `Chopping +${Math.round(B.chop[i] * 100)}%`, well: () => `+${B.fuel[i]} fuel per second` };
  return L[t]() + ` · health ${B.hp[i]}`;
}
const sheetSig = (S) => { const p = S.plots[sheetPlot]; const b = p && p.b; return (b ? b.type + b.lv + '|' + Math.round((b.dealt || 0) / 10) : '-') + '|' + Math.min(S.wood, 999) + '|' + Math.min(S.souls, 999); };
function refreshSheet(S) { const el = $('#hf-sheet'); if (el.dataset.sig !== sheetSig(S)) renderSheet(S); }
export function sheetRefresh(S) { if (sheetPlot >= 0) renderSheet(S); }

// ---------------------------------------------------------------- end of a stage
export function endScreen(S, res) {
  const I2 = stageInfo(S.stage), stars = res.stars;
  openModal('end', `${S.won ? '<div class="rays" style="inset:-30%"></div>' : ''}<div style="text-align:center;min-width:min(520px,80vw)">
    <div class="T" style="font-size:34px;color:${S.won ? '#ffd257' : '#b9b2d6'}">${S.won ? 'Victory!' : 'The flame went out'}</div>
    ${S.won ? `<div class="endst">${[1, 2, 3].map(s => `<i class="star ${s <= stars ? 'on' : ''}" style="animation-delay:${s * 0.15}s"></i>`).join('')}</div>` : ''}
    <div class="sub">Stage ${I2.name} · ${DIFFS[S.diff].name} · ${res.nights}/${S.nights} nights · ${S.kills} monsters${S.won ? ` · ${stars < 3 ? (S.minFuelPct < 0.4 ? 'Keep the fire above 40% for a star. ' : '') + (S.ruins ? 'Lose no building for a star.' : '') : 'Perfect!'}` : ''}</div>
    <div class="rw" style="margin:10px 0">${[['gold', res.rw.gold], ['gems', res.rw.gems], ['wood', res.rw.wood], ['stone', res.rw.stone], ['food', res.rw.food], ['stones', res.rw.stones], ['scrolls', res.rw.scrolls], ['token', res.rw.token], ['xp', res.rw.passXp]].filter(([, n]) => n > 0).map(([k, n], i) => `<div class="rwi" style="animation-delay:${i * 0.08}s"><img src="${IMG(k)}"><b>${fmt(n)}</b></div>`).join('')}${res.items.map((g, i) => `<div class="rwi gt g${g.rar}" style="animation-delay:${0.4 + i * 0.08}s;width:72px;height:76px"><img src="${gearImg(g)}"><b style="font-size:11px;color:${GEAR_RCOL[g.rar]}">${GEAR_RNAME[g.rar]}</b></div>`).join('')}</div>
    ${res.rw.loot ? `<div class="sub" style="margin-bottom:6px;color:#ffd257">Elites and goblins: +${res.rw.loot} gems</div>` : ''}
    ${!S.won ? `<div class="sub" style="margin-bottom:8px">Tip: your power is ${fmt(res.power)} and this stage suggests ${fmt(res.rec)}. Level up heroes, merge gear or summon.</div>` : ''}
    <div style="display:flex;gap:10px;justify-content:center"><button class="B x sm" id="hf-eh">Home</button><button class="B sm" id="hf-eu">Heroes</button><button class="B ${S.won ? 'x' : 'o'} sm" id="hf-er">Retry</button>${S.won && S.stage < STAGES ? '<button class="B g" id="hf-en">Next stage</button>' : ''}</div></div>`, '');
  $('#hf-mend .xb').style.display = 'none';
  const close = () => $('#hf-mend').classList.remove('on');
  $('#hf-eh').onclick = () => { app.sfx.tap(); close(); app.toHome(); };
  $('#hf-eu').onclick = () => { app.sfx.tap(); close(); app.toHome(); show('heroes'); };
  $('#hf-er').onclick = () => { app.sfx.tap(); close(); app.toHome(); show('map'); openStage(S.stage); };
  const nx = $('#hf-en'); if (nx) nx.onclick = () => { app.sfx.tap(); close(); app.toHome(); chap = stageInfo(S.stage + 1).c; show('map'); openStage(S.stage + 1); };
}

// ---------------------------------------------------------------- end of an endless / boss rush run
export function endMode(S, res) {
  const en = S.mode === 'endless';
  openModal('end', `${res.record ? '<div class="rays" style="inset:-30%"></div>' : ''}<div style="text-align:center;min-width:min(520px,80vw)">
    <div class="T" style="font-size:32px;color:${res.record ? '#ffd257' : '#b9b2d6'}">${res.record ? 'New record!' : en ? 'The night won' : S.won ? 'All bosses beaten!' : 'The flame went out'}</div>
    <div class="T" style="font-size:22px">${en ? `${res.nights} night${res.nights === 1 ? '' : 's'} survived` : `${res.nights} / ${RUSH.length} bosses beaten`}</div>
    <div class="sub">Best: ${en ? `night ${res.best}` : `${res.best} / ${RUSH.length}`} · ${S.kills} monsters · ${S.elites} elites${S.goblins ? ` · ${S.goblins} goblin${S.goblins > 1 ? 's' : ''}` : ''}</div>
    <div class="rw" style="margin:10px 0">${[['gold', res.rw.gold], ['gems', res.rw.gems], ['wood', res.rw.wood], ['stone', res.rw.stone], ['food', res.rw.food], ['stones', res.rw.stones], ['scrolls', res.rw.scrolls], ['token', res.rw.token], ['xp', res.rw.passXp]].filter(([, n]) => n > 0).map(([k, n], i) => `<div class="rwi" style="animation-delay:${i * 0.08}s"><img src="${IMG(k)}"><b>${fmt(n)}</b></div>`).join('')}${res.items.map((g, i) => `<div class="rwi gt g${g.rar}" style="animation-delay:${0.4 + i * 0.08}s;width:72px;height:76px"><img src="${gearImg(g)}"><b style="font-size:11px;color:${GEAR_RCOL[g.rar]}">${GEAR_RNAME[g.rar]}</b></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="B x sm" id="hf-eh">Home</button><button class="B sm" id="hf-eu">Heroes</button><button class="B o" id="hf-er">Play again</button></div></div>`, '');
  $('#hf-mend .xb').style.display = 'none';
  const close = () => $('#hf-mend').classList.remove('on');
  $('#hf-eh').onclick = () => { app.sfx.tap(); close(); app.toHome(); };
  $('#hf-eu').onclick = () => { app.sfx.tap(); close(); app.toHome(); show('heroes'); };
  $('#hf-er').onclick = () => { app.sfx.tap(); close(); app.toHome(); mapMode = S.mode; show('map'); };
}

// ---------------------------------------------------------------- floating damage numbers
const DN_COL = { tarrow: '#ffd27a', totem: '#d6b4ff', skull: '#9fe8ff', nova: '#9fe8ff', meteor: '#ffab6a', strike: '#ffab6a', fire: '#ffab6a' };
let dnPool = [], dnI = 0, dnLast = 0;
export function dmgNum(x, y, n, src, big) {
  const now = performance.now(), bld = src === 'tarrow' || src === 'totem';
  if (!bld && !big && now - dnLast < 70) return; dnLast = now;
  const box = $('#hf-dn'); if (!box) return;
  if (dnPool.length < 28) { const e = document.createElement('div'); e.className = 'dn'; box.appendChild(e); dnPool.push(e); }
  const e = dnPool[dnI++ % dnPool.length];
  e.textContent = n; e.style.color = DN_COL[src] || '#ffffff'; e.style.fontSize = (big ? 20 : bld ? 15 : 13) + 'px';
  e.style.left = (x + (Math.random() - 0.5) * 24) + 'px'; e.style.top = y + 'px';
  e.classList.remove('go'); void e.offsetWidth; e.classList.add('go');
}

// ---------------------------------------------------------------- world map
const WSC = 52, WR = 11.6;
const wIcon = (n) => n.t === 'capital' ? `assets/ui/w_castle_${n.lord}.png` : n.t === 'fort' ? `assets/ui/w_fort_${n.lord}.png` : n.t === 'lair' ? 'assets/ui/w_lair.png' : n.t === 'ruin' ? 'assets/ui/w_ruin.png' : n.t === 'event' ? `assets/ui/w_ev_${n.kind}.png` : `assets/ui/w_${n.kind}.png`;
const lordOf = (id) => LORDS.find(L => L.id === id);
const wName = (n) => n.t === 'capital' ? `${lordOf(n.lord).name}'s Castle` : n.t === 'fort' ? `Fort of ${lordOf(n.lord).name}` : n.t === 'lair' ? 'Monster Lair' : n.t === 'ruin' ? 'Ancient Ruins' : n.t === 'event' ? EVENTS[n.kind].name : PLOT_KIND[n.kind].name;
let wSig = '';
const worldSig = (m) => JSON.stringify([app.isle(), (m.world.events || []).map(e => e.id), M.wPendingN(m), !!m.world.raid.cur, m.army.home, m.world.marches.map(x => x.node), m.world.own, m.world.lords, Object.entries(m.world.lairAt).filter(([, t]) => t > Date.now()).map(([k]) => k), m.world.reports.filter(r => !r.seen).length, m.village.b.keep, M.teamPower(m)]);
// every second: timers in place; rebuild the side panel only when the map state changed
function worldTick() {
  const m = app.meta; if (worldSig(m) !== wSig) { world(); return; }
  const now = Date.now(); { const t = $('#hf-wrt'); if (t && m.world.raid.cur) t.textContent = dur((m.world.raid.cur.arrive - now) / 1000); }
  m.world.marches.forEach((x, i) => { const t = $(`#hf-wtm${i}`), sp = $(`#hf-wside [data-wsp="${x.node}"]`); if (t) t.textContent = dur((x.until - now) / 1000);
    if (sp) { const g = M.wSpeedCost(m, x.node, now); const html = g ? `${I('gems')}${g}` : 'Now'; if (sp.innerHTML !== html) sp.innerHTML = html; } });
}
function world() {
  const m = app.meta, w = m.world, now = Date.now(); wSig = worldSig(m); wlabSig = {};
  app.worldSync && app.worldSync();
  const slots = M.wSlots(m), unseen = w.reports.filter(r => !r.seen).length;
  const rc = w.raid.cur, rL = M.raidLord(m);
  const isl = app.isle(), iopen = M.isleOpen(m);
  $('#hf-wside').innerHTML = `<div class="hf-isles">${[1, 2].map(i => `<button class="${isl === i ? 'on' : ''} ${i === 2 && !iopen ? 'lock' : ''}" data-isle="${i}">${ISLES[i].name}${i === 2 && !iopen ? '<small>Chapter 4</small>' : ''}</button>`).join('')}</div>${(w.events || []).filter(e => (e.isl || 1) === isl).map(e => `<button class="hf-evb ${e.kind}" data-ev="${e.id}"><img src="${wIcon(e)}"><span><b>${EVENTS[e.kind].name}</b><small>${dur((e.until - now) / 1000)} left</small></span></button>`).join('')}${rc ? `<div class="hf-raidbox"><b style="color:${rL.color}">${rL.name}</b> raids your ${rc.target === 'village' ? 'village' : 'land'} in <b id="hf-wrt">${dur((rc.arrive - now) / 1000)}</b><div class="sub">Hold ${Math.round(M.raidChance(m) * 100)}%</div><button class="B r sm" id="hf-wrd">Defend</button></div>` : ''}<div class="sub">Team power</div><div class="pow"><img src="${IMG('power')}">${fmt(M.teamPower(m))}</div><div class="sub">Defense ${fmt(M.defPower(m))}</div><div class="hf-wbtns"><button class="B sm p" id="hf-wsites">Sites</button><button class="B sm ${M.wPendingN(m, now) ? 'g' : 'off'}" id="hf-wcolall">Collect${M.wPendingN(m, now) ? ` (${M.wPendingN(m, now)})` : ''}</button></div>
    <div class="sub" style="margin-top:6px">Armies ${w.marches.length}/${slots}</div>${w.marches.map((x, i) => { const n = M.wNode(m, x.node), g = M.wSpeedCost(m, x.node, now); return `<div class="wmar"><img src="${wIcon(n)}"><span>${wName(n)} <small id="hf-wtm${i}">${dur((x.until - now) / 1000)}</small></span><button class="B p sm" data-wsp="${n.id}">${g ? `${I('gems')}${g}` : 'Now'}</button></div>`; }).join('') || '<div class="sub" style="font-size:11px">Tap a place on the map to send your heroes.</div>'}
    <div class="sub" style="margin-top:6px">Lords</div>${LORDS.filter(L => (L.isl || 1) === isl).map(L => { const left = M.lordLeft(m, L.id), dead = w.lords[L.id]; return `<button class="wlord" data-lord="${L.id}" style="--c:${L.color}"><b>${L.name}</b><small>${dead ? `Defeated · heroes +${EMBLEM_BONUS}%` : left ? `${left} fort${left > 1 ? 's' : ''} left` : 'Castle open to siege'}</small></button>`; }).join('')}
    <button class="B sm ${unseen ? 'o' : 'x'}" id="hf-wreps" style="margin-top:6px">Reports${unseen ? ` (${unseen})` : ''}</button>`;
  $$('#hf-wside [data-wsp]').forEach(b => b.onclick = () => gemCheck(M.wSpeedCost(m, b.dataset.wsp, Date.now()), 'Arrive now?', 'Make this army arrive right away?', () => wsp2(b)));
  const wsp2 = (b) => { const reps = M.wSpeed(m, b.dataset.wsp); if (!reps) { app.sfx.deny(); toast('Not enough gems'); return; } app.saveMeta(); curs(); showReports(); world(); };
  $$('#hf-wside [data-lord]').forEach(b => b.onclick = () => { app.sfx.tap(); const cap = M.worldNodes(m).find(n => n.t === 'capital' && n.lord === b.dataset.lord); app.worldFocus && app.worldFocus(cap.id); });
  $('#hf-wreps').onclick = () => { app.sfx.tap(); reportList(); };
  $('#hf-wsites').onclick = () => { app.sfx.tap(); siteList(); };
  $$('#hf-wside [data-isle]').forEach(b => b.onclick = () => { const i = +b.dataset.isle; if (i === app.isle()) return; if (!app.setIsle(i)) { app.sfx.deny(); toast(`Reach chapter 4 to sail to the ${ISLES[2].name}`); return; } app.sfx.tap(); toast(`Sailing to ${ISLES[i].name}…`, 1500); });
  $$('#hf-wside [data-ev]').forEach(b => b.onclick = () => { app.sfx.tap(); app.worldFocus(b.dataset.ev); openNode(b.dataset.ev); });
  $('#hf-wcolall').onclick = () => { const got = M.vCollect(m, Date.now(), 'world'); if (!Object.keys(got).length) { app.sfx.deny(); toast('Nothing to collect yet: take plots and forts on the map'); return; } app.sfx.buy(); app.saveMeta(); curs(); rewards(Object.entries(got).map(([k, n]) => ({ k, n })), 'Collected from your lands'); world(); };
  const wrd = $('#hf-wrd'); if (wrd) wrd.onclick = () => { app.sfx.tap(); if (w.raid.cur) { w.raid.cur.seen = false; raidAlert(); } };
}
// chips over the world nodes: level, win chance, timers; positions every frame, contents only when they change
let wlab = {}, wlabSig = {};
export function wLabels(pos) {
  const m = app.meta, box = $('#hf-wlab'); if (!box || cur !== 'world') return; const now = Date.now(), w = m.world, reach = M.wReach(m);
  for (const el of Object.values(wlab)) el.dataset.keep = '';
  for (const n of M.worldNodes(m)) {
    if ((n.isl || 1) !== app.isle()) continue;
    let el = wlab[n.id]; const p = pos(n.id); if (!p) continue;
    if (!el) { el = wlab[n.id] = h(`<button class="wl"></button>`); box.appendChild(el); el.onclick = () => { app.sfx.tap(); openNode(n.id); }; }
    el.dataset.keep = '1';
    const off = p.x < -60 || p.y < -60 || p.x > innerWidth + 60 || p.y > innerHeight + 60; el.style.display = off ? 'none' : ''; if (off) continue;
    el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
    const own = w.own[n.id] === 'you' || (n.t === 'capital' && w.lords[n.lord]), far = Math.hypot(n.x, n.y) > reach, empty = n.t === 'lair' && (w.lairAt[n.id] || 0) > now, march = w.marches.find(x => x.node === n.id);
    const ch = !own && !far && !empty && n.t !== 'capital' ? M.wCan(m, n.id, now).chance : -1, col = own ? '#8cf05a' : n.lord ? lordOf(n.lord).color : '#dcd6f0';
    const sig = `${own}|${far}|${empty}|${march ? dur((march.until - now) / 1000) : ''}|${Math.round(ch * 100)}|${n.t === 'event' ? Math.floor((n.until - now) / 60000) : ''}`; if (wlabSig[n.id] === sig) continue; wlabSig[n.id] = sig;
    el.className = `wl ${far ? 'far' : ''} ${own ? 'own' : ''}`; el.style.setProperty('--c', col);
    if (n.t === 'event') el.classList.add('ev', n.kind);
    el.innerHTML = `${n.t === 'event' ? `<b>${EVENTS[n.kind].name.split(' ').pop()}</b><small class="tm">${dur((n.until - now) / 1000)}</small>` : ''}<span class="lv">${n.lv}</span>${n.t === 'capital' ? `<b>${lordOf(n.lord).name.split(' ').pop()}</b>` : ''}${march ? `<small class="tm">${dur((march.until - now) / 1000)}</small>` : empty ? '<small>empty</small>' : ch >= 0 ? `<small style="color:${ch >= 0.7 ? '#8cf05a' : ch >= 0.4 ? '#ffd257' : '#ff8a7a'}">${Math.round(ch * 100)}%</small>` : ''}`;
  }
  for (const [id, el] of Object.entries(wlab)) if (!el.dataset.keep) { el.remove(); delete wlab[id]; delete wlabSig[id]; }
}
export function worldRefresh() { if (cur === 'world') world(); }
// all sites in one list, a second way to attack besides tapping the map
let siteTab = 'all', siteSort = 'near', siteIsle = 0;
function siteList() {
  if (!siteIsle || (siteIsle === 2 && !M.isleOpen(app.meta))) siteIsle = app.isle();
  const m = app.meta, w = m.world, now = Date.now(), reach = M.wReach(m), P = M.vPending(m, now).by;
  const st = (n) => { const own = w.own[n.id] === 'you' || (n.t === 'capital' && w.lords[n.lord]), far = Math.hypot(n.x, n.y) > reach, empty = n.t === 'lair' && (w.lairAt[n.id] || 0) > now, march = w.marches.find(x => x.node === n.id);
    return { own, far, empty, march, ch: !own && !far && !empty && !march && n.t !== 'capital' ? M.wCan(m, n.id, now).chance : -1, pend: Math.floor(P['w:' + n.id] || 0) }; };
  const tabs = [['all', 'All'], ['open', 'Can attack'], ['event', 'Events'], ['plot', 'Plots'], ['fort', 'Forts'], ['lair', 'Lairs'], ['ruin', 'Ruins'], ['capital', 'Castles'], ['mine', 'Yours']];
  let list = M.worldNodes(m).filter(n => (n.isl || 1) === siteIsle).map(n => ({ n, s: st(n) })).filter(({ n, s }) => siteTab === 'all' || (siteTab === 'open' ? s.ch >= 0 : siteTab === 'mine' ? s.own : n.t === siteTab));
  list.sort((a, b) => siteSort === 'near' ? Math.hypot(a.n.x, a.n.y) - Math.hypot(b.n.x, b.n.y) : siteSort === 'lv' ? a.n.lv - b.n.lv : (b.s.ch - a.s.ch));
  const row = ({ n, s }) => { const L = n.lord && lordOf(n.lord), who = s.own ? '<b style="color:#8cf05a">Yours</b>' : L ? `<b style="color:${L.color}">${L.name}</b>` : '<span class="sub">Free</span>';
    const stat = s.march ? `<span class="hf-sst">Marching ${dur((s.march.until - now) / 1000)}</span>` : s.empty ? '<span class="sub">Empty</span>' : s.far ? '<span class="sub">Out of reach</span>' : s.ch >= 0 ? `<b style="color:${s.ch >= 0.7 ? '#8cf05a' : s.ch >= 0.4 ? '#ffd257' : '#ff8a7a'}">${Math.round(s.ch * 100)}%</b>` : s.own && s.pend ? `<span class="hf-sst">${fmt(s.pend)} ready</span>` : '';
    const act = s.ch >= 0 ? `<button class="B g sm" data-sopen="${n.id}">Attack</button>` : n.t === 'capital' && !s.own && !s.far ? `<button class="B r sm" data-sopen="${n.id}">Siege</button>` : `<button class="B x sm" data-sopen="${n.id}">Open</button>`;
    return `<div class="hf-site"><img src="${wIcon(n)}"><div style="flex:1;min-width:0"><div><b>${wName(n)}</b> <span class="lvp">Lv ${n.lv}</span></div><div style="font-size:11px">${who} · ${Math.round(Math.hypot(n.x, n.y))} away</div></div>${stat}${act}<button class="B x sm hf-sfoc" data-sfoc="${n.id}" title="Show on map">Map</button></div>`; };
  openModal('sites', `<div class="hf-sitesw"><div class="tabs" id="hf-sttabs">${tabs.map(([k, t]) => `<button class="${siteTab === k ? 'on' : ''}" data-t="${k}">${t}</button>`).join('')}</div>
    <div class="hf-ssort">${M.isleOpen(m) ? [1, 2].map(i => `<button class="${siteIsle === i ? 'on' : ''}" data-si="${i}">${ISLES[i].name}</button>`).join('') + '<span style="width:8px"></span>' : ''}<span class="sub">Sort:</span>${[['near', 'Nearest'], ['lv', 'Level'], ['ch', 'Best chance']].map(([k, t]) => `<button class="${siteSort === k ? 'on' : ''}" data-s="${k}">${t}</button>`).join('')}<span class="sub" style="margin-left:auto">${list.length} sites · armies ${w.marches.length}/${M.wSlots(m)}</span></div>
    <div class="hf-slist">${list.map(row).join('') || '<div class="sub" style="padding:10px">Nothing here.</div>'}</div></div>`, 'World sites');
  $$('#hf-sttabs [data-t]').forEach(b => b.onclick = () => { app.sfx.tap(); siteTab = b.dataset.t; siteList(); });
  $$('#hf-msites [data-s]').forEach(b => b.onclick = () => { app.sfx.tap(); siteSort = b.dataset.s; siteList(); });
  $$('#hf-msites [data-si]').forEach(b => b.onclick = () => { app.sfx.tap(); siteIsle = +b.dataset.si; siteList(); });
  $$('#hf-msites [data-sopen]').forEach(b => b.onclick = () => { app.sfx.tap(); closeModal('sites'); openNode(b.dataset.sopen); });
  $$('#hf-msites [data-sfoc]').forEach(b => b.onclick = () => { app.sfx.tap(); closeModal('sites'); app.worldFocus && app.worldFocus(b.dataset.sfoc); });
}
let sendTroops = true;
export function openNode(id) {
  const m = app.meta, w = m.world, n = M.wNode(m, id), now = Date.now(), withT = sendTroops && M.troopsHome(m) > 0 && n.t !== 'capital', c = M.wCan(m, id, now, withT), own = w.own[id] === 'you' || (n.t === 'capital' && w.lords[n.lord]);
  const R = nodeReward(n), rwP = [...['gems', 'gold', 'wood', 'stone', 'food', 'scrolls', 'stones', 'souls'].filter(k => R[k]).map(k => `<span class="pill nop" style="height:26px"><img src="${IMG(k)}">${fmt(R[k])}</span>`), R.gear ? `<span class="pill nop" style="height:26px"><img src="${IMG('w_E')}">${R.gear} gear</span>` : ''].join('');
  const P = M.vPending(m, now).by['w:' + id] || 0, prodK = n.t === 'plot' ? PLOT_KIND[n.kind].prod : n.t === 'fort' ? 'gold' : null;
  const chCol = c.chance >= 0.7 ? '#8cf05a' : c.chance >= 0.4 ? '#ffd257' : '#ff8a7a';
  openModal('wnode', `<div style="display:flex;gap:14px;min-width:min(540px,82vw);align-items:flex-start">
    <div style="width:104px;text-align:center"><img src="${wIcon(n)}" style="width:100px;height:100px"><div class="T" style="font-size:15px">Level ${n.lv}</div></div>
    <div style="flex:1;display:flex;flex-direction:column;gap:6px;min-width:0">
      <div class="T" style="font-size:22px">${wName(n)}</div>
      <div class="sub" style="font-size:12px">${n.t === 'event' ? `${EVENTS[n.kind].desc} Gone in ${dur((n.until - now) / 1000)}.` : n.t === 'ruin' ? 'Old ruins with treasure inside, guarded by monsters. Search them for scrolls, stones and gear; new treasure in 24 hours.' : n.t === 'plot' ? `Take it and it adds ${M.wRate(n) < 10 ? M.wRate(n).toFixed(1) : fmt(M.wRate(n))} ${prodK} per hour to your village.` : n.t === 'fort' ? `An enemy fort. Take it for loot and ${fmt(M.wRate(n))} gold per hour.` : n.t === 'lair' ? 'Monsters gather here. Clear it for gems and gold; they come back after 12 hours.' : `The lord's seat. A battle you play: survive the siege and defeat ${lordOf(n.lord).name}. Your heroes get +${EMBLEM_BONUS}% for good.`}</div>
      ${own ? `<div style="color:#8cf05a">Yours${prodK && n.t !== 'capital' ? ` · ${fmt(M.wRate(n))} ${prodK}/h` : ''}</div>${prodK && n.t !== 'capital' ? `<div style="display:flex;gap:8px;align-items:center"><span class="sub">Ready: ${fmt(P)} ${prodK}</span><button class="B ${P >= 1 ? 'o' : 'off'} sm" id="hf-wcol">Collect</button></div>` : ''}`
      : `<div style="display:flex;gap:16px;align-items:center"><div><div class="sub">Your power</div><div class="pow">${fmt(c.power)}</div></div><div><div class="sub">Enemy</div><div class="pow">${fmt(c.enemy)}</div></div>${c.siege ? '' : `<div><div class="sub">Win chance</div><div class="T" style="font-size:20px;color:${chCol}">${Math.round(c.chance * 100)}%</div></div>`}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${rwP}</div>
      ${!c.siege && M.troopsHome(m) > 0 ? `<button class="hf-ttog ${withT ? 'on' : ''}" id="hf-wtt"><i></i>Send ${M.troopsHome(m)} troops (+${fmt(M.armyAtk(m))} power, some may fall)</button>` : ''}
      <div style="display:flex;gap:8px;align-items:center">${c.siege ? `<button class="B ${c.ok ? 'r' : 'off'}" id="hf-wgo">Siege</button>` : `<button class="B ${c.ok ? 'g' : 'off'}" id="hf-wgo">Attack · ${dur(c.time)}</button>`}${!c.ok ? `<span style="color:#ff8a7a;font-size:13px">${c.why}</span>` : ''}</div>`}
    </div></div>`, '');
  const go = $('#hf-wgo'); if (go) go.onclick = () => { if (!c.ok) { app.sfx.deny(); toast(c.why); return; }
    if (c.siege) { app.sfx.tap(); $('#hf-mwnode').classList.remove('on'); app.startSiege(id); return; }
    if (M.wMarch(m, id, Date.now(), withT)) { app.sfx.build(); app.saveMeta(); $('#hf-mwnode').classList.remove('on'); toast(`Your heroes march to the ${wName(n)}`); world(); } };
  const tt = $('#hf-wtt'); if (tt) tt.onclick = () => { app.sfx.tap(); sendTroops = !sendTroops; openNode(id); };
  const cl = $('#hf-wcol'); if (cl) cl.onclick = () => { const got = M.vCollect(m, Date.now(), 'w:' + id), list = Object.entries(got).map(([k, n2]) => ({ k, n: n2 })); if (!list.length) { app.sfx.deny(); toast('Nothing yet, or the Storehouse is full'); return; } app.sfx.buy(); app.saveMeta(); rewards(list, 'Collected'); openNode(id); curs(); };
}
// battle report: the two sides' power bars clash, then the result
export function showReports() {
  const m = app.meta, r = m.world.reports.find(x => !x.seen); if (!r || $('#hf-mwrep').classList.contains('on')) return;
  r.seen = true; app.saveMeta(); if (r.raid) return raidReport(r); const n = M.wNode(m, r.node);
  const you = r.won ? Math.max(8, Math.round((1 - (1 - r.chance) * 0.8) * 100 - 40)) : 0, them = r.won ? 0 : Math.max(8, Math.round(r.chance * 60));
  openModal('wrep', `<div style="text-align:center;min-width:min(480px,80vw)">
    <div class="sub">${wName(n)} · level ${n.lv}</div>
    <div class="clash"><div class="cside"><img src="${VIMG('keep')}"><div class="cb you"><i style="--to:${you}%"></i></div><b>Your heroes</b></div><div class="vs T">VS</div><div class="cside"><img src="${wIcon(n)}"><div class="cb them"><i style="--to:${them}%"></i></div><b>${n.lord ? lordOf(n.lord).name : n.t === 'lair' ? 'Monsters' : 'Guards'}</b></div></div>
    <div class="T rres" style="font-size:30px;color:${r.won ? '#ffd257' : '#ff8a7a'}">${r.won ? 'Victory!' : 'Defeat'}</div>
    <div class="sub" style="font-size:12px">${r.won ? (n.t === 'plot' || n.t === 'fort' ? 'It is yours now: collect its income from the village.' : 'Loot taken.') : `Win chance was ${Math.round(r.chance * 100)}%. Raise your power and try again.`}${troopLine(r.lost) ? ` Troops lost: ${troopLine(r.lost)}.` : ''}</div>
    <div class="rw" style="margin:8px 0">${r.rw.map((x, i) => x.k === 'gear' ? `<div class="rwi gt g${x.g.rar}" style="animation-delay:${1.4 + i * 0.08}s;width:66px;height:70px"><img src="${gearImg(x.g)}"><b style="font-size:10px;color:${GEAR_RCOL[x.g.rar]}">${GEAR_RNAME[x.g.rar]}</b></div>` : `<div class="rwi" style="animation-delay:${1.4 + i * 0.08}s"><img src="${IMG(RW_IMG[x.k] || x.k)}"><b>${fmt(x.n)}</b></div>`).join('')}</div>
    <button class="B g" id="hf-wrok">OK</button></div>`, 'Battle report');
  $('#hf-wrok').onclick = () => { app.sfx.tap(); $('#hf-mwrep').classList.remove('on'); setTimeout(showReports, 200); if (cur === 'world') world(); };
  setTimeout(() => r.won ? app.sfx.win() : app.sfx.lose(), 1200);
}
function reportList() {
  const m = app.meta, L = m.world.reports;
  openModal('wrep', `<div style="min-width:min(480px,80vw);max-height:60vh;overflow:auto;display:flex;flex-direction:column;gap:6px">${L.map(r => { if (r.raid) { const Lr = lordOf(r.lord); return `<div class="P2" style="display:flex;align-items:center;gap:8px;padding:6px"><img src="${VIMG('wall')}" style="width:40px;height:40px"><div style="flex:1"><b>Raid by ${Lr.name}</b><div class="sub" style="font-size:11px">${new Date(r.at).toLocaleString()}</div></div><b style="color:${r.won ? '#8cf05a' : '#ff8a7a'}">${r.won ? 'Held' : 'Lost'}</b></div>`; } const n = M.wNode(m, r.node); return `<div class="P2" style="display:flex;align-items:center;gap:8px;padding:6px"><img src="${wIcon(n)}" style="width:40px;height:40px"><div style="flex:1"><b>${wName(n)}</b> <span class="sub">lv ${n.lv}</span><div class="sub" style="font-size:11px">${new Date(r.at).toLocaleString()}</div></div><b style="color:${r.won ? '#8cf05a' : '#ff8a7a'}">${r.won ? 'Victory' : 'Defeat'}</b></div>`; }).join('') || '<div class="sub">No battles yet.</div>'}</div><div style="text-align:center;margin-top:8px"><button class="B g sm" id="hf-wrok">Close</button></div>`, 'Reports');
  $('#hf-wrok').onclick = () => { app.sfx.tap(); $('#hf-mwrep').classList.remove('on'); };
}
// end of a siege
export function endSiege(S, res) {
  const L = res.lord;
  openModal('end', `${res.won ? '<div class="rays" style="inset:-30%"></div>' : ''}<div style="text-align:center;min-width:min(520px,80vw)">
    <div class="T" style="font-size:32px;color:${res.won ? '#ffd257' : '#b9b2d6'}">${res.won ? `${L.name} falls!` : 'The siege failed'}</div>
    <div class="sub">${res.won ? `Your heroes now get +${EMBLEM_BONUS}% health and damage for good.` : `${S.night - 1} of ${S.nights} nights held. Grow stronger and siege again.`}</div>
    <div class="rw" style="margin:10px 0">${res.rw.map((x, i) => x.k === 'gear' ? `<div class="rwi gt g${x.g.rar}" style="animation-delay:${i * 0.08}s;width:72px;height:76px"><img src="${gearImg(x.g)}"><b style="font-size:11px;color:${GEAR_RCOL[x.g.rar]}">${GEAR_RNAME[x.g.rar]}</b></div>` : `<div class="rwi" style="animation-delay:${i * 0.08}s"><img src="${IMG(RW_IMG[x.k] || x.k)}"><b>${fmt(x.n)}</b></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="B x sm" id="hf-eh">Home</button><button class="B g" id="hf-ew">World map</button></div></div>`, '');
  $('#hf-mend .xb').style.display = 'none';
  const close = () => $('#hf-mend').classList.remove('on');
  $('#hf-eh').onclick = () => { app.sfx.tap(); close(); app.toHome(); };
  $('#hf-ew').onclick = () => { app.sfx.tap(); close(); app.toHome(); show('world'); };
}
