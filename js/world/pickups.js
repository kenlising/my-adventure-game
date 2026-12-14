// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PICKUPS: ice cubes, chili peppers, and butter.
//  They appear at random spots the penguin can walk to, and come back
//  somewhere new a while after you pick them up.
//    Ice cubes - throw them to freeze shrimp
//    Chili     - breathe fire for a while, cooks shrimp into chili shrimp
//    Butter    - shrimp scatter and hide; touch one to butter it
//    Bubble shield - (from stage 3, rarer) blocks the next hit
//  Needs the shared/ files, the enemies/ files and player/weapons.js to be loaded first.
// =====================================================================

const ITEM_MIN_DISTANCE = 6;   // items appear at least this many tiles from the penguin

// Every kind of item, described in one place:
//   count        how many of them can be on the map at once
//   firstDelay   frames before the first one appears
//   respawnDelay frames before it comes back after being picked up (a bit
//                quicker on easy stages: core/difficulty.js)
//   color        for its sparkles and its minimap dot
//   appear       the message when one shows up
//   collect()    what happens when you pick one up
//   draw(x, y)   how it looks (centered at x, y)
//   waitWhile()  (optional) don't count down while this is true
const ITEM_TYPES = {
  ice: {
    count: 3, firstDelay: 60, respawnDelay: 600,          // 1s, then 10s after pickup
    color: "#aee6ff", appear: "Some ice cubes appeared!",
    collect: collectIce, draw: drawIcePickup,
  },
  chili: {
    count: 2, firstDelay: 240, respawnDelay: 720,         // 4s, then 12s after pickup
    color: "#ff5a36", appear: "A chili pepper appeared!",
    collect: collectChili, draw: drawChiliPickup,
  },
  butter: {
    count: 1, firstDelay: 300, respawnDelay: 900,         // 5s, then 15s after it wears off
    color: "#f7dc6f", appear: "Some butter appeared!",
    collect: collectButter, draw: drawButterPickup,
    waitWhile: () => player.butterTime > 0,               // new butter only once the old wore off
  },
  shield: {
    count: 1, firstDelay: 900, respawnDelay: 1800,        // 15s, then 30s after pickup
    color: "#9be7ff", appear: "A bubble shield appeared!",
    collect: collectShield, draw: drawShieldPickup,
    waitWhile: () => stage < SHIELD_FIRST_STAGE || player.shield > 0, // from stage 3, and only one at a time
  },
};
const SHIELD_FIRST_STAGE = 3;

// Make the actual list of pickups: "count" copies of each type.
const pickups = [];
for (const [type, info] of Object.entries(ITEM_TYPES)) {
  for (let i = 0; i < info.count; i++) {
    const firstDelay = info.firstDelay + i * 30; // copies appear a bit apart
    pickups.push({ type, firstDelay, timer: firstDelay, x: 0, y: 0, size: 24, onMap: false });
  }
}

// Take every item off the map and restart its countdown (new stage).
function resetPickups() {
  for (const item of pickups) {
    item.onMap = false;
    item.timer = item.firstDelay;
  }
}


// ---------------------------------------------------------------------
// UPDATE: called every frame from update() in core/update.js
// ---------------------------------------------------------------------
function updatePickups() {
  // Butteriness wears off over time.
  if (tick(player, "butterTime")) message = "The butter wore off.";
  warnRunningOut(player.butterTime); // player/weapons.js

  for (const item of pickups) {
    const info = ITEM_TYPES[item.type];
    if (!item.onMap) {
      if (info.waitWhile && info.waitWhile()) continue;
      item.timer -= 1;
      if (item.timer <= 0) spawnItem(item);
    } else if (touching(player, item, 4 - player.pickupReach)) { // (Magnet: world/chest.js, a bigger reach)
      item.onMap = false;
      item.timer = Math.round(info.respawnDelay * difficulty("itemWait") * twistItemWait()); // core/difficulty.js, core/endless.js
      const c = centerOf(item);
      burst(c.x, c.y, info.color, 12);
      info.collect();
    }
  }
}

function collectIce() {
  player.iceCubes += ICE_PER_PICKUP;
  if (player.weapon === "none") player.weapon = "ice";
  beep("pickup");
  message = isTouch
    ? "Ice cubes! Tap USE to throw. They freeze shrimp. SWAP switches weapons."
    : "Ice cubes! Press SPACE to throw. They freeze shrimp. Q switches weapons.";
}

