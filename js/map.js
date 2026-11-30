// =====================================================================
//  MAP: a brand-new random level every game!
//  Each character is one tile (square):
//    #  = wall        .  = floor
//    K  = key         D  = locked door
//    T  = treasure    P  = player start
//    O  = opened chest   S = staircase to the next stage (appear later)
//    H  = shrimp that swims left/right
//    V  = shrimp that swims up/down
//  (Ice cubes, chilis and butter appear randomly: see pickups.js)
//
//  How the level is built:
//    1. Fill everything with wall.
//    2. Carve out rooms of random sizes in random places.
//    3. Dig corridors to connect the rooms (plus a few extra for loops).
//    4. Drop some pillars into the big rooms.
//    5. Hide the treasure in a small vault with ONE locked door.
//    6. Put the player in one room, and the key in the room farthest away.
//    7. Scatter shrimp around, not too close to the player.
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
const SHRIMP_COUNT = 12;      // how many shrimp on stage 1
const SHRIMP_PER_STAGE = 3;   // extra shrimp on each stage after that
const MAX_SHRIMP = 30;        // but never more than this
const SHRIMP_SAFE_DISTANCE = 10; // no shrimp within this many steps of the start

// BOSS STAGES: every few stages, a boss arena instead of a normal map.
const BOSS_EVERY = 5;         // stages 5, 10, 15... are boss stages
const ARENA_COLS = 30;        // boss arena size
const ARENA_ROWS = 20;

function isBossStage(stageNumber) {
  return stageNumber % BOSS_EVERY === 0;
}

