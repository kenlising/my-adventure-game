// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MAP: a brand-new random level every game!
//  Each character is one tile (square):
//    #  = wall        .  = floor
//    K  = key         D  = locked door
//    T  = treasure    P  = player start
//    O  = opened chest   S = staircase to the next stage (appear later)
//    H  = shrimp that swims left/right
//    V  = shrimp that swims up/down
//    U  = sea urchin (spiky! see world/urchins.js)
//    N  = shrimp nest   C = cracked wall   G = secret gift
//    B  = trap room bars (appear later)     (see world/rooms.js)
//    Z  = the Prawn King's cage    J = the cage key (see boss/cage.js)
//  (Ice cubes, chilis and butter appear randomly: see world/pickups.js)
//
//  How the level is built:
//    1. Fill everything with wall.
//    2. Carve out rooms of random sizes in random places.
//    3. Dig corridors to connect the rooms (plus a few extra for loops).
//    4. Drop some pillars into the big rooms.
//    5. Hide the treasure in a small vault with ONE locked door.
//    6. Put the player in one room, and the key in the room farthest away.
//    7. Special rooms (from stage 2): nests, traps, dark rooms, a secret room.
//    8. Add sea urchins in open floor (from stage 2).
//    9. Scatter shrimp around, not too close to the player.
//  If anything comes out wrong (like a room you can't reach), we just
//  throw it away and try again. Computers are fast!
// =====================================================================

// The map starts smaller and grows a little each stage, up to a limit.
const MAP_START_COLS = 40;    // tiles across on stage 1
const MAP_START_ROWS = 24;    // tiles down on stage 1
const MAP_GROW_COLS = 2;      // extra tiles across each stage
const MAP_GROW_ROWS = 1;      // extra tiles down each stage
const MAP_MAX_COLS = 50;      // never bigger than this
const MAP_MAX_ROWS = 30;
let MAP_COLS = MAP_START_COLS; // the current stage's size (set by buildMap)
let MAP_ROWS = MAP_START_ROWS;

// How big the map is on a stage.
function mapSizeFor(stageNumber) {
  return {
    cols: Math.min(MAP_MAX_COLS, MAP_START_COLS + (stageNumber - 1) * MAP_GROW_COLS),
    rows: Math.min(MAP_MAX_ROWS, MAP_START_ROWS + (stageNumber - 1) * MAP_GROW_ROWS),
  };
}
const ROOM_ATTEMPTS = 120;    // how many times we try to fit a room in
const ROOM_MIN_SIZE = 4;      // smallest room (tiles)
const ROOM_MAX_SIZE = 10;     // biggest room (tiles)
const EXTRA_CORRIDORS = 5;    // extra connections, so there are loops to run around
const MAX_SHRIMP = 30;        // never more shrimp than this (how many: core/difficulty.js)
const SHRIMP_SAFE_DISTANCE = 10; // no shrimp within this many steps of the start...
const SHRIMP_SAFE_RADIUS = 8;    // ...or this many tiles in a straight line (farther than
                                 // a mantis can see or a pistol shrimp can shoot)

// BOSS STAGES: every few stages, a boss arena instead of a normal map.
const BOSS_EVERY = 5;         // stages 5, 10, 15... are boss stages
const ARENA_COLS = 30;        // boss arena size
const ARENA_ROWS = 20;

// MINI BOSSES: a giant shrimp guards a big room on these stages (enemies/giants.js).
const MINI_BOSS_STAGES = { 8: "giantMantis", 13: "giantPistol" };

// Which giant (if any) is on a stage. Endless mode (past stage 15): one
// on every stage ending in 3 or 8, taking turns.
function miniBossFor(stageNumber) {
  if (MINI_BOSS_STAGES[stageNumber]) return MINI_BOSS_STAGES[stageNumber];
  if (stageNumber <= 15 || stageNumber % 5 !== 3) return null;
  return stageNumber % 10 === 3 ? "giantMantis" : "giantPistol";
}

function isBossStage(stageNumber) {
  return stageNumber % BOSS_EVERY === 0;
}

