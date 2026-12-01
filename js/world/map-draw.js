// =====================================================================
//  TILES: drawing the map itself: floor, walls, the door, the key, the
//  treasure chest, the stairs and sea urchins. Only the tiles on screen are drawn.
// =====================================================================

// Is any of the 8 tiles around this one something other than wall?
function touchesFloor(col, row) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const tile = map[row + dr] && map[row + dr][col + dc];
      if (tile && tile !== "#") return true;
    }
  }
  return false;
}

// Draw the tiles of the map that are on screen. (No point drawing the
// ones the camera can't see!)
function drawMap() {
  const firstCol = Math.max(0, Math.floor(camera.x / TILE));
  const lastCol = Math.min(map[0].length - 1, Math.floor((camera.x + camera.w) / TILE));
  const firstRow = Math.max(0, Math.floor(camera.y / TILE));
  const lastRow = Math.min(map.length - 1, Math.floor((camera.y + camera.h) / TILE));

  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      const tile = map[row][col];
      const x = col * TILE;
      const y = row * TILE;

      // Floor goes under everything. A slight checkerboard makes it
      // easier to see that you're moving.
      ctx.fillStyle = (row + col) % 2 === 0 ? "#3a5f3a" : "#365a36";
      ctx.fillRect(x, y, TILE, TILE);

      if (tile === "#") {
        if (touchesFloor(col, row)) {
          ctx.fillStyle = "#777";        // stone wall (next to a room or corridor)
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = "#555";
          ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
        } else {
          ctx.fillStyle = "#262626";     // deep rock (solid inside, nobody sees it)
          ctx.fillRect(x, y, TILE, TILE);
        }
      } else if (tile === "D") {
        ctx.fillStyle = "#8b5a2b";       // wooden door
        ctx.fillRect(x + 2, y, TILE - 4, TILE);
        ctx.fillStyle = "#ffd700";       // keyhole
        ctx.fillRect(x + TILE / 2 - 2, y + TILE / 2 - 2, 4, 6);
      } else if (tile === "K") {
        ctx.fillStyle = "#ffd700";       // golden key
        drawEllipse(x + 12, y + 16, 6, 6);
        ctx.fillRect(x + 16, y + 14, 12, 4);
      } else if (tile === "T") {
        ctx.fillStyle = "#c0392b";       // treasure chest
        ctx.fillRect(x + 4, y + 8, TILE - 8, TILE - 12);
        ctx.fillStyle = "#ffd700";
        ctx.fillRect(x + 4, y + 14, TILE - 8, 3);
      } else if (tile === "O") {
        drawOpenChest(x, y);             // world/chest.js
      } else if (tile === "S") {
        drawStairs(x, y);                // world/stage.js
      } else if (tile === "U") {
        drawUrchin(x, y);                // world/urchins.js
      }
    }
  }
}