// The boss arena: one big room with four 2x2 pillars to hide behind.
// The player starts near the bottom; the boss appears near the top
// (boss.js puts it there).
function generateBossArena() {
  const grid = [];
  for (let row = 0; row < ARENA_ROWS; row++) {
    const line = [];
    for (let col = 0; col < ARENA_COLS; col++) {
      const edge = row === 0 || col === 0 || row === ARENA_ROWS - 1 || col === ARENA_COLS - 1;
      line.push(edge ? "#" : ".");
    }
    grid.push(line);
  }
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

// How many shrimp a stage has.
function shrimpCountFor(stageNumber) {
  return Math.min(MAX_SHRIMP, SHRIMP_COUNT + (stageNumber - 1) * SHRIMP_PER_STAGE);
}

// A random whole number from min to max (including both).
function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

// How long is the open line (no wall or door) through tile (x, y),
// going in direction (dx, dy) and the opposite way? Counts the tile itself.
// Shrimp use this to pick the direction with the most room to patrol.
function openRun(grid, x, y, dx, dy) {
  const open = (cx, cy) => grid[cy] && grid[cy][cx] && grid[cy][cx] !== "#" && grid[cy][cx] !== "D";
  let run = 1;
  for (let i = 1; open(x + dx * i, y + dy * i); i++) run++;
  for (let i = 1; open(x - dx * i, y - dy * i); i++) run++;
  return run;
}

// Keep trying until we get a good map.
function generateMap(shrimpCount) {
  for (let tries = 0; tries < 1000; tries++) {
    const result = tryToGenerateMap(shrimpCount);
    if (result) return result;
  }
  throw new Error("Couldn't build a map! Try making ROOM_MAX_SIZE smaller.");
}

function tryToGenerateMap(shrimpCount) {
  // 1. Start with solid wall everywhere.
  const grid = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    grid.push(new Array(MAP_COLS).fill("#"));
  }

  // 2. Rooms. Each room is { x, y, w, h } (its floor area), plus its center.
  const rooms = [];
  for (let i = 0; i < ROOM_ATTEMPTS; i++) {
    const w = randInt(ROOM_MIN_SIZE, ROOM_MAX_SIZE);
    const h = randInt(ROOM_MIN_SIZE, ROOM_MAX_SIZE - 2);
    const x = randInt(1, MAP_COLS - w - 1);
    const y = randInt(1, MAP_ROWS - h - 1);
    // Keep at least 2 tiles of wall between rooms.
    const tooClose = rooms.some(other =>
      x < other.x + other.w + 2 && x + w + 2 > other.x &&
      y < other.y + other.h + 2 && y + h + 2 > other.y
    );
    if (!tooClose) {
      rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
    }
  }
  if (rooms.length < 8) return null; // not enough rooms, try again
  for (const room of rooms) carveRoom(grid, room);

  // 3. Corridors: sort rooms left to right and connect each to the next,
  //    then add a few random extra connections.
  rooms.sort((a, b) => a.cx - b.cx);
  for (let i = 1; i < rooms.length; i++) {
    carveCorridor(grid, rooms[i - 1], rooms[i]);
  }
  for (let i = 0; i < EXTRA_CORRIDORS; i++) {
    const a = rooms[randInt(0, rooms.length - 1)];
    const b = rooms[randInt(0, rooms.length - 1)];
    if (a !== b) carveCorridor(grid, a, b);
  }

  // 4. Pillars in big rooms (never on the room's center tile).
  for (const room of rooms) {
    if (room.w >= 7 && room.h >= 6) {
      const pillars = randInt(1, 3);
      for (let i = 0; i < pillars; i++) {
        const px = randInt(room.x + 2, room.x + room.w - 3);
        const py = randInt(room.y + 2, room.y + room.h - 3);
        if (px !== room.cx || py !== room.cy) grid[py][px] = "#";
      }
    }
  }

  // 5. The treasure vault: a 3x3 room in a spot that's still solid wall,
  //    connected by one corridor with a locked door.
  let vault = null;
  for (let i = 0; i < 300 && !vault; i++) {
    const vx = randInt(2, MAP_COLS - 5);
    const vy = randInt(2, MAP_ROWS - 5);
    if (allWall(grid, vx - 1, vy - 1, 5, 5)) {
      vault = { x: vx, y: vy, w: 3, h: 3, cx: vx + 1, cy: vy + 1 };
    }
  }
  if (!vault) return null;
  carveRoom(grid, vault);

  // Connect the vault to the nearest room.
  let nearest = rooms[0];
  for (const room of rooms) {
    const d = Math.abs(room.cx - vault.cx) + Math.abs(room.cy - vault.cy);
    const best = Math.abs(nearest.cx - vault.cx) + Math.abs(nearest.cy - vault.cy);
    if (d < best) nearest = room;
  }
  const vaultPath = carveCorridor(grid, vault, nearest);
  // The door goes on the first corridor tile outside the vault.
  const doorCell = vaultPath.find(([cx, cy]) => !insideRoom(vault, cx, cy));
  grid[doorCell[1]][doorCell[0]] = "D";

  // 6. Player start, key, and treasure.
  const start = rooms[0]; // the leftmost room
  const steps = stepsFrom(grid, start.cx, start.cy);

  // Check: every room must be reachable, and the treasure must NOT be
  // reachable without going through the door. Otherwise, try again.
  if (rooms.some(room => !steps.has(room.cx + "," + room.cy))) return null;
  if (steps.has(vault.cx + "," + vault.cy)) return null;

  // Key goes in the room that takes the most steps to reach.
  let keyRoom = rooms[1];
  for (const room of rooms) {
    if (room !== start && steps.get(room.cx + "," + room.cy) > steps.get(keyRoom.cx + "," + keyRoom.cy)) {
      keyRoom = room;
    }
  }
  grid[start.cy][start.cx] = "P";
  grid[keyRoom.cy][keyRoom.cx] = "K";
  grid[vault.cy][vault.cx] = "T";

  // 7. Shrimp: random floor tiles far enough from the start,
  //    and not right next to each other. Each one patrols whichever
  //    way (H or V) has the most open space, so none start out stuck.
  const spots = [];
  for (const [id, n] of steps) {
    const [cx, cy] = id.split(",").map(Number);
    if (n >= SHRIMP_SAFE_DISTANCE && grid[cy][cx] === ".") spots.push([cx, cy]);
  }
  shuffle(spots);
  const placed = [];
  for (const [cx, cy] of spots) {
    if (placed.length >= shrimpCount) break;
    if (placed.every(([px, py]) => Math.abs(px - cx) + Math.abs(py - cy) >= 4)) {
      const across = openRun(grid, cx, cy, 1, 0);
      const down = openRun(grid, cx, cy, 0, 1);
      grid[cy][cx] = across >= down ? "H" : "V";
      placed.push([cx, cy]);
    }
  }

  // Turn each row of the grid into a string, like a hand-drawn map.
  return grid.map(row => row.join(""));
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

// How many steps to reach each tile from (x, y), walking around walls and
// doors. Returns a Map of "x,y" -> steps. (Same idea as floodFill in
// collision.js, but that file isn't loaded yet when the map is built.)
function stepsFrom(grid, x, y) {
  const steps = new Map([[x + "," + y, 0]]);
  const queue = [[x, y]];
  for (let i = 0; i < queue.length; i++) {
    const [cx, cy] = queue[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      const id = nx + "," + ny;
      const tile = grid[ny] && grid[ny][nx];
      if (!steps.has(id) && tile && tile !== "#" && tile !== "D") {
        steps.set(id, steps.get(cx + "," + cy) + 1);
        queue.push([nx, ny]);
      }
    }
  }
  return steps;
}

// Mix up a list into random order (the "Fisher-Yates shuffle").
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
}

// The map grid everyone uses. map[row][col] is one tile's character.
const map = [];

// Build a fresh map for the current stage. (Called again by stage.js
// when you take the stairs.) We empty the same map list and refill it,
// so every file that uses "map" sees the new level.
function buildMap() {
  let rows;
  if (isBossStage(stage)) {
    MAP_COLS = ARENA_COLS;
    MAP_ROWS = ARENA_ROWS;
    rows = generateBossArena();
  } else {
    const size = mapSizeFor(stage);
    MAP_COLS = size.cols;
    MAP_ROWS = size.rows;
    rows = generateMap(shrimpCountFor(stage));
  }
  map.length = 0;
  for (const row of rows) map.push(row.split(""));
}

buildMap(); // build stage 1!
