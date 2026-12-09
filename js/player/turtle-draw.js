// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SEA TURTLE DRAWING (how it works: player/turtle.js)
// =====================================================================

// The turtle, facing right, centered on (0, 0): a domed shell, flippers,
// and a little head. Spinning, it's just the shell (head tucked in).
function drawTurtleShape(spinning) {
  const paddle = Math.sin(frameCount * 0.2 + player.walkTime * 0.3) * 0.4;
  if (!spinning) {
    // Flippers (back ones first), paddling as it walks
    ctx.fillStyle = "#58a65c";
    ctx.strokeStyle = "#2e6b33";
    ctx.lineWidth = 1;
    outlinedEllipse(-9, 8, 5, 2.5, 0.6 + paddle);
    outlinedEllipse(8, 9, 6, 2.5, -0.5 - paddle);
    // Head
    outlinedEllipse(14, -1, 5.5, 4.5);
    ctx.fillStyle = "#000000";
    drawEllipse(16, -2, 1.3, 1.5);
    ctx.strokeStyle = "#2e6b33";
    ctx.beginPath();
    ctx.moveTo(17, 1.5);
    ctx.lineTo(19, 1);
    ctx.stroke();
  }
  // The shell: a dome with a pattern of plates
  ctx.fillStyle = "#8d6e3f";
  ctx.strokeStyle = "#5d4523";
  ctx.lineWidth = 1.5;
  outlinedEllipse(0, 0, 12, 9.5);
  ctx.fillStyle = "#a9864f";
  for (const [x, y] of [[0, -1], [-6, 2], [6, 2], [-5, -5], [5, -5]]) drawEllipse(x, y, 3, 2.4);
  ctx.strokeStyle = "#c9a66b";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 7, 0, Math.PI * 1.1, Math.PI * 1.9); // a shine along the top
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
