// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SPECIAL ROOMS (from stage 2): some rooms on each map are different.
//    SHRIMP NEST (tile "N") - hatches a shrimp every few seconds until
//        you destroy it. Fire burns it fastest; ice chips it; the
//        penguin's dive and the seal's shockwave hit it hard.
//    SECRET ROOM - hidden behind a CRACKED WALL (tile "C"). Break it with
//        a special skill: dive into it (penguin), shockwave next to it
//        (seal), or fly into it (puffin). A gift (tile "G") waits inside.
//        Until it's found, the hidden room isn't even drawn.
//    TRAP ROOM (from stage 6) - step inside and bars (tile "B") slam over
//        the exits, and shrimp appear. Deal with them all and the bars lift.
//  Each one gets a big banner (ui/banner.js) when you find it.
//    DARK ROOM - you can only see a small circle around you.
//  Nests never block a path (open floor all around them, like urchins),
//  and the secret room can only be reached through its cracked wall.
//  Shrimp from nests and traps don't respawn when beaten.
//  Loaded before world/map.js, because the map generator adds these.
// =====================================================================

const NEST_HP = 8;
const NEST_HATCH_TIME = 300;   // frames between new shrimp (5 seconds)
const NEST_MAX_BROOD = 3;      // a nest keeps at most this many of its shrimp around
const NEST_ICE_DAMAGE = 1;
const NEST_FIRE_DAMAGE = 0.06; // per frame of fire breath (fire is the best!)
const NEST_SKILL_DAMAGE = 3;   // a belly dive or a shockwave
const SKILL_REACH = 8;         // how close a skill must get to a wall or nest to hit it (pixels)
const DARK_LIGHT = 80;         // how far you can see in a dark room (pixels)

// How many of each special room a stage gets.
function specialRoomPlan(stageNumber) {
  if (stageNumber < 2 || isBossStage(stageNumber)) return null; // world/map.js
  return {
    nests: Math.min(3, Math.floor(stageNumber / 2)),           // 1 on stage 2, up to 3
    traps: stageNumber >= 9 ? 2 : stageNumber >= 6 ? 1 : 0,   // after the first boss (stage 5)
    dark: stageNumber >= 6 ? 2 : 1,
    secret: true,
  };
}

// The special rooms on the current map (set up by buildMap in world/map.js).
let nests = new Map();      // "row,col" -> { col, row, hp, hatchTimer, brood: [shrimp...] }
let trapRooms = [];         // { x, y, w, h, state: "ready" / "closed" / "done", bars, shrimp }
let darkRooms = [];         // { x, y, w, h }
let hiddenTiles = new Set(); // "row,col" of the secret room, until its wall is broken
let nestsHitThisSkill = new Set(); // one dive only hits each nest once


// ---------------------------------------------------------------------
// BUILDING THEM (called from world/map.js while the map is made)
// ---------------------------------------------------------------------

// Pick rooms for nests, traps and darkness, and dig the secret room.
// Not the start room or the key room. Returns what was made.
function addSpecialRooms(grid, rooms, reach, plan) {
  const made = { nests: [], traps: [], dark: [], secret: null };
  if (!plan) return made;
  const plain = rooms.filter(room => !roomHas(grid, room, "P") && !roomHas(grid, room, "K"));
  shuffle(plain);

  const taken = new Set();
  for (const room of plain) {
    if (made.nests.length >= plan.nests) break;
    const spot = nestSpot(grid, room);
    if (!spot) continue;
    grid[spot.row][spot.col] = "N";
    made.nests.push(spot);
    taken.add(room);
  }
  for (const room of plain) {
    if (made.traps.length >= plan.traps) break;
    if (taken.has(room)) continue;
    made.traps.push(roomRect(room));
    taken.add(room);
  }
  made.dark = plain.slice(-plan.dark).map(roomRect); // any of them (a dark trap room? spooky!)
  if (plan.secret) made.secret = addSecretRoom(grid, rooms, reach);
  return made;
}

function roomRect(room) {
  return { x: room.x, y: room.y, w: room.w, h: room.h };
}

function roomHas(grid, room, tile) {
  for (let row = room.y; row < room.y + room.h; row++) {
    for (let col = room.x; col < room.x + room.w; col++) {
      if (grid[row][col] === tile) return true;
    }
  }
  return false;
}

// The open tile nearest the middle of a room, with open floor all
// around it (so a nest never blocks the way). null if there isn't one.
function nestSpot(grid, room) {
  const tiles = [];
  for (let row = room.y + 1; row < room.y + room.h - 1; row++) {
    for (let col = room.x + 1; col < room.x + room.w - 1; col++) tiles.push({ col, row });
  }
  tiles.sort((a, b) => manhattan(a.col, a.row, room.cx, room.cy) - manhattan(b.col, b.row, room.cx, room.cy));
  return tiles.find(t => surroundedByFloor(grid, t.col, t.row)) || null; // world/urchins.js
}