// The boss arena: one big room with four 2x2 pillars to hide behind.
// The player starts near the bottom; the boss appears near the top
// (boss/boss.js puts it there).
function generateBossArena() {
  const isEdge = (col, row) => row === 0 || col === 0 || row === ARENA_ROWS - 1 || col === ARENA_COLS - 1;
  const grid = makeGrid(ARENA_COLS, ARENA_ROWS, (col, row) => isEdge(col, row) ? "#" : ".");
  // Pillars, a quarter of the way in from each side
  const pillarCols = [Math.floor(ARENA_COLS * 0.25), Math.floor(ARENA_COLS * 0.75) - 1];
  const pillarRows = [Math.floor(ARENA_ROWS * 0.3), Math.floor(ARENA_ROWS * 0.7) - 1];
  for (const pc of pillarCols) {
    for (const pr of pillarRows) {
      grid[pr][pc] = grid[pr][pc + 1] = grid[pr + 1][pc] = grid[pr + 1][pc + 1] = "#";
    }
  }
  grid[ARENA_ROWS - 3][Math.floor(ARENA_COLS / 2)] = "P";
  return grid.map(row => row.join(""));
}

// How many shrimp a stage has: a few on stage 1, more as it gets harder.
function shrimpCountFor(stageNumber) {
  return Math.min(MAX_SHRIMP, Math.round(difficulty("shrimpCount", stageNumber))); // core/difficulty.js
}

// How long is the open line (no wall or door) through tile (x, y),
// going in direction (dx, dy) and the opposite way? Counts the tile itself.
// Shrimp use this to pick the direction with the most room to patrol.
function openRun(grid, x, y, dx, dy) {
  const open = (cx, cy) => grid[cy] && grid[cy][cx] && !isSolid(grid[cy][cx]); // shared/collision.js
  let run = 1;
  for (let i = 1; open(x + dx * i, y + dy * i); i++) run++;
  for (let i = 1; open(x - dx * i, y - dy * i); i++) run++;
  return run;
}

// Keep trying until we get a good map.
function generateMap(shrimpCount, urchinCount, roomPlan, wantsBossRoom) {
  for (let tries = 0; tries < 1000; tries++) {
    const result = tryToGenerateMap(shrimpCount, urchinCount, roomPlan, wantsBossRoom);
    if (result) return result;
  }
  throw new Error("Couldn't build a map! Try making ROOM_MAX_SIZE smaller.");
}

// One attempt at building a level, following the steps at the top of
// this file. Returns { rows, specialRooms }, or null if it came out wrong
// (then we try again).
function tryToGenerateMap(shrimpCount, urchinCount, roomPlan, wantsBossRoom) {
  const grid = makeGrid(MAP_COLS, MAP_ROWS, () => "#");  // 1. solid wall everywhere
  const rooms = carveRooms(grid);                        // 2. rooms
  if (!rooms) return null;
  connectRooms(grid, rooms);                             // 3. corridors
  addPillars(grid, rooms);                               // 4. pillars
  const vault = addVault(grid, rooms);                   // 5. treasure vault
  if (!vault) return null;
  const reach = placeStartKeyAndTreasure(grid, rooms, vault); // 6. start, key, treasure
  if (!reach) return null;
  const bossRoom = wantsBossRoom ? pickBossRoom(grid, rooms, reach) : null; // 6b. a mini boss's room
  if (wantsBossRoom && !bossRoom) return null;
  const specialRooms = addSpecialRooms(grid, rooms.filter(r => r !== bossRoom), reach, roomPlan); // 7. world/rooms.js
  placeUrchins(grid, reach, urchinCount);                // 8. sea urchins (world/urchins.js)
  placeShrimp(grid, reach, shrimpCount, rooms[0]);       // 9. shrimp (rooms[0] is where you start)
  return { rows: grid.map(row => row.join("")), specialRooms, startRoom: rooms[0], bossRoom }; // each row as a string, like a hand-drawn map
}

// 6b. A big room for a mini boss (enemies/giants.js): not the start or the
// key's room, roomy enough for a giant, as far from the start as possible.
// (Far in a straight line too: a room can be a long walk away but just
// the other side of a wall, close enough to see you from the start.)
const MINI_BOSS_MIN_DISTANCE = 10; // tiles, in a straight line from where you start
function pickBossRoom(grid, rooms, reach) {
  const start = findInGrid(grid, "P");
  let best = null;
  for (const room of rooms) {
    if (room.w < 6 || room.h < 5 || roomHas(grid, room, "P") || roomHas(grid, room, "K")) continue; // world/rooms.js
    if (start && Math.hypot(room.cx - start.col, room.cy - start.row) < MINI_BOSS_MIN_DISTANCE) continue;
    if (!surroundedByFloor(grid, room.cx, room.cy)) continue; // world/urchins.js: space for the giant
    const steps = (reach.get(room.cy + "," + room.cx) || { steps: 0 }).steps;
    if (!best || steps > best.steps) best = { room, steps };
  }
  return best ? best.room : null;
}

