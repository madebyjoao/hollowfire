// Pure tests for the progression systems and the v0.1 -> v0.2 save migration: node tests/meta.mjs
import * as M from '../src/meta.js';
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg); } else console.log('ok  ', msg); };
const store = (o) => ({ getItem: () => JSON.stringify(o), setItem() {} });
// v0.1 save
const v1 = { v: 1, embers: 500, shards: 300, heroes: { bran: { lv: 7, stars: 2, dupes: 1 }, moss: { lv: 3, stars: 1, dupes: 0 }, lyra: { lv: 2, stars: 1, dupes: 2 } }, pity: 4, ups: { roots: 2, slot3: 1 }, team: ['moss', 'lyra', 'bran'], best: { normal: 8 }, runs: 9, wins: 2, settings: { sound: false, music: true, gfx: 'low' }, seenHow: true };
const m = M.load(store(v1));
ok(m.v === 2, 'migrated to v2'); ok(m.heroes.bran.lv === 7 && m.heroes.bran.stars === 2 && m.heroes.bran.shards === 10, 'Bran keeps level, stars, dupes->shards');
ok(m.heroes.mira && m.heroes.corvin && !m.heroes.moss && !m.heroes.lyra, 'Moss->Mira, Lyra->Corvin');
ok(m.team.join() === 'mira,corvin,bran', 'team mapped'); ok(m.ups.roots === 2 && m.ups.slot3 === 1, 'upgrades kept'); ok(m.gold === 1500 + 4000 && m.gems === 600 + 900 + 200, 'embers/shards converted (+200 gems for past progress)');
ok(m.settings.sound === false && m.settings.gfx === 'low', 'settings kept'); ok(m.stage === 3, 'past progress unlocks stage 3');
// fresh save fills missing fields
const f = M.load(store({ v: 2, gold: 10 })); ok(f.gold === 10 && f.heroes.bran && f.daily === null && f.pass.xp === 0, 'partial v2 save filled');
// summon
const s = M.fresh(); s.gems = 3000; let r = 0; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
const out = M.summon(s, 10, rnd); ok(out && out.length === 10 && s.gems === 300, 'x10 summon costs 2700 gems');
s.scrolls = 1; const o1 = M.summon(s, 1, rnd); ok(o1 && s.scrolls === 0 && s.gems === 300, 'scroll used before gems');
s.pity = 29; const o2 = M.summon(s, 1, () => 0.99) || (s.gems += 300, M.summon(s, 1, () => 0.99)); ok(o2 && o2[0].rar === 'SSR', 'pity gives SSR on the 30th');
// levels, stars
s.gold = 1e6; ok(M.levelUp(s, 'bran') && s.heroes.bran.lv === 2, 'level up'); s.heroes.bran.shards = 10; ok(M.starUp(s, 'bran') && s.heroes.bran.stars === 2, 'star up with 10 shards');
// gear: merge 3 commons into a rare
for (let i = 0; i < 3; i++) M.addGear(s, 'weapon', 'C'); const before = s.gear.length; const mg = M.mergeAll(s); ok(mg.length === 1 && mg[0].rar === 'R' && s.gear.length === before - 2, 'merge 3 commons -> rare');
const g = s.gear[0]; s.stones = 1000; ok(M.gearUp(s, g.uid) && g.lv === 2, 'gear upgrade'); ok(M.equip(s, g.uid, 'bran') && M.gearMods(s, 'bran').dmg > 0, 'equipped gear adds damage');
const p0 = M.power(s, 'bran'); M.unequip(s, g.uid); ok(M.power(s, 'bran') < p0, 'power drops without gear');
// chests, login, quests, pass, deals, offers, afk
const now = Date.UTC(2026, 11, 6, 10);
s.gems = 500; const c1 = M.buyChest(s, 'wood', now, rnd); ok(c1 && c1.some(x => x.k === 'gear'), 'free wooden chest'); const g0 = s.gems; M.buyChest(s, 'wood', now + 1000, rnd); ok(s.gems === g0 - 60, 'second wooden chest costs gems');
ok(M.claimLogin(s, now, rnd) && !M.claimLogin(s, now, rnd) && M.claimLogin(s, now + 86400e3, rnd), 'login once per day');
const ql = M.questList(s, now); ok(ql.length === 5, '5 daily quests'); s.stats.wins += 5; s.stats.kills += 999; s.stats.summons += 5; s.stats.levels += 9; s.stats.chests += 5; s.stats.afk += 5; s.stats.gearUps += 5; s.stats.stars += 5; s.stats.nights += 9;
for (const q of M.questList(s, now)) M.claimQuest(s, q.id, now); ok(M.questList(s, now).every(q => q.done) && M.claimQuestBonus(s, now, rnd), 'all quests + bonus chest');
s.pass.xp = 650; ok(M.passLevel(s) === 6, 'pass level from xp'); ok(M.claimTier(s, 'free', 1, rnd) && !M.claimTier(s, 'prem', 1, rnd), 'premium locked until bought');
s.gems = 5000; ok(M.buyPremium(s) && M.claimTier(s, 'prem', 1, rnd), 'premium bought and claimed');
const d = M.deals(s, now); ok(d.length === 6 && d[0].free, '6 daily deals with a free gift'); ok(M.buyDeal(s, 'gift', now, rnd) && !M.buyDeal(s, 'gift', now, rnd), 'deal once per day');
const of = M.offers(s, now); ok(of.length >= 2, 'offers listed'); s.gems = 9999; ok(M.buyOffer(s, of[0].key, now, rnd), 'buy an offer');
s.afk.since = now - 5 * 3600e3; const a = M.claimAfk(s, now); ok(a && a.gold > 0 && Math.abs(a.hours - 5) < 0.01, 'camp income for 5 h');
s.afk.since = now - 40 * 3600e3; ok(M.afkPending(s, now).hours === 12, 'camp income caps at 12 h');
// campaign
const fs1 = M.finishStage(s, 1, 'normal', true, 3, 3, 3, 120, rnd); ok(fs1.firstClear && fs1.rw.gems === 30 + 10 + 40 && s.stage >= 2 && M.bestStars(s, 1) === 3, 'stage clear: gems, unlock, stars');
const fs2 = M.finishStage(s, 1, 'normal', true, 3, 3, 3, 120, rnd); ok(!fs2.firstClear && fs2.rw.gems === 40, 'replay pays win gems (30 + 10 for 3 stars)');
const fs3 = M.finishStage(s, 2, 'normal', false, 1, 3, 0, 40, rnd); ok(fs3.rw.gold > 0 && fs3.items.length === 0, 'defeat still pays a little gold');
const fs4 = M.finishStage(s, 2, 'normal', true, 3, 3, 1, 50, rnd, { loot: { gems: 12, gold: 300 }, goldK: 1.5, elites: 2, goblins: 1, bossKills: 0 }); ok(fs4.rw.gems === 30 + 40 + 12 && s.stats.elites === 2 && s.stats.goblins === 1, 'run loot and counters');
const fm = M.finishMode(s, 'endless', 7, 300, rnd, {}); ok(fm.record && s.records.endless === 7 && fm.rw.gems === 8 * 7 + 20 * 7, 'endless record + reward');
const fm2 = M.finishMode(s, 'endless', 5, 200, rnd, {}); ok(!fm2.record && s.records.endless === 7 && fm2.rw.gems === 40, 'endless no record');
s.stars = {}; for (let n = 1; n <= 5; n++) s.stars[n] = { normal: 3 }; ok(M.totalStars(s) === 15 && M.canStarChest(s), 'star chest ready at 15');
const gs0 = s.gems; const sc = M.claimStarChest(s, rnd); ok(sc && s.gems === gs0 + 150 && !M.canStarChest(s), 'star chest claim');
s.stats.kills = 600; const ak = M.achList(s).find(x => x.id === 'kills'); ok(ak.ready && ak.gems === 50, 'achievement ready'); const ga1 = s.gems; M.claimAch(s, 'kills'); ok(s.gems === ga1 + 50 && !M.achList(s).find(x => x.id === 'kills').ready, 'achievement claim');
const B = M.badges(s, now); ok(typeof B.heroes === 'boolean' && typeof B.shop === 'boolean', 'badges compute');
console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
