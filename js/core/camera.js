// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  CAMERA: always keeps the player in the middle of the screen. Near the
//  map's edge, you see solid rock past it (drawn by world/map-draw.js).
// =====================================================================

function updateCamera() {
  camera.w = view.width / camera.zoom;
  camera.h = view.height / camera.zoom;
  const c = centerOf(player);
  camera.x = c.x - camera.w / 2;
  camera.y = c.y - camera.h / 2;
}

// Which tiles are on screen right now: { firstCol, lastCol, firstRow, lastRow }.
function visibleTileRange() {
  return {
    firstCol: Math.max(0, Math.floor(camera.x / TILE)),
    lastCol: Math.min(map[0].length - 1, Math.floor((camera.x + camera.w) / TILE)),
    firstRow: Math.max(0, Math.floor(camera.y / TILE)),
    lastRow: Math.min(map.length - 1, Math.floor((camera.y + camera.h) / TILE)),
  };
}

// Go through every tile on screen; stops (and returns true) as soon as
// test(col, row) says true. Handy for "is there an urchin on screen?"
function anyVisibleTile(test) {
  const r = visibleTileRange();
  for (let row = r.firstRow; row <= r.lastRow; row++) {
    for (let col = r.firstCol; col <= r.lastCol; col++) {
      if (test(col, row)) return true;
    }
  }
  return false;
}
