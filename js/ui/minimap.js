// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MINIMAP: a tiny version of the map in the top-right corner. Only
//  shows places you've explored (see world/fog.js).
// =====================================================================

const MINI = 3; // each tile becomes a 3x3 pixel square

function drawMinimap() {
  const w = map[0].length * MINI;
  const h = map.length * MINI;
  const left = view.width - w - 8;
  const top = 8;

  // Background
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(left - 3, top - 3, w + 6, h + 6);

  // Floor, door, key, treasure (only places you've explored: see world/fog.js)
  forEachTile((tile, col, row) => {
    if (tile === "#" || tile === "C" || isHidden(col, row) || !isExplored(col, row)) return; // world/rooms.js
    if (tile === "D") ctx.fillStyle = "#8b5a2b";
    else if (tile === "K") ctx.fillStyle = "#ffd700";
    else if (tile === "T" || tile === "O") ctx.fillStyle = "#ff4d4d";
    else if (tile === "S") ctx.fillStyle = frameCount % 30 < 15 ? "#ffffff" : "#ffd700";
    else if (tile === "U") ctx.fillStyle = "#a569bd"; // sea urchin
    else if (tile === "N") ctx.fillStyle = "#ff9fb0"; // shrimp nest
    else if (tile === "B") ctx.fillStyle = "#9aa3ab"; // trap bars
    else if (tile === "G") ctx.fillStyle = "#ff6fb5"; // secret gift
    else if (tile === "Z") ctx.fillStyle = "#c9a54a"; // the caged animal
    else if (tile === "J") ctx.fillStyle = "#cfd8dc"; // the cage key
    else if (groundAt(col, row)) ctx.fillStyle = GROUND_TYPES[groundAt(col, row)].minimap; // world/ground.js
    else ctx.fillStyle = "#4f7a4f";
    ctx.fillRect(left + col * MINI, top + row * MINI, MINI, MINI);
  });

  // A dot for a thing at its tile (if that spot has been explored).
  const dot = (thing, color, size = 3) => {
    const t = tileOf(thing);
    if (!isExplored(t.col, t.row)) return;
    ctx.fillStyle = color;
    ctx.fillRect(left + t.col * MINI + (MINI - size) / 2, top + t.row * MINI + (MINI - size) / 2, size, size);
  };

  // Pickups
  for (const item of pickups) {
    if (item.onMap) dot(item, ITEM_TYPES[item.type].color); // world/pickups.js
  }

  // Shrimp
  for (const shrimp of enemies) {
    if (shrimp.state === "buttered") dot(shrimp, "#f4d03f");
    else if (shrimp.state === "cooked") dot(shrimp, "#d35400");
    else if (shrimp.state === "frozen") dot(shrimp, "#aee6ff");
    else dot(shrimp, kindOf(shrimp).minimapColor); // enemies/kinds.js
  }

  // The boss: a big red dot
  if (bossAlive()) dot(boss, "#ff3b3b", 7);

  // The penguin: a blinking white dot, a bit bigger
  if (frameCount % 30 < 20) dot(player, "#ffffff", 5);
  // First person: an arrow showing which way you're looking (view3d/first-person.js).
  if (usingFirstPerson()) {
    const c = centerOf(player);
    drawFacingArrow(left + (c.x / TILE) * MINI, top + (c.y / TILE) * MINI, 7);
  }

  // A box showing what part of the map is on screen (only the part that's
  // on the map: the camera can look past its edge).
  const boxLeft = Math.max(0, camera.x / TILE);
  const boxTop = Math.max(0, camera.y / TILE);
  const boxRight = Math.min(map[0].length, (camera.x + camera.w) / TILE);
  const boxBottom = Math.min(map.length, (camera.y + camera.h) / TILE);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 1;
  ctx.strokeRect(left + boxLeft * MINI + 0.5, top + boxTop * MINI + 0.5,
                 (boxRight - boxLeft) * MINI, (boxBottom - boxTop) * MINI);
}
