// =====================================================================
//  SEA URCHINS (from stage 2): purple spiky balls stuck to the floor
//  (tile "U" on the map). Nobody can walk through one (like a wall),
//  and they prick:
//    - the penguin, if it bumps into one (diving is safe)
//    - a mantis shrimp that charges into one (ouch!)
//    - a shrimp that gets knocked flying into one
//  So: stand behind an urchin and let a mantis charge at you!
//
//  Loaded before world/map.js, because the map generator places them.
// =====================================================================

const URCHIN_FIRST_STAGE = 2;
const URCHINS_PER_STAGE = 2;      // 2 on stage 2, 4 on stage 3, ...
const MAX_URCHINS = 12;
const URCHIN_SAFE_DISTANCE = 5;   // none within this many steps of the start
const URCHIN_DAMAGE = 1;          // to the penguin
const URCHIN_SHRIMP_DAMAGE = 3;   // to a shrimp that crashes into one

// How many urchins a stage has.
function urchinCountFor(stageNumber) {
  return stageCount(stageNumber, URCHIN_FIRST_STAGE, MAX_URCHINS / URCHINS_PER_STAGE) * URCHINS_PER_STAGE;
}

// Map generator step: put urchins on floor tiles the penguin can reach.
// Only in open floor (all 8 tiles around are floor), so an urchin can
// never block a corridor or a doorway, and they stay spread out.
function placeUrchins(grid, reach, count) {
  const spots = [...reach.values()].filter(spot =>
    spot.steps >= URCHIN_SAFE_DISTANCE && surroundedByFloor(grid, spot.col, spot.row)
  );
  shuffle(spots);
  const placed = [];
  for (const { col, row } of spots) {
    if (placed.length >= count) break;
    if (placed.some(p => manhattan(p.col, p.row, col, row) < 4)) continue;
    grid[row][col] = "U";
    placed.push({ col, row });
  }
}

// Is this tile, and all 8 tiles around it, plain floor?
function surroundedByFloor(grid, col, row) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!grid[row + dr] || grid[row + dr][col + dc] !== ".") return false;
    }
  }
  return true;
}

// Is a box at (x, y) touching an urchin? "reach" grows the box by that
// many pixels, so 1 = right up against it. Returns the urchin (as a
// thing with x, y and size, so knockback knows where it is) or null.
// (Checking the 4 corners is enough for things no bigger than a tile.)
function urchinTouching(x, y, size, reach = 0) {
  const low = -reach;
  const high = size - 1 + reach;
  for (const [dx, dy] of [[low, low], [high, low], [low, high], [high, high]]) {
    const col = Math.floor((x + dx) / TILE);
    const row = Math.floor((y + dy) / TILE);
    if (map[row] && map[row][col] === "U") return { x: col * TILE, y: row * TILE, size: TILE };
  }
  return null;
}


// ---------------------------------------------------------------------
// UPDATE
// ---------------------------------------------------------------------

// The penguin bumped into an urchin? (Called every frame from core/update.js.)
function updateUrchins() {
  if (player.invincibleTime > 0 || player.diveTime > 0) return; // diving is safe
  // Walking stops up to one step short of a wall, so "touching" means
  // within one step (player.speed pixels) of the urchin.
  const urchin = urchinTouching(player.x, player.y, player.size, player.speed);
  if (urchin) hurtPlayer(urchin, URCHIN_DAMAGE, "Ouch! Sea urchins are spiky!"); // player/player.js
}

// A shrimp crashed (or got knocked) into an urchin.
function spikeShrimp(shrimp) {
  if (shrimp.gone) return;
  const c = centerOf(shrimp);
  floatText(c.x, c.y - 12, "SPIKED!", "#d98cf5");
  damageShrimp(shrimp, URCHIN_SHRIMP_DAMAGE); // enemies/combat.js (gives points if it's defeated)
  if (shrimp.gone && shrimp.state !== "buttered") message = "A shrimp crashed into a sea urchin!";
}

// Is there an urchin on screen? (For the hint in ui/hints.js.)
function urchinOnScreen() {
  const firstCol = Math.max(0, Math.floor(camera.x / TILE));
  const lastCol = Math.min(map[0].length - 1, Math.floor((camera.x + camera.w) / TILE));
  const firstRow = Math.max(0, Math.floor(camera.y / TILE));
  const lastRow = Math.min(map.length - 1, Math.floor((camera.y + camera.h) / TILE));
  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      if (map[row][col] === "U" && isExplored(col, row)) return true; // world/fog.js
    }
  }
  return false;
}


// ---------------------------------------------------------------------
// DRAW: one urchin on its tile, top-left corner at (x, y).
// Called from world/map-draw.js.
// ---------------------------------------------------------------------
function drawUrchin(x, y) {
  const cx = x + TILE / 2;
  const cy = y + TILE / 2 + 1;

  // Shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  drawEllipse(cx, cy + 10, 11, 3);

  // Spikes all around, slowly waving
  const wave = Math.sin(frameCount * 0.05 + x * 0.1) * 0.12;
  ctx.strokeStyle = "#2c0b3f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + wave;
    ctx.moveTo(cx + Math.cos(angle) * 6, cy + Math.sin(angle) * 6);
    ctx.lineTo(cx + Math.cos(angle) * 14, cy + Math.sin(angle) * 13);
  }
  ctx.stroke();

  // Round purple body with a shine
  ctx.fillStyle = "#7d3c98";
  ctx.strokeStyle = "#2c0b3f";
  ctx.lineWidth = 1.5;
  outlinedEllipse(cx, cy, 8, 7);
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  drawEllipse(cx - 3, cy - 3, 3, 2);
}
