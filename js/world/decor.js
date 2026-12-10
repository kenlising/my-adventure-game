// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  DECOR: the little things that make the map prettier. They're only for
//  looks: the game's rules never see them, and you walk right over them.
//  This file only decides WHAT goes WHERE; both views draw them:
//    2D: world/map-draw.js        3D: view3d/decor3d.js and world3d.js
//    - decorations on plain floor: starfish, shells, pebbles and coral,
//      or ice crystals (Ice Cave), or glowing embers (Volcano)
//    - rubble: little stones along the bottom of the walls
//    - how many walls are around a floor tile (for soft shadows)
//  Where things go is worked out from the tile's position (tileNoise),
//  so the same map always looks the same, in 2D and in 3D.
// =====================================================================

const DECOR_CHANCE = 0.09;  // about 1 plain floor tile in 11 gets a decoration
const RUBBLE_CHANCE = 0.3;  // about 1 in 3 floor tiles next to a wall gets some rubble

// A number from 0 to 1 that's always the same for the same tile (and k).
function tileNoise(col, row, k = 0) {
  let h = Math.imul(col + 1, 374761393) ^ Math.imul(row + 7, 668265263) ^ Math.imul(k + 3, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Is a tile part of a wall (or the solid rock past the map's edge)?
function isWallLike(col, row) {
  const tile = map[row] && map[row][col];
  return tile === undefined || tile === "#" || tile === "C" || isHidden(col, row); // world/rooms.js
}

// Is a tile inside a dark room? (Nothing pretty there: it's dark!)
function inDarkRoom(col, row) {
  return darkRooms.some(r => col >= r.x && col < r.x + r.w && row >= r.y && row < r.y + r.h); // world/rooms.js
}

// A plain floor tile: no special ground, nothing on it, not in the dark.
function plainFloorAt(col, row) {
  return map[row] && map[row][col] === "." && !groundAt(col, row) && !inDarkRoom(col, row); // world/ground.js
}

// Which decorations each theme has.
function decorKinds() {
  if (theme.ground === "ice") return ["crystal", "crystal", "pebble"];
  if (theme.ground === "lava") return ["ember", "pebble", "pebble"];
  return ["starfish", "shell", "pebble", "coral"];
}

// The decoration on a tile, or null:
// { kind, x, y (where on the map, in tiles), turn (radians), pick(list) (a variety) }
function decorAt(col, row) {
  if (!plainFloorAt(col, row) || tileNoise(col, row) > DECOR_CHANCE) return null;
  const kinds = decorKinds();
  return {
    kind: kinds[Math.floor(tileNoise(col, row, 1) * kinds.length)],
    x: col + 0.2 + tileNoise(col, row, 2) * 0.6,
    y: row + 0.2 + tileNoise(col, row, 3) * 0.6,
    turn: tileNoise(col, row, 4) * Math.PI * 2,
    pick: list => list[Math.floor(tileNoise(col, row, 5) * list.length)],
  };
}

// Rubble: a few small stones on a floor tile, against a wall next to it.
// Returns [{ x, y (in tiles), r (size in pixels) }], or [] for none.
function rubbleAt(col, row) {
  if (!plainFloorAt(col, row) || tileNoise(col, row, 9) > RUBBLE_CHANCE) return [];
  const sides = [[0, -1], [-1, 0], [1, 0], [0, 1]].filter(([dc, dr]) => isWallLike(col + dc, row + dr));
  if (!sides.length) return [];
  const [dc, dr] = sides[Math.floor(tileNoise(col, row, 10) * sides.length)];
  const stones = [];
  for (let i = 0; i < 3; i++) {
    const along = 0.2 + tileNoise(col, row, 11 + i) * 0.6; // somewhere along that wall
    stones.push({
      x: col + 0.5 + dc * 0.38 + (dc ? 0 : along - 0.5),
      y: row + 0.5 + dr * 0.38 + (dr ? 0 : along - 0.5),
      r: 2 + tileNoise(col, row, 14 + i) * 2.5,
    });
  }
  return stones;
}

// How many of the 8 tiles around this one are walls (0 to 8). Floors in
// corners and narrow corridors get a soft shadow.
function wallsAround(col, row) {
  let n = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) if ((dr || dc) && isWallLike(col + dc, row + dr)) n++;
  }
  return n;
}