// Dig a 3x3 room into solid rock, with a hidden passage to the nearest
// room. Where the passage first meets the open map, it gets a cracked
// wall: the ONLY way in. Returns { crack, gift, tiles } or null if it
// doesn't fit (then this stage just has no secret room).
function addSecretRoom(grid, rooms, reach) {
  const isOpen = (col, row) => reach.has(row + "," + col);           // reachable from the start
  const isFloor = (col, row) => grid[row] && grid[row][col] !== "#";   // not solid rock (even the vault)

  for (let tries = 0; tries < 200; tries++) {
    const sx = randInt(2, MAP_COLS - 5);
    const sy = randInt(2, MAP_ROWS - 5);
    if (!allWall(grid, sx - 1, sy - 1, 5, 5)) continue; // world/map.js
    const secret = { x: sx, y: sy, w: 3, h: 3, cx: sx + 1, cy: sy + 1 };
    const nearest = rooms.reduce((best, room) =>
      manhattan(room.cx, room.cy, secret.cx, secret.cy) < manhattan(best.cx, best.cy, secret.cx, secret.cy) ? room : best);

    // Walk the passage out from the secret room until it touches the open map.
    const path = carveCorridor(grid.map(line => line.slice()), secret, nearest); // a copy: just to get the path
    const passage = [];
    let crack = null;
    let blocked = false;
    for (const [col, row] of path) {
      if (insideRoom(secret, col, row)) continue;
      if (isFloor(col, row)) { blocked = true; break; } // ran straight into an open space: no wall to crack
      const sides = [[col + 1, row], [col - 1, row], [col, row + 1], [col, row - 1]]
        .filter(([c, r]) => !insideRoom(secret, c, r) && !passage.some(p => p.col === c && p.row === r));
      if (sides.some(([c, r]) => isFloor(c, r) && !isOpen(c, r))) { blocked = true; break; } // next to the vault!
      if (sides.some(([c, r]) => isOpen(c, r))) { crack = { col, row }; break; }
      passage.push({ col, row });
    }
    if (blocked || !crack) continue;

    // Dig it for real.
    const tiles = [];
    for (let row = secret.y; row < secret.y + 3; row++) {
      for (let col = secret.x; col < secret.x + 3; col++) tiles.push({ col, row });
    }
    tiles.push(...passage);
    for (const t of tiles) grid[t.row][t.col] = ".";
    grid[crack.row][crack.col] = "C";
    grid[secret.cy][secret.cx] = "G";
    return { crack, gift: { col: secret.cx, row: secret.cy }, tiles };
  }
  return null;
}

// Get ready for a new map. (Called by buildMap in world/map.js; made = null
// on stages without special rooms.)
function setUpSpecialRooms(made) {
  nests = new Map();
  trapRooms = [];
  darkRooms = [];
  hiddenTiles = new Set();
  if (!made) return;
  for (const spot of made.nests) {
    nests.set(spot.row + "," + spot.col, { ...spot, hp: NEST_HP, hatchTimer: NEST_HATCH_TIME, brood: [] });
  }
  trapRooms = made.traps.map(rect => ({ ...rect, state: "ready", bars: [], shrimp: [] }));
  darkRooms = made.dark;
  if (made.secret) {
    for (const t of made.secret.tiles) hiddenTiles.add(t.row + "," + t.col);
  }
}

// Is this tile part of a secret room nobody has found yet?
function isHidden(col, row) {
  return hiddenTiles.has(row + "," + col);
}


// ---------------------------------------------------------------------
// EVERY FRAME (called from core/update.js)
// ---------------------------------------------------------------------

function updateRooms() {
  for (const nest of nests.values()) updateNest(nest);
  for (const trap of trapRooms) updateTrap(trap);
  updateSkillBumps();
  announceRooms();
}

// A banner the first time you see a nest, or walk into a dark room.
function announceRooms() {
  for (const nest of nests.values()) {
    if (!nest.announced && tileOnScreen(nest.col, nest.row)) { // enemies/respawn.js
      nest.announced = true;
      showBanner("SHRIMP NEST!", "Destroy it before it hatches more shrimp. Fire works best!", "#ff9fb0");
    }
  }
  const p = tileOf(player);
  for (const room of darkRooms) {
    if (!room.announced && insideRoom(room, p.col, p.row)) { // world/map.js
      room.announced = true;
      showBanner("DARK ROOM", "Careful... shrimp could be anywhere", "#aee6ff");
    }
  }
}

