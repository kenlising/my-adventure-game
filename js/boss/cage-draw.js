// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  THE CAGE (drawing): the caged animal behind bars with a padlock, and
//  the cage key. (How they work: boss/cage.js.) Drawn by drawTile in
//  world/map-draw.js, at the tile's top-left corner (x, y).
// =====================================================================

// The cage: the animal inside (bouncing, hoping to get out), bars in
// front, and a padlock until you have the key.
function drawCage(x, y) {
  const cx = x + TILE / 2;
  const cy = y + TILE / 2;

  // Straw on the floor of the cage
  ctx.fillStyle = "#c9a54a";
  ctx.fillRect(x + 3, y + TILE - 8, TILE - 6, 5);

  // The animal (a bit smaller, so it fits)
  if (cagedAnimal) {
    ctx.save();
    ctx.translate(cx, cy + 1 - Math.abs(Math.sin(frameCount * 0.12)) * 3);
    ctx.scale(0.85, 0.85);
    ANIMALS[cagedAnimal].drawShape(false); // player/animals.js
    ctx.restore();
  }

  // The cage: a frame and bars
  ctx.strokeStyle = "#8d6e63";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
  ctx.fillStyle = "#a1887f";
  for (let i = 1; i < 5; i++) ctx.fillRect(x + 2 + i * 5.6 - 1, y + 2, 2, TILE - 4);

  // The padlock (gone once you have the key)
  if (!player.hasCageKey) {
    ctx.fillStyle = "#ffd700";
    ctx.fillRect(cx - 4, cy + 3, 8, 7);
    ctx.strokeStyle = "#ffd700";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 3, 3, Math.PI, 0);
    ctx.stroke();
  }
}

// The cage key: a silver key that sparkles.
function drawCageKey(x, y) {
  const cx = x + TILE / 2;
  const cy = y + TILE / 2;
  ctx.fillStyle = "rgba(255, 255, 255, " + (0.25 + Math.sin(frameCount * 0.15) * 0.15) + ")";
  drawEllipse(cx, cy, 13, 13);
  ctx.fillStyle = "#cfd8dc";
  drawEllipse(cx - 6, cy, 6, 6);
  ctx.fillRect(cx - 2, cy - 2, 14, 4);
  ctx.fillRect(cx + 8, cy + 2, 3, 5);
  ctx.fillStyle = "#546e7a";
  drawEllipse(cx - 6, cy, 2.5, 2.5);
}
