# Hollowfire — project brief

Dark-forest survival + camp building + hero collection, stylised 3D in Three.js, **landscape only**, played on the user's iPhone 18 Pro Max. Inspired by an "Age of Spirits" ad (blue fire ring, swarms in the dark, campfire tribe, SSR hero cards); everything is original. v0.2 adds an App Store style F2P meta, **in-game currency only** (no real money, no in-run boosts or gem revives). Working rules: short phone-friendly answers, OK before big features or balance changes, sim results for Easy/Normal/Hard after balance changes, test headlessly at phone sizes, no emojis, saves must survive updates. The user is colour-blind: monster bars yellow on black, friendly bars green.

## Builds
- **Home-screen app:** https://madebyjoao.github.io/hollowfire-play/ (public repo `madebyjoao/hollowfire-play`, Pages main/root). After committing source: `npm run build && sh tools/pages_push.sh`. Offline via `dist/sw.js` (precaches page, `app.js?v=<hash>`, icons, .glb, ui png, fonts). The app checks `index.html?check=` on launch, on return and every 5 min; reloads on menus, waits until home during a run.
- **Artifact "Hollowfire"** (slug `b9b8d78e-7aeb-484c-923b-93386d8866ef`): `publish_files` `dist/index.html`, `app.js`, `manifest.json`, `icon-180.png`, `assets/models.js` (packed core models, base64), `assets/m/c_*.js` (one per character), `assets/ui/*.png`, `assets/fonts/*.woff2`. Artifacts can't serve .glb, so the packed .js versions are used there.
- **Source:** private repo `madebyjoao/hollowfire`. Bump `VERSION` in `src/data.js` each release.

## Assets (all CC0) — `node tools/build_assets.mjs`
Kits cloned to `/home/claude/kits`: GeorgeQLe/assets-kaykit-3d-characters and -props (KayKit Adventurers, Skeletons, extra characters, weapons), KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 (buildings: tent, homes, lantern posts, towers, shrine, church, lumbermill, well), trebeljahr/quaternius-showcase (spider, bonfire), tilakverse-assets Quaternius Stylized Nature MegaKit (trees, bushes, grass, rocks, flowers). Pipeline: gltf-transform merge, dedup, prune, webp 512 textures, meshopt; animation clips shared in `anim_medium.glb` / `anim_large.glb` (rotations + hips translation only). UI portraits/icons are rendered from the models: `tools/make_ui.mjs` (serve a copy in /home/claude/uigen on :8126). Model gallery: `tools/gallery`.

## Game (v0.2.0)
- **Campaign**: 3 chapters x 10 stages — Hollow Wood, Bone Marsh, Frostfang (own tree sets / tint). Nights per stage 3-7 (`NIGHTS_BY_K`). Bosses on stage 5 and 10 of each chapter (Colossus, Brood Mother, Necromancer, Frost Golem; 10s pair two). Waves are a threat budget (`wavePlan`). Stars: 1 clear + fire never under 40% + no buildings lost. Easy / Normal / Hard (Hard unlocks after Normal clear).
- **Run** (unchanged core): keep the Hollowfire's fuel above 0; light burns and slows monsters; villagers chop lit trees; build on 16 plots (Hut, Lantern, Watchtower, Spirit Shrine, Lumber Mill, Ember Well); shaman joystick + Spirit Ring; Feed = wood to fuel.
- **Monsters**: Gloom Spider, Husk, Bone Stalker, Grave Caster (ranged), Shade, Dire Wolf, Bone Brute, Hollow Fiend (ranged) + 4 bosses.
- **Heroes (15)**: R Bran, Wren, Sly, Garrick · SR Mira, Sable, Corvin, Thorne, Elder · SSR Kael, Ember, Seraph, Fenrir, Mordra, Vex. Level 1-60 (gold), stars 1-6 (shards), 4 gear slots (weapon, armor, shield, charm; rarities C/R/E/L/M, merge 3 to upgrade, level with stones). Power rating per hero and team; stages show recommended power.
- **Currencies**: gold, gems, summon scrolls, forge stones, hero shards.
- **Loops**: chests (wood free every 4h / silver / gold), summon altar (300 gems or scroll; x10 2700; R 62 / SR 31 / SSR 7%, SSR pity 30), shop (daily deals, limited offers, gold packs), camp AFK income (12h cap), 7-day login calendar, 5 daily quests + bonus chest, 30-tier Spirit Pass (premium track 1200 gems), Tribe upgrades in gold (Third Hero slot 6000).
- **Saves**: meta key still `hollowfire.meta.v1` (v2 format; `migrate1` converts v0.1 saves), run `hollowfire.run.v1` (sim v2; old run saves are dropped).

## Balance v0.2 (`tools/sim_rec.mjs`: bot team at just above recommended power, 6-8 runs)
| Stage | Rec | Easy | Normal | Hard |
|---|---|---|---|---|
| 1-1 | 600 | 8/8 | 8/8 | 8/8 |
| 1-5 | 1020 | 8/8 | 8/8 | 8/8 |
| 1-10 | 2240 | 8/8 | 8/8 | 4/8 |
| 2-5 | 3030 | 8/8 | 7/8 | 0/8 |
| 2-10 | 6650 | 8/8 | 6/8 | 0/8 |
| 3-5 (3 heroes) | 9000 | 6/6 | 6/6 | 1/6 |
| 3-10 (3 heroes) | 19740 | 6/6 | 6/6 | 3/6 |
Hard is meant to need power well above recommended. Chapter 3 expects the third hero slot (2 heroes max out at ~16900 power). The stage card shows recommended x0.7 Easy / x1.45 Hard.

## Code
`src/data.js` (all numbers, heroes, gear, chapters, stage scaling, rewards), `src/sim.js` (pure sim v2), `src/bot.js`, `src/meta.js` (F2P economy), `src/render.js` (Three.js: darkness shader via onBeforeCompile with light-circle uniforms, tree dither fade near camera, instanced nature, bloom + vignette composer, PCF shadows on High), `src/models.js` (GLTF + meshopt, SkeletonUtils clones, clip map), `src/ui.js` (home hub, pages, modals, HUD), `src/main.js`, `src/audio.js`. CSS + bundled fonts (Lilita One, Nunito) in `index.html`.
**Tests** (serve `dist/` on :8124 with `tools/serve.sh`): `tests/meta.mjs` (economy), `tests/input.mjs` (stale touch, Nova with joystick held, down countdown), `tests/offline.mjs`, `tests/play.mjs` (bot plays stage 1 in browser), `tests/shots.mjs` (ONLY=L,M,S; every page + HUD + end screen). SwiftShader is ~1 s/frame on High, so tests use gfx Low.

## Gotchas
- GLSL: never `smoothstep(a, b, x)` with a > b; use `1.0 - smoothstep(b, a, x)`.
- Merged glTF node names get `_N` suffixes: strip them from animation track names.
- Meshopt-quantized int16 positions must be dequantized before baking transforms into instanced geometry.
- Keep DOM ids unique (page containers end in `v`: `hf-mapv`, `hf-shopv`…; HUD heroes `hf-hudh`).
- iOS drops clicks during multi-touch: in-run buttons fire on pointerdown; reset stale touches.
- Don't serve the whole home folder over http (blocked); serve small copy folders.

## Ideas / next
More chapters, endless mode, guild-style events, hero skins, villager jobs, rally flag for heroes.
