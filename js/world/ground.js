// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  GROUND: patches of special ground, depending on the stage's theme
//  (world/themes.js):
//    ice   - the penguin slides: faster, but slow to turn and to stop
//    kelp  - hide in it: mantis and pistol shrimp can't see you
//    lava  - burns you (diving, bouncing or flying over it is safe). Shrimp don't mind it.
//
//  Patches only go where a tile AND all 8 tiles around it are open, so
//  they never cover a corridor or a doorway: there's always a way around.
//  The ground is its own layer, ground[row][col], separate from the map
//  tiles, so a tile can be floor AND ice at the same time.
//  Loaded before world/map.js, because building a map lays the ground.
// =====================================================================

// Each kind of ground:
//   patchSize  smallest and biggest patch (tiles)
//   keepAway   no patches this close to where the penguin starts (tiles)
//   minimap    its color on the minimap
const GROUND_TYPES = {
  ice:  { patchSize: [8, 18], keepAway: 0, minimap: "#9fd8f5" },
  kelp: { patchSize: [5, 12], keepAway: 0, minimap: "#2e8b57" },
  lava: { patchSize: [3, 7],  keepAway: 5, minimap: "#ff6a2b" },
};
const TILES_PER_PATCH = 150;  // one patch for about every 150 tiles of map...
const PATCH_AMOUNT = [0.6, 1.5]; // ...times a random amount, so some stages have lots and some a little
const ICE_TOP_SPEED = 1.7;    // on ice you can slide this many times faster than you walk
const ICE_GRIP = 0.05;        // how quickly you can change speed on ice (1 = instantly)
const LAVA_DAMAGE = 1;

let ground = []; // ground[row][col] = "ice", "kelp", "lava" or null

// Lay the ground for a new map. (Called by buildMap in world/map.js.)
function buildGround() {
  ground = makeGrid(map[0].length, map.length, () => null);
  const type = theme.ground;
  if (!type) return;
  const info = GROUND_TYPES[type];

  let start = null;
  forEachTile((tile, col, row) => { if (tile === "P") start = { col, row }; });

  // Can this tile get special ground? Only in the open middle of a room,
  // not on the key, chest or start, and not too close to the start.
  const canCover = (col, row) => {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const tile = map[row + dr] && map[row + dr][col + dc];
        if (!tile || isSolid(tile)) return false; // shared/collision.js
      }
    }
    if ("PKTG".includes(map[row][col]) || isHidden(col, row)) return false; // (not in a secret room: world/rooms.js)
    return !start || manhattan(col, row, start.col, start.row) > info.keepAway;
  };

  const spots = [];
  forEachTile((tile, col, row) => { if (canCover(col, row)) spots.push({ col, row }); });
  const amount = PATCH_AMOUNT[0] + Math.random() * (PATCH_AMOUNT[1] - PATCH_AMOUNT[0]);
  const patches = Math.max(2, Math.round((map.length * map[0].length * amount) / TILES_PER_PATCH));
  for (let i = 0; i < patches && spots.length > 0; i++) {
    growPatch(randomItem(spots), randInt(info.patchSize[0], info.patchSize[1]), type, canCover);
  }
}

