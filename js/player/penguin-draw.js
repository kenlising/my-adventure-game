// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PENGUIN DRAWING: the penguin, and its belly-dive pose.
//  (Where and which way it's drawn: player/player-draw.js.)
// =====================================================================

// The penguin itself, facing right, centered on (0, 0).
// (The title screen uses this too, to draw a big one.)
function drawPenguinShape() {
  // Feet (orange)
  ctx.fillStyle = "#f39c12";
  drawEllipse(-5, 11, 4, 2);
  drawEllipse(5, 11, 4, 2);

  // Body (black)
  ctx.fillStyle = "#1a1a1a";
  drawEllipse(0, 0, 10, 12);

  // Flipper (black, sticking out the back side)
  drawEllipse(-9, 2, 3, 6);

  // Belly and face (white)
  ctx.fillStyle = "#ffffff";
  drawEllipse(2, 3, 6, 8);   // belly
  drawEllipse(3, -5, 5, 4);  // face patch

  // Eye (black dot, on the side we're facing)
  ctx.fillStyle = "#000000";
  drawEllipse(4, -6, 1.5, 1.5);

  // Beak (orange triangle pointing forward)
  ctx.fillStyle = "#f39c12";
  ctx.beginPath();
  ctx.moveTo(7, -5);
  ctx.lineTo(13, -3);
  ctx.lineTo(7, -1);
  ctx.closePath();
  ctx.fill();
}

// Mid-dive: tip over so the head points the way we're sliding, with
// speed streaks trailing behind the feet.
function drawDivePose() {
  // Math.atan2 turns a direction (x, y) into an angle. Since the penguin's
  // head normally points UP, we add a quarter turn (Math.PI / 2).
  const angle = Math.atan2(player.aimY, player.aimX * player.facing) + Math.PI / 2;
  ctx.rotate(angle);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 2;
  for (const sx of [-6, 0, 6]) {
    const len = 8 + Math.random() * 8;
    ctx.beginPath();
    ctx.moveTo(sx, 14);
    ctx.lineTo(sx, 14 + len);
    ctx.stroke();
  }
}
