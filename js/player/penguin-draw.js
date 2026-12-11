// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PENGUIN DRAWING: the penguin, and its belly-dive pose.
//  (Where and which way it's drawn: player/player-draw.js.)
// =====================================================================

// The penguin itself, facing right, centered on (0, 0): one smooth
// pear-shaped body with its head flowing into it (like a real penguin),
// a white tummy and face, a golden patch on the side of its head, a shiny
// bead eye, a rosy cheek, a small beak and orange feet (like the 3D one).
// (The title screen uses this too, to draw a big one.)
function drawPenguinShape() {
  const black = "#232838", white = "#fbf7ef", orange = "#f5a142";
  inkEllipse(-3.5, 11.5, 3.6, 1.8, orange);      // feet
  inkEllipse(3.5, 11.5, 3.6, 1.8, orange);
  ctx.fillStyle = black;                         // one smooth body, head and all
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(-11, 12, -11.5, 2, -9, -3);  // the back...
  ctx.bezierCurveTo(-8.2, -6, -8.6, -9, -7.8, -12);
  ctx.bezierCurveTo(-6, -18.5, 6, -18.5, 7.8, -12); // ...a round head...
  ctx.bezierCurveTo(8.6, -9, 8.2, -6, 9, -3);
  ctx.bezierCurveTo(11.5, 2, 11, 12, 0, 12);     // ...and a round tummy
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = white;                         // the white tummy, up to the face
  ctx.beginPath();
  ctx.moveTo(1.5, -12.5);
  ctx.bezierCurveTo(6.5, -14, 9, -8, 8.2, -3.5);
  ctx.bezierCurveTo(10.5, 2, 10, 10.5, 1, 11);
  ctx.bezierCurveTo(-2.5, 6, -2, -4, 1.5, -12.5);
  ctx.fill();
  ctx.fillStyle = "#ffd27a";                     // a golden patch on the side of the head
  drawEllipse(0, -9.5, 1.8, 3, 0.3);
  inkEllipse(-3.5, 1, 2.4, 6.5, black, 0.25);    // flipper
  cuteEye2D(5, -10.3, 1.6);                      // shared/shapes.js
  blush2D(6.2, -6.4, 1.6);
  ctx.fillStyle = orange;                        // a small beak
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(7.6, -9.4); ctx.lineTo(12, -8.2); ctx.lineTo(7.6, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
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
