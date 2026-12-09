// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PUFFIN DRAWING: the puffin, and its flying pose.
//  (Where and which way it's drawn: player/player-draw.js.)
// =====================================================================

// The puffin itself, facing right, centered on (0, 0): black back, white
// face and belly, orange feet, and a big striped orange beak.
// flying = true spreads its wings and flaps them.
function drawPuffinShape(flying = false) {
  // Feet (tucked up when flying)
  if (!flying) {
    ctx.fillStyle = "#ff7f27";
    drawEllipse(-4, 11, 3.5, 2);
    drawEllipse(4, 11, 3.5, 2);
  }

  // Body (black) and belly (white)
  ctx.fillStyle = "#1c1c1c";
  drawEllipse(0, 1, 9, 11);
  ctx.fillStyle = "#ffffff";
  drawEllipse(2, 4, 5.5, 7);

  // Wing: folded at the side, or spread out and flapping
  ctx.fillStyle = "#2b2b2b";
  if (flying) {
    const flap = Math.sin(frameCount * 0.6) * 0.9; // fast flapping
    ctx.save();
    ctx.translate(-2, -2);
    ctx.rotate(-0.4 + flap);
    drawEllipse(-9, 0, 10, 3.5);
    ctx.restore();
  } else {
    drawEllipse(-7, 2, 3, 7);
  }

  // Head (black cap) with a white face
  ctx.fillStyle = "#1c1c1c";
  drawEllipse(3, -8, 6, 5);
  ctx.fillStyle = "#f2f2f2";
  drawEllipse(4, -6, 4.5, 3.5);

  // Eye
  ctx.fillStyle = "#000000";
  drawEllipse(5, -7, 1.3, 1.3);

  // Big beak: orange-red, with a yellow stripe near the face
  ctx.fillStyle = "#e8492c";
  ctx.beginPath();
  ctx.moveTo(7, -9);
  ctx.lineTo(14, -5);
  ctx.lineTo(7, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f7c948";
  ctx.fillRect(7, -8, 1.8, 5.5);
}

// Flying: a shadow on the ground, and the puffin bobbing up above it.
function drawFlutterPose() {
  const height = FLUTTER_HEIGHT + Math.sin(frameCount * 0.3) * 2; // player/puffin.js
  drawAirShadow(height); // player/player-draw.js
  ctx.translate(0, -height);
}
