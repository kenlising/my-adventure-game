// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SEAL DRAWING: the seal, and its bounce pose.
//  (Where and which way it's drawn: player/player-draw.js.)
// =====================================================================

// The seal itself, facing right, centered on (0, 0): a long grey-blue
// body, a round head at the front, flippers, and whiskers.
function drawSealShape() {
  ctx.strokeStyle = "#3d4f5c";
  ctx.lineWidth = 1.5;

  // Tail flippers at the back
  ctx.fillStyle = "#6c8494";
  drawEllipse(-14, 9, 4, 2.5, -0.5);
  drawEllipse(-14, 5, 4, 2.5, 0.5);

  // Body, with a paler belly
  ctx.fillStyle = "#8aa2b2";
  outlinedEllipse(-1, 4, 13, 8);
  ctx.fillStyle = "#c9d6de";
  drawEllipse(1, 8, 9, 3.5);

  // Front flipper
  ctx.fillStyle = "#6c8494";
  drawEllipse(3, 10, 4, 2.5, 0.4);

  // Head
  ctx.fillStyle = "#8aa2b2";
  outlinedEllipse(9, -4, 7, 6.5);

  // Big dark eye with a shine
  ctx.fillStyle = "#111111";
  drawEllipse(11, -6, 2, 2);
  ctx.fillStyle = "#ffffff";
  drawEllipse(11.6, -6.6, 0.7, 0.7);

  // Nose and whiskers
  ctx.fillStyle = "#222222";
  drawEllipse(15.5, -3.5, 1.5, 1.2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(14, -2); ctx.lineTo(19, -3);
  ctx.moveTo(14, -1); ctx.lineTo(19, 0);
  ctx.stroke();
}

// Mid-bounce: a shadow stays on the ground while the seal hops up.
function drawBouncePose() {
  const height = bounceHeight(); // player/seal.js
  drawAirShadow(height);         // player/player-draw.js
  ctx.translate(0, -height);
  ctx.rotate(-0.15);             // nose up a little, like it's leaping
}
