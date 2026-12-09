// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MAP DRAWING: the map itself: floor, special ground, walls, the door,
//  the key, the treasure chest, the stairs, sea urchins, and the special
//  rooms' tiles (nests, cracked walls, bars, gifts). Only the
//  tiles on screen are drawn. The colors come from the stage's theme
//  (world/themes.js).
// =====================================================================

// Is any of the 8 tiles around this one something other than wall?
function touchesFloor(col, row) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const tile = map[row + dr] && map[row + dr][col + dc];
      if (tile && tile !== "#" && tile !== "C" && !isHidden(col + dc, row + dr)) return true; // world/rooms.js
    }
  }
  return false;
}

// Draw the tiles of the map that are on screen. (No point drawing the
// ones the camera can't see!)
function drawMap() {
  // Solid rock everywhere first, so past the map's edge looks like more cave.
  ctx.fillStyle = theme.rock;
  ctx.fillRect(camera.x, camera.y, camera.w, camera.h);
  anyVisibleTile((col, row) => { // core/camera.js
    drawTile(col, row);
    return false; // keep going through every tile
  });
}

// One tile, top-left corner at (col * TILE, row * TILE).
function drawTile(col, row) {
  const tile = map[row][col];
  const x = col * TILE;
  const y = row * TILE;

  // A secret room nobody has found yet looks like solid rock. (world/rooms.js)
  if (isHidden(col, row)) {
    ctx.fillStyle = theme.rock;
    ctx.fillRect(x, y, TILE, TILE);
    return;
  }

  // Floor goes under everything. A slight checkerboard makes it
  // easier to see that you're moving.
  ctx.fillStyle = theme.floor[(row + col) % 2];
  ctx.fillRect(x, y, TILE, TILE);
  const special = groundAt(col, row); // ice, kelp or lava (world/ground.js)
  if (special) drawGround(special, col, row);

  if (tile === "#") {
    if (touchesFloor(col, row)) {
      ctx.fillStyle = theme.wall;        // wall next to a room or corridor
      ctx.fillRect(x, y, TILE, TILE);
      ctx.strokeStyle = theme.wallLine;
      ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    } else {
      ctx.fillStyle = theme.rock;        // deep rock (solid inside, nobody sees it)
      ctx.fillRect(x, y, TILE, TILE);
    }
  } else if (tile === "D") {
    ctx.fillStyle = "#8b5a2b";           // wooden door
    ctx.fillRect(x + 2, y, TILE - 4, TILE);
    ctx.fillStyle = "#ffd700";           // keyhole
    ctx.fillRect(x + TILE / 2 - 2, y + TILE / 2 - 2, 4, 6);
  } else if (tile === "K") {
    ctx.fillStyle = "#ffd700";           // golden key
    drawEllipse(x + 12, y + 16, 6, 6);
    ctx.fillRect(x + 16, y + 14, 12, 4);
  } else if (tile === "T") {
    ctx.fillStyle = "#c0392b";           // treasure chest
    ctx.fillRect(x + 4, y + 8, TILE - 8, TILE - 12);
    ctx.fillStyle = "#ffd700";
    ctx.fillRect(x + 4, y + 14, TILE - 8, 3);
  } else if (tile === "O") {
    drawOpenChest(x, y);                 // world/chest.js
  } else if (tile === "S") {
    drawStairs(x, y);                    // world/stage.js
  } else if (tile === "U") {
    drawUrchin(x, y);                    // world/urchins.js
  } else if (tile === "N") {
    drawNest(x, y, col, row);            // world/rooms-draw.js
  } else if (tile === "C") {
    drawCrack(x, y);                     // world/rooms-draw.js
  } else if (tile === "B") {
    drawBars(x, y);                      // world/rooms-draw.js
  } else if (tile === "G") {
    drawGift(x, y);                      // world/rooms-draw.js
  } else if (tile === "Z") {
    drawCage(x, y);                      // boss/cage-draw.js
  } else if (tile === "J") {
    drawCageKey(x, y);                   // boss/cage-draw.js
  }
}
