// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PENGUIN DRAWING: the penguin, and its belly-dive pose.
//  (Where and which way it's drawn: player/player-draw.js.)
// =====================================================================

// The penguin itself, facing right, centered on (0, 0): a chubby cartoon
// penguin with a big round head, a heart-shaped face, a shiny bead eye,
// rosy cheeks and a little round beak (like the 3D one).
// (The title screen uses this too, to draw a big one.)
function drawPenguinShape() {
  const navy = "#2a2f45", cream = "#fffaf0", orange = "#ffb347";
  inkEllipse(-4, 11, 3.5, 2, orange);            // feet
  inkEllipse(4, 11, 3.5, 2, orange);
  inkEllipse(-8.5, 4, 2.8, 5.5, navy, 0.3);      // flipper (the far side)
  inkEllipse(0, 3, 10, 9.5, navy);               // round body
  ctx.fillStyle = cream;
  drawEllipse(2.5, 5, 6.5, 6.5);                 // tummy
  ctx.fillStyle = navy;                          // a tuft on top
  ctx.beginPath();
  ctx.moveTo(-3, -13); ctx.lineTo(-1, -17.5); ctx.lineTo(1.5, -13.5);
  ctx.fill();
  inkEllipse(1, -6, 9, 8.5, navy);               // big round head
  ctx.fillStyle = cream;
  drawEllipse(3.6, -5.2, 4.2, 4.8);              // heart-shaped face
  drawEllipse(6.8, -5.2, 3, 4.4);
  cuteEye2D(6, -6.8, 1.9);                       // shared/shapes.js
  blush2D(6.4, -2.6, 1.8);
  inkEllipse(10.2, -3.6, 2.6, 1.7, orange);      // little round beak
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
