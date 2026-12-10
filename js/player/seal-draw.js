// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SEAL DRAWING: the seal, and its bounce pose.
//  (Where and which way it's drawn: player/player-draw.js.)
// =====================================================================

// The seal itself, facing right, centered on (0, 0): a chubby pale seal
// with a round head, a puffy muzzle, a shiny bead eye and rosy cheeks.
function drawSealShape() {
  const grey = "#b8cad6", pale = "#eef3f6", dark = "#8ea7b6";
  inkEllipse(-14, 9, 4, 2.3, dark, -0.5);        // tail flippers
  inkEllipse(-14, 4.5, 4, 2.3, dark, 0.5);
  inkEllipse(-2, 4, 12.5, 7.5, grey);            // chubby body
  ctx.fillStyle = pale;
  drawEllipse(0, 8, 9, 3);                       // tummy
  ctx.fillStyle = dark;
  drawEllipse(-8, 0, 1.8, 1.2);                  // spots
  drawEllipse(-4, -1.5, 1.4, 1);
  inkEllipse(3, 10, 4, 2.2, dark, 0.4);          // front flipper
  inkEllipse(9, -4, 7.5, 7, grey);               // round head
  ctx.fillStyle = pale;
  drawEllipse(14, -1.4, 3.3, 2.5);               // puffy muzzle
  ctx.fillStyle = "#3d2b2b";
  drawEllipse(16.6, -2.9, 1.5, 1.1);             // nose
  drawEllipse(13.5, -0.6, 0.4, 0.4);             // whisker dots
  drawEllipse(15, -0.2, 0.4, 0.4);
  cuteEye2D(11, -6, 1.8);
  blush2D(10.5, -1.6, 1.7);
}

// Mid-bounce: a shadow stays on the ground while the seal hops up.
function drawBouncePose() {
  const height = bounceHeight(); // player/seal.js
  drawAirShadow(height);         // player/player-draw.js
  ctx.translate(0, -height);
  ctx.rotate(-0.15);             // nose up a little, like it's leaping
}
