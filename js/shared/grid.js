// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SHARED: GRID - working with map tiles.
//    makeGrid(cols, rows, fn)       a new grid, each tile = fn(col, row)
//    tileCenter(col, row)           the middle of a tile, in pixels
//    placeOnTile(thing, col, row)   put a thing in the middle of a tile
//    forEachTile(fn)                run fn(tile, col, row) on every tile
//    findFloorSpots(from, options)  tiles reachable from a thing (see below)
// =====================================================================

function makeGrid(cols, rows, fn) {
  const grid = [];
  for (let row = 0; row < rows; row++) {
    const line = [];
    for (let col = 0; col < cols; col++) line.push(fn(col, row));
    grid.push(line);
  }
  return grid;
}

function tileCenter(col, row) {
  return { x: col * TILE + TILE / 2, y: row * TILE + TILE / 2 };
}

function placeOnTile(thing, col, row) {
  thing.x = col * TILE + (TILE - thing.size) / 2;
  thing.y = row * TILE + (TILE - thing.size) / 2;
}

function forEachTile(fn) {
  for (let row = 0; row < map.length; row++) {
    for (let col = 0; col < map[row].length; col++) {
      fn(map[row][col], col, row);
    }
  }
}

// Every tile you can walk to from a thing, nearest first (see floodFill).
// Options:
//   minSteps / maxSteps - only tiles this many steps away
//   onlyFloor           - only plain floor (".") tiles (default: true)
//   test(spot)          - any extra check a tile must pass
function findFloorSpots(from, { minSteps = 0, maxSteps = Infinity, onlyFloor = true, test = () => true } = {}) {
  const start = tileOf(from);
  return [...floodFill(start.col, start.row).values()].filter(spot =>
    spot.steps >= minSteps && spot.steps <= maxSteps &&
    (!onlyFloor || map[spot.row][spot.col] === ".") &&
    test(spot)
  );
}