// Where is this tile on the grid? { col, row }, or null.
function findInGrid(grid, tile) {
  for (let row = 0; row < grid.length; row++) {
    const col = grid[row].indexOf(tile);
    if (col >= 0) return { col, row };
  }
  return null;
}

// 2. Rooms of random sizes in random places, with at least 2 tiles of
// wall between them. Each room is { x, y, w, h } (its floor) and its center.
function carveRooms(grid) {
  const rooms = [];
  for (let i = 0; i < ROOM_ATTEMPTS; i++) {
    const w = randInt(ROOM_MIN_SIZE, ROOM_MAX_SIZE);
    const h = randInt(ROOM_MIN_SIZE, ROOM_MAX_SIZE - 2);
    const x = randInt(1, MAP_COLS - w - 1);
    const y = randInt(1, MAP_ROWS - h - 1);
    const tooClose = rooms.some(other =>
      x < other.x + other.w + 2 && x + w + 2 > other.x &&
      y < other.y + other.h + 2 && y + h + 2 > other.y
    );
    if (!tooClose) rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
  }
  if (rooms.length < 8) return null; // not enough rooms
  for (const room of rooms) carveRoom(grid, room);
  return rooms;
}

// 3. Connect the rooms left to right, plus a few random extra corridors
// (so there are loops to run around).
function connectRooms(grid, rooms) {
  rooms.sort((a, b) => a.cx - b.cx);
  for (let i = 1; i < rooms.length; i++) carveCorridor(grid, rooms[i - 1], rooms[i]);
  for (let i = 0; i < EXTRA_CORRIDORS; i++) {
    const a = randomItem(rooms);
    const b = randomItem(rooms);
    if (a !== b) carveCorridor(grid, a, b);
  }
}

// 4. A few pillars in each big room (never on the room's center tile).
function addPillars(grid, rooms) {
  for (const room of rooms) {
    if (room.w < 7 || room.h < 6) continue;
    const pillars = randInt(1, 3);
    for (let i = 0; i < pillars; i++) {
      const px = randInt(room.x + 2, room.x + room.w - 3);
      const py = randInt(room.y + 2, room.y + room.h - 3);
      if (px !== room.cx || py !== room.cy) grid[py][px] = "#";
    }
  }
}

// 5. The treasure vault: a 3x3 room in a spot that's still solid wall,
// joined to the nearest room by one corridor with a locked door.
function addVault(grid, rooms) {
  let vault = null;
  for (let i = 0; i < 300 && !vault; i++) {
    const vx = randInt(2, MAP_COLS - 5);
    const vy = randInt(2, MAP_ROWS - 5);
    if (allWall(grid, vx - 1, vy - 1, 5, 5)) vault = { x: vx, y: vy, w: 3, h: 3, cx: vx + 1, cy: vy + 1 };
  }
  if (!vault) return null;
  carveRoom(grid, vault);

  const distance = room => manhattan(room.cx, room.cy, vault.cx, vault.cy);
  const nearest = rooms.reduce((best, room) => distance(room) < distance(best) ? room : best);
  const path = carveCorridor(grid, vault, nearest);
  const [doorX, doorY] = path.find(([x, y]) => !insideRoom(vault, x, y)); // first tile outside the vault
  grid[doorY][doorX] = "D";
  return vault;
}

// 6. The player starts in the leftmost room; the key goes in the room
// that takes the most steps to reach; the treasure goes in the vault.
// Returns how far every tile is from the start (or null if the level is
// broken: a room you can't reach, or a vault you can get into without the door).
function placeStartKeyAndTreasure(grid, rooms, vault) {
  const start = rooms[0];
  const reach = floodFill(start.cx, start.cy, grid); // shared/collision.js
  const stepsTo = room => reach.get(room.cy + "," + room.cx); // undefined = can't get there
  if (rooms.some(room => !stepsTo(room)) || stepsTo(vault)) return null;

  let keyRoom = rooms[1];
  for (const room of rooms) {
    if (room !== start && stepsTo(room).steps > stepsTo(keyRoom).steps) keyRoom = room;
  }
  grid[start.cy][start.cx] = "P";
  grid[keyRoom.cy][keyRoom.cx] = "K";
  grid[vault.cy][vault.cx] = "T";
  return reach;
}

