# Where to find things

The game code is split into folders, one for each part of the game.
Each file starts with a comment saying what it does.

| Folder     | What's in it |
|------------|--------------|
| `core/`    | The basics: settings and game state (`config.js`), how hard each stage is (`difficulty.js`), Endless mode after you win (`endless.js`, with its stage twists), your settings (`settings.js`: volumes, screen shake, gentle mode, high contrast, vibration, low detail 3D, your sidekick), installing the game as an app and playing offline (`install.js`, which starts `../sw.js`; the app's name and icon are in `../manifest.webmanifest` and `../icons/`), what's saved in the browser (`save.js`: high score, freed animals, your saved game), the camera, what happens each frame (`update.js`, `draw.js`), and the game loop (`main.js`). |
| `shared/`  | Small tools that every part of the game uses: math, sound, music (`music.js`: tunes made by code, no files), vibration on phones and controllers (`rumble.js`), effects, shapes, the grid, collision, movement, flying things. |
| `world/`   | The map and everything in it: building the map, stage themes and their special ground (ice, kelp, lava), special rooms (nests, secret rooms, traps, dark rooms), fog, sea urchins, pickups (ice, chili, butter, bubble shield), fish snacks (`snacks.js`), the treasure chest, the stairs to the next stage, and each stage's side goal (`goals.js`). |
| `player/`  | You: moving, getting hurt, weapons, and the animals you can be (`animals.js`, then one file per animal: `penguin.js`, `seal.js`, `puffin.js`, `octopus.js`, `turtle.js`, `orca.js`, each with its special skill; switching animals mid-game is `switchAnimal`, from the pause menu), and your sidekick: a freed animal that follows you and helps (`sidekick.js`). |
| `input/`   | Controls: the keyboard, the touch screen, the mouse (`mouse.js`) and game controllers (`gamepad.js`). |
| `enemies/` | Shrimp: each kind (mantis, pistol, hermit, the pufferfish, and the eel that hides in walls) has its own file. `kinds.js` lists them all. Shrimp noticing and chasing you is `notice.js`. Glowing champion shrimp (armored, speedy, splitter) are `champions.js`. |
| `boss/`    | The bosses (Prawn King, Jellyfish Queen, Lobster Emperor), their bubbles, and the cages they keep animals in. The mini bosses are giant shrimp in `enemies/giants.js`. |
| `view3d/`  | The 3D views: the same game, drawn in 3D or seen through your animal's eyes (V: 2D, 3D, first person). First person's controls (up = forward, left / right = turn, mouse look, and the aim help that locks onto shrimp near the middle) are in `first-person.js`. The rules stay 2D; each frame, `scene3d.js` moves 3D models to where things are. Models are built from simple shapes (`kit3d.js`, which also gives the animals their cartoon look: big eyes, rosy cheeks, outlines): animals in `animals3d.js`, shrimp and bosses in `creatures3d.js`, the map in `world3d.js` (with starfish, coral and shells on the floor, and bubbles, snow or sparks in the air, from `decor3d.js`), items and effects in `things3d.js`. Uses Three.js (free, in `../lib/three`), only loaded when you switch to 3D. |
| `ui/`      | Things drawn on top of the game: the title screen (pick your animal), the victory screen, the "how to play" guide and first-time lessons, pause menu, menu screens (`menus.js`: settings, trophies and the Endless shop, `shop.js`), trophies (`achievements.js`), game-over screen, HUD, minimap, tips, touch buttons, and fitting the game to the screen. |

Files that only draw something end in `-draw.js` (like `penguin-draw.js`).

## Common changes

| I want to...                        | Look in |
|-------------------------------------|---------|
| Change an animal's health or speed  | its file in `player/` (like `seal.js`) |
| Add a new animal                    | a new file in `player/` that calls `defineAnimal()` (copy `seal.js`) |
| Change what gets saved              | `core/save.js` |
| Add a treasure chest upgrade        | `world/chest.js` (the `UPGRADES` list: 3 random ones are offered, you pick 1) |
| Add a new pickup                    | `world/pickups.js` (the `ITEM_TYPES` table) |
| Add a new kind of shrimp            | a new file in `enemies/` that calls `defineKind()` (copy `pistol.js`) |
| Change how big the maps are         | `world/map.js` (the numbers at the top) |
| Make the game easier or harder      | `core/difficulty.js` (the `DIFFICULTY` table; Endless mode: `ENDLESS_RAMP`) |
| Change Endless mode                 | `core/endless.js` (bosses get tougher: `ENDLESS_TOUGHER`) |
| Change a stage theme's colors       | `world/themes.js` (the `THEMES` table: also the wall tops `cap` / `lump` and floor `speck`) |
| Change the floor decorations        | `world/decor.js` (what goes where, for 2D and 3D) |
| Change the 3D sky and scenery       | `view3d/sky3d.js` (colors: `sky`, `rays` and `scenery` in `world/themes.js`) |
| Change how ice, kelp or lava work   | `world/ground.js` |
| Change nests, traps, secret rooms   | `world/rooms.js` |
| Add a tip                           | `ui/hints.js` (the `HINTS` list) |
| Change the "how to play" guide      | `ui/tutorial.js` (the `TUTORIAL_PAGES` list) |
| Add a first-time lesson             | `ui/lessons.js` (a page, and a line in `LESSONS`) |
| Show a big banner                   | call `showBanner("TITLE", "smaller line")` (`ui/banner.js`) |
| Change a sound                      | `shared/sound.js` |
| Change the music                    | `shared/music.js` (the `MUSIC_TRACKS` table) |
| Add a trophy                        | `ui/achievements.js` (the `TROPHIES` list) |
| Change the Endless shop             | `ui/shop.js` (the `SHOP_ITEMS` list) |
| Add a side goal                     | `world/goals.js` (the `GOALS` list) |
| Change what sidekicks do            | `player/sidekick.js` (the `SIDEKICK_MOVES` table) |
| Change champion shrimp              | `enemies/champions.js` (the `CHAMPIONS` table) |
| Change a vibration                  | `shared/rumble.js` (the `RUMBLES` table) |
| Change the app's name or icon       | `../manifest.webmanifest` and `../icons/` |
| Add a setting                       | `core/settings.js`, and a row in `ui/settings-menu.js` |
| Change how something looks in 3D    | `view3d/` (like `animals3d.js` for the animals) |
| Move the 3D camera                  | `view3d/scene3d.js` (`CAMERA_HEIGHT`, `CAMERA_BACK`) |

When you add a new file, also add it to `index.html`. The order there matters:
a file can only use things from the files above it while it's loading.
