// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SEA TURTLE DRAWING (how it works: player/turtle.js)
// =====================================================================

// The turtle, facing right, centered on (0, 0): a round green shell, chubby
// flippers, and a big cute head with a bead eye, rosy cheek and smile.
// Spinning, it's just the shell (head tucked in).
function drawTurtleShape(spinning) {
  const skin = "#8fdc8a";
  const paddle = Math.sin(frameCount * 0.2 + player.walkTime * 0.3) * 0.4;
  if (!spinning) {
    inkEllipse(-9, 8, 5, 2.6, skin, 0.6 + paddle); // flippers, paddling as it walks
    inkEllipse(8, 9, 5.5, 2.6, skin, -0.5 - paddle);
    inkEllipse(14, -1, 5.8, 5.2, skin);          // big head
    cuteEye2D(16, -2.6, 1.5);
    blush2D(16.2, 1.2, 1.4);
    smile2D(18.2, 1, 1.1);
  }
  inkEllipse(0, 0, 12, 9.5, "#3fae5a");          // the shell
  ctx.fillStyle = "#5fcf73";
  for (const [x, y] of [[0, -1], [-6, 2], [6, 2], [-5, -5], [5, -5]]) drawEllipse(x, y, 2.8, 2.2); // plates
  ctx.strokeStyle = "#f4d58d";                   // a creamy rim along the bottom
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 1, 11, 7.5, 0, Math.PI * 0.1, Math.PI * 0.9);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";  // a shine along the top
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 7, 0, Math.PI * 1.15, Math.PI * 1.5);
  ctx.stroke();
}

// Mid-spin: whirl around, with speed lines.
function drawSpinPose() {
  ctx.rotate(frameCount * 0.6);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 0.6);
  ctx.moveTo(-15, 0);
  ctx.arc(0, 0, 15, Math.PI, Math.PI * 1.6);
  ctx.stroke();
}
