[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/jarvis-yim/openworld-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/jarvis-yim/openworld-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# Emberfall Vale

An original open-world adventure in one big living valley, built as static
files for a desktop browser. No network requests, no assets to load — every
tree, house, landmark and villager is drawn on a canvas at runtime.

You arrive in Emberbrook Village as three sun shards fall across the vale.
Gather them, run deliveries from the lighthouse to the snowy observatory,
drive the trail cart to Mirror Lake Harbor, and finally light the Ember
Shrine. The whole valley stays open the entire time: leave the road whenever
you like, or follow the gold route the game plots along real roads.

## The world

- A 3800 × 2600 valley, far larger than the viewport, with a following camera
- Distinct regions: Snowfall Heights, the Pinewood, Vale Meadow, the Amber
  Flats, Riverbend and the Mirror Lake shore, each named as you enter it
- Eight named landmarks joined by roads and two river bridges:
  Emberbrook Village, Grainwind Mill, Ember Keep, Starfall Observatory,
  Ember Shrine, Mirror Lake Harbor, Gullcry Lighthouse, Thistledown Farm
- A river running down to Mirror Lake, with a dock, boats and lily pads
- Villagers wandering the square, sheep at the farm, deer in the woods,
  birds overhead, chimney smoke, a turning windmill and a sweeping
  lighthouse beam; a day clock tints dawn, dusk and night
- Deterministic seeded generation: the same valley every visit

## Tasks

1. **Gather the Sun Shards** — three shards scattered across the vale
2. **Deliver the Keeper's Parcel** — east along the coast road to the lighthouse
3. **Star Chart for the Observatory** — north past Ember Keep into the snow
4. **Drive to Mirror Lake Harbor** — you must arrive in the trail cart
5. **Light the Ember Shrine** — carry the harbor ember east to the crystal

Coins line the roads, hearts hide at landmarks, and bramble thickets bite.
Finishing all five tasks shows your final score, coins and time — then the
vale is yours to roam freely.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move (walk or drive) |
| Shift | Sprint (drains stamina) |
| E | Enter / leave the trail cart |
| M | World map: landmarks, roads and your gold route |
| Click | Plant a waypoint flag (works on the minimap and world map too) |
| H | Help and task list |
| P / Esc | Pause |
| N | Toggle sound |
| Enter | Start / keep exploring after the ending |
| R | Play again from the ending screen |

The minimap, the world map and the dotted gold line in the world all show
the same routed path: the game runs Dijkstra over its road graph, so the
route genuinely follows roads and bridges instead of cutting across fields.

## Running it

Open `game/index.html` in a desktop browser — it works from `file://`.
Or serve it locally with Node 22:

```sh
node serve.ts        # then visit the printed local address
```

`node main.ts` copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR`
(default `/output`) and writes `dossier.json` using the vendored make.fun
library in `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — page shell and styles
- `game/src/world.js` — seeded valley: terrain, roads, landmarks, route graph
- `game/src/render.js` — canvas rendering of the world and everyone in it
- `game/src/hud.js` — task panel, minimap, world map, overlay screens
- `game/src/game.js` — state, input, movement, driving, tasks, sound
- `screenshots/` — four staged renders (`?shot=1` … `?shot=4`, see `shots.json`)
- `main.ts`, `serve.ts` — entry builder and tiny static server
- `vendor/makefun-game.ts` — vendored make.fun dossier library

## License

MIT — see `LICENSE`.
