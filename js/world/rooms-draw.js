// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SPECIAL ROOMS DRAWING: nests, cracked walls, trap bars, gifts, and
//  the darkness in dark rooms. (How they work: world/rooms.js.)
//  The tiles are drawn by drawTile in world/map-draw.js, at the tile's
//  top-left corner (x, y).
// =====================================================================

// A shrimp nest: a sandy mound with holes, and eggs that pulse.
function drawNest(x, y, col, row) {
  const nest = nests.get(row + "," + col);
  const cx = x + TILE / 2;
  const cy = y + TILE / 2 + 2;
  const flash = nest && nest.hitFlash > 0;

  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  drawEllipse(cx, cy + 9, 14, 4);                       // shadow
  ctx.fillStyle = flash ? "#ffffff" : "#b08a5a";
  ctx.strokeStyle = "#6b4f2e";
  ctx.lineWidth = 1.5;
  outlinedEllipse(cx, cy, 14, 11);                      // mound
  ctx.fillStyle = "#4a3520";
  drawEllipse(cx - 6, cy - 2, 2.5, 2);                  // holes
  drawEllipse(cx + 5, cy + 3, 2.5, 2);
  // Pink eggs that pulse, faster when it's about to hatch
  const soon = nest ? 1 - nest.hatchTimer / NEST_HATCH_TIME : 0;
  const pulse = 1 + Math.sin(frameCount * (0.1 + soon * 0.3)) * 0.15;
  ctx.fillStyle = "#ff9fb0";
  drawEllipse(cx - 1, cy - 5, 3 * pulse, 2.5 * pulse);
  drawEllipse(cx + 4, cy - 3, 2.5 * pulse, 2 * pulse);
  drawEllipse(cx - 4, cy + 3, 2.5 * pulse, 2 * pulse);

  // Health bar once it's been hurt
  if (nest && nest.hp < NEST_HP) drawHealthBar(cx, y - 2, 24, nest.hp / NEST_HP);
}

// A cracked wall: a normal wall with cracks across it. (Look closely!)
function drawCrack(x, y) {
  ctx.fillStyle = theme.wall;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.strokeStyle = theme.wallLine;
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 4);   ctx.lineTo(x + 13, y + 13); ctx.lineTo(x + 10, y + 20); ctx.lineTo(x + 16, y + 28);
  ctx.moveTo(x + 13, y + 13); ctx.lineTo(x + 22, y + 10); ctx.lineTo(x + 27, y + 16);
  ctx.stroke();
}

// Iron bars over a trap room's exit.
function drawBars(x, y) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = "#9aa3ab";
  for (let i = 0; i < 4; i++) ctx.fillRect(x + 3 + i * 8, y, 3, TILE);
  ctx.fillRect(x, y + 6, TILE, 3);
  ctx.fillRect(x, y + TILE - 9, TILE, 3);
}

// A gift box with a ribbon, gently glowing.
function drawGift(x, y) {
  const cx = x + TILE / 2;
  const cy = y + TILE / 2;
  ctx.fillStyle = "rgba(255, 111, 181, " + (0.2 + Math.sin(frameCount * 0.1) * 0.1) + ")";
  drawEllipse(cx, cy, 15, 15);
  ctx.fillStyle = "#ff6fb5";
  ctx.fillRect(cx - 9, cy - 5, 18, 14);                 // box
  ctx.fillStyle = "#ff8fc7";
  ctx.fillRect(cx - 10, cy - 8, 20, 5);                 // lid
  ctx.fillStyle = "#ffd700";
  ctx.fillRect(cx - 2, cy - 8, 4, 17);                  // ribbon
  drawEllipse(cx - 4, cy - 10, 4, 2.5, -0.4);           // bow
  drawEllipse(cx + 4, cy - 10, 4, 2.5, 0.4);
}

// Dark rooms: black, except a soft circle of light around you.
// (Drawn after the shrimp but before you, so shrimp in the dark are
// hidden: see core/draw.js.)
function drawDarkRooms() {
  const p = centerOf(player);
  for (const room of darkRooms) {
    const x = room.x * TILE;
    const y = room.y * TILE;
    const w = room.w * TILE;
    const h = room.h * TILE;
    if (x > camera.x + camera.w || x + w < camera.x || y > camera.y + camera.h || y + h < camera.y) continue;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip(); // only ever darken inside the room
    // Everything in the room except the circle around you...
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.arc(p.x, p.y, DARK_LIGHT, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.94)";
    ctx.fill("evenodd");
    // ...and the circle fades into the dark at its edge.
    const fade = ctx.createRadialGradient(p.x, p.y, DARK_LIGHT * 0.55, p.x, p.y, DARK_LIGHT);
    fade.addColorStop(0, "rgba(0, 0, 0, 0)");
    fade.addColorStop(1, "rgba(0, 0, 0, 0.94)");
    ctx.fillStyle = fade;
    ctx.beginPath();
    ctx.arc(p.x, p.y, DARK_LIGHT, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
