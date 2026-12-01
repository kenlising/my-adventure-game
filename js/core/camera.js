// =====================================================================
//  CAMERA: keeps the penguin in the middle of the screen, without
//  showing past the edges of the map.
// =====================================================================

function updateCamera() {
  camera.w = view.width / camera.zoom;
  camera.h = view.height / camera.zoom;
  const c = centerOf(player);
  camera.x = followOneAxis(c.x, camera.w, map[0].length * TILE);
  camera.y = followOneAxis(c.y, camera.h, map.length * TILE);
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

// Keep the penguin in the middle, but stop at the map's edges. If the
// whole map fits on screen (like the boss arena on a wide phone), just
// center the map instead.
function followOneAxis(center, viewSize, mapSize) {
  if (mapSize <= viewSize) return (mapSize - viewSize) / 2;
  return clamp(center - viewSize / 2, 0, mapSize - viewSize);
}