// Special skills bumping into cracked walls and nests.
function updateSkillBumps() {
  if (player.skillTime === 0) {
    nestsHitThisSkill.clear();
    return;
  }
  const a = animal(); // player/animals.js
  for (const t of tilesNear(player, SKILL_REACH)) {
    const tile = map[t.row][t.col];
    if (tile === "C" && a.breaksWalls) breakCrack(t.col, t.row);
    if (tile === "N" && a.contactHits) {
      const nest = nests.get(t.row + "," + t.col);
      if (nest && !nestsHitThisSkill.has(nest)) {
        nestsHitThisSkill.add(nest);
        damageNest(nest, NEST_SKILL_DAMAGE);
      }
    }
  }
}

// The seal landed: its shockwave breaks cracked walls and hits nests.
// (Called from player/seal.js.)
function shockwaveRooms(x, y, radius) {
  forEachTile((tile, col, row) => {
    if (tile !== "C" && tile !== "N") return;
    const c = tileCenter(col, row);
    if (Math.hypot(c.x - x, c.y - y) > radius + TILE / 2) return;
    if (tile === "C") breakCrack(col, row);
    else damageNest(nests.get(row + "," + col), NEST_SKILL_DAMAGE);
  });
}

// The tiles a thing's box touches, grown by "reach" pixels on every side.
function tilesNear(thing, reach) {
  const found = [];
  const left = Math.floor((thing.x - reach) / TILE);
  const right = Math.floor((thing.x + thing.size - 1 + reach) / TILE);
  const top = Math.floor((thing.y - reach) / TILE);
  const bottom = Math.floor((thing.y + thing.size - 1 + reach) / TILE);
  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      if (map[row] && map[row][col] !== undefined) found.push({ col, row });
    }
  }
  return found;
}

// A new shrimp that won't come back after it's beaten (nests and traps).
function spawnExtraShrimp(col, row, kind = "normal") {
  const shrimp = makeShrimp(col, row, bestPatrolAxis(col, row).axis, kind); // enemies/shrimp.js
  shrimp.extra = true; // enemies/respawn.js: no respawning
  enemies.push(shrimp);
  burst(shrimp.x + shrimp.size / 2, shrimp.y + shrimp.size / 2, "#e8c39e", 8, 1.5);
  return shrimp;
}


// ---------------------------------------------------------------------
// NESTS
// ---------------------------------------------------------------------

function updateNest(nest) {
  tick(nest, "hitFlash");
  nest.brood = nest.brood.filter(s => !s.gone && isBadShrimp(s));
  if (nest.brood.length >= NEST_MAX_BROOD) return;
  nest.hatchTimer -= 1;
  if (nest.hatchTimer > 0) return;
  nest.hatchTimer = NEST_HATCH_TIME;
  // Hatch next to the nest, on a free floor tile.
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([dc, dr]) => ({ col: nest.col + dc, row: nest.row + dr }))
    .filter(t => map[t.row][t.col] === "." && !shrimpOnTile(t.col, t.row) &&
                 !tilesNear(player, 0).some(p => p.col === t.col && p.row === t.row)); // not on top of you
  if (sides.length === 0) return;
  const t = randomItem(sides);
  nest.brood.push(spawnExtraShrimp(t.col, t.row));
}

// Ice cubes and flames hitting a nest (called from player/weapons.js).
// Returns true if this thing hit one.
function hitNestWith(thing, damage) {
  for (const t of tilesNear(thing, 2)) {
    const nest = nests.get(t.row + "," + t.col);
    if (nest && map[t.row][t.col] === "N") {
      damageNest(nest, damage);
      return true;
    }
  }
  return false;
}

function damageNest(nest, amount) {
  if (!nest || nest.hp <= 0) return;
  nest.hp -= amount;
  nest.hitFlash = 8;
  if (nest.hp > 0) return;
  map[nest.row][nest.col] = ".";
  nests.delete(nest.row + "," + nest.col);
  const c = tileCenter(nest.col, nest.row);
  celebrate(c.x, c.y, { color: "#e8c39e", particles: 26, speed: 4, text: "+150", textRise: 16,
                        shake: [6, 12], freeze: 4, beep: "defeat", score: 150 });
  healPlayer(1); // player/player.js
  message = "You destroyed a shrimp nest! No more shrimp will hatch from it.";
  showBanner("NEST DESTROYED!", "+150 points  ·  +1 health", "#2ecc71");
}


// ---------------------------------------------------------------------
// TRAP ROOMS
// ---------------------------------------------------------------------

function updateTrap(trap) {
  if (trap.state === "ready") {
    // All the way inside (not half in the doorway, or the bars would land on you).
    if (boxInsideRoom(player, trap) && gameState === "playing") springTrap(trap);
  } else if (trap.state === "closed") {
    // Done when every trap shrimp is beaten, cooked or buttered.
    if (trap.shrimp.every(s => s.gone || !isBadShrimp(s))) openTrap(trap);
  }
}

