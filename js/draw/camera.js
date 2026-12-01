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

// Keep the penguin in the middle, but stop at the map's edges. If the
// whole map fits on screen (like the boss arena on a wide phone), just
// center the map instead.
function followOneAxis(center, viewSize, mapSize) {
  if (mapSize <= viewSize) return (mapSize - viewSize) / 2;
  return clamp(center - viewSize / 2, 0, mapSize - viewSize);
}
