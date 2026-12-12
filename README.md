# VEINRUN: escape the sleeping giant

![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/ahcay73/veinrun-maze-20261212/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/ahcay73/veinrun-maze-20261212/reward.svg)

Entry for the make.fun bounty
[Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200).

You are a rogue microbe inside a sleeping giant. Descend **100 floors**
through **5 organ biomes** (Intestine, Bloodstream, Lung Tissue, Bone
Marrow, Brain Core), steal its DNA, defeat its **5 guardians**, and wake
it up.

## Counted systems

- 100 floors, 20 per biome, seeded and deterministic
- 4 maze algorithms: recursive backtracker, Prim, Kruskal, recursive division
- 8 immune enemy types: chase, dash, shoot, patrol and wander behaviors
- 5 guardians with 3 phases each, locking the exit pore
- 6 trap kinds, 4 collectible kinds, 12 mutations x 3 tiers
- 14 quests, 28 achievements, 90 named decorations (18 per biome)
- 24 synthesized sound cues (WebAudio, no audio files), 16 particle types
- 4 difficulties (Casual, Standard, Septic, Plague permadeath)
- Minimap that fills as you explore, timed and counted runs
  (timer, steps, DNA, kills, score), title / help / pause / mutation /
  summary screens, localStorage bests and achievements

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# open http://localhost:8080
```

Controls: WASD / arrows / hold mouse / swipe / gamepad stick to swim,
Space or click for the enzyme pulse, P pause, H help, M mute,
1-4 difficulty on the title screen, 1-3 to choose a mutation.

Screenshot scenes (deterministic): `game/index.html?shot=start&seed=1`,
`?shot=play`, `?shot=boss`, `?shot=end`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
the vendored make.fun game library in `vendor/makefun-game.ts`.

## Layout

- `game/src/data.js` - every counted system as data tables
- `game/src/maze.js` - the 4 maze algorithms, BFS fields
- `game/src/engine.js` - run rules, floors, quests, achievements
- `game/src/entities.js` - player, 8 enemies, 5 guardians, projectiles
- `game/src/render.js` - living-organ canvas renderer
- `game/src/hud.js` - counted run HUD, filling minimap, quest tracker
- `game/src/screens.js` - title, help, pause, mutation, summary
- `game/src/input.js` - keyboard, mouse, touch, gamepad
- `game/src/audio.js` - 24 synthesized cues
- `game/src/particles.js` - 16 particle types, pooled
- `game/src/random.js` - seeded deterministic RNG
- `game/src/save.js` - localStorage persistence
- `game/src/main.js` - boot, fixed-step loop, screenshot scenes

MIT licensed. Original theme, art, sounds and names; no external assets
and no network requests.
