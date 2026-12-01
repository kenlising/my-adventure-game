# Where to find things

The game code is split into folders, one for each part of the game.
Each file starts with a comment saying what it does.

| Folder     | What's in it |
|------------|--------------|
| `core/`    | The basics: settings and game state (`config.js`), the camera, what happens each frame (`update.js`, `draw.js`), and the game loop (`main.js`). |
| `shared/`  | Small tools that every part of the game uses: math, sound, effects, shapes, the grid, collision, movement, flying things. |
| `world/`   | The map and everything in it: building the map, stage themes and their special ground (ice, kelp, lava), fog, sea urchins, pickups (ice, chili, butter), the treasure chest, and the stairs to the next stage. |
| `player/`  | The penguin: moving, diving, getting hurt, its weapons, and how it's drawn. |
| `input/`   | Controls: the keyboard and the touch screen. |
| `enemies/` | Shrimp: each kind (mantis, pistol, hermit) has its own file. `kinds.js` lists them all. |
| `boss/`    | The Prawn King and his bubbles. |
| `ui/`      | Things drawn on top of the game: the HUD, minimap, title/pause/game-over screens, tips, touch buttons, and fitting the game to the screen. |

Files that only draw something end in `-draw.js` (like `penguin-draw.js`).

## Common changes

| I want to...                        | Look in |
|-------------------------------------|---------|
| Change how fast the penguin walks   | `player/player.js` |
| Add a treasure chest upgrade        | `world/chest.js` (the `UPGRADES` list) |
| Add a new pickup                    | `world/pickups.js` (the `ITEM_TYPES` table) |
| Add a new kind of shrimp            | a new file in `enemies/` that calls `defineKind()` (copy `pistol.js`) |
| Change how big the maps are         | `world/map.js` (the numbers at the top) |
| Change a stage theme's colors       | `world/themes.js` (the `THEMES` table) |
| Change how ice, kelp or lava work   | `world/ground.js` |
| Add a tip                           | `ui/hints.js` (the `HINTS` list) |
| Change a sound                      | `shared/sound.js` |

When you add a new file, also add it to `index.html`. The order there matters:
a file can only use things from the files above it while it's loading.
