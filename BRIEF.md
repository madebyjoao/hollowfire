# Hollowfire — project brief

Dark-forest survival + camp building + hero collection, low-poly 3D in Three.js, **landscape only**, played on the user's iPhone. Inspired by an "Age of Spirits" ad the user saw (blue fire ring around a skull-masked shaman, spider swarms in the dark, campfire tribe, SSR hero cards); everything here is original (name, characters, art). Same working rules as Realm Bastion / Dunebow: short phone-friendly answers, OK before big features or balance changes, sim results for Easy/Normal/Hard after balance changes, test headlessly at phone sizes, no emojis, saves must survive updates. The user is colour-blind: monster bars are yellow on black, friendly bars green.

## Builds
- **Home-screen app:** https://madebyjoao.github.io/hollowfire-play/ (public repo `madebyjoao/hollowfire-play`, Pages from main/root). Push with `sh tools/pages_push.sh` after committing the source. Offline via `dist/sw.js` (precaches page, `app.js?v=<hash>`, icons, all .glb; page network-first). The app checks `index.html?check=` on launch, on return and every 5 min: reloads at once on menus, in a run it waits until you go home (run saved).
- **Artifact "Hollowfire"** (slug `b9b8d78e-7aeb-484c-923b-93386d8866ef`): republish with `publish_files` `dist/index.html`, `dist/app.js`, `dist/manifest.json`, `dist/icon-180.png`, `dist/assets/models.js` (base64 models; artifacts can't serve .glb).
- **Source:** private repo `madebyjoao/hollowfire`. Creating repos and enabling Pages are done by the user.
- Bump `VERSION` in `src/data.js` with every release (shown on the home screen).

## Game (v0.1.0, 6 Dec 2026)
- **Run = survive 7 nights** (~12 min). Day 40 s (day 1) / 28 s, night 46 + 4n s. "Start night" skips the day for souls (1 per 3 s left).
- **The Hollowfire**: fuel 0-100 (+10 per Deep Roots). Fuel is light radius (4.2 + 7 x fuel/100) and life: 0 = defeat. Burns 0.22/s by day, 0.4/s at night; monsters at the fire drain it. **Feed** = 10 wood -> 15 fuel.
- **Light** burns monsters (3 dps, x1.5 in torch light, x2 for shades) and slows them (x0.68). Buildings, villagers and trees only work inside light.
- **Villagers** (start 3 + Kinfolk) chop lit trees (20 wood each, regrow 70 s), carry 4 to the fire; at night they hide in huts (if room) or huddle at the fire. Dawn: up to 2 newcomers if under the cap. Buildings fully repair at dawn; leftover monsters burn up at dawn.
- **Buildings** on 16 plots (6 inner r 3.7, 10 outer r 7), 3 levels: Hut (cap), Torch (light 3.2/3.8/4.4), Watchtower (archer), Spirit Totem (chain lightning, costs souls), Woodcutter Lodge (chop speed), Ember Well (fuel/s). Tear down refunds 50% wood.
- **Shaman** (player): joystick anywhere (tap = select plot), auto skull bolts 18 dmg 1.6/s range 6.2, **Spirit Ring** 70 dmg r 3.8 push + slow, 13 s. Regens in light. Falls -> back at the fire after 6 s.
- **Monsters**: Gloom Spider (swarm), Husk (KayKit skeleton minion), Shade (Quaternius ghost, flies straight to the fire, 2x light burn), Bone Brute (skeleton warrior, wrecks buildings), Hollow Fiend (demon, ranged fire). Night 4 boss Bone Colossus (slam), night 7 Brood Mother (lays spiders every 6 s). Waves come from 2 (3 from night 5) directions shown by red arrows.
- **Heroes** (2 slots, 3rd from the Tribe upgrade): Bran R (melee, Timber Whirl), Wren R (archer, Volley), Moss SR (healer, Grove Song +6 fuel), Sable SR (hex mage, Withering Hex), Kael SSR (skeleton tank, Grave Oath taunt), Lyra SSR (piercing archer, Moonfall), Ember SSR (fire mage, Cinder Meteor). Tap a hero portrait in a run: guard the fire / follow the shaman. Down -> back after 10 s.
- **Meta**: embers (level heroes 1-30: 20 + 15 x lv; tribe upgrades) and shards (summon 100, x10 900; R 62 / SR 30 / SSR 8%, SSR guaranteed every 10th). Duplicates -> stars (need 1/2/3/4 copies; +15% each). Level +8% hp/dmg each. Start: Bran + Wren + 200 shards. Rewards kept win or lose: embers 15/night + kills x0.3 + 100 win; shards 10/night + 50 win; x0.8/1/1.5 by difficulty.
- **Difficulty**: Easy hp .65 dmg .7 count .8 drain .7 · Normal 1 · Hard hp 1.25 dmg 1.2 count 1.15 drain 1.2.

## Balance v0.1 (bot `src/bot.js`, `node tools/sim.mjs`, RUNS 12-16)
- Bran+Wren lv1, no upgrades: Easy 16/16 · Normal 14/16 · Hard 0/16 (dies on nights 6-7).
- No heroes: Normal 11/12 · Hard 0/12. Kael+Lyra lv1 (SSR): Hard 7/12.
- Bran+Wren lv10 2 stars + upgrades (roots 2, kindle 2, mastery 3, axes 2, wards 2; ~3200 embers, ~9 Normal wins): Hard 11/12.
- The bot feeds and builds very well; humans will find Normal harder.

## Code
`src/data.js` (all numbers), `src/sim.js` (pure sim, plain-JSON state, saved at dawn), `src/bot.js`, `src/meta.js` (save `hollowfire.meta.v1`, run `hollowfire.run.v1`, summon/level/upgrades), `src/render.js` (Three.js; a darkness shader patched into every material darkens everything outside the light circles; instanced flames/spiders/villagers/trees/bars; baked buildings), `src/models.js` (KayKit Adventurers/Skeletons + Quaternius ghost/demon, CC0, from Dunebow's processed assets; shaman = Mage with code-built skull mask, horns and feather collar), `src/ui.js` (`hf-` classes), `src/main.js` (loop, input, saves, updates), `src/audio.js`. CSS in `index.html`. Build `npm install && npm run build`; icons `node tools/make_icon.mjs`.
**Tests** (serve `dist/` on :8124): `tests/shots.mjs` (ONLY=L,M,S landscape sizes with safe areas; STEPS=...), `tests/play.mjs` (bot plays a full run in the browser at 3x), `tests/bestiary.mjs` (every monster on screen).
- GLSL gotcha: never use `smoothstep(a, b, x)` with a > b (undefined; broke on SwiftShader). Use `1.0 - smoothstep(b, a, x)`.

## Ideas / next
More maps (snow, swamp), endless nights, more heroes per rarity, hero gear, villager jobs, daily quests, rally flag for heroes.