// Is the whole of this thing's box inside the room?
function boxInsideRoom(thing, room) {
  return thing.x >= room.x * TILE && thing.x + thing.size <= (room.x + room.w) * TILE &&
         thing.y >= room.y * TILE && thing.y + thing.size <= (room.y + room.h) * TILE;
}

function springTrap(trap) {
  trap.state = "closed";
  // Bars over every way out: the open tiles in the ring just outside the room.
  for (let row = trap.y - 1; row <= trap.y + trap.h; row++) {
    for (let col = trap.x - 1; col <= trap.x + trap.w; col++) {
      if (insideRoom(trap, col, row) || !map[row] || isSolid(map[row][col]) || isHidden(col, row)) continue;
      // A shrimp even partly in the doorway gets moved into the room.
      for (const s of enemies) {
        if (tilesNear(s, 0).some(t => t.col === col && t.row === row)) placeOnTile(s, trap.x + Math.floor(trap.w / 2), trap.y + Math.floor(trap.h / 2));
      }
      trap.bars.push({ col, row, was: map[row][col] });
      map[row][col] = "B";
    }
  }

  // Shrimp appear, not too close to you. Later stages: some special kinds.
  const kinds = ["normal", ...specialKinds().filter(k => k.firstStage <= stage && k.inTraps !== false).map(k => k.name)]; // enemies/kinds.js (no eels: their hole could be outside)
  const p = tileOf(player);
  const spots = [];
  for (let row = trap.y; row < trap.y + trap.h; row++) {
    for (let col = trap.x; col < trap.x + trap.w; col++) {
      if (map[row][col] === "." && manhattan(col, row, p.col, p.row) >= 3) spots.push({ col, row });
    }
  }
  shuffle(spots);
  const count = stage >= 6 ? 4 : 3;
  trap.shrimp = spots.slice(0, count).map(t => spawnExtraShrimp(t.col, t.row, randomItem(kinds)));

  const c = centerOf(player);
  celebrate(c.x, c.y, { shake: [6, 14], beep: "door" });
  message = "IT'S A TRAP! The doors are barred. Beat every shrimp in here to get out!";
  showBanner("TRAP ROOM!!!", "Kill all enemies to escape", "#ff5555", { now: true });
}

function openTrap(trap) {
  trap.state = "done";
  for (const bar of trap.bars) {
    if (map[bar.row][bar.col] === "B") map[bar.row][bar.col] = bar.was;
  }
  const c = tileCenter(trap.x + Math.floor(trap.w / 2), trap.y + Math.floor(trap.h / 2));
  celebrate(c.x, c.y, { color: "#ffd700", particles: 24, speed: 4, text: "+250", textRise: 16, beep: "door", score: 250 });
  healPlayer(1);
  message = "Trap cleared! The bars lift.";
  showBanner("ESCAPED!", "+250 points  ·  +1 health", "#2ecc71", { now: true });
}


// ---------------------------------------------------------------------
// SECRET ROOMS
// ---------------------------------------------------------------------

function breakCrack(col, row) {
  map[row][col] = ".";
  hiddenTiles.clear(); // the secret room appears!
  const c = tileCenter(col, row);
  celebrate(c.x, c.y, { color: "#999999", particles: 22, speed: 4, shake: [6, 12], beep: "bonk" });
  message = "The cracked wall crumbles... a SECRET ROOM!";
  showBanner("SECRET ROOM!", "A gift is waiting inside", "#ff6fb5", { now: true });
}

// What a secret room's gift can be.
const GIFTS = [
  { text: "Full health!",       give() { player.hp = player.maxHp; } },
  { text: "+8 ice cubes!",      give() { player.iceCubes += 8; if (player.weapon === "none") player.weapon = "ice"; } },
  { text: "+400 points!",       give() { addScore(400); } },
  { text: "+1 max health!",     give() { player.maxHp += 1; player.hp += 1; }, rare: true },
];

// Walked onto the gift (called from core/update.js).
function openGift(col, row) {
  map[row][col] = ".";
  // The rare gift has a 1 in 5 chance; otherwise one of the others.
  const gift = Math.random() < 0.2 ? GIFTS.find(g => g.rare) : randomItem(GIFTS.filter(g => !g.rare));
  gift.give();
  const c = tileCenter(col, row);
  celebrate(c.x, c.y, { color: "#ff6fb5", particles: 26, speed: 4, text: gift.text, textColor: "#ffd700",
                        textRise: 16, beep: "upgrade" });
  message = "A secret gift! " + gift.text;
}
