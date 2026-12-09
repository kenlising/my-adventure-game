// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SHARED: COLLISION - helpers for checking tiles, walls, and touching
//  Any "thing" here (player, shrimp, ice cube...) is an object with
//  x, y (its top-left corner) and size (it's a square).
// =====================================================================

// Which tile is at this pixel position?
function tileAt(px, py) {
  const col = Math.floor(px / TILE);
  const row = Math.floor(py / TILE);
  if (row < 0 || row >= map.length || col < 0 || col >= map[0].length) {
    return "#"; // outside the map counts as wall
  }
  return map[row][col];
}

// Can things NOT walk through this tile? Everything that blocks flying,
// plus sea urchins (world/urchins.js), which you can fly over.
function isSolid(tile) {
  return blocksFlying(tile) || tile === "U";
}

// Nothing gets through these, not even flying: walls, locked doors,
// (world/rooms.js) cracked walls, trap bars and shrimp nests, and the
// Prawn King's cage (boss/cage.js).
function blocksFlying(tile) {
  return tile === "#" || tile === "D" || tile === "C" || tile === "B" || tile === "N" || tile === "Z";
}

// Would a box of this size hit a wall if it were at (x, y)?
// For small things we check the four corners of the square. For BIG
// things (like the boss, which is wider than a tile) we also check points
// in between, less than a tile apart, so a wall can't slip between them.
// If no size is given, we use the player's size. "solid" (optional) says
// which tiles count: normally isSolid, but a flying puffin uses
// blocksFlying, so it can fly over sea urchins.
function hitsWall(x, y, size = player.size, solid = isSolid) {
  const s = size - 1;
  const step = TILE - 1;
  for (let dx = 0; ; dx = Math.min(dx + step, s)) {
    for (let dy = 0; ; dy = Math.min(dy + step, s)) {
      if (solid(tileAt(x + dx, y + dy))) return true;
      if (dy === s) break;
    }
    if (dx === s) break;
  }
  return false;
}

// Is point p ({ x, y }) inside the box r ({ x, y, w, h })? (For taps on buttons.)
function pointInRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

// Do two things overlap?
// "forgiveness" shrinks both boxes a little so it only counts when they
// REALLY touch, which feels fairer. Use 0 for exact checks.
function touching(a, b, forgiveness = 4) {
  return (
    a.x + forgiveness < b.x + b.size - forgiveness &&
    a.x + a.size - forgiveness > b.x + forgiveness &&
    a.y + forgiveness < b.y + b.size - forgiveness &&
    a.y + a.size - forgiveness > b.y + forgiveness
  );
}

// The middle point of a thing.
function centerOf(thing) {
  return { x: thing.x + thing.size / 2, y: thing.y + thing.size / 2 };
}

// Which way is "to" from "from"? Returns x and y between -1 and 1
// (a direction of length 1), plus the distance between them in pixels.
function directionTo(from, to) {
  const a = centerOf(from);
  const b = centerOf(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy) || 1; // "|| 1" avoids dividing by zero
  return { x: dx / distance, y: dy / distance, distance: distance };
}

// Which tile (col, row) is the middle of this thing in?
function tileOf(thing) {
  const c = centerOf(thing);
  return { col: Math.floor(c.x / TILE), row: Math.floor(c.y / TILE) };
}


// ---------------------------------------------------------------------
// PATHFINDING
// ---------------------------------------------------------------------

// "Flood fill": start at one tile and spread out tile by tile, like
// spilled water, through every tile that isn't a wall or locked door.
// Returns a Map from "row,col" to a spot:
//   { row, col, steps, parent }
//   steps  = how many tiles away from the start it is
//   parent = the spot we came from (follow parents back to the start)
// It uses the game map, unless you give it another grid (world/map.js does,
// while it's still building a new level).
function floodFill(startCol, startRow, grid = map) {
  const start = { row: startRow, col: startCol, steps: 0, parent: null };
  const spots = new Map([[startRow + "," + startCol, start]]);
  const queue = [start];

  // Walk through the queue with a counter (faster than removing items
  // from the front, which matters now that the map is big).
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i];
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const row = here.row + dr;
      const col = here.col + dc;
      const id = row + "," + col;
      const tile = (grid[row] && grid[row][col]) || "#";
      if (!spots.has(id) && !isSolid(tile)) {
        const spot = { row: row, col: col, steps: here.steps + 1, parent: here };
        spots.set(id, spot);
        queue.push(spot);
      }
    }
  }
  return spots;
}

// Turn a spot from floodFill into a list of tiles to walk through,
// from the first step after the start, up to and including the spot.
function pathTo(spot) {
  const path = [];
  while (spot && spot.parent) {
    path.push({ col: spot.col, row: spot.row });
    spot = spot.parent;
  }
  return path.reverse(); // we built it backwards (goal -> start), so flip it
}

// The list of tiles to walk from one tile to another (or null if there's no way).
function findPath(fromCol, fromRow, toCol, toRow) {
  const spot = floodFill(fromCol, fromRow).get(toRow + "," + toCol);
  return spot ? pathTo(spot) : null;
}

// Is there a clear straight line (no walls or doors) between two things?
// Sea urchins are low and spiky, so you can see over them.
// We check points every 8 pixels along the line.
function canSee(from, to) {
  const a = centerOf(from);
  const b = centerOf(to);
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.ceil(distance / 8);
  for (let i = 1; i < steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps;
    const y = a.y + ((b.y - a.y) * i) / steps;
    const tile = tileAt(x, y);
    if (isSolid(tile) && tile !== "U") return false;
  }
  return true;
}
