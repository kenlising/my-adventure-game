// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  FOG OF WAR: the minimap starts empty and fills in as you explore.
//  Everything within FOG_REVEAL_RADIUS tiles of the penguin gets
//  "explored". The minimap (ui/minimap.js) only shows explored places, and
//  only shows shrimp and items that are in explored places.
//  Needs world/map.js and shared/collision.js to be loaded first.
// =====================================================================

const FOG_REVEAL_RADIUS = 6; // how far around you gets revealed (tiles)

// explored[row][col] is true once you've been near that tile.
let explored = [];

// Forget everything (new stage). The boss arena is one room, so you can
// see all of it straight away.
function resetFog() {
  const seeAll = isBossStage(stage);
  explored = map.map(row => row.map(() => seeAll));
}
resetFog();

// Called every frame: reveal a circle of tiles around the penguin.
function updateFog() {
  const t = tileOf(player);
  const r = FOG_REVEAL_RADIUS;
  for (let dr = -r; dr <= r; dr++) {
    for (let dc = -r; dc <= r; dc++) {
      if (dr * dr + dc * dc > r * r) continue; // outside the circle
      const row = t.row + dr;
      const col = t.col + dc;
      if (explored[row] && col >= 0 && col < explored[row].length) explored[row][col] = true;
    }
  }
}

function isExplored(col, row) {
  return !!(explored[row] && explored[row][col]);
}
