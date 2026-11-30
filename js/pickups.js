// =====================================================================
//  PICKUPS: ice cubes, chili peppers, and butter.
//  They appear at random spots the penguin can walk to, and come back
//  somewhere new a while after you pick them up.
//    Ice cubes - throw them to freeze shrimp
//    Chili     - breathe fire for a while, cooks shrimp into chili shrimp
//    Butter    - shrimp scatter and hide; touch one to butter it
//  Needs collision.js, enemies.js and weapons.js to be loaded first.
// =====================================================================

// (How long butter lasts is player.butterDuration, in player.js.)
const ITEM_MIN_DISTANCE = 6;   // items appear at least this many tiles from the penguin

// Each kind of pickup:
//   count        = how many of them can be on the map at once
//   firstDelay   = frames before the first one appears
//   respawnDelay = frames before it comes back after being picked up
const PICKUP_KINDS = [
  { type: "ice",    count: 3, firstDelay: 60,  respawnDelay: 600 },  // 1s, then 10s after pickup
  { type: "chili",  count: 2, firstDelay: 240, respawnDelay: 720 },  // 4s, then 12s after pickup
  { type: "butter", count: 1, firstDelay: 300, respawnDelay: 900 },  // 5s, then 15s after it wears off
];

// Make the actual list of pickups: "count" copies of each kind.
const pickups = [];
for (const kind of PICKUP_KINDS) {
  for (let i = 0; i < kind.count; i++) {
    pickups.push({
      type: kind.type,
      firstDelay: kind.firstDelay + i * 30, // copies appear a bit apart
      respawnDelay: kind.respawnDelay,
      x: 0,
      y: 0,
      size: 24,
      onMap: false,                       // is it lying on the map right now?
      timer: kind.firstDelay + i * 30,    // countdown until it appears
    });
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
// UPDATE: called every frame from update() in update.js
// ---------------------------------------------------------------------
function updatePickups() {
  // Butteriness wears off over time.
  if (player.butterTime > 0) {
    player.butterTime -= 1;
    if (player.butterTime === 0) message = "The butter wore off.";
  }

  for (const item of pickups) {
    if (!item.onMap) {
      // New butter only starts counting down once the old butter wore off.
      if (item.type === "butter" && player.butterTime > 0) continue;
      item.timer -= 1;
      if (item.timer <= 0) spawnItem(item);
    } else if (touching(player, item)) {
      item.onMap = false;
      item.timer = item.respawnDelay;
      const c = centerOf(item);
      burst(c.x, c.y, ITEM_COLORS[item.type], 12);
      collectItem(item.type);
    }
  }
}

// Each item's color, for particles and the minimap.
const ITEM_COLORS = { ice: "#aee6ff", chili: "#ff5a36", butter: "#f7dc6f" };

function collectItem(type) {
  if (type === "ice") {
    player.iceCubes += ICE_PER_PICKUP;
    if (player.weapon === "none") player.weapon = "ice";
    beep("pickup");
    message = isTouch
      ? "Ice cubes! Tap USE to throw. They freeze shrimp. SWAP switches weapons."
      : "Ice cubes! Press SPACE to throw. They freeze shrimp. Q switches weapons.";
  } else if (type === "chili") {
    eatChili(); // weapons.js (plays the nom nom sound)
    message = "SPICY! Hold " + (isTouch ? "USE" : "SPACE") + " to breathe fire and make chili shrimp!";
  } else if (type === "butter") {
    beep("pickup");
    player.butterTime = player.butterDuration;
    scatterShrimp(); // enemies.js
    message = "You're all buttery! Shrimp scatter. Catch one to butter it!";
  }
}

// Put an item on a random empty floor tile the penguin can walk to.
function spawnItem(item) {
  const p = tileOf(player);
  const spots = [...floodFill(p.col, p.row).values()].filter(spot =>
    map[spot.row][spot.col] === "." && !itemOnTile(spot.col, spot.row)
  );
  // Prefer spots far from the penguin, so you have to go looking.
  let farSpots = spots.filter(spot => spot.steps >= ITEM_MIN_DISTANCE);
  if (farSpots.length === 0) farSpots = spots;
  if (farSpots.length === 0) return;

  const spot = farSpots[Math.floor(Math.random() * farSpots.length)];
  item.x = spot.col * TILE + (TILE - item.size) / 2;
  item.y = spot.row * TILE + (TILE - item.size) / 2;
  item.onMap = true;

  if (item.type === "ice") message = "Some ice cubes appeared!";
  if (item.type === "chili") message = "A chili pepper appeared!";
  if (item.type === "butter") message = "Some butter appeared!";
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
// DRAW: called from draw() in draw.js
// ---------------------------------------------------------------------
function drawPickups() {
  for (const item of pickups) {
    if (!item.onMap) continue;
    const c = centerOf(item);

    // Pulsing glow so items are easy to spot
    const pulse = 12 + Math.sin(frameCount * 0.1) * 3;
    ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
    drawEllipse(c.x, c.y, pulse, pulse);

    if (item.type === "ice") drawIcePickup(c.x, c.y);
    if (item.type === "chili") drawChiliPickup(c.x, c.y);
    if (item.type === "butter") drawButterPickup(c.x, c.y);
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