// Spread a patch out from one tile, one random neighbor at a time, so it
// comes out as a natural-looking blob.
function growPatch(seed, size, type, canCover) {
  const patch = [seed];
  ground[seed.row][seed.col] = type;
  for (let tries = 0; patch.length < size && tries < size * 10; tries++) {
    const from = randomItem(patch);
    const [dc, dr] = randomItem([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const col = from.col + dc;
    const row = from.row + dr;
    if (ground[row] && ground[row][col] === null && canCover(col, row)) {
      ground[row][col] = type;
      patch.push({ col, row });
    }
  }
}

// What ground is at this tile, or under this thing? (null = plain floor)
function groundAt(col, row) {
  return (ground[row] && ground[row][col]) || null;
}
function groundUnder(thing) {
  const t = tileOf(thing);
  return groundAt(t.col, t.row);
}


// ---------------------------------------------------------------------
// THE RULES
// ---------------------------------------------------------------------

// ICE: called by updatePlayer (player/player.js) with where the keys want
// to go. On ice, the penguin's speed only changes a little each frame:
// it builds up to a fast slide, and keeps sliding after you let go.
function slideOnIce(want) {
  if (groundUnder(player) !== "ice") {
    player.slideX = want.dx;
    player.slideY = want.dy;
    return want;
  }
  player.slideX += (want.dx * ICE_TOP_SPEED - player.slideX) * ICE_GRIP;
  player.slideY += (want.dy * ICE_TOP_SPEED - player.slideY) * ICE_GRIP;
  if (Math.abs(player.slideX) < 0.05) player.slideX = 0; // close enough to stopped
  if (Math.abs(player.slideY) < 0.05) player.slideY = 0;

  if (frameCount % 6 === 0 && (player.slideX || player.slideY)) {
    const c = centerOf(player);
    burst(c.x, c.y + 8, "#e8f8ff", 1, 0.5); // a little ice spray
  }
  return { dx: player.slideX, dy: player.slideY };
}

// KELP: is this thing hiding in kelp? Mantis and pistol shrimp check this
// before they attack (enemies/mantis.js, enemies/pistol.js).
function hiddenInKelp(thing) {
  return groundUnder(thing) === "kelp";
}

// LAVA: called every frame from core/update.js.
function updateGround() {
  if (groundUnder(player) !== "lava" || playerIsSafe()) return; // diving, flying... over it is fine
  const t = tileOf(player);
  const hot = tileCenter(t.col, t.row);
  const c = centerOf(player);
  burst(c.x, c.y + 6, "#ff9800", 10, 2);
  // Knocked back away from the middle of the lava tile.
  hurtPlayer({ x: hot.x - 1, y: hot.y - 1, size: 2 }, LAVA_DAMAGE, "Hot hot hot! Lava burns!"); // player/player.js
}

// Is there this kind of ground on screen (somewhere you've explored)?
// (For the tips in ui/hints.js.)
function groundOnScreen(type) {
  return anyVisibleTile((col, row) => groundAt(col, row) === type && isExplored(col, row)); // core/camera.js, world/fog.js
}


// ---------------------------------------------------------------------
// DRAW
// ---------------------------------------------------------------------

// One tile's special ground, drawn on top of the floor.
// (Called for each tile by drawMap in world/map-draw.js.)
function drawGround(type, col, row) {
  const x = col * TILE;
  const y = row * TILE;
  if (type === "ice") {
    ctx.fillStyle = "rgba(200, 235, 255, 0.5)";
    ctx.fillRect(x, y, TILE, TILE);
    // A couple of shiny streaks, in a different spot on each tile
    const k = (col * 7 + row * 13) % 4;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 5 + k * 3, y + 22 - k);
    ctx.lineTo(x + 13 + k * 3, y + 14 - k);
    ctx.moveTo(x + 18 - k, y + 27);
    ctx.lineTo(x + 23 - k, y + 22);
    ctx.stroke();
  } else if (type === "kelp") {
    ctx.fillStyle = "rgba(10, 60, 30, 0.5)"; // dark, shady seabed (the fronds come later)
    ctx.fillRect(x, y, TILE, TILE);
  } else if (type === "lava") {
    ctx.fillStyle = "#b03a1e";
    ctx.fillRect(x, y, TILE, TILE);
    const glow = 0.55 + Math.sin(frameCount * 0.08 + col + row * 2) * 0.2;
    ctx.fillStyle = "rgba(255, 140, 0, " + glow + ")";
    ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
    // Now and then, a bubble grows and pops
    const bubble = (frameCount + col * 17 + row * 31) % 90;
    if (bubble < 30) {
      ctx.fillStyle = "rgba(255, 225, 130, 0.85)";
      drawEllipse(x + 8 + (col * 5) % 16, y + 9 + (row * 7) % 14, 1 + bubble / 10, 1 + bubble / 10);
    }
  }
}

// Kelp fronds, drawn ON TOP of the shrimp and the penguin, so anything
// standing in the kelp looks hidden. (Called from core/draw.js.)
function drawKelpFronds() {
  if (theme.ground !== "kelp") return;
  ctx.strokeStyle = "rgba(46, 160, 87, 0.8)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  anyVisibleTile((col, row) => {
    if (groundAt(col, row) !== "kelp") return false;
    const x = col * TILE;
    const y = row * TILE;
    for (let i = 0; i < 3; i++) {
      const baseX = x + 6 + i * 10;
      const sway = Math.sin(frameCount * 0.04 + col + row + i) * 4;
      ctx.beginPath();
      ctx.moveTo(baseX, y + TILE);
      ctx.quadraticCurveTo(baseX + sway, y + TILE / 2, baseX + sway * 1.5, y + 2);
      ctx.stroke();
    }
    return false; // keep going through every tile
  });
  ctx.lineCap = "butt";
}