function collectChili() {
  eatChili(); // player/weapons.js (plays the nom nom sound)
  message = "SPICY! Hold " + (isTouch ? "USE" : "SPACE") + " to breathe fire and make chili shrimp!";
}

function collectShield() {
  beep("bubble");
  player.shield = 1;
  message = "BUBBLE SHIELD! It blocks the next hit.";
}

function collectButter() {
  beep("pickup");
  player.butterTime = player.butterDuration;
  scatterShrimp(); // enemies/movement.js
  message = "You're all buttery! Shrimp scatter. Catch one to butter it!";
}

// Put an item on a random empty floor tile the penguin can walk to.
function spawnItem(item) {
  const spots = findFloorSpots(player, { test: spot => !itemOnTile(spot.col, spot.row) });
  // Prefer spots far from the penguin, so you have to go looking.
  let farSpots = spots.filter(spot => spot.steps >= ITEM_MIN_DISTANCE);
  if (farSpots.length === 0) farSpots = spots;
  if (farSpots.length === 0) {
    item.timer = 60; // nowhere to put it right now: try again in a second
    return;
  }

  const spot = randomItem(farSpots);
  placeOnTile(item, spot.col, spot.row);
  item.onMap = true;
  message = ITEM_TYPES[item.type].appear;
}

// Is another pickup already lying on this tile?
function itemOnTile(col, row) {
  return pickups.some(item => {
    if (!item.onMap) return false;
    const t = tileOf(item);
    return t.col === col && t.row === row;
  });
}


// ---------------------------------------------------------------------
// DRAW: called from draw() in core/draw.js
// ---------------------------------------------------------------------
function drawPickups() {
  for (const item of pickups) {
    if (!item.onMap) continue;
    const c = centerOf(item);

    // Pulsing glow so items are easy to spot
    const pulse = 12 + Math.sin(frameCount * 0.1) * 3;
    ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
    drawEllipse(c.x, c.y, pulse, pulse);
    ITEM_TYPES[item.type].draw(c.x, c.y);
    if (settings.contrast) drawContrastRing(c.x, c.y, 15, "#ffe600"); // core/settings.js: high contrast
  }
}

// Three little ice cubes in a pile
function drawIcePickup(cx, cy) {
  for (const [ix, iy] of [[-8, -2], [1, -2], [-4, -10]]) {
    ctx.fillStyle = "#aee6ff";
    ctx.fillRect(cx + ix, cy + iy, 8, 8);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.strokeRect(cx + ix + 0.5, cy + iy + 0.5, 7, 7);
  }
}

// A tilted red chili pepper with a green stem
function drawChiliPickup(cx, cy) {
  ctx.fillStyle = "#e3261c";
  drawEllipse(cx - 1, cy + 2, 10, 4, -0.6);
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  drawEllipse(cx - 3, cy + 2, 4, 1.2, -0.6);  // shine
  ctx.fillStyle = "#27ae60";
  ctx.fillRect(cx + 5, cy - 8, 3, 6);          // stem
  drawEllipse(cx + 5, cy - 3, 3, 2);           // leafy cap
}

// A shimmering bubble with a little shield inside
function drawShieldPickup(cx, cy) {
  ctx.fillStyle = "rgba(155, 231, 255, 0.35)";
  drawEllipse(cx, cy, 11, 11);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  strokeCircle(cx, cy, 11);
  ctx.fillStyle = "#5dade2";
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 5);
  ctx.lineTo(cx + 5, cy - 5);
  ctx.lineTo(cx + 5, cy);
  ctx.quadraticCurveTo(cx + 4, cy + 5, cx, cy + 7);
  ctx.quadraticCurveTo(cx - 4, cy + 5, cx - 5, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  drawEllipse(cx - 4, cy - 6, 2.5, 1.5, -0.6);
}

// A block of butter on a plate
function drawButterPickup(cx, cy) {
  ctx.fillStyle = "rgba(247, 220, 111, 0.3)";
  drawEllipse(cx, cy, 13, 13);
  ctx.fillStyle = "#ecf0f1";
  drawEllipse(cx, cy + 5, 11, 4);              // plate
  ctx.fillStyle = "#f4d03f";
  ctx.fillRect(cx - 7, cy - 3, 14, 8);         // butter side
  ctx.fillStyle = "#fcf3cf";
  ctx.fillRect(cx - 7, cy - 5, 14, 3);         // butter top
}