// 9. Shrimp on random floor tiles far enough from the start (and never in
// the start room), and not right next to each other. Each patrols whichever way (H or V) has the most
// open space, so none start out stuck.
function placeShrimp(grid, reach, shrimpCount, startRoom) {
  // Never in (or right at the door of) the room you start in, and never
  // close enough to see or shoot you there in a straight line (say,
  // through the doorway), so nothing attacks you while you get your bearings.
  const nearStart = (col, row) =>
    (col >= startRoom.x - 1 && col <= startRoom.x + startRoom.w && row >= startRoom.y - 1 && row <= startRoom.y + startRoom.h) ||
    Math.hypot(col - startRoom.cx, row - startRoom.cy) < SHRIMP_SAFE_RADIUS;
  const spots = [...reach.values()].filter(spot =>
    spot.steps >= SHRIMP_SAFE_DISTANCE && grid[spot.row][spot.col] === "." && !nearStart(spot.col, spot.row)
  );
  shuffle(spots);
  const placed = [];
  for (const { col, row } of spots) {
    if (placed.length >= shrimpCount) break;
    if (placed.some(p => manhattan(p.col, p.row, col, row) < 4)) continue;
    const across = openRun(grid, col, row, 1, 0);
    const down = openRun(grid, col, row, 0, 1);
    grid[row][col] = across >= down ? "H" : "V";
    placed.push({ col, row });
  }
}

// Turn a room's area into floor.
function carveRoom(grid, room) {
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      grid[y][x] = ".";
    }
  }
}

// Dig an L-shaped corridor from the center of room a to the center of room b.
// Returns the list of [x, y] cells it went through, starting at a's center.
function carveCorridor(grid, a, b) {
  const cells = [[a.cx, a.cy]];
  let x = a.cx;
  let y = a.cy;
  const goSideways = () => { while (x !== b.cx) { x += Math.sign(b.cx - x); cells.push([x, y]); } };
  const goUpDown   = () => { while (y !== b.cy) { y += Math.sign(b.cy - y); cells.push([x, y]); } };
  if (Math.random() < 0.5) { goSideways(); goUpDown(); }
  else                     { goUpDown(); goSideways(); }

  for (const [cx, cy] of cells) {
    if (grid[cy][cx] === "#") grid[cy][cx] = ".";
  }
  return cells;
}

function insideRoom(room, x, y) {
  return x >= room.x && x < room.x + room.w && y >= room.y && y < room.y + room.h;
}

// Is every tile in this rectangle a wall?
function allWall(grid, x, y, w, h) {
  for (let row = y; row < y + h; row++) {
    for (let col = x; col < x + w; col++) {
      if (!grid[row] || grid[row][col] !== "#") return false;
    }
  }
  return true;
}

// The map grid everyone uses. map[row][col] is one tile's character.
const map = [];
let startRoom = null; // the room you start in: { x, y, w, h } (null in the boss arena)
let miniBossRoom = null; // the mini boss's room (enemies/giants.js), or null

// Build a fresh map for the current stage. (Called again by world/stage.js
// when you take the stairs.) We empty the same map list and refill it,
// so every file that uses "map" sees the new level.
function buildMap() {
  theme = themeFor(stage); // world/themes.js
  let rows;
  if (isBossStage(stage)) {
    MAP_COLS = ARENA_COLS;
    MAP_ROWS = ARENA_ROWS;
    rows = generateBossArena();
    startRoom = null;
    miniBossRoom = null;
    setUpSpecialRooms(null); // world/rooms.js: none in the arena
  } else {
    const size = mapSizeFor(stage);
    MAP_COLS = size.cols;
    MAP_ROWS = size.rows;
    const result = generateMap(shrimpCountFor(stage), urchinCountFor(stage), specialRoomPlan(stage),
                               !!miniBossFor(stage)); // enemies/giants.js
    rows = result.rows;
    startRoom = result.startRoom;
    miniBossRoom = result.bossRoom;
    setUpSpecialRooms(result.specialRooms); // world/rooms.js
  }
  map.length = 0;
  for (const row of rows) map.push(row.split(""));
  buildGround(); // world/ground.js: ice, kelp or lava patches
}

buildMap(); // build stage 1!
